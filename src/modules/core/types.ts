export type Brand<T, Name extends string> = T & { readonly __brand: Name };

export type ISODateTimeString = Brand<string, "ISODateTimeString">;
export type OrganizationId = Brand<string, "OrganizationId">;
export type UserId = Brand<string, "UserId">;

export type ConsentScope =
  | "terms_of_use"
  | "privacy_policy"
  | "clinical_disclaimer"
  | "sensitive_data_processing"
  | "whatsapp_messaging";

export type ConsentStatus = "missing" | "accepted" | "revoked";

export type UserProfileKind = "veterinarian" | "student" | "attendant";

export type VerificationStatus =
  | "not_submitted"
  | "pending"
  | "verified"
  | "rejected"
  | "expired";

export type OrganizationKind =
  | "veterinary_clinic"
  | "veterinary_hospital"
  | "pet_shop"
  | "independent_professional"
  | "education_institution"
  | "other";

export type OrganizationStatus =
  | "draft"
  | "pending_verification"
  | "active"
  | "suspended"
  | "closed";

export type OrganizationRole = "owner" | "admin" | "member" | "billing";

export type ClinicalAccessLevel =
  | "none"
  | "operational_triage"
  | "educational"
  | "professional";

export type SubscriptionStatus =
  | "none"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "blocked";

export type MediaKind = "text" | "audio" | "image" | "pdf" | "document" | "exam" | "report";

export type MessageDirection = "inbound" | "outbound";

export type ClinicalIntent =
  | "triage"
  | "diagnosis_support"
  | "medication_information"
  | "exam_review"
  | "image_review"
  | "rag_evidence"
  | "commercial_onboarding"
  | "billing"
  | "operational_support"
  | "system_notice";

export interface ProfessionalProfile {
  readonly kind: UserProfileKind;
  readonly verificationStatus: VerificationStatus;
  readonly crmv?: {
    readonly number: string;
    readonly state: string;
  };
  readonly studentRegistration?: {
    readonly registrationId: string;
    readonly institutionName?: string;
  };
  readonly organizationLink?: {
    readonly organizationId: OrganizationId;
    readonly role: OrganizationRole;
    readonly verified: boolean;
  };
}

export interface OrganizationSummary {
  readonly id: OrganizationId;
  readonly kind: OrganizationKind;
  readonly status: OrganizationStatus;
  readonly subscriptionStatus: SubscriptionStatus;
}

export interface ActorContext {
  readonly userId: UserId;
  readonly profile: ProfessionalProfile;
  readonly organization?: OrganizationSummary;
}

export interface PolicyDecision {
  readonly allowed: boolean;
  readonly reasons: readonly string[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
}

export interface ConsentRecord {
  readonly scope: ConsentScope;
  readonly status: ConsentStatus;
  readonly acceptedAt?: ISODateTimeString;
  readonly revokedAt?: ISODateTimeString;
  readonly version?: string;
}

export function isVerifiedProfessional(profile: ProfessionalProfile): boolean {
  return profile.verificationStatus === "verified";
}

export function hasVerifiedOrganizationLink(profile: ProfessionalProfile): boolean {
  return profile.organizationLink?.verified === true;
}

export function hasActiveOrganization(organization?: OrganizationSummary): boolean {
  return organization?.status === "active";
}

export function getBaseClinicalAccessLevel(profile: ProfessionalProfile): ClinicalAccessLevel {
  if (profile.verificationStatus !== "verified") {
    return profile.kind === "attendant" ? "operational_triage" : "educational";
  }

  if (profile.kind === "veterinarian") {
    return "professional";
  }

  if (profile.kind === "student") {
    return "educational";
  }

  return "operational_triage";
}
