import type {
  AttendantProfileValidationInput,
  BrazilianState,
  ClinicalAccessMode,
  ClinicalProfile,
  ClinicalProfileType,
  CrmvCredential,
  ProfileValidationField,
  ProfileValidationInput,
  ProfileValidationResult,
  ProfileValidationStatus,
  StudentCredential,
  StudentProfileValidationInput,
  VeterinarianProfileValidationInput,
} from "./types.js";
import type { ISODateTimeString, UserId } from "../core/types.js";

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

  return buildResult(missingFields, reasons, "attendant", warnings);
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
    missingFields,
    reasons,
    warnings,
    requiresHumanReview: canSubmit,
  };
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
