import type { Brand, ConsentRecord, ConsentScope, ISODateTimeString, OrganizationId, UserId } from "../core/types.js";
import type { MembershipRole, MembershipStatus, OrganizationStatus } from "../organizations/types.js";

export type FileId = Brand<string, "FileId">;

export type ClinicalProfileType = "veterinarian" | "student" | "attendant";

export type ProfileValidationStatus = "not_submitted" | "pending" | "approved" | "rejected" | "expired";

export type ClinicalAccessMode = "blocked" | "educational" | "operational_triage" | "professional";

export type ProfileValidationOutcome =
  | "submittable"
  | "needs_more_information"
  | "requires_human_review"
  | "blocked";

export type ClinicalProfileCapability =
  | "clinical_triage"
  | "educational_support"
  | "operational_referral"
  | "clinical_reasoning"
  | "diagnostic_differentials"
  | "medication_information"
  | "medication_dosing_review";

export type BrazilianState =
  | "AC"
  | "AL"
  | "AP"
  | "AM"
  | "BA"
  | "CE"
  | "DF"
  | "ES"
  | "GO"
  | "MA"
  | "MT"
  | "MS"
  | "MG"
  | "PA"
  | "PB"
  | "PR"
  | "PE"
  | "PI"
  | "RJ"
  | "RN"
  | "RS"
  | "RO"
  | "RR"
  | "SC"
  | "SP"
  | "SE"
  | "TO";

export interface CrmvCredential {
  readonly number: string;
  readonly state: BrazilianState;
}

export interface StudentCredential {
  readonly registrationId?: string;
  readonly institutionName?: string;
  readonly proofFileId?: FileId;
}

export interface AttendantOrganizationLink {
  readonly organizationId: OrganizationId;
  readonly declaredRole?: MembershipRole;
  readonly proofFileId?: FileId;
}

export interface UserProfile {
  readonly userId: UserId;
  readonly displayName?: string;
  readonly email?: string;
  readonly phoneNumber?: string;
  readonly timezone?: string;
  readonly locale?: string;
}

export interface ClinicalProfile {
  readonly userId: UserId;
  readonly type: ClinicalProfileType;
  readonly validationStatus: ProfileValidationStatus;
  readonly accessMode: ClinicalAccessMode;
  readonly crmv?: CrmvCredential;
  readonly student?: StudentCredential;
  readonly attendantLink?: AttendantOrganizationLink;
  readonly submittedAt?: ISODateTimeString;
  readonly reviewedAt?: ISODateTimeString;
  readonly rejectionReason?: string;
}

export interface VeterinarianProfileValidationInput {
  readonly type: "veterinarian";
  readonly crmvNumber?: string;
  readonly crmvState?: string;
}

export interface StudentProfileValidationInput {
  readonly type: "student";
  readonly registrationId?: string;
  readonly institutionName?: string;
  readonly proofFileId?: FileId;
}

export interface AttendantProfileValidationInput {
  readonly type: "attendant";
  readonly organizationId?: OrganizationId;
  readonly declaredRole?: MembershipRole;
  readonly organizationStatus?: OrganizationStatus;
  readonly membershipStatus?: MembershipStatus;
  readonly proofFileId?: FileId;
}

export type ProfileValidationInput =
  | VeterinarianProfileValidationInput
  | StudentProfileValidationInput
  | AttendantProfileValidationInput;

export type ProfileValidationField =
  | "crmvNumber"
  | "crmvState"
  | "registrationId"
  | "institutionName"
  | "proofFileId"
  | "organizationId"
  | "declaredRole"
  | "consent";

export interface ProfileValidationResult {
  readonly canSubmit: boolean;
  readonly nextStatus: ProfileValidationStatus;
  readonly accessMode: ClinicalAccessMode;
  readonly outcome: ProfileValidationOutcome;
  readonly capabilities: readonly ClinicalProfileCapability[];
  readonly missingFields: readonly ProfileValidationField[];
  readonly reasons: readonly string[];
  readonly warnings: readonly string[];
  readonly requiresHumanReview: boolean;
}

export interface ConsentSubmissionInput {
  readonly records: readonly ConsentRecord[];
  readonly requiredScopes?: readonly ConsentScope[];
}

export interface ConsentValidationResult {
  readonly accepted: boolean;
  readonly missingScopes: readonly ConsentScope[];
  readonly revokedScopes: readonly ConsentScope[];
  readonly warnings: readonly string[];
}

export interface ProfileReadinessInput {
  readonly profile: ProfileValidationInput;
  readonly consent: ConsentSubmissionInput;
}

export interface ProfileReadinessResult extends ProfileValidationResult {
  readonly consent: ConsentValidationResult;
}
