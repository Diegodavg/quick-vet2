import type { OrganizationId, UserId } from "../core/types.js";
import { createAuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSafeMetadata } from "./auth-safe-metadata.js";
import type {
  ProviderIdentityClaimSource,
  ProviderIdentityMappingInput,
} from "./provider-identity-mapping.js";
import type { AuthProvider } from "./types.js";
import type { RealAuthProvider } from "./real-auth-adapter-contract.js";

export type ProviderIdentityLinkStatus =
  | "not_checked"
  | "linked"
  | "missing"
  | "ambiguous"
  | "stale"
  | "blocked";

export type ProviderIdentityRepositoryDecision =
  | "provider_free_repository_contract_ready"
  | "requires_internal_identity_link"
  | "blocked_before_lookup"
  | "must_ask_user";

export type ProviderIdentityRepositoryBlockerCode =
  | "unsupported_provider"
  | "provider_subject_missing"
  | "provider_subject_untrusted"
  | "repository_interface_missing"
  | "provider_subject_hash_missing"
  | "identity_link_missing"
  | "identity_link_ambiguous"
  | "identity_link_stale"
  | "identity_link_blocked"
  | "internal_user_id_missing"
  | "active_organization_not_server_resolved"
  | "active_membership_missing"
  | "rbac_mapping_missing"
  | "role_profile_boundary_missing"
  | "clinical_profile_from_provider"
  | "raw_provider_subject_returned"
  | "membership_returned"
  | "clinical_profile_returned"
  | "raw_provider_payload_logging_allowed"
  | "cost_or_credentials_required"
  | "real_data_requested"
  | "production_requested";

export interface ProviderIdentityRepositoryContractInput {
  readonly provider: AuthProvider;
  readonly providerSubjectPresent: boolean;
  readonly providerSubjectSource: ProviderIdentityClaimSource;
  readonly providerSubjectServerVerified: boolean;
  readonly repositoryInterfaceDeclared: boolean;
  readonly lookupUsesProviderSubjectHash: boolean;
  readonly identityLinkStatus: ProviderIdentityLinkStatus;
  readonly internalUserId?: UserId;
  readonly activeOrganizationResolvedServerSide: boolean;
  readonly activeOrganizationId?: OrganizationId;
  readonly activeMembershipResolved: boolean;
  readonly rbacPermissionMappingDeclared: boolean;
  readonly roleProfileBoundaryEnforced: boolean;
  readonly clinicalProfileLoadedFromInternalStore: boolean;
  readonly rawProviderSubjectReturned: boolean;
  readonly membershipReturned: boolean;
  readonly clinicalProfileReturned: boolean;
  readonly auditMetadataOnly: boolean;
  readonly rawProviderPayloadLoggingAllowed: boolean;
  readonly costApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface ProviderIdentityRepositoryBlocker {
  readonly code: ProviderIdentityRepositoryBlockerCode;
  readonly requiredAction: string;
  readonly blocksLookup: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface ProviderIdentityRepositorySafeSummary {
  readonly provider: AuthProvider;
  readonly decision: ProviderIdentityRepositoryDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly providerSubjectPresent: boolean;
  readonly providerSubjectTrusted: boolean;
  readonly repositoryInterfaceDeclared: boolean;
  readonly subjectHashUsed: boolean;
  readonly identityLinkStatus: ProviderIdentityLinkStatus;
  readonly internalUserLinkResolved: boolean;
  readonly mappingInputReady: boolean;
  readonly canAuthenticateUser: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly providerFree: true;
  readonly rawProviderPayloadIncluded: false;
  readonly rawSubjectIncluded: false;
  readonly membershipReturned: false;
  readonly clinicalProfileReturned: false;
}

export interface ProviderIdentityRepositoryContractResult {
  readonly provider: AuthProvider;
  readonly decision: ProviderIdentityRepositoryDecision;
  readonly canContinueLocally: boolean;
  readonly mappingInputReady: boolean;
  readonly canAuthenticateUser: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly mustAskUserNow: boolean;
  readonly mappingInput?: ProviderIdentityMappingInput;
  readonly blockers: readonly ProviderIdentityRepositoryBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: ProviderIdentityRepositorySafeSummary;
  readonly auditSafeMetadata: AuthSafeMetadata;
}

export const PROVIDER_IDENTITY_REPOSITORY_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  sdkRequired: false,
  credentialsRequired: false,
  realUserDataRequired: false,
  realTenantDataRequired: false,
  realClinicalDataRequired: false,
  middlewareInstalled: false,
  repositoryImplemented: false,
  databaseQueryPerformed: false,
  deterministicOnly: true,
  rawProviderSubjectAllowed: false,
  rawProviderPayloadAllowed: false,
  membershipReturned: false,
  clinicalProfileReturned: false,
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

const BLOCKER_ACTIONS: Record<ProviderIdentityRepositoryBlockerCode, string> = {
  unsupported_provider:
    "Use Clerk, Supabase Auth, or Auth.js before declaring a provider identity repository contract.",
  provider_subject_missing:
    "Resolve a stable provider subject on the server before repository lookup.",
  provider_subject_untrusted:
    "Accept provider subject only from server session, verified provider webhook, or internal identity link.",
  repository_interface_missing:
    "Declare a provider-free internal identity repository interface before mapping provider subject to QuickVet Pro user.",
  provider_subject_hash_missing:
    "Lookup provider subjects through a reviewed hash or fingerprint, not by returning or logging the raw subject.",
  identity_link_missing:
    "Create an internal provider identity link before building an identity mapping input.",
  identity_link_ambiguous:
    "Resolve ambiguous provider identity links before route, billing, admin, WhatsApp, or clinical access.",
  identity_link_stale:
    "Refresh or revoke stale provider identity links before use.",
  identity_link_blocked:
    "Keep blocked provider identity links denied until reviewed and explicitly re-enabled.",
  internal_user_id_missing:
    "A linked provider identity must resolve exactly one internal QuickVet Pro user id.",
  active_organization_not_server_resolved:
    "Resolve active organization on the server from internal membership before tenant-scoped access.",
  active_membership_missing:
    "Require an active internal membership before repository output can feed auth mapping.",
  rbac_mapping_missing:
    "Declare RBAC mapping before protected route execution.",
  role_profile_boundary_missing:
    "Keep organization role separate from veterinarian, student, or attendant clinical profile validation.",
  clinical_profile_from_provider:
    "Load clinical profile from QuickVet Pro internal state; the repository contract must not return provider clinical metadata.",
  raw_provider_subject_returned:
    "Do not return, persist, log, or expose raw provider subjects from the repository contract.",
  membership_returned:
    "Return only membership-ready flags in this contract; do not return Membership objects.",
  clinical_profile_returned:
    "Return only clinical-profile-source flags in this contract; do not return ClinicalProfile objects.",
  raw_provider_payload_logging_allowed:
    "Log only AuthSafeMetadata; never log raw provider payloads, tokens, cookies, headers, email, phone, CRMV, RA, or clinical data.",
  cost_or_credentials_required:
    "Ask the user before paid provider features, live credentials, hosted tenants, or production auth traffic.",
  real_data_requested:
    "Ask the user before linking real users, organizations, memberships, clinical profiles, or provider sessions.",
  production_requested:
    "Ask the user before enabling production identity repository lookup, public middleware, or real customer traffic.",
};

export function evaluateProviderIdentityRepositoryContract(
  input: ProviderIdentityRepositoryContractInput,
): ProviderIdentityRepositoryContractResult {
  const blockers = buildProviderIdentityRepositoryBlockers(input);
  const mustAskUserNow = Boolean(
    input.costApprovalRequired || input.realDataRequested || input.productionUseRequested,
  );
  const mappingInputReady = blockers.length === 0 && !mustAskUserNow;
  const decision = resolveRepositoryDecision({
    blockers,
    mustAskUserNow,
    identityLinkStatus: input.identityLinkStatus,
  });
  const mappingInput = mappingInputReady ? buildMappingInput(input) : undefined;

  return {
    provider: input.provider,
    decision,
    canContinueLocally: !mustAskUserNow,
    mappingInputReady,
    canAuthenticateUser: false,
    canUseRealData: false,
    productionAllowed: false,
    mustAskUserNow,
    mappingInput,
    blockers,
    requiredActions: uniqueStrings(blockers.map((blocker) => blocker.requiredAction)),
    safeSummary: buildSafeSummary({
      input,
      decision,
      blockers,
      mappingInputReady,
    }),
    auditSafeMetadata: buildAuditSafeMetadata({
      input,
      decision,
      blockers,
      mappingInputReady,
    }),
  };
}

export function buildDefaultProviderIdentityRepositoryContractInput(
  provider: RealAuthProvider = "clerk",
): ProviderIdentityRepositoryContractInput {
  return {
    provider,
    providerSubjectPresent: false,
    providerSubjectSource: "unknown",
    providerSubjectServerVerified: false,
    repositoryInterfaceDeclared: false,
    lookupUsesProviderSubjectHash: false,
    identityLinkStatus: "not_checked",
    activeOrganizationResolvedServerSide: false,
    activeMembershipResolved: false,
    rbacPermissionMappingDeclared: false,
    roleProfileBoundaryEnforced: true,
    clinicalProfileLoadedFromInternalStore: true,
    rawProviderSubjectReturned: false,
    membershipReturned: false,
    clinicalProfileReturned: false,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    localEvidence: [
      "auth safe metadata",
      "provider identity mapping",
      "auth route guard",
    ],
  };
}

function buildProviderIdentityRepositoryBlockers(
  input: ProviderIdentityRepositoryContractInput,
): readonly ProviderIdentityRepositoryBlocker[] {
  const blockers: ProviderIdentityRepositoryBlocker[] = [];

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

  if (!input.repositoryInterfaceDeclared) {
    blockers.push(blocker("repository_interface_missing"));
  }

  if (!input.lookupUsesProviderSubjectHash) {
    blockers.push(blocker("provider_subject_hash_missing"));
  }

  if (input.identityLinkStatus === "missing" || input.identityLinkStatus === "not_checked") {
    blockers.push(blocker("identity_link_missing"));
  }

  if (input.identityLinkStatus === "ambiguous") {
    blockers.push(blocker("identity_link_ambiguous"));
  }

  if (input.identityLinkStatus === "stale") {
    blockers.push(blocker("identity_link_stale"));
  }

  if (input.identityLinkStatus === "blocked") {
    blockers.push(blocker("identity_link_blocked"));
  }

  if (input.identityLinkStatus === "linked" && !input.internalUserId) {
    blockers.push(blocker("internal_user_id_missing"));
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

  if (input.rawProviderSubjectReturned) {
    blockers.push(blocker("raw_provider_subject_returned"));
  }

  if (input.membershipReturned) {
    blockers.push(blocker("membership_returned"));
  }

  if (input.clinicalProfileReturned) {
    blockers.push(blocker("clinical_profile_returned"));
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

function buildMappingInput(
  input: ProviderIdentityRepositoryContractInput,
): ProviderIdentityMappingInput | undefined {
  if (
    !isSupportedRealAuthProvider(input.provider) ||
    input.identityLinkStatus !== "linked" ||
    !input.internalUserId ||
    !input.activeOrganizationId
  ) {
    return undefined;
  }

  return {
    provider: input.provider,
    providerSubjectPresent: true,
    providerSubjectSource: input.providerSubjectSource,
    providerSubjectServerVerified: true,
    internalUserLinkResolved: true,
    internalUserId: input.internalUserId,
    activeOrganizationResolvedServerSide: input.activeOrganizationResolvedServerSide,
    activeOrganizationId: input.activeOrganizationId,
    activeMembershipResolved: input.activeMembershipResolved,
    rbacPermissionMappingDeclared: input.rbacPermissionMappingDeclared,
    roleProfileBoundaryEnforced: input.roleProfileBoundaryEnforced,
    clinicalProfileLoadedFromInternalStore: input.clinicalProfileLoadedFromInternalStore,
    userEditableMetadataAuthoritative: false,
    providerRoleAuthoritativeForClinicalAccess: false,
    auditMetadataOnly: input.auditMetadataOnly,
    rawProviderPayloadLoggingAllowed: input.rawProviderPayloadLoggingAllowed,
  };
}

function buildSafeSummary(input: {
  readonly input: ProviderIdentityRepositoryContractInput;
  readonly decision: ProviderIdentityRepositoryDecision;
  readonly blockers: readonly ProviderIdentityRepositoryBlocker[];
  readonly mappingInputReady: boolean;
}): ProviderIdentityRepositorySafeSummary {
  return {
    provider: input.input.provider,
    decision: input.decision,
    blockerCount: input.blockers.length,
    localEvidenceCount: input.input.localEvidence?.length ?? 0,
    providerSubjectPresent: input.input.providerSubjectPresent,
    providerSubjectTrusted:
      input.input.providerSubjectServerVerified &&
      TRUSTED_PROVIDER_SUBJECT_SOURCES.has(input.input.providerSubjectSource),
    repositoryInterfaceDeclared: input.input.repositoryInterfaceDeclared,
    subjectHashUsed: input.input.lookupUsesProviderSubjectHash,
    identityLinkStatus: input.input.identityLinkStatus,
    internalUserLinkResolved: input.input.identityLinkStatus === "linked",
    mappingInputReady: input.mappingInputReady,
    canAuthenticateUser: false,
    canUseRealData: false,
    productionAllowed: false,
    providerFree: true,
    rawProviderPayloadIncluded: false,
    rawSubjectIncluded: false,
    membershipReturned: false,
    clinicalProfileReturned: false,
  };
}

function buildAuditSafeMetadata(input: {
  readonly input: ProviderIdentityRepositoryContractInput;
  readonly decision: ProviderIdentityRepositoryDecision;
  readonly blockers: readonly ProviderIdentityRepositoryBlocker[];
  readonly mappingInputReady: boolean;
}): AuthSafeMetadata {
  return createAuthSafeMetadata({
    surface: "provider_identity_repository",
    action: "evaluate_identity_link_repository",
    provider: input.input.provider,
    decision: input.decision,
    blockerCount: input.blockers.length,
    providerFree: true,
    subjectPresent: input.input.providerSubjectPresent,
    subjectTrusted:
      input.input.providerSubjectServerVerified &&
      TRUSTED_PROVIDER_SUBJECT_SOURCES.has(input.input.providerSubjectSource),
    subjectHashUsed: input.input.lookupUsesProviderSubjectHash,
    repositoryInterfaceDeclared: input.input.repositoryInterfaceDeclared,
    repositoryImplemented: false,
    databaseQueryPerformed: false,
    identityLinkStatus: input.input.identityLinkStatus,
    internalUserLinkResolved: input.input.identityLinkStatus === "linked",
    candidateReady: input.mappingInputReady,
    canAuthenticateUser: false,
    tenantScoped: input.input.activeOrganizationResolvedServerSide,
    activeOrganizationResolvedServerSide:
      input.input.activeOrganizationResolvedServerSide,
    activeMembershipResolved: input.input.activeMembershipResolved,
    rbacMappingDeclared: input.input.rbacPermissionMappingDeclared,
    roleProfileBoundaryEnforced: input.input.roleProfileBoundaryEnforced,
    clinicalProfileInternal: input.input.clinicalProfileLoadedFromInternalStore,
    realDataRequested: input.input.realDataRequested === true,
    costApprovalRequired: input.input.costApprovalRequired === true,
    auditMetadataOnly: input.input.auditMetadataOnly,
    canUseRealData: false,
    productionAllowed: false,
    rawProviderPayloadIncluded: false,
    rawSubjectIncluded: false,
    membershipReturned: false,
    clinicalProfileReturned: false,
    piiIncluded: false,
    clinicalDataIncluded: false,
    credentialIncluded: false,
  });
}

function resolveRepositoryDecision(input: {
  readonly blockers: readonly ProviderIdentityRepositoryBlocker[];
  readonly mustAskUserNow: boolean;
  readonly identityLinkStatus: ProviderIdentityLinkStatus;
}): ProviderIdentityRepositoryDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (
    input.blockers.length === 1 &&
    input.blockers[0]?.code === "identity_link_missing" &&
    input.identityLinkStatus === "missing"
  ) {
    return "requires_internal_identity_link";
  }

  if (input.blockers.length > 0) {
    return "blocked_before_lookup";
  }

  return "provider_free_repository_contract_ready";
}

function blocker(
  code: ProviderIdentityRepositoryBlockerCode,
): ProviderIdentityRepositoryBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksLookup: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function isSupportedRealAuthProvider(value: AuthProvider): value is RealAuthProvider {
  return SUPPORTED_REAL_AUTH_PROVIDERS.has(value as RealAuthProvider);
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
