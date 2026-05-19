import type { Brand, ISODateTimeString, OrganizationId, UserId } from "../core/types.js";
import type { MembershipRole } from "../organizations/types.js";

export type FileId = Brand<string, "FileId">;

export type ClinicalProfileType = "veterinarian" | "student" | "attendant";

export type ProfileValidationStatus = "not_submitted" | "pending" | "approved" | "rejected" | "expired";

export type ClinicalAccessMode = "blocked" | "educational" | "operational_triage" | "professional";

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
  | "organizationId";

export interface ProfileValidationResult {
  readonly canSubmit: boolean;
  readonly nextStatus: ProfileValidationStatus;
  readonly accessMode: ClinicalAccessMode;
  readonly missingFields: readonly ProfileValidationField[];
  readonly reasons: readonly string[];
  readonly warnings: readonly string[];
  readonly requiresHumanReview: boolean;
}
