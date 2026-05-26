import type { ClinicalAccessPolicyInput } from "../clinical-access/index.js";
import type { ISODateTimeString, OrganizationId, UserId } from "../core/types.js";
import type {
  MembershipRole,
  MembershipStatus,
  OrganizationStatus,
} from "../organizations/index.js";
import type {
  ClinicalAccessMode,
  ClinicalProfileType,
  ProfileValidationStatus,
} from "../users/index.js";

export const WHATSAPP_CONTACT_RESOLUTION_VERSION =
  "whatsapp_contact_resolution_v1";

export type WhatsAppContactKind =
  | "professional_user"
  | "clinic_team_member"
  | "organization_billing"
  | "tutor"
  | "unknown";

export type WhatsAppContactResolutionStatus =
  | "resolved_authorized_contact"
  | "resolved_billing_only_contact"
  | "resolved_profile_pending"
  | "blocked_contact_missing"
  | "blocked_contact_not_found"
  | "blocked_ambiguous_contact"
  | "blocked_tutor_direct"
  | "blocked_organization_inactive"
  | "blocked_membership_inactive"
  | "blocked_unsupported_contact_kind";

export interface WhatsAppContactCandidate {
  readonly contactId: string;
  readonly phoneNumber?: string;
  readonly organizationId: OrganizationId;
  readonly userId: UserId;
  readonly contactKind: WhatsAppContactKind;
  readonly organizationStatus: OrganizationStatus;
  readonly membershipRole: MembershipRole;
  readonly membershipStatus: MembershipStatus;
  readonly clinicalProfile?: {
    readonly type: ClinicalProfileType;
    readonly validationStatus: ProfileValidationStatus;
    readonly accessMode: ClinicalAccessMode;
  };
  readonly updatedAt?: ISODateTimeString;
}

export interface WhatsAppContactResolutionInput {
  readonly contactPhone?: string;
  readonly candidates: readonly WhatsAppContactCandidate[];
}

export interface WhatsAppContactResolutionDecision {
  readonly version: typeof WHATSAPP_CONTACT_RESOLUTION_VERSION;
  readonly status: WhatsAppContactResolutionStatus;
  readonly resolved: boolean;
  readonly authorizedForWhatsApp: boolean;
  readonly organizationId?: OrganizationId;
  readonly userId?: UserId;
  readonly membershipRole?: MembershipRole;
  readonly clinicalProfile?: {
    readonly type: ClinicalProfileType;
    readonly validationStatus: ProfileValidationStatus;
    readonly accessMode: ClinicalAccessMode;
  };
  readonly clinicalAccessContext?: Pick<
    ClinicalAccessPolicyInput,
    "membershipRole" | "clinicalProfile"
  >;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_CONTACT_RESOLUTION_VERSION;
    readonly status: WhatsAppContactResolutionStatus;
    readonly contactPresent: boolean;
    readonly candidateCount: number;
    readonly matchedCandidateCount: number;
    readonly organizationResolved: boolean;
    readonly userResolved: boolean;
    readonly membershipRole?: MembershipRole;
    readonly clinicalProfileType?: ClinicalProfileType;
    readonly profileValidationStatus?: ProfileValidationStatus;
    readonly accessMode?: ClinicalAccessMode;
    readonly rawContactLogged: false;
    readonly rawCandidateLogged: false;
  };
}

export function resolveWhatsAppContact(
  input: WhatsAppContactResolutionInput,
): WhatsAppContactResolutionDecision {
  const normalizedContact = normalizePhone(input.contactPhone);

  if (!normalizedContact) {
    return buildDecision({
      input,
      status: "blocked_contact_missing",
      resolved: false,
      authorizedForWhatsApp: false,
      matchedCandidates: [],
      requiredActions: ["Resolve a WhatsApp sender before tenant, billing or clinical access."],
      limitations: ["Provider events without a sender cannot start clinical processing."],
    });
  }

  const matchedCandidates = input.candidates.filter(
    (candidate) => normalizePhone(candidate.phoneNumber) === normalizedContact,
  );

  if (matchedCandidates.length === 0) {
    return buildDecision({
      input,
      status: "blocked_contact_not_found",
      resolved: false,
      authorizedForWhatsApp: false,
      matchedCandidates,
      requiredActions: [
        "Map the WhatsApp contact to an active organization user before clinical processing.",
      ],
      limitations: [
        "Unknown contacts must not receive clinical AI, RAG, file analysis or medication support.",
      ],
    });
  }

  if (hasAmbiguousTenantOrUserMatch(matchedCandidates)) {
    return buildDecision({
      input,
      status: "blocked_ambiguous_contact",
      resolved: false,
      authorizedForWhatsApp: false,
      matchedCandidates,
      requiredActions: [
        "Resolve duplicate WhatsApp contact mappings manually before clinical processing.",
      ],
      limitations: [
        "Ambiguous contacts fail closed to prevent cross-tenant disclosure.",
      ],
    });
  }

  const candidate = matchedCandidates[0];

  if (candidate.contactKind === "tutor") {
    return buildDecision({
      input,
      status: "blocked_tutor_direct",
      resolved: true,
      authorizedForWhatsApp: false,
      matchedCandidates,
      candidate,
      requiredActions: [
        "Route tutor-facing communication through the clinic team; do not expose the AI assistant as direct tutor care.",
      ],
      limitations: [
        "QuickVet Pro WhatsApp is for veterinarians and authorized clinic team, not direct tutor self-service.",
      ],
    });
  }

  if (candidate.organizationStatus !== "active") {
    return buildDecision({
      input,
      status: "blocked_organization_inactive",
      resolved: true,
      authorizedForWhatsApp: false,
      matchedCandidates,
      candidate,
      requiredActions: ["Activate or review the organization before clinical processing."],
      limitations: ["Inactive organizations cannot start WhatsApp clinical workflows."],
    });
  }

  if (candidate.membershipStatus !== "active") {
    return buildDecision({
      input,
      status: "blocked_membership_inactive",
      resolved: true,
      authorizedForWhatsApp: false,
      matchedCandidates,
      candidate,
      requiredActions: ["Activate the user's organization membership before clinical processing."],
      limitations: ["Inactive, invited, suspended or removed members cannot use clinical WhatsApp support."],
    });
  }

  if (candidate.contactKind === "organization_billing") {
    return buildDecision({
      input,
      status: "resolved_billing_only_contact",
      resolved: true,
      authorizedForWhatsApp: true,
      matchedCandidates,
      candidate,
      requiredActions: ["Keep this contact in billing/account flows unless a clinical profile is approved."],
      limitations: ["Billing-only contacts do not receive clinical AI or triage authority."],
    });
  }

  if (
    candidate.contactKind !== "professional_user" &&
    candidate.contactKind !== "clinic_team_member"
  ) {
    return buildDecision({
      input,
      status: "blocked_unsupported_contact_kind",
      resolved: true,
      authorizedForWhatsApp: false,
      matchedCandidates,
      candidate,
      requiredActions: ["Review the contact kind before enabling WhatsApp assistant access."],
      limitations: ["Unsupported contact kinds fail closed."],
    });
  }

  if (!isApprovedClinicalProfile(candidate.clinicalProfile)) {
    return buildDecision({
      input,
      status: "resolved_profile_pending",
      resolved: true,
      authorizedForWhatsApp: true,
      matchedCandidates,
      candidate,
      requiredActions: ["Complete CRMV, RA/student or clinic-team validation before clinical support."],
      limitations: [
        "The contact is tenant-resolved, but clinical access remains limited until profile validation passes.",
      ],
    });
  }

  return buildDecision({
    input,
    status: "resolved_authorized_contact",
    resolved: true,
    authorizedForWhatsApp: true,
    matchedCandidates,
    candidate,
    requiredActions: [],
    limitations: [
      "Contact resolution is open; billing, clinical safety and capability gates must still approve the request.",
    ],
  });
}

function buildDecision(input: {
  readonly input: WhatsAppContactResolutionInput;
  readonly status: WhatsAppContactResolutionStatus;
  readonly resolved: boolean;
  readonly authorizedForWhatsApp: boolean;
  readonly matchedCandidates: readonly WhatsAppContactCandidate[];
  readonly candidate?: WhatsAppContactCandidate;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): WhatsAppContactResolutionDecision {
  const candidate = input.candidate;
  const clinicalAccessContext = candidate
    ? {
        membershipRole: candidate.membershipRole,
        clinicalProfile: candidate.clinicalProfile,
      }
    : undefined;

  return {
    version: WHATSAPP_CONTACT_RESOLUTION_VERSION,
    status: input.status,
    resolved: input.resolved,
    authorizedForWhatsApp: input.authorizedForWhatsApp,
    organizationId: candidate?.organizationId,
    userId: candidate?.userId,
    membershipRole: candidate?.membershipRole,
    clinicalProfile: candidate?.clinicalProfile,
    clinicalAccessContext,
    requiredActions: uniqueStrings(input.requiredActions),
    limitations: uniqueStrings(input.limitations),
    safeSummary: {
      version: WHATSAPP_CONTACT_RESOLUTION_VERSION,
      status: input.status,
      contactPresent: Boolean(normalizePhone(input.input.contactPhone)),
      candidateCount: input.input.candidates.length,
      matchedCandidateCount: input.matchedCandidates.length,
      organizationResolved: Boolean(candidate?.organizationId),
      userResolved: Boolean(candidate?.userId),
      membershipRole: candidate?.membershipRole,
      clinicalProfileType: candidate?.clinicalProfile?.type,
      profileValidationStatus: candidate?.clinicalProfile?.validationStatus,
      accessMode: candidate?.clinicalProfile?.accessMode,
      rawContactLogged: false,
      rawCandidateLogged: false,
    },
  };
}

function hasAmbiguousTenantOrUserMatch(
  candidates: readonly WhatsAppContactCandidate[],
): boolean {
  const identityKeys = new Set(
    candidates.map((candidate) => `${candidate.organizationId}:${candidate.userId}`),
  );

  return identityKeys.size > 1;
}

function isApprovedClinicalProfile(
  profile: WhatsAppContactCandidate["clinicalProfile"],
): boolean {
  return profile?.validationStatus === "approved" && profile.accessMode !== "blocked";
}

function normalizePhone(value: string | undefined): string {
  const digits = value?.replace(/\D/g, "") ?? "";

  return digits.length >= 8 && digits.length <= 15 ? digits : "";
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
