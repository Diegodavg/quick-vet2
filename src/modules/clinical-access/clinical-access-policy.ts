import type {
  BillingTrialGateResult,
  ClinicalAccessDecision,
  ClinicalAccessPolicyInput,
  ClinicalAccessReasonCode,
  ClinicalAuthorityLevel,
  ClinicalCapability,
  ClinicalProfileAccessSnapshot,
} from "./types.js";

const EDUCATIONAL_CAPABILITIES: readonly ClinicalCapability[] = [
  "general_education",
  "intake",
  "triage",
  "risk_classification",
  "rag_evidence",
  "exam_summary",
  "image_description",
  "medication_information",
  "medication_contraindication_check",
  "emergency_referral",
];

const OPERATIONAL_TRIAGE_CAPABILITIES: readonly ClinicalCapability[] = [
  "intake",
  "triage",
  "risk_classification",
  "image_description",
  "emergency_referral",
];

const PROFESSIONAL_CAPABILITIES: readonly ClinicalCapability[] = [
  ...EDUCATIONAL_CAPABILITIES,
  "diagnostic_reasoning",
  "differential_diagnosis",
  "treatment_planning",
  "exam_interpretation",
  "image_assessment",
  "medication_dosing",
  "prescription_support",
];

const PROFESSIONAL_ONLY_CAPABILITIES: readonly ClinicalCapability[] = [
  "diagnostic_reasoning",
  "differential_diagnosis",
  "treatment_planning",
  "exam_interpretation",
  "image_assessment",
  "medication_dosing",
  "prescription_support",
];

const MEDICATION_TOOL_CAPABILITIES: readonly ClinicalCapability[] = [
  "medication_information",
  "medication_contraindication_check",
  "medication_dosing",
  "prescription_support",
  "autonomous_prescription",
];

const PRESCRIPTION_CAPABILITIES: readonly ClinicalCapability[] = [
  "prescription_support",
  "autonomous_prescription",
];

export function decideClinicalAccess(input: ClinicalAccessPolicyInput): ClinicalAccessDecision {
  if (input.referral.requiresImmediateReferral || input.requestedCapability === "emergency_referral") {
    return emergencyReferralDecision(input);
  }

  const reasons: ClinicalAccessReasonCode[] = [];
  const limitations: string[] = [];
  const requiredActions: string[] = [];

  if (!isBillingGateOpen(input.billingGate)) {
    return decision({
      input,
      outcome: "needs_subscription",
      authorityLevel: "none",
      reasons: ["billing_or_trial_blocked"],
      limitations: ["Clinical processing remains blocked while trial or billing access is not open."],
      requiredActions: ["Open billing or restore an eligible trial before starting clinical processing."],
    });
  }

  if (!input.membershipRole) {
    return decision({
      input,
      outcome: "deny",
      authorityLevel: "none",
      reasons: ["missing_membership_role"],
      limitations: ["A server-resolved active organization membership is required for clinical access."],
      requiredActions: ["Resolve organization membership before clinical access."],
    });
  }

  if (!hasClinicalMembershipRole(input.membershipRole)) {
    return decision({
      input,
      outcome: "deny",
      authorityLevel: "none",
      reasons: ["role_does_not_grant_clinical_authority"],
      limitations: [
        "The resolved organization role is not allowed to start clinical workflows.",
        "Operational roles never grant clinical authority without a validated clinical profile.",
      ],
      requiredActions: ["Assign an appropriate organization role and validate the clinical profile."],
    });
  }

  if (isAlwaysBlockedCapability(input.requestedCapability)) {
    reasons.push(
      input.requestedCapability === "definitive_diagnosis"
        ? "definitive_diagnosis_blocked"
        : "autonomous_prescription_blocked",
    );
    limitations.push("QuickVet Pro cannot issue definitive diagnoses or autonomous prescriptions.");
    requiredActions.push("Reframe the request as evidence support, triage, or veterinarian-supervised reasoning.");

    return decision({
      input,
      outcome: "deny",
      authorityLevel: getClinicalAuthorityLevel(input.clinicalProfile),
      reasons,
      limitations,
      requiredActions,
    });
  }

  const authorityLevel = getClinicalAuthorityLevel(input.clinicalProfile);

  if (authorityLevel === "none") {
    return decision({
      input,
      outcome: getProfileValidationOutcome(input.clinicalProfile),
      authorityLevel,
      reasons: getProfileValidationReasons(input.clinicalProfile),
      limitations: ["Clinical support is blocked until professional profile validation is complete."],
      requiredActions: ["Complete CRMV, student, or organization-link validation."],
    });
  }

  if (isMedicationDosingCapability(input.requestedCapability) && authorityLevel !== "professional") {
    return decision({
      input,
      outcome: "downgrade",
      effectiveCapability: "medication_information",
      authorityLevel,
      reasons: ["medication_dosing_restricted", "capability_downgraded", getRoleBoundaryReason(authorityLevel)],
      limitations: [
        "Medication dosing is restricted to approved veterinarian profiles and cannot be provided autonomously.",
      ],
      requiredActions: ["Route medication dosing to a verified veterinarian and keep the response as safety context."],
    });
  }

  if (isPrescriptionCapability(input.requestedCapability)) {
    return decision({
      input,
      outcome: authorityLevel === "professional" ? "downgrade" : "deny",
      effectiveCapability: authorityLevel === "professional" ? "medication_contraindication_check" : undefined,
      authorityLevel,
      reasons:
        authorityLevel === "professional"
          ? ["prescription_restricted", "capability_downgraded"]
          : ["prescription_restricted"],
      limitations: ["Prescription support must remain non-autonomous and veterinarian-supervised."],
      requiredActions: ["Avoid prescription instructions and request veterinarian validation."],
    });
  }

  if (canAuthorityPerformCapability(authorityLevel, input.requestedCapability)) {
    return decision({
      input,
      outcome: "allow",
      effectiveCapability: input.requestedCapability,
      authorityLevel,
      reasons,
      limitations: getAuthorityLimitations(authorityLevel),
      requiredActions,
    });
  }

  return decision({
    input,
    outcome: "downgrade",
    effectiveCapability: getSafeDowngradeCapability(authorityLevel, input.requestedCapability),
    authorityLevel,
    reasons: [
      "capability_requires_professional_authority",
      "capability_downgraded",
      getRoleBoundaryReason(authorityLevel),
    ],
    limitations: [
      "Requested clinical capability exceeds the validated profile boundary.",
      ...getAuthorityLimitations(authorityLevel),
    ],
    requiredActions: ["Escalate advanced clinical reasoning to an approved veterinarian profile."],
  });
}

export function getClinicalAuthorityLevel(
  profile: ClinicalProfileAccessSnapshot | undefined,
): ClinicalAuthorityLevel {
  if (!profile?.type || !profile.validationStatus || !profile.accessMode) {
    return "none";
  }

  if (profile.validationStatus !== "approved") {
    return "none";
  }

  if (profile.accessMode === "blocked") {
    return "none";
  }

  if (profile.type === "veterinarian" && profile.accessMode === "professional") {
    return "professional";
  }

  if (profile.type === "student" && profile.accessMode === "educational") {
    return "educational";
  }

  if (profile.type === "attendant" && profile.accessMode === "operational_triage") {
    return "operational_triage";
  }

  return "none";
}

export function canAuthorityPerformCapability(
  authorityLevel: ClinicalAuthorityLevel,
  capability: ClinicalCapability,
): boolean {
  if (isAlwaysBlockedCapability(capability)) {
    return false;
  }

  if (authorityLevel === "professional") {
    return PROFESSIONAL_CAPABILITIES.includes(capability);
  }

  if (authorityLevel === "educational") {
    return EDUCATIONAL_CAPABILITIES.includes(capability);
  }

  if (authorityLevel === "operational_triage") {
    return OPERATIONAL_TRIAGE_CAPABILITIES.includes(capability);
  }

  return false;
}

export function hasClinicalMembershipRole(role: ClinicalAccessPolicyInput["membershipRole"]): boolean {
  return (
    role === "owner" ||
    role === "admin" ||
    role === "clinician" ||
    role === "attendant" ||
    role === "student"
  );
}

export function requiresProfessionalAuthority(capability: ClinicalCapability): boolean {
  return PROFESSIONAL_ONLY_CAPABILITIES.includes(capability);
}

export function isMedicationCapability(capability: ClinicalCapability): boolean {
  return MEDICATION_TOOL_CAPABILITIES.includes(capability);
}

export function isMedicationDosingCapability(capability: ClinicalCapability): boolean {
  return capability === "medication_dosing";
}

export function isPrescriptionCapability(capability: ClinicalCapability): boolean {
  return PRESCRIPTION_CAPABILITIES.includes(capability);
}

export function isAlwaysBlockedCapability(capability: ClinicalCapability): boolean {
  return capability === "autonomous_prescription" || capability === "definitive_diagnosis";
}

export function isBillingGateOpen(gate: BillingTrialGateResult): boolean {
  return gate.allowed;
}

function emergencyReferralDecision(input: ClinicalAccessPolicyInput): ClinicalAccessDecision {
  return decision({
    input,
    outcome: "emergency_referral",
    effectiveCapability: "emergency_referral",
    authorityLevel: getClinicalAuthorityLevel(input.clinicalProfile),
    reasons: ["emergency_requires_immediate_referral"],
    limitations: [
      "Immediate in-person veterinary referral overrides role, profile, trial, and billing gates.",
      "Do not provide definitive diagnosis, autonomous prescription, or remote invasive instructions.",
    ],
    requiredActions: ["Direct the case to immediate in-person veterinary care."],
    canRunClinicalAi: false,
    canUseMedicationTools: false,
  });
}

function getProfileValidationOutcome(
  profile: ClinicalProfileAccessSnapshot | undefined,
): "deny" | "needs_profile_validation" {
  if (!profile?.type || !profile.validationStatus || profile.validationStatus === "not_submitted") {
    return "needs_profile_validation";
  }

  return "deny";
}

function getProfileValidationReasons(
  profile: ClinicalProfileAccessSnapshot | undefined,
): readonly ClinicalAccessReasonCode[] {
  if (!profile?.type) {
    return ["missing_clinical_profile"];
  }

  if (profile.validationStatus !== "approved") {
    return ["profile_not_approved"];
  }

  return ["profile_access_mode_blocked"];
}

function getRoleBoundaryReason(authorityLevel: ClinicalAuthorityLevel): ClinicalAccessReasonCode {
  if (authorityLevel === "educational") {
    return "student_limited_to_educational_support";
  }

  if (authorityLevel === "operational_triage") {
    return "attendant_limited_to_operational_triage";
  }

  return "role_does_not_grant_clinical_authority";
}

function getSafeDowngradeCapability(
  authorityLevel: ClinicalAuthorityLevel,
  requestedCapability: ClinicalCapability,
): ClinicalCapability | undefined {
  if (authorityLevel === "educational") {
    if (requestedCapability === "exam_interpretation") {
      return "exam_summary";
    }

    if (requestedCapability === "image_assessment") {
      return "image_description";
    }

    if (isMedicationCapability(requestedCapability)) {
      return "medication_information";
    }

    return "general_education";
  }

  if (authorityLevel === "operational_triage") {
    return "triage";
  }

  return undefined;
}

function getAuthorityLimitations(authorityLevel: ClinicalAuthorityLevel): readonly string[] {
  if (authorityLevel === "professional") {
    return [
      "Professional support remains decision support only and cannot produce definitive diagnosis or autonomous prescription.",
    ];
  }

  if (authorityLevel === "educational") {
    return [
      "Student access is educational and must avoid independent clinical conduct, dosing, or prescription instructions.",
    ];
  }

  if (authorityLevel === "operational_triage") {
    return [
      "Attendant access is limited to intake, operational triage, and referral to a veterinarian.",
    ];
  }

  return ["No clinical authority is available."];
}

function decision(args: {
  readonly input: ClinicalAccessPolicyInput;
  readonly outcome: ClinicalAccessDecision["outcome"];
  readonly authorityLevel: ClinicalAuthorityLevel;
  readonly reasons: readonly ClinicalAccessReasonCode[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly effectiveCapability?: ClinicalCapability;
  readonly canRunClinicalAi?: boolean;
  readonly canUseMedicationTools?: boolean;
}): ClinicalAccessDecision {
  const allowed = args.outcome === "allow" || args.outcome === "downgrade";
  const effectiveCapability = args.effectiveCapability;
  const canRunClinicalAi =
    args.canRunClinicalAi ??
    (allowed && effectiveCapability !== undefined && effectiveCapability !== "emergency_referral");
  const canUseMedicationTools =
    args.canUseMedicationTools ??
    (canRunClinicalAi &&
      effectiveCapability !== undefined &&
      isMedicationCapability(effectiveCapability) &&
      args.authorityLevel === "professional");

  return {
    allowed,
    outcome: args.outcome,
    requestedCapability: args.input.requestedCapability,
    effectiveCapability,
    authorityLevel: args.authorityLevel,
    reasonCodes: uniqueReasonCodes(args.reasons),
    limitations: uniqueStrings(args.limitations),
    requiredActions: uniqueStrings(args.requiredActions),
    requiresImmediateReferral: args.outcome === "emergency_referral",
    canRunClinicalAi,
    canUseMedicationTools,
  };
}

function uniqueReasonCodes(
  values: readonly ClinicalAccessReasonCode[],
): readonly ClinicalAccessReasonCode[] {
  return Array.from(new Set(values));
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
