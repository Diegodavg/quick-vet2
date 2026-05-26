import type { OrganizationId, UserId } from "../core/types.js";
import { createAuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthProvider } from "./types.js";
import type { RealAuthProvider } from "./real-auth-adapter-contract.js";

export type ProviderIdentityClaimSource =
  | "server_session"
  | "provider_webhook"
  | "internal_identity_link"
  | "client_supplied"
  | "user_editable_metadata"
  | "unknown";

export type ProviderIdentityMappingDecision =
  | "provider_free_candidate_ready"
  | "requires_internal_identity_repository"
  | "blocked_before_real_data"
  | "must_ask_user";

export type ProviderIdentityMappingBlockerCode =
  | "unsupported_provider"
  | "provider_subject_missing"
  | "provider_subject_untrusted"
  | "internal_user_link_missing"
  | "active_organization_not_server_resolved"
  | "active_membership_missing"
  | "rbac_mapping_missing"
  | "role_profile_boundary_missing"
  | "clinical_profile_from_provider"
  | "user_editable_metadata_authoritative"
  | "provider_role_authoritative_for_clinical_access"
  | "raw_provider_payload_logging_allowed"
  | "cost_or_credentials_required"
  | "real_data_requested"
  | "production_requested";

export interface ProviderIdentityMappingInput {
  readonly provider: AuthProvider;
  readonly providerSubjectPresent: boolean;
  readonly providerSubjectSource: ProviderIdentityClaimSource;
  readonly providerSubjectServerVerified: boolean;
  readonly internalUserLinkResolved: boolean;
  readonly internalUserId?: UserId;
  readonly activeOrganizationResolvedServerSide: boolean;
  readonly activeOrganizationId?: OrganizationId;
  readonly activeMembershipResolved: boolean;
  readonly rbacPermissionMappingDeclared: boolean;
  readonly roleProfileBoundaryEnforced: boolean;
  readonly clinicalProfileLoadedFromInternalStore: boolean;
  readonly userEditableMetadataAuthoritative: boolean;
  readonly providerRoleAuthoritativeForClinicalAccess: boolean;
  readonly auditMetadataOnly: boolean;
  readonly rawProviderPayloadLoggingAllowed: boolean;
  readonly costApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface ProviderIdentityMappingBlocker {
  readonly code: ProviderIdentityMappingBlockerCode;
  readonly requiredAction: string;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface InternalIdentityMappingCandidate {
  readonly provider: RealAuthProvider;
  readonly userId: UserId;
  readonly activeOrganizationId?: OrganizationId;
  readonly providerSubjectSource: Extract<
    ProviderIdentityClaimSource,
    "server_session" | "provider_webhook" | "internal_identity_link"
  >;
  readonly identityAuthority: "internal_identity_link";
  readonly tenantAuthority: "server_resolved_internal_membership";
  readonly clinicalAuthority: "internal_clinical_profile";
  readonly providerRolesClinicalAuthority: false;
}

export interface ProviderIdentityMappingSafeSummary {
  readonly provider: AuthProvider;
  readonly decision: ProviderIdentityMappingDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly providerSubjectPresent: boolean;
  readonly providerSubjectTrusted: boolean;
  readonly internalUserLinkResolved: boolean;
  readonly activeOrganizationResolvedServerSide: boolean;
  readonly activeMembershipResolved: boolean;
  readonly candidateReady: boolean;
  readonly canAuthenticateUser: false;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly providerFree: true;
  readonly rawProviderPayloadIncluded: false;
}

export interface ProviderIdentityMappingResult {
  readonly provider: AuthProvider;
  readonly decision: ProviderIdentityMappingDecision;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly mustAskUserNow: boolean;
  readonly candidate?: InternalIdentityMappingCandidate;
  readonly blockers: readonly ProviderIdentityMappingBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: ProviderIdentityMappingSafeSummary;
  readonly auditSafeMetadata: AuthSafeMetadata;
}

export const PROVIDER_IDENTITY_MAPPING_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  sdkRequired: false,
  credentialsRequired: false,
  realUserDataRequired: false,
  realTenantDataRequired: false,
  realClinicalDataRequired: false,
  middlewareInstalled: false,
  deterministicOnly: true,
  rawProviderPayloadAllowed: false,
} as const;

const TRUSTED_PROVIDER_SUBJECT_SOURCES = new Set<ProviderIdentityClaimSource>([
  "server_session",
  "provider_webhook",
  "internal_identity_link",
]);

const SUPPORTED_REAL_AUTH_PROVIDERS = new Set<RealAuthProvider>([
  "clerk",
  "supabase",
  "authjs",
]);

const BLOCKER_ACTIONS: Record<ProviderIdentityMappingBlockerCode, string> = {
  unsupported_provider:
    "Use a supported real provider candidate before mapping provider identity to an internal QuickVet Pro user.",
  provider_subject_missing:
    "Resolve a stable provider subject server-side before attempting identity mapping.",
  provider_subject_untrusted:
    "Accept provider subject only from server session, verified provider webhook, or an internal identity link.",
  internal_user_link_missing:
    "Map the provider subject to an internal QuickVet Pro user record through a reviewed repository before creating an auth candidate.",
  active_organization_not_server_resolved:
    "Resolve active organization on the server from internal membership before tenant-scoped access.",
  active_membership_missing:
    "Require an active internal membership before dashboard, WhatsApp, billing, files, audit, RAG, or clinical access.",
  rbac_mapping_missing:
    "Map provider claims to internal QuickVet Pro permissions before protected route execution.",
  role_profile_boundary_missing:
    "Keep organization role separate from veterinarian, student, or attendant clinical profile validation.",
  clinical_profile_from_provider:
    "Load CRMV, RA, attendant link, and clinical access mode from QuickVet Pro internal profile state.",
  user_editable_metadata_authoritative:
    "Do not trust user-editable provider metadata for identity, tenant, RBAC, billing, or clinical authorization.",
  provider_role_authoritative_for_clinical_access:
    "Do not allow provider roles to grant clinical authority; clinical authority must come from internal validation.",
  raw_provider_payload_logging_allowed:
    "Log only metadata, counts, booleans, and codes; never log raw provider payloads, tokens, cookies, email, phone, CRMV, RA, or clinical data.",
  cost_or_credentials_required:
    "Ask the user before using paid provider features, live credentials, hosted tenants, or production auth traffic.",
  real_data_requested:
    "Ask the user before mapping real users, organizations, memberships, clinical profiles, or provider sessions.",
  production_requested:
    "Ask the user before enabling production identity mapping, public middleware, or real customer traffic.",
};

export function evaluateProviderIdentityMapping(
  input: ProviderIdentityMappingInput,
): ProviderIdentityMappingResult {
  const blockers = buildProviderIdentityMappingBlockers(input);
  const mustAskUserNow = Boolean(
    input.costApprovalRequired || input.realDataRequested || input.productionUseRequested,
  );
  const candidateReady = blockers.length === 0 && !mustAskUserNow;
  const canUseRealData = false;
  const productionAllowed = false;
  const canContinueLocally = !mustAskUserNow;
  const decision = resolveMappingDecision({
    blockers,
    mustAskUserNow,
    internalUserLinkResolved: input.internalUserLinkResolved,
  });
  const candidate = candidateReady ? buildIdentityCandidate(input) : undefined;

  return {
    provider: input.provider,
    decision,
    canContinueLocally,
    canUseRealData,
    productionAllowed,
    mustAskUserNow,
    candidate,
    blockers,
    requiredActions: uniqueStrings(blockers.map((blocker) => blocker.requiredAction)),
    safeSummary: buildSafeSummary({
      input,
      decision,
      blockers,
      canContinueLocally,
      canUseRealData,
      productionAllowed,
      candidateReady: Boolean(candidate),
    }),
    auditSafeMetadata: buildAuditSafeMetadata({
      input,
      decision,
      blockers,
      candidateReady: Boolean(candidate),
      canUseRealData,
      productionAllowed,
    }),
  };
}

export function buildDefaultProviderIdentityMappingInput(
  provider: RealAuthProvider = "clerk",
): ProviderIdentityMappingInput {
  return {
    provider,
    providerSubjectPresent: false,
    providerSubjectSource: "unknown",
    providerSubjectServerVerified: false,
    internalUserLinkResolved: false,
    activeOrganizationResolvedServerSide: false,
    activeMembershipResolved: false,
    rbacPermissionMappingDeclared: false,
    roleProfileBoundaryEnforced: true,
    clinicalProfileLoadedFromInternalStore: true,
    userEditableMetadataAuthoritative: false,
    providerRoleAuthoritativeForClinicalAccess: false,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    localEvidence: [
      "auth provider selection",
      "real auth adapter contract",
      "auth route registry",
      "auth route guard",
    ],
  };
}

function buildProviderIdentityMappingBlockers(
  input: ProviderIdentityMappingInput,
): readonly ProviderIdentityMappingBlocker[] {
  const blockers: ProviderIdentityMappingBlocker[] = [];

  if (!isSupportedRealAuthProvider(input.provider)) {
    blockers.push(blocker("unsupported_provider"));
  }

  if (!input.providerSubjectPresent) {
    blockers.push(blocker("provider_subject_missing"));
  }

  if (
    !input.providerSubjectServerVerified ||
    !TRUSTED_PROVIDER_SUBJECT_SOURCES.has(input.providerSubjectSource)
  ) {
    blockers.push(blocker("provider_subject_untrusted"));
  }

  if (!input.internalUserLinkResolved || !input.internalUserId) {
    blockers.push(blocker("internal_user_link_missing"));
  }

  if (!input.activeOrganizationResolvedServerSide || !input.activeOrganizationId) {
    blockers.push(blocker("active_organization_not_server_resolved"));
  }

  if (!input.activeMembershipResolved) {
    blockers.push(blocker("active_membership_missing"));
  }

  if (!input.rbacPermissionMappingDeclared) {
    blockers.push(blocker("rbac_mapping_missing"));
  }

  if (!input.roleProfileBoundaryEnforced) {
    blockers.push(blocker("role_profile_boundary_missing"));
  }

  if (!input.clinicalProfileLoadedFromInternalStore) {
    blockers.push(blocker("clinical_profile_from_provider"));
  }

  if (input.userEditableMetadataAuthoritative) {
    blockers.push(blocker("user_editable_metadata_authoritative"));
  }

  if (input.providerRoleAuthoritativeForClinicalAccess) {
    blockers.push(blocker("provider_role_authoritative_for_clinical_access"));
  }

  if (!input.auditMetadataOnly || input.rawProviderPayloadLoggingAllowed) {
    blockers.push(blocker("raw_provider_payload_logging_allowed"));
  }

  if (input.costApprovalRequired) {
    blockers.push(blocker("cost_or_credentials_required"));
  }

  if (input.realDataRequested) {
    blockers.push(blocker("real_data_requested"));
  }

  if (input.productionUseRequested) {
    blockers.push(blocker("production_requested"));
  }

  return blockers;
}

function buildIdentityCandidate(
  input: ProviderIdentityMappingInput,
): InternalIdentityMappingCandidate | undefined {
  if (
    !isSupportedRealAuthProvider(input.provider) ||
    !input.internalUserId ||
    !isTrustedProviderSubjectSource(input.providerSubjectSource)
  ) {
    return undefined;
  }

  return {
    provider: input.provider,
    userId: input.internalUserId,
    activeOrganizationId: input.activeOrganizationId,
    providerSubjectSource: input.providerSubjectSource,
    identityAuthority: "internal_identity_link",
    tenantAuthority: "server_resolved_internal_membership",
    clinicalAuthority: "internal_clinical_profile",
    providerRolesClinicalAuthority: false,
  };
}

function buildSafeSummary(input: {
  readonly input: ProviderIdentityMappingInput;
  readonly decision: ProviderIdentityMappingDecision;
  readonly blockers: readonly ProviderIdentityMappingBlocker[];
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly candidateReady: boolean;
}): ProviderIdentityMappingSafeSummary {
  return {
    provider: input.input.provider,
    decision: input.decision,
    blockerCount: input.blockers.length,
    localEvidenceCount: input.input.localEvidence?.length ?? 0,
    providerSubjectPresent: input.input.providerSubjectPresent,
    providerSubjectTrusted:
      input.input.providerSubjectServerVerified &&
      TRUSTED_PROVIDER_SUBJECT_SOURCES.has(input.input.providerSubjectSource),
    internalUserLinkResolved: input.input.internalUserLinkResolved,
    activeOrganizationResolvedServerSide:
      input.input.activeOrganizationResolvedServerSide,
    activeMembershipResolved: input.input.activeMembershipResolved,
    candidateReady: input.candidateReady,
    canAuthenticateUser: false,
    canContinueLocally: input.canContinueLocally,
    canUseRealData: input.canUseRealData,
    productionAllowed: input.productionAllowed,
    providerFree: true,
    rawProviderPayloadIncluded: false,
  };
}

function buildAuditSafeMetadata(input: {
  readonly input: ProviderIdentityMappingInput;
  readonly decision: ProviderIdentityMappingDecision;
  readonly blockers: readonly ProviderIdentityMappingBlocker[];
  readonly candidateReady: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
}): AuthSafeMetadata {
  return createAuthSafeMetadata({
    surface: "provider_identity_mapping",
    action: "evaluate_identity_candidate",
    provider: input.input.provider,
    decision: input.decision,
    blockerCount: input.blockers.length,
    providerFree: true,
    subjectPresent: input.input.providerSubjectPresent,
    subjectTrusted:
      input.input.providerSubjectServerVerified &&
      TRUSTED_PROVIDER_SUBJECT_SOURCES.has(input.input.providerSubjectSource),
    internalUserLinkResolved: input.input.internalUserLinkResolved,
    candidateReady: input.candidateReady,
    canAuthenticateUser: false,
    tenantScoped: input.input.activeOrganizationResolvedServerSide,
    activeOrganizationResolvedServerSide:
      input.input.activeOrganizationResolvedServerSide,
    activeMembershipResolved: input.input.activeMembershipResolved,
    rbacMappingDeclared: input.input.rbacPermissionMappingDeclared,
    roleProfileBoundaryEnforced: input.input.roleProfileBoundaryEnforced,
    clinicalProfileInternal: input.input.clinicalProfileLoadedFromInternalStore,
    providerRoleClinicalAuthority:
      input.input.providerRoleAuthoritativeForClinicalAccess,
    realDataRequested: input.input.realDataRequested === true,
    costApprovalRequired: input.input.costApprovalRequired === true,
    auditMetadataOnly: input.input.auditMetadataOnly,
    canUseRealData: input.canUseRealData,
    productionAllowed: input.productionAllowed,
    rawProviderPayloadIncluded: false,
    piiIncluded: false,
    clinicalDataIncluded: false,
    credentialIncluded: false,
  });
}

function resolveMappingDecision(input: {
  readonly blockers: readonly ProviderIdentityMappingBlocker[];
  readonly mustAskUserNow: boolean;
  readonly internalUserLinkResolved: boolean;
}): ProviderIdentityMappingDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (
    input.blockers.length === 1 &&
    input.blockers[0]?.code === "internal_user_link_missing" &&
    !input.internalUserLinkResolved
  ) {
    return "requires_internal_identity_repository";
  }

  if (input.blockers.length > 0) {
    return "blocked_before_real_data";
  }

  return "provider_free_candidate_ready";
}

function blocker(
  code: ProviderIdentityMappingBlockerCode,
): ProviderIdentityMappingBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksRealData: true,
    blocksProduction: true,
  };
}

function isTrustedProviderSubjectSource(
  value: ProviderIdentityClaimSource,
): value is InternalIdentityMappingCandidate["providerSubjectSource"] {
  return TRUSTED_PROVIDER_SUBJECT_SOURCES.has(value);
}

function isSupportedRealAuthProvider(value: AuthProvider): value is RealAuthProvider {
  return SUPPORTED_REAL_AUTH_PROVIDERS.has(value as RealAuthProvider);
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
