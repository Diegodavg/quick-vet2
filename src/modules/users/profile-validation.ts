import type {
  AttendantProfileValidationInput,
  BrazilianState,
  ClinicalAccessMode,
  ClinicalProfile,
  ClinicalProfileCapability,
  ClinicalProfileType,
  ConsentSubmissionInput,
  ConsentValidationResult,
  CrmvCredential,
  ProfileValidationField,
  ProfileValidationInput,
  ProfileReadinessInput,
  ProfileReadinessResult,
  ProfileValidationResult,
  ProfileValidationOutcome,
  ProfileValidationStatus,
  StudentCredential,
  StudentProfileValidationInput,
  VeterinarianProfileValidationInput,
} from "./types.js";
import type { ConsentScope, ISODateTimeString, OrganizationId, UserId } from "../core/types.js";

export const BRAZILIAN_STATES = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const satisfies readonly BrazilianState[];

export const REQUIRED_ONBOARDING_CONSENT_SCOPES = [
  "terms_of_use",
  "privacy_policy",
  "clinical_disclaimer",
  "sensitive_data_processing",
  "whatsapp_messaging",
] as const satisfies readonly ConsentScope[];

export const VETERINARIAN_APPROVED_CAPABILITIES = [
  "clinical_triage",
  "educational_support",
  "operational_referral",
  "clinical_reasoning",
  "diagnostic_differentials",
  "medication_information",
  "medication_dosing_review",
] as const satisfies readonly ClinicalProfileCapability[];

export const STUDENT_CAPABILITIES = [
  "clinical_triage",
  "educational_support",
  "medication_information",
] as const satisfies readonly ClinicalProfileCapability[];

export const ATTENDANT_CAPABILITIES = [
  "clinical_triage",
  "operational_referral",
] as const satisfies readonly ClinicalProfileCapability[];

export function validateProfileSubmission(input: ProfileValidationInput): ProfileValidationResult {
  if (input.type === "veterinarian") {
    return validateVeterinarianProfileSubmission(input);
  }

  if (input.type === "student") {
    return validateStudentProfileSubmission(input);
  }

  return validateAttendantProfileSubmission(input);
}

export function validateVeterinarianProfileSubmission(
  input: VeterinarianProfileValidationInput,
): ProfileValidationResult {
  const missingFields: ProfileValidationField[] = [];
  const reasons: string[] = [];
  const warnings = ["CRMV approval requires external registry verification or manual review."];

  const crmvNumber = normalizeCrmvNumber(input.crmvNumber);
  const crmvState = normalizeBrazilianState(input.crmvState);

  if (!crmvNumber) {
    missingFields.push("crmvNumber");
  } else if (!isPlausibleCrmvNumber(crmvNumber)) {
    reasons.push("CRMV number format is not plausible.");
  }

  if (!crmvState) {
    missingFields.push("crmvState");
  }

  return buildResult(missingFields, reasons, "veterinarian", warnings);
}

export function validateStudentProfileSubmission(input: StudentProfileValidationInput): ProfileValidationResult {
  const missingFields: ProfileValidationField[] = [];
  const reasons: string[] = [];
  const warnings = ["Student access must remain educational and require professional validation for clinical conduct."];
  const registrationId = normalizeFreeTextIdentifier(input.registrationId);
  const institutionName = normalizeFreeTextIdentifier(input.institutionName);

  if (!registrationId && !input.proofFileId) {
    missingFields.push("registrationId", "proofFileId");
  } else if (registrationId && !isPlausibleFreeTextIdentifier(registrationId)) {
    reasons.push("Student registration identifier is too short or too long.");
  }

  if (!institutionName) {
    missingFields.push("institutionName");
  }

  return buildResult(missingFields, reasons, "student", warnings);
}

export function validateAttendantProfileSubmission(input: AttendantProfileValidationInput): ProfileValidationResult {
  const missingFields: ProfileValidationField[] = [];
  const reasons: string[] = [];
  const warnings = ["Attendant access is limited to triage, operational guidance, and referral."];

  if (!input.organizationId) {
    missingFields.push("organizationId");
  }

  if (input.declaredRole && input.declaredRole !== "attendant") {
    reasons.push("Attendant profile must be linked with an attendant organization role.");
  }

  if (input.organizationStatus && input.organizationStatus !== "active") {
    reasons.push("Attendant organization must be active before clinical triage access is granted.");
  }

  if (input.membershipStatus && input.membershipStatus !== "active") {
    reasons.push("Attendant membership must be active before clinical triage access is granted.");
  }

  return buildResult(missingFields, reasons, "attendant", warnings);
}

export function validateProfileReadiness(input: ProfileReadinessInput): ProfileReadinessResult {
  const profile = validateProfileSubmission(input.profile);
  const consent = validateRequiredConsents(input.consent);
  const missingFields: ProfileValidationField[] = [...profile.missingFields];
  const reasons = [...profile.reasons];

  if (!consent.accepted) {
    missingFields.push("consent");
    reasons.push("Required onboarding consent is missing or revoked.");
  }

  const canSubmit = profile.canSubmit && consent.accepted;
  const nextStatus: ProfileValidationStatus = canSubmit ? profile.nextStatus : "not_submitted";
  const accessMode = getAccessModeForValidation(input.profile.type, nextStatus);

  return {
    ...profile,
    canSubmit,
    nextStatus,
    accessMode,
    outcome: getValidationOutcome(canSubmit, reasons, true),
    capabilities: getCapabilitiesForValidation(input.profile.type, nextStatus),
    missingFields,
    reasons,
    warnings: [...profile.warnings, ...consent.warnings],
    requiresHumanReview: canSubmit,
    consent,
  };
}

export function validateRequiredConsents(input: ConsentSubmissionInput): ConsentValidationResult {
  const requiredScopes = input.requiredScopes ?? REQUIRED_ONBOARDING_CONSENT_SCOPES;
  const missingScopes: ConsentScope[] = [];
  const revokedScopes: ConsentScope[] = [];

  for (const scope of requiredScopes) {
    const record = input.records.find((candidate) => candidate.scope === scope);

    if (!record) {
      missingScopes.push(scope);
      continue;
    }

    if (record.status === "revoked") {
      revokedScopes.push(scope);
      continue;
    }

    if (record.status !== "accepted" || !record.acceptedAt) {
      missingScopes.push(scope);
    }
  }

  return {
    accepted: missingScopes.length === 0 && revokedScopes.length === 0,
    missingScopes,
    revokedScopes,
    warnings: [
      "Consent gates onboarding only; clinical safety rules and profile limits still apply after consent.",
    ],
  };
}

export function hasAcceptedRequiredConsents(input: ConsentSubmissionInput): boolean {
  return validateRequiredConsents(input).accepted;
}

export function getAccessModeForValidation(
  type: ClinicalProfileType,
  status: ProfileValidationStatus,
): ClinicalAccessMode {
  if (status === "approved") {
    if (type === "veterinarian") {
      return "professional";
    }

    if (type === "student") {
      return "educational";
    }

    return "operational_triage";
  }

  if (status === "pending") {
    return type === "attendant" ? "operational_triage" : "educational";
  }

  return "blocked";
}

export function getCapabilitiesForValidation(
  type: ClinicalProfileType,
  status: ProfileValidationStatus,
): readonly ClinicalProfileCapability[] {
  if (status === "rejected" || status === "expired" || status === "not_submitted") {
    return [];
  }

  if (type === "veterinarian") {
    return status === "approved" ? VETERINARIAN_APPROVED_CAPABILITIES : STUDENT_CAPABILITIES;
  }

  if (type === "student") {
    return STUDENT_CAPABILITIES;
  }

  return ATTENDANT_CAPABILITIES;
}

export function isApprovedVeterinarianProfile(profile: ClinicalProfile): boolean {
  return (
    profile.type === "veterinarian" &&
    profile.validationStatus === "approved" &&
    profile.accessMode === "professional" &&
    Boolean(profile.crmv?.number && profile.crmv.state)
  );
}

export function isEducationalStudentProfile(profile: ClinicalProfile): boolean {
  return (
    profile.type === "student" &&
    (profile.validationStatus === "pending" || profile.validationStatus === "approved") &&
    profile.accessMode === "educational"
  );
}

export function isAttendantLinkedToOrganization(
  profile: ClinicalProfile,
  organizationId?: OrganizationId,
): boolean {
  if (profile.type !== "attendant" || !profile.attendantLink?.organizationId) {
    return false;
  }

  if (organizationId && profile.attendantLink.organizationId !== organizationId) {
    return false;
  }

  return profile.validationStatus === "approved" && profile.accessMode === "operational_triage";
}

export function hasValidatedClinicalProfile(profile: ClinicalProfile): boolean {
  if (isApprovedVeterinarianProfile(profile)) {
    return true;
  }

  if (profile.type === "student") {
    return isEducationalStudentProfile(profile) && Boolean(profile.student?.registrationId || profile.student?.proofFileId);
  }

  return isAttendantLinkedToOrganization(profile);
}

export function normalizeCrmvNumber(value?: string): string {
  return value?.replace(/\D/g, "").trim() ?? "";
}

export function normalizeBrazilianState(value?: string): BrazilianState | undefined {
  const normalized = value?.trim().toUpperCase();

  if (!normalized) {
    return undefined;
  }

  return isBrazilianState(normalized) ? normalized : undefined;
}

export function isBrazilianState(value: string): value is BrazilianState {
  return (BRAZILIAN_STATES as readonly string[]).includes(value.toUpperCase());
}

export function isPlausibleCrmvNumber(value: string): boolean {
  return /^\d{3,8}$/.test(value);
}

export function isPlausibleFreeTextIdentifier(value: string): boolean {
  return value.length >= 3 && value.length <= 64;
}

export function buildPendingClinicalProfile(
  userId: UserId,
  input: ProfileValidationInput,
  submittedAt: ISODateTimeString,
): ClinicalProfile {
  const validation = validateProfileSubmission(input);

  return {
    userId,
    type: input.type,
    validationStatus: validation.nextStatus,
    accessMode: validation.accessMode,
    crmv: input.type === "veterinarian" ? buildCrmvCredential(input) : undefined,
    student: input.type === "student" ? buildStudentCredential(input) : undefined,
    attendantLink:
      input.type === "attendant" && input.organizationId
        ? {
            organizationId: input.organizationId,
            declaredRole: input.declaredRole,
            proofFileId: input.proofFileId,
          }
        : undefined,
    submittedAt: validation.canSubmit ? submittedAt : undefined,
  };
}

export function shouldResetValidationOnProfileChange(
  current: ClinicalProfile,
  nextInput: ProfileValidationInput,
): boolean {
  if (current.type !== nextInput.type) {
    return true;
  }

  if (nextInput.type === "veterinarian") {
    return (
      current.crmv?.number !== normalizeCrmvNumber(nextInput.crmvNumber) ||
      current.crmv?.state !== normalizeBrazilianState(nextInput.crmvState)
    );
  }

  if (nextInput.type === "student") {
    return (
      current.student?.registrationId !== normalizeFreeTextIdentifier(nextInput.registrationId) ||
      current.student?.institutionName !== normalizeFreeTextIdentifier(nextInput.institutionName) ||
      current.student?.proofFileId !== nextInput.proofFileId
    );
  }

  return (
    current.attendantLink?.organizationId !== nextInput.organizationId ||
    current.attendantLink?.declaredRole !== nextInput.declaredRole ||
    current.attendantLink?.proofFileId !== nextInput.proofFileId
  );
}

function buildResult(
  missingFields: readonly ProfileValidationField[],
  reasons: readonly string[],
  type: ClinicalProfileType,
  warnings: readonly string[],
): ProfileValidationResult {
  const canSubmit = missingFields.length === 0 && reasons.length === 0;
  const nextStatus: ProfileValidationStatus = canSubmit ? "pending" : "not_submitted";

  return {
    canSubmit,
    nextStatus,
    accessMode: getAccessModeForValidation(type, nextStatus),
    outcome: getValidationOutcome(canSubmit, reasons, true),
    capabilities: getCapabilitiesForValidation(type, nextStatus),
    missingFields,
    reasons,
    warnings,
    requiresHumanReview: canSubmit,
  };
}

function getValidationOutcome(
  canSubmit: boolean,
  reasons: readonly string[],
  requiresHumanReview: boolean,
): ProfileValidationOutcome {
  if (canSubmit && requiresHumanReview) {
    return "requires_human_review";
  }

  if (canSubmit) {
    return "submittable";
  }

  return reasons.length > 0 ? "blocked" : "needs_more_information";
}

function buildCrmvCredential(input: VeterinarianProfileValidationInput): CrmvCredential | undefined {
  const number = normalizeCrmvNumber(input.crmvNumber);
  const state = normalizeBrazilianState(input.crmvState);

  if (!number || !state) {
    return undefined;
  }

  return { number, state };
}

function buildStudentCredential(input: StudentProfileValidationInput): StudentCredential {
  return {
    registrationId: normalizeFreeTextIdentifier(input.registrationId) || undefined,
    institutionName: normalizeFreeTextIdentifier(input.institutionName) || undefined,
    proofFileId: input.proofFileId,
  };
}

function normalizeFreeTextIdentifier(value?: string): string {
  return value?.trim().replace(/\s+/g, " ") ?? "";
}
