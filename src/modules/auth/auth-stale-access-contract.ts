import type { ISODateTimeString, OrganizationId } from "../core/types.js";
import type { MembershipStatus } from "../organizations/types.js";
import { createAuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSessionStatus } from "./types.js";

export type AuthStaleAccessSessionStatus = AuthSessionStatus | "missing";

export type AuthStaleAccessMembershipStatus =
  | MembershipStatus
  | "missing"
  | "unknown";

export type AuthStaleAccessDecision =
  | "anti_stale_contract_ready"
  | "stale_access_blocked"
  | "must_ask_user";

export type AuthStaleAccessBlockerCode =
  | "missing_session"
  | "anonymous_session"
  | "expired_session"
  | "revoked_session"
  | "missing_identity"
  | "malformed_session_timestamp"
  | "session_revocation_not_checked"
  | "session_version_not_checked"
  | "provider_claims_authoritative"
  | "provider_claims_stale"
  | "provider_claims_client_supplied"
  | "tenant_not_server_resolved"
  | "membership_not_server_resolved"
  | "membership_missing"
  | "membership_not_active"
  | "session_membership_stale"
  | "membership_identity_mismatch"
  | "rbac_not_recomputed"
  | "clinical_profile_not_recomputed"
  | "raw_provider_payload_included"
  | "raw_subject_included"
  | "pii_included"
  | "clinical_data_included"
  | "credential_included"
  | "cost_or_credentials_required"
  | "real_data_requested"
  | "production_requested";

export interface AuthStaleAccessContractInput {
  readonly sessionStatus: AuthStaleAccessSessionStatus;
  readonly sessionIdentityResolved: boolean;
  readonly sessionExpiresAt?: ISODateTimeString;
  readonly now: ISODateTimeString;
  readonly sessionRevocationCheckedServerSide: boolean;
  readonly sessionVersionCheckedServerSide: boolean;
  readonly providerClaimsAuthoritative: boolean;
  readonly providerClaimsStale: boolean;
  readonly providerClaimsClientSupplied: boolean;
  readonly activeOrganizationResolvedServerSide: boolean;
  readonly activeOrganizationId?: OrganizationId;
  readonly membershipResolvedServerSide: boolean;
  readonly serverMembershipStatus: AuthStaleAccessMembershipStatus;
  readonly sessionMembershipStatus?: MembershipStatus;
  readonly membershipBelongsToIdentity: boolean;
  readonly rbacRecomputedServerSide: boolean;
  readonly clinicalProfileRecomputedServerSide: boolean;
  readonly rawProviderPayloadIncluded: boolean;
  readonly rawSubjectIncluded: boolean;
  readonly piiIncluded: boolean;
  readonly clinicalDataIncluded: boolean;
  readonly credentialIncluded: boolean;
  readonly costApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuthStaleAccessBlocker {
  readonly code: AuthStaleAccessBlockerCode;
  readonly requiredAction: string;
  readonly blocksAccess: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuthStaleAccessSafeSummary {
  readonly decision: AuthStaleAccessDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly sessionStatus: AuthStaleAccessSessionStatus;
  readonly sessionUsable: boolean;
  readonly revocationCheckedServerSide: boolean;
  readonly versionCheckedServerSide: boolean;
  readonly providerClaimsTrusted: boolean;
  readonly tenantResolvedServerSide: boolean;
  readonly membershipResolvedServerSide: boolean;
  readonly activeMembershipResolved: boolean;
  readonly sessionMembershipStale: boolean;
  readonly rbacRecomputedServerSide: boolean;
  readonly clinicalProfileRecomputedServerSide: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly networkRequired: false;
  readonly sdkRequired: false;
  readonly credentialsRequired: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawProviderPayloadIncluded: false;
  readonly rawSubjectIncluded: false;
  readonly piiIncluded: false;
  readonly clinicalDataIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuthStaleAccessContractResult {
  readonly decision: AuthStaleAccessDecision;
  readonly accessAllowedByContract: boolean;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly blockers: readonly AuthStaleAccessBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuthStaleAccessSafeSummary;
  readonly auditSafeMetadata: AuthSafeMetadata;
}

export const AUTH_STALE_ACCESS_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  sdkRequired: false,
  credentialsRequired: false,
  realUserDataRequired: false,
  realTenantDataRequired: false,
  realClinicalDataRequired: false,
  deterministicOnly: true,
  providerClaimsAuthoritative: false,
  clientClaimsAuthoritative: false,
  rawProviderPayloadAllowed: false,
  piiAllowed: false,
  clinicalDataAllowed: false,
} as const;

const BLOCKER_ACTIONS: Record<AuthStaleAccessBlockerCode, string> = {
  missing_session:
    "Resolve an authenticated server session before protected route, WhatsApp, billing, admin, file, RAG, or clinical access.",
  anonymous_session:
    "Require a verified user session before protected access.",
  expired_session:
    "Refresh the session or require sign-in again before using any stale session state.",
  revoked_session:
    "Deny revoked sessions even when cached memberships or claims still look active.",
  missing_identity:
    "Resolve the provider identity through the internal identity link before protected access.",
  malformed_session_timestamp:
    "Fail closed when issued or expiration timestamps cannot be parsed safely.",
  session_revocation_not_checked:
    "Check session revocation server-side before trusting any cached session, claim, or membership snapshot.",
  session_version_not_checked:
    "Check session version or security stamp server-side before relying on cached claims.",
  provider_claims_authoritative:
    "Treat provider claims as hints only; recompute user, tenant, membership, RBAC, billing, and clinical profile from internal state.",
  provider_claims_stale:
    "Refresh stale provider claims or deny access before route, WhatsApp, billing, admin, file, RAG, or clinical execution.",
  provider_claims_client_supplied:
    "Reject tenant, role, permission, CRMV, RA, membership, or clinical claims supplied by the client.",
  tenant_not_server_resolved:
    "Resolve active organization on the server from internal membership before tenant-scoped access.",
  membership_not_server_resolved:
    "Resolve membership from internal server-side state before protected access.",
  membership_missing:
    "Require an internal membership for the target organization.",
  membership_not_active:
    "Require an active membership; invited, suspended, removed, missing, or unknown memberships cannot grant access.",
  session_membership_stale:
    "Do not trust cached active membership in a session when server-side membership is missing, removed, suspended, invited, or unknown.",
  membership_identity_mismatch:
    "Require the membership to belong to the authenticated internal user.",
  rbac_not_recomputed:
    "Recompute RBAC from internal membership instead of provider role or cached client claims.",
  clinical_profile_not_recomputed:
    "Recompute clinical profile from internal validation state before any clinical capability.",
  raw_provider_payload_included:
    "Remove raw provider payloads, claims, headers, webhooks, and session bodies from this contract.",
  raw_subject_included:
    "Do not include raw provider subject, session id, identity id, or subject-derived identifiers.",
  pii_included:
    "Do not include email, phone, name, CRMV, RA, tutor, animal, clinic, or institutional identifiers.",
  clinical_data_included:
    "Do not include clinical text, WhatsApp messages, exams, PDFs, images, prompts, RAG sources, or diagnoses.",
  credential_included:
    "Do not include tokens, cookies, authorization headers, client secrets, API keys, or signatures.",
  cost_or_credentials_required:
    "Ask the user before paid provider features, live credentials, hosted tenants, or production auth traffic.",
  real_data_requested:
    "Ask the user before checking real users, organizations, sessions, memberships, clinical profiles, or provider traffic.",
  production_requested:
    "Ask the user before enabling production anti-stale access checks or real customer traffic.",
};

export function evaluateAuthStaleAccessContract(
  input: AuthStaleAccessContractInput,
): AuthStaleAccessContractResult {
  const blockers = buildAuthStaleAccessBlockers(input);
  const mustAskUserNow = Boolean(
    input.costApprovalRequired || input.realDataRequested || input.productionUseRequested,
  );
  const decision = resolveAuthStaleAccessDecision({
    blockers,
    mustAskUserNow,
  });
  const sessionMembershipStale = isSessionMembershipStale(input);

  return {
    decision,
    accessAllowedByContract: decision === "anti_stale_contract_ready",
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    canUseRealData: false,
    productionAllowed: false,
    blockers,
    requiredActions: uniqueStrings(blockers.map((blocker) => blocker.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      sessionStatus: input.sessionStatus,
      sessionUsable: isSessionUsable(input),
      revocationCheckedServerSide: input.sessionRevocationCheckedServerSide,
      versionCheckedServerSide: input.sessionVersionCheckedServerSide,
      providerClaimsTrusted: areProviderClaimsTrusted(input),
      tenantResolvedServerSide:
        input.activeOrganizationResolvedServerSide && Boolean(input.activeOrganizationId),
      membershipResolvedServerSide: input.membershipResolvedServerSide,
      activeMembershipResolved:
        input.membershipResolvedServerSide && input.serverMembershipStatus === "active",
      sessionMembershipStale,
      rbacRecomputedServerSide: input.rbacRecomputedServerSide,
      clinicalProfileRecomputedServerSide: input.clinicalProfileRecomputedServerSide,
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
      rawSubjectIncluded: false,
      piiIncluded: false,
      clinicalDataIncluded: false,
      credentialIncluded: false,
    },
    auditSafeMetadata: createAuthSafeMetadata({
      surface: "auth_stale_access_contract",
      action: "evaluate_anti_stale_access",
      decision,
      blockerCount: blockers.length,
      sessionStatus: input.sessionStatus,
      providerFree: true,
      subjectTrusted: areProviderClaimsTrusted(input),
      tenantScoped: input.activeOrganizationResolvedServerSide,
      activeOrganizationResolvedServerSide:
        input.activeOrganizationResolvedServerSide && Boolean(input.activeOrganizationId),
      activeMembershipResolved:
        input.membershipResolvedServerSide && input.serverMembershipStatus === "active",
      rbacMappingDeclared: input.rbacRecomputedServerSide,
      clinicalProfileInternal: input.clinicalProfileRecomputedServerSide,
      realDataRequested: input.realDataRequested === true,
      costApprovalRequired: input.costApprovalRequired === true,
      auditMetadataOnly: true,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
      rawSubjectIncluded: false,
      piiIncluded: false,
      clinicalDataIncluded: false,
      credentialIncluded: false,
    }),
  };
}

export function buildDefaultAuthStaleAccessContractInput(): AuthStaleAccessContractInput {
  return {
    sessionStatus: "missing",
    sessionIdentityResolved: false,
    now: "2026-05-21T12:00:00.000Z" as ISODateTimeString,
    sessionRevocationCheckedServerSide: false,
    sessionVersionCheckedServerSide: false,
    providerClaimsAuthoritative: false,
    providerClaimsStale: false,
    providerClaimsClientSupplied: false,
    activeOrganizationResolvedServerSide: false,
    membershipResolvedServerSide: false,
    serverMembershipStatus: "unknown",
    membershipBelongsToIdentity: false,
    rbacRecomputedServerSide: false,
    clinicalProfileRecomputedServerSide: false,
    rawProviderPayloadIncluded: false,
    rawSubjectIncluded: false,
    piiIncluded: false,
    clinicalDataIncluded: false,
    credentialIncluded: false,
    localEvidence: [
      "auth policy",
      "auth route guard",
      "provider identity repository",
      "auth audit event contract",
    ],
  };
}

function buildAuthStaleAccessBlockers(
  input: AuthStaleAccessContractInput,
): readonly AuthStaleAccessBlocker[] {
  const blockers: AuthStaleAccessBlocker[] = [];

  if (input.sessionStatus === "missing") {
    blockers.push(blocker("missing_session"));
  }

  if (input.sessionStatus === "anonymous") {
    blockers.push(blocker("anonymous_session"));
  }

  if (input.sessionStatus === "revoked") {
    blockers.push(blocker("revoked_session"));
  }

  if (input.sessionStatus === "expired" || isSessionExpiredByTimestamp(input)) {
    blockers.push(blocker("expired_session"));
  }

  if (hasMalformedTimestamp(input.now) || hasMalformedTimestamp(input.sessionExpiresAt)) {
    blockers.push(blocker("malformed_session_timestamp"));
  }

  if (input.sessionStatus === "active" && !input.sessionIdentityResolved) {
    blockers.push(blocker("missing_identity"));
  }

  if (!input.sessionRevocationCheckedServerSide) {
    blockers.push(blocker("session_revocation_not_checked"));
  }

  if (!input.sessionVersionCheckedServerSide) {
    blockers.push(blocker("session_version_not_checked"));
  }

  if (input.providerClaimsAuthoritative) {
    blockers.push(blocker("provider_claims_authoritative"));
  }

  if (input.providerClaimsStale) {
    blockers.push(blocker("provider_claims_stale"));
  }

  if (input.providerClaimsClientSupplied) {
    blockers.push(blocker("provider_claims_client_supplied"));
  }

  if (!input.activeOrganizationResolvedServerSide || !input.activeOrganizationId) {
    blockers.push(blocker("tenant_not_server_resolved"));
  }

  if (!input.membershipResolvedServerSide) {
    blockers.push(blocker("membership_not_server_resolved"));
  }

  if (input.serverMembershipStatus === "missing") {
    blockers.push(blocker("membership_missing"));
  }

  if (input.serverMembershipStatus !== "active") {
    blockers.push(blocker("membership_not_active"));
  }

  if (isSessionMembershipStale(input)) {
    blockers.push(blocker("session_membership_stale"));
  }

  if (!input.membershipBelongsToIdentity) {
    blockers.push(blocker("membership_identity_mismatch"));
  }

  if (!input.rbacRecomputedServerSide) {
    blockers.push(blocker("rbac_not_recomputed"));
  }

  if (!input.clinicalProfileRecomputedServerSide) {
    blockers.push(blocker("clinical_profile_not_recomputed"));
  }

  if (input.rawProviderPayloadIncluded) {
    blockers.push(blocker("raw_provider_payload_included"));
  }

  if (input.rawSubjectIncluded) {
    blockers.push(blocker("raw_subject_included"));
  }

  if (input.piiIncluded) {
    blockers.push(blocker("pii_included"));
  }

  if (input.clinicalDataIncluded) {
    blockers.push(blocker("clinical_data_included"));
  }

  if (input.credentialIncluded) {
    blockers.push(blocker("credential_included"));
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

function isSessionMembershipStale(input: AuthStaleAccessContractInput): boolean {
  return (
    input.sessionMembershipStatus === "active" &&
    input.membershipResolvedServerSide &&
    input.serverMembershipStatus !== "active"
  );
}

function isSessionUsable(input: AuthStaleAccessContractInput): boolean {
  return (
    input.sessionStatus === "active" &&
    input.sessionIdentityResolved &&
    !isSessionExpiredByTimestamp(input) &&
    !hasMalformedTimestamp(input.now) &&
    !hasMalformedTimestamp(input.sessionExpiresAt)
  );
}

function areProviderClaimsTrusted(input: AuthStaleAccessContractInput): boolean {
  return (
    !input.providerClaimsAuthoritative &&
    !input.providerClaimsStale &&
    !input.providerClaimsClientSupplied
  );
}

function isSessionExpiredByTimestamp(input: AuthStaleAccessContractInput): boolean {
  if (
    !input.sessionExpiresAt ||
    hasMalformedTimestamp(input.sessionExpiresAt) ||
    hasMalformedTimestamp(input.now)
  ) {
    return false;
  }

  return Date.parse(input.sessionExpiresAt) <= Date.parse(input.now);
}

function hasMalformedTimestamp(value: string | undefined): boolean {
  if (value === undefined) {
    return false;
  }

  return Number.isNaN(Date.parse(value));
}

function resolveAuthStaleAccessDecision(input: {
  readonly blockers: readonly AuthStaleAccessBlocker[];
  readonly mustAskUserNow: boolean;
}): AuthStaleAccessDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockers.length > 0) {
    return "stale_access_blocked";
  }

  return "anti_stale_contract_ready";
}

function blocker(code: AuthStaleAccessBlockerCode): AuthStaleAccessBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksAccess: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
