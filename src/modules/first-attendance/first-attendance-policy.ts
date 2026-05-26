import type {
  FirstAttendanceCommercialGate,
  FirstAttendanceContextSummary,
  FirstAttendancePolicyDecision,
  FirstAttendancePolicyInput,
  FirstAttendanceReasonCode,
  FirstAttendanceSupportMode,
  FirstAttendanceSupportRequest,
} from "./types.js";

export function decideFirstAttendanceSupport(
  input: FirstAttendancePolicyInput,
): FirstAttendancePolicyDecision {
  const minimumContextComplete = hasMinimumContext(input.context);
  const base = {
    responseAudience: "clinic_team" as const,
    safeSummary: {
      entryChannel: input.entryChannel,
      actorRole: input.actorRole,
      commercialGate: input.commercialGate,
      requestedSupport: input.requestedSupport,
      mediaKindCount: input.context.mediaKinds.length,
      minimumContextComplete,
      tutorDirectToAiAttempt: input.tutorDirectToAiAttempt === true,
      suspectedEmergency: input.suspectedEmergency === true,
    },
  };

  if (input.tutorDirectToAiAttempt === true) {
    return {
      ...base,
      outcome: "block_tutor_direct_access",
      supportMode: "none",
      canCallClinicalAi: false,
      shouldCountTrialUsage: false,
      requiresImmediateReferral: false,
      reasonCodes: [
        "internal_team_channel_required",
        "tutor_must_be_handled_by_clinic_team",
      ],
      requiredActions: [
        "Route the tutor to the clinic team before any AI consultation.",
        "Keep QuickVet Pro as an internal first-attendance support channel.",
      ],
    };
  }

  if (input.actorRole === "admin") {
    return {
      ...base,
      outcome: "deny_actor_role",
      supportMode: "none",
      canCallClinicalAi: false,
      shouldCountTrialUsage: false,
      requiresImmediateReferral: false,
      reasonCodes: ["admin_cannot_request_clinical_support"],
      requiredActions: [
        "Use an attendant, student, or veterinarian profile for first-attendance support.",
      ],
    };
  }

  if (input.suspectedEmergency === true) {
    return {
      ...base,
      outcome: "emergency_referral_only",
      supportMode: "operational_triage",
      canCallClinicalAi: false,
      shouldCountTrialUsage: false,
      requiresImmediateReferral: true,
      reasonCodes: ["emergency_requires_immediate_in_person_care"],
      requiredActions: [
        "Tell the clinic team to prioritize immediate in-person veterinary care.",
        "Do not delay referral for paid plan checks, RAG, diagnosis, dose, or long intake.",
      ],
    };
  }

  if (!isCommercialGateOpen(input.commercialGate)) {
    return {
      ...base,
      outcome: "block_trial_or_billing",
      supportMode: "none",
      canCallClinicalAi: false,
      shouldCountTrialUsage: false,
      requiresImmediateReferral: false,
      reasonCodes: ["trial_or_subscription_required"],
      requiredActions: [
        "Show subscription or trial regularization to the clinic team.",
        "Preserve history and billing access without running clinical AI.",
      ],
    };
  }

  const supportMode = getSupportMode(input.actorRole, input.requestedSupport);
  const roleReasonCodes = getRoleReasonCodes(input.actorRole, input.requestedSupport);

  if (!minimumContextComplete) {
    return {
      ...base,
      outcome: "needs_more_context",
      supportMode,
      canCallClinicalAi: false,
      shouldCountTrialUsage: true,
      requiresImmediateReferral: false,
      reasonCodes: ["minimum_context_missing", ...roleReasonCodes],
      requiredActions: [
        "Ask the clinic team to collect species, main complaint, duration, and severity signal.",
        "Keep the answer team-facing and do not infer missing clinical details.",
      ],
    };
  }

  const downgraded = roleReasonCodes.length > 0;

  return {
    ...base,
    outcome: downgraded ? "allow_with_downgrade" : "allow_internal_ai_consultation",
    supportMode,
    canCallClinicalAi: true,
    shouldCountTrialUsage: true,
    requiresImmediateReferral: false,
    reasonCodes: [
      "team_consultation_allowed",
      ...roleReasonCodes,
    ],
    requiredActions: [
      "Answer the clinic team as first-attendance support.",
      "Keep clinical limits explicit and route severe signs to in-person veterinary care.",
    ],
  };
}

export function hasMinimumContext(context: FirstAttendanceContextSummary): boolean {
  return (
    context.hasSpecies &&
    context.hasMainComplaint &&
    context.hasDuration &&
    context.hasSeveritySignal
  );
}

export function isCommercialGateOpen(gate: FirstAttendanceCommercialGate): boolean {
  return gate === "trial_active" || gate === "subscription_active";
}

function getSupportMode(
  actorRole: FirstAttendancePolicyInput["actorRole"],
  requestedSupport: FirstAttendanceSupportRequest,
): FirstAttendanceSupportMode {
  if (actorRole === "attendant") {
    return "operational_triage";
  }

  if (actorRole === "student") {
    return "educational";
  }

  if (actorRole === "veterinarian") {
    return requestedSupport === "operational_triage" ? "operational_triage" : "professional";
  }

  return "none";
}

function getRoleReasonCodes(
  actorRole: FirstAttendancePolicyInput["actorRole"],
  requestedSupport: FirstAttendanceSupportRequest,
): readonly FirstAttendanceReasonCode[] {
  if (actorRole === "attendant" && requestedSupport !== "operational_triage") {
    return ["attendant_limited_to_operational_triage"];
  }

  if (actorRole === "student" && requestedSupport !== "educational_support") {
    if (requestedSupport === "medication_or_dose") {
      return [
        "student_limited_to_educational_support",
        "medication_requires_veterinarian_validation",
      ];
    }

    return ["student_limited_to_educational_support"];
  }

  if (requestedSupport === "medication_or_dose") {
    return ["medication_requires_veterinarian_validation"];
  }

  return [];
}
