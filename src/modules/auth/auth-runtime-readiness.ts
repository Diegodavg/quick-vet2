export type AuthRuntimeEnvironment = "development" | "test" | "staging" | "production";

export type AuthRuntimeReadinessDecision =
  | "local_contract_ready"
  | "real_data_blocked"
  | "production_blocked";

export type AuthRuntimeBlockerCode =
  | "real_auth_provider_missing"
  | "local_auth_allowed_in_production"
  | "server_session_not_required"
  | "session_expiry_validation_missing"
  | "server_tenant_scope_missing"
  | "active_membership_not_required"
  | "rbac_permission_matrix_missing"
  | "role_profile_boundary_missing"
  | "clinical_profile_validation_missing"
  | "cross_tenant_read_not_blocked"
  | "cross_tenant_write_not_blocked"
  | "cross_tenant_rag_not_blocked"
  | "admin_support_scope_missing"
  | "audit_metadata_not_minimized"
  | "raw_sensitive_logging_allowed"
  | "real_data_requested";

export interface AuthRuntimeReadinessInput {
  readonly environment: AuthRuntimeEnvironment;
  readonly realAuthProviderConfigured: boolean;
  readonly localAuthAllowed: boolean;
  readonly serverSessionRequired: boolean;
  readonly sessionExpiryValidationRequired: boolean;
  readonly serverTenantScopeRequired: boolean;
  readonly serverTenantScopeResolved: boolean;
  readonly activeMembershipRequired: boolean;
  readonly rbacPermissionMatrixDeclared: boolean;
  readonly roleProfileBoundaryEnforced: boolean;
  readonly clinicalProfileValidationRequired: boolean;
  readonly crossTenantReadBlocked: boolean;
  readonly crossTenantWriteBlocked: boolean;
  readonly crossTenantRagBlocked: boolean;
  readonly adminSupportTenantScoped: boolean;
  readonly auditMetadataOnly: boolean;
  readonly rawSensitiveLoggingAllowed: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuthRuntimeBlocker {
  readonly code: AuthRuntimeBlockerCode;
  readonly requiredAction: string;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuthRuntimeSafeSummary {
  readonly decision: AuthRuntimeReadinessDecision;
  readonly blockerCount: number;
  readonly blocksRealDataCount: number;
  readonly blocksProductionCount: number;
  readonly localEvidenceCount: number;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
}

export interface AuthRuntimeReadinessResult {
  readonly decision: AuthRuntimeReadinessDecision;
  readonly canContinueLocally: boolean;
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly mustAskUserNow: boolean;
  readonly blockers: readonly AuthRuntimeBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuthRuntimeSafeSummary;
}

export const AUTH_RUNTIME_READINESS_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  realClinicalDataRequired: false,
  realTenantDataRequired: false,
  deterministicOnly: true,
} as const;

const BLOCKER_ACTIONS: Record<AuthRuntimeBlockerCode, string> = {
  real_auth_provider_missing:
    "Configure a real auth provider contract before hosted staging, production, or real data use.",
  local_auth_allowed_in_production:
    "Block local_dev auth in staging, preview, production, and any production-like runtime.",
  server_session_not_required:
    "Require a server-resolved authenticated session before protected app, API, file, billing, audit, and WhatsApp actions.",
  session_expiry_validation_missing:
    "Validate session expiry server-side and fail closed for missing, expired, revoked, or malformed expiration timestamps.",
  server_tenant_scope_missing:
    "Resolve organization scope on the server from session, membership, route context, provider mapping, or target resource.",
  active_membership_not_required:
    "Require an active membership for the target organization before tenant data access.",
  rbac_permission_matrix_missing:
    "Declare RBAC permissions for organization, members, billing, WhatsApp, files, clinical, audit, and admin actions.",
  role_profile_boundary_missing:
    "Keep organization role separate from clinical profile; never infer CRMV, student status, or attendant link from role alone.",
  clinical_profile_validation_missing:
    "Require CRMV, student, or organization-link validation before clinical authority.",
  cross_tenant_read_not_blocked:
    "Deny cross-tenant reads before projection and without revealing whether the target tenant exists.",
  cross_tenant_write_not_blocked:
    "Deny cross-tenant writes before mutation and audit the denial with minimized metadata.",
  cross_tenant_rag_not_blocked:
    "Require tenant-scoped RAG/source filters before any retrieval for clinical support.",
  admin_support_scope_missing:
    "Require tenant-scoped, justified, time-bounded, audited support access for admin/support users.",
  audit_metadata_not_minimized:
    "Keep audit events metadata-only and exclude raw clinical, file, phone, payment, provider, token, and prompt values.",
  raw_sensitive_logging_allowed:
    "Disable raw sensitive logging before any data from tutors, animals, exams, files, prompts, providers, or payments.",
  real_data_requested:
    "Ask the user before connecting real auth, importing real users, processing real clinical data, or enabling production traffic.",
};

export function evaluateAuthRuntimeReadiness(
  input: AuthRuntimeReadinessInput,
): AuthRuntimeReadinessResult {
  const blockers = buildAuthRuntimeBlockers(input);
  const productionBlockers = blockers.filter((blocker) => blocker.blocksProduction);
  const realDataBlockers = blockers.filter((blocker) => blocker.blocksRealData);
  const mustAskUserNow = Boolean(input.realDataRequested || input.productionUseRequested);
  const canUseRealData = realDataBlockers.length === 0 && !mustAskUserNow;
  const productionAllowed =
    input.environment === "production" &&
    productionBlockers.length === 0 &&
    canUseRealData &&
    input.realAuthProviderConfigured;
  const canContinueLocally =
    !mustAskUserNow &&
    blockers.some((blocker) => blocker.code !== "real_data_requested");
  const decision = resolveAuthRuntimeDecision({
    productionAllowed,
    realDataBlockers: realDataBlockers.length,
    productionBlockers: productionBlockers.length,
    mustAskUserNow,
  });

  return {
    decision,
    canContinueLocally,
    canUseRealData,
    productionAllowed,
    mustAskUserNow,
    blockers,
    requiredActions: uniqueStrings(blockers.map((blocker) => blocker.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      blocksRealDataCount: realDataBlockers.length,
      blocksProductionCount: productionBlockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      canContinueLocally,
      canUseRealData,
      productionAllowed,
    },
  };
}

export function buildDefaultQuickVetAuthRuntimeReadiness(): AuthRuntimeReadinessResult {
  return evaluateAuthRuntimeReadiness({
    environment: "development",
    realAuthProviderConfigured: false,
    localAuthAllowed: true,
    serverSessionRequired: true,
    sessionExpiryValidationRequired: true,
    serverTenantScopeRequired: true,
    serverTenantScopeResolved: false,
    activeMembershipRequired: true,
    rbacPermissionMatrixDeclared: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileValidationRequired: true,
    crossTenantReadBlocked: true,
    crossTenantWriteBlocked: true,
    crossTenantRagBlocked: true,
    adminSupportTenantScoped: false,
    auditMetadataOnly: true,
    rawSensitiveLoggingAllowed: false,
    localEvidence: [
      "auth policy",
      "local auth guard",
      "organization RBAC policy",
      "clinical access policy",
    ],
  });
}

function buildAuthRuntimeBlockers(
  input: AuthRuntimeReadinessInput,
): readonly AuthRuntimeBlocker[] {
  const blockers: AuthRuntimeBlocker[] = [];
  const productionLike = input.environment === "staging" || input.environment === "production";

  if (!input.realAuthProviderConfigured) {
    blockers.push(buildBlocker("real_auth_provider_missing"));
  }

  if (productionLike && input.localAuthAllowed) {
    blockers.push(buildBlocker("local_auth_allowed_in_production"));
  }

  if (!input.serverSessionRequired) {
    blockers.push(buildBlocker("server_session_not_required"));
  }

  if (!input.sessionExpiryValidationRequired) {
    blockers.push(buildBlocker("session_expiry_validation_missing"));
  }

  if (!input.serverTenantScopeRequired || !input.serverTenantScopeResolved) {
    blockers.push(buildBlocker("server_tenant_scope_missing"));
  }

  if (!input.activeMembershipRequired) {
    blockers.push(buildBlocker("active_membership_not_required"));
  }

  if (!input.rbacPermissionMatrixDeclared) {
    blockers.push(buildBlocker("rbac_permission_matrix_missing"));
  }

  if (!input.roleProfileBoundaryEnforced) {
    blockers.push(buildBlocker("role_profile_boundary_missing"));
  }

  if (!input.clinicalProfileValidationRequired) {
    blockers.push(buildBlocker("clinical_profile_validation_missing"));
  }

  if (!input.crossTenantReadBlocked) {
    blockers.push(buildBlocker("cross_tenant_read_not_blocked"));
  }

  if (!input.crossTenantWriteBlocked) {
    blockers.push(buildBlocker("cross_tenant_write_not_blocked"));
  }

  if (!input.crossTenantRagBlocked) {
    blockers.push(buildBlocker("cross_tenant_rag_not_blocked"));
  }

  if (!input.adminSupportTenantScoped) {
    blockers.push(buildBlocker("admin_support_scope_missing"));
  }

  if (!input.auditMetadataOnly) {
    blockers.push(buildBlocker("audit_metadata_not_minimized"));
  }

  if (input.rawSensitiveLoggingAllowed) {
    blockers.push(buildBlocker("raw_sensitive_logging_allowed"));
  }

  if (input.realDataRequested || input.productionUseRequested) {
    blockers.push(buildBlocker("real_data_requested"));
  }

  return blockers;
}

function buildBlocker(code: AuthRuntimeBlockerCode): AuthRuntimeBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksRealData: true,
    blocksProduction: true,
  };
}

function resolveAuthRuntimeDecision(input: {
  readonly productionAllowed: boolean;
  readonly realDataBlockers: number;
  readonly productionBlockers: number;
  readonly mustAskUserNow: boolean;
}): AuthRuntimeReadinessDecision {
  if (input.productionAllowed) {
    return "local_contract_ready";
  }

  if (input.mustAskUserNow || input.productionBlockers > 0) {
    return "production_blocked";
  }

  if (input.realDataBlockers > 0) {
    return "real_data_blocked";
  }

  return "local_contract_ready";
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
