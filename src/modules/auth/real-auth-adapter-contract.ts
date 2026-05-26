import type { AuthProvider } from "./types.js";

export type RealAuthProvider = Exclude<AuthProvider, "local_dev" | "unknown">;

export type RealAuthSessionStrategy =
  | "managed_provider_session"
  | "database_session"
  | "jwt_session";

export type RealAuthAdapterContractDecision =
  | "provider_free_contract_ready"
  | "blocked_before_real_data"
  | "must_ask_user";

export type RealAuthAdapterContractBlockerCode =
  | "unsupported_provider"
  | "real_provider_not_configured"
  | "server_session_missing"
  | "session_expiry_validation_missing"
  | "tenant_scope_missing"
  | "membership_sync_missing"
  | "rbac_mapping_missing"
  | "role_profile_boundary_missing"
  | "clinical_profile_boundary_missing"
  | "user_editable_metadata_authoritative"
  | "custom_permission_claims_missing"
  | "provider_secret_exposure"
  | "raw_provider_payload_logging_allowed"
  | "jwt_session_not_revocable"
  | "cost_or_credentials_required"
  | "real_data_requested"
  | "production_requested";

export type AuthProviderCandidateDecision =
  | "recommended_for_mvp"
  | "viable_with_controls"
  | "hold_for_later";

export type AuthProviderCriterionId =
  | "nextjs_server_session"
  | "b2b_organization_support"
  | "server_rbac_permissions"
  | "tenant_data_model_control"
  | "clinical_profile_boundary"
  | "lgpd_audit_control"
  | "speed_to_mvp"
  | "lock_in_control"
  | "cost_predictability";

export interface RealAuthAdapterContractInput {
  readonly provider: RealAuthProvider | "unknown";
  readonly realProviderConfigured: boolean;
  readonly sessionStrategy: RealAuthSessionStrategy;
  readonly serverSessionResolved: boolean;
  readonly sessionExpiryValidated: boolean;
  readonly activeOrganizationResolvedServerSide: boolean;
  readonly membershipSyncedServerSide: boolean;
  readonly rbacPermissionMappingDeclared: boolean;
  readonly customPermissionClaimsServerReadable: boolean;
  readonly roleProfileBoundaryEnforced: boolean;
  readonly clinicalProfileValidationExternalized: boolean;
  readonly userEditableMetadataAuthoritative: boolean;
  readonly providerSecretsServerSideOnly: boolean;
  readonly auditMetadataOnly: boolean;
  readonly rawProviderPayloadLoggingAllowed: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface RealAuthAdapterContractBlocker {
  readonly code: RealAuthAdapterContractBlockerCode;
  readonly requiredAction: string;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface RealAuthAdapterSafeSummary {
  readonly provider: RealAuthProvider | "unknown";
  readonly decision: RealAuthAdapterContractDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly providerFree: true;
}

export interface RealAuthAdapterContractResult {
  readonly provider: RealAuthProvider | "unknown";
  readonly decision: RealAuthAdapterContractDecision;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly mustAskUserNow: boolean;
  readonly blockers: readonly RealAuthAdapterContractBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: RealAuthAdapterSafeSummary;
}

export interface AuthProviderCriterionScore {
  readonly id: AuthProviderCriterionId;
  readonly weight: number;
  readonly score: 1 | 2 | 3 | 4 | 5;
}

export interface AuthProviderCandidate {
  readonly provider: RealAuthProvider;
  readonly decision: AuthProviderCandidateDecision;
  readonly score: number;
  readonly sourceReviewedAt: "2026-05-21";
  readonly strengths: readonly string[];
  readonly cautions: readonly string[];
  readonly requiredControls: readonly string[];
  readonly criteria: readonly AuthProviderCriterionScore[];
}

export const REAL_AUTH_ADAPTER_CONTRACT_BOUNDARY = {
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
} as const;

const SUPPORTED_REAL_AUTH_PROVIDERS: readonly RealAuthProvider[] = [
  "clerk",
  "supabase",
  "authjs",
];

const BLOCKER_ACTIONS: Record<RealAuthAdapterContractBlockerCode, string> = {
  unsupported_provider:
    "Choose a supported real auth provider candidate before implementing an adapter.",
  real_provider_not_configured:
    "Keep real data blocked until the selected auth provider is configured with reviewed credentials.",
  server_session_missing:
    "Resolve and validate authenticated sessions server-side before any protected app or API action.",
  session_expiry_validation_missing:
    "Validate session expiry and fail closed for expired, revoked, missing, or malformed sessions.",
  tenant_scope_missing:
    "Derive active organization or target tenant scope on the server before RBAC, files, billing, audit, WhatsApp, RAG, or clinical support.",
  membership_sync_missing:
    "Sync provider identity to an internal active membership before tenant access.",
  rbac_mapping_missing:
    "Map provider roles or claims to QuickVet Pro organization permissions before route execution.",
  role_profile_boundary_missing:
    "Keep organization role separate from veterinarian, student, or attendant clinical validation.",
  clinical_profile_boundary_missing:
    "Store CRMV, RA, or organization-link validation in the internal clinical profile flow, not as raw provider authority.",
  user_editable_metadata_authoritative:
    "Do not trust user-editable provider metadata for authorization, tenant, clinical authority, or billing gates.",
  custom_permission_claims_missing:
    "Expose server-readable permission claims or query internal permissions before protected actions.",
  provider_secret_exposure:
    "Keep provider secrets, service keys, signing secrets, and webhook secrets server-side only.",
  raw_provider_payload_logging_allowed:
    "Log only allow-listed auth metadata; never log raw provider payloads, tokens, cookies, headers, emails, phone numbers, or clinical data.",
  jwt_session_not_revocable:
    "Use database-backed sessions, provider revocation checks, or a server-side revocation strategy before clinical real-data use.",
  cost_or_credentials_required:
    "Ask the user before actions that require paid provider features, live credentials, hosted tenants, or production traffic.",
  real_data_requested:
    "Ask the user before importing real users, organizations, clinical profiles, memberships, or provider sessions.",
  production_requested:
    "Ask the user before enabling production auth, public middleware, or real customer traffic.",
};

export const AUTH_PROVIDER_CANDIDATES = [
  providerCandidate({
    provider: "clerk",
    decision: "recommended_for_mvp",
    strengths: [
      "Fastest path for B2B SaaS onboarding with hosted user and organization management.",
      "Built-in organization membership model helps clinic teams, owners, admins, clinicians, attendants, and students.",
      "Next.js integration is mature enough for server-side session checks in the future adapter.",
    ],
    cautions: [
      "Vendor lock-in and pricing need owner approval before production use.",
      "Server-side authorization must use custom permissions or internal RBAC, not only UI system permissions.",
      "Clinical profile validation still belongs to QuickVet Pro, not to Clerk roles.",
    ],
    requiredControls: [
      "Map Clerk organization roles/permissions into QuickVet Pro OrganizationPermission.",
      "Persist clinical validation, billing, trial, audit, and tenant state internally.",
      "Keep Clerk secrets server-side and redact provider payloads in audit metadata.",
    ],
    criteria: [
      criterion("nextjs_server_session", 14, 5),
      criterion("b2b_organization_support", 12, 5),
      criterion("server_rbac_permissions", 10, 4),
      criterion("tenant_data_model_control", 18, 3),
      criterion("clinical_profile_boundary", 12, 5),
      criterion("lgpd_audit_control", 10, 3),
      criterion("speed_to_mvp", 10, 5),
      criterion("lock_in_control", 6, 2),
      criterion("cost_predictability", 8, 3),
    ],
  }),
  providerCandidate({
    provider: "supabase",
    decision: "viable_with_controls",
    strengths: [
      "Strong fit if auth, Postgres, RLS, storage, and pgvector stay in one platform.",
      "Server-side Next.js auth can use cookie-based sessions through the SSR package.",
      "Tenant isolation can align with internal Postgres/RLS design when implemented carefully.",
    ],
    cautions: [
      "Organization membership, role hierarchy, and clinic invitations must be modeled by QuickVet Pro.",
      "Supabase user metadata must not be authoritative for authorization or clinical access.",
      "SSR package and auth conventions require re-verification before implementation.",
    ],
    requiredControls: [
      "Use internal organization/membership tables with RLS as defense in depth.",
      "Use app metadata or internal tables for authorization, never user-editable metadata.",
      "Keep service role and secret keys out of client code and audit logs.",
    ],
    criteria: [
      criterion("nextjs_server_session", 14, 4),
      criterion("b2b_organization_support", 12, 2),
      criterion("server_rbac_permissions", 10, 3),
      criterion("tenant_data_model_control", 18, 5),
      criterion("clinical_profile_boundary", 12, 5),
      criterion("lgpd_audit_control", 10, 4),
      criterion("speed_to_mvp", 10, 3),
      criterion("lock_in_control", 6, 3),
      criterion("cost_predictability", 8, 4),
    ],
  }),
  providerCandidate({
    provider: "authjs",
    decision: "hold_for_later",
    strengths: [
      "Open-source and flexible when the team wants maximum control over auth flows.",
      "Database sessions can support server-side revocation and audit-friendly session records.",
      "Keeps organization/RBAC logic fully internal to QuickVet Pro.",
    ],
    cautions: [
      "More implementation effort for organizations, invitations, RBAC, session operations, and support tooling.",
      "JWT-only sessions are not enough for a clinical SaaS without a revocation strategy.",
      "Requires careful operational ownership of auth security and provider configuration.",
    ],
    requiredControls: [
      "Prefer database sessions over JWT-only sessions for clinical real-data use.",
      "Implement organization, membership, invitation, RBAC, and support workflows internally.",
      "Define revocation, session expiry, audit minimization, and incident response before real traffic.",
    ],
    criteria: [
      criterion("nextjs_server_session", 14, 4),
      criterion("b2b_organization_support", 12, 1),
      criterion("server_rbac_permissions", 10, 2),
      criterion("tenant_data_model_control", 18, 5),
      criterion("clinical_profile_boundary", 12, 5),
      criterion("lgpd_audit_control", 10, 5),
      criterion("speed_to_mvp", 10, 2),
      criterion("lock_in_control", 6, 5),
      criterion("cost_predictability", 8, 4),
    ],
  }),
] as const satisfies readonly AuthProviderCandidate[];

export function evaluateRealAuthAdapterContract(
  input: RealAuthAdapterContractInput,
): RealAuthAdapterContractResult {
  const blockers = buildRealAuthAdapterBlockers(input);
  const mustAskUserNow = Boolean(
    input.costApprovalRequired || input.realDataRequested || input.productionUseRequested,
  );
  const blockerCount = blockers.length;
  const canUseRealData =
    blockerCount === 0 &&
    input.realProviderConfigured &&
    !mustAskUserNow;
  const productionAllowed =
    canUseRealData &&
    input.productionUseRequested !== true &&
    input.realProviderConfigured;
  const canContinueLocally = !mustAskUserNow;
  const decision = resolveContractDecision({ blockerCount, mustAskUserNow });

  return {
    provider: input.provider,
    decision,
    canContinueLocally,
    canUseRealData,
    productionAllowed,
    mustAskUserNow,
    blockers,
    requiredActions: uniqueStrings(blockers.map((blocker) => blocker.requiredAction)),
    safeSummary: {
      provider: input.provider,
      decision,
      blockerCount,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      canContinueLocally,
      canUseRealData,
      productionAllowed,
      providerFree: true,
    },
  };
}

export function buildDefaultRealAuthAdapterContractInput(
  provider: RealAuthProvider = "clerk",
): RealAuthAdapterContractInput {
  return {
    provider,
    realProviderConfigured: false,
    sessionStrategy:
      provider === "authjs" ? "database_session" : "managed_provider_session",
    serverSessionResolved: true,
    sessionExpiryValidated: true,
    activeOrganizationResolvedServerSide: provider !== "authjs",
    membershipSyncedServerSide: provider !== "authjs",
    rbacPermissionMappingDeclared: provider === "clerk",
    customPermissionClaimsServerReadable: provider === "clerk",
    roleProfileBoundaryEnforced: true,
    clinicalProfileValidationExternalized: true,
    userEditableMetadataAuthoritative: false,
    providerSecretsServerSideOnly: true,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    localEvidence: [
      "auth provider candidate matrix",
      "auth route registry",
      "auth route guard",
      "auth runtime readiness",
    ],
  };
}

export function getAuthProviderCandidate(
  provider: RealAuthProvider,
): AuthProviderCandidate {
  const candidate = AUTH_PROVIDER_CANDIDATES.find(
    (item) => item.provider === provider,
  );

  if (!candidate) {
    throw new Error(`Unsupported auth provider candidate: ${provider}`);
  }

  return candidate;
}

export function getInitialAuthProviderRecommendation(): AuthProviderCandidate {
  return [...AUTH_PROVIDER_CANDIDATES].sort((left, right) => right.score - left.score)[0];
}

function buildRealAuthAdapterBlockers(
  input: RealAuthAdapterContractInput,
): readonly RealAuthAdapterContractBlocker[] {
  const blockers: RealAuthAdapterContractBlocker[] = [];

  if (!SUPPORTED_REAL_AUTH_PROVIDERS.includes(input.provider as RealAuthProvider)) {
    blockers.push(blocker("unsupported_provider"));
  }

  if (!input.realProviderConfigured) {
    blockers.push(blocker("real_provider_not_configured"));
  }

  if (!input.serverSessionResolved) {
    blockers.push(blocker("server_session_missing"));
  }

  if (!input.sessionExpiryValidated) {
    blockers.push(blocker("session_expiry_validation_missing"));
  }

  if (!input.activeOrganizationResolvedServerSide) {
    blockers.push(blocker("tenant_scope_missing"));
  }

  if (!input.membershipSyncedServerSide) {
    blockers.push(blocker("membership_sync_missing"));
  }

  if (!input.rbacPermissionMappingDeclared) {
    blockers.push(blocker("rbac_mapping_missing"));
  }

  if (!input.customPermissionClaimsServerReadable) {
    blockers.push(blocker("custom_permission_claims_missing"));
  }

  if (!input.roleProfileBoundaryEnforced) {
    blockers.push(blocker("role_profile_boundary_missing"));
  }

  if (!input.clinicalProfileValidationExternalized) {
    blockers.push(blocker("clinical_profile_boundary_missing"));
  }

  if (input.userEditableMetadataAuthoritative) {
    blockers.push(blocker("user_editable_metadata_authoritative"));
  }

  if (!input.providerSecretsServerSideOnly) {
    blockers.push(blocker("provider_secret_exposure"));
  }

  if (!input.auditMetadataOnly || input.rawProviderPayloadLoggingAllowed) {
    blockers.push(blocker("raw_provider_payload_logging_allowed"));
  }

  if (input.sessionStrategy === "jwt_session") {
    blockers.push(blocker("jwt_session_not_revocable"));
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

function blocker(code: RealAuthAdapterContractBlockerCode): RealAuthAdapterContractBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksRealData: true,
    blocksProduction: true,
  };
}

function providerCandidate(
  input: Omit<AuthProviderCandidate, "score" | "sourceReviewedAt">,
): AuthProviderCandidate {
  const weightedScore = input.criteria.reduce(
    (total, criterionScore) => total + criterionScore.weight * criterionScore.score,
    0,
  );
  const maxWeightedScore = input.criteria.reduce(
    (total, criterionScore) => total + criterionScore.weight * 5,
    0,
  );

  return {
    ...input,
    score: Math.round((weightedScore / maxWeightedScore) * 100),
    sourceReviewedAt: "2026-05-21",
  };
}

function criterion(
  id: AuthProviderCriterionId,
  weight: number,
  score: AuthProviderCriterionScore["score"],
): AuthProviderCriterionScore {
  return { id, weight, score };
}

function resolveContractDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): RealAuthAdapterContractDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "blocked_before_real_data";
  }

  return "provider_free_contract_ready";
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
