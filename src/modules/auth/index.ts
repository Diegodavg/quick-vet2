export type {
  AuthProviderAdapter,
  AuthProviderAdapterError,
  AuthProviderAdapterErrorCode,
  AuthProviderSessionFailure,
  AuthProviderSessionRequest,
  AuthProviderSessionResult,
  AuthProviderSessionSuccess,
  AuthProviderSignOutFailure,
  AuthProviderSignOutRequest,
  AuthProviderSignOutResult,
  AuthProviderSignOutSuccess,
  AuthProviderUserFailure,
  AuthProviderUserResult,
  AuthProviderUserSuccess,
} from "./provider-adapter.js";

export type {
  AuthFailureReason,
  AuthPolicyDecision,
  AuthPolicyOptions,
  AuthProvider,
  AuthRequestContext,
  AuthSession,
  AuthSessionStatus,
  AuthenticatedIdentity,
  SessionAssuranceLevel,
  SessionPrincipal,
} from "./types.js";

export type {
  AuthRuntimeBlocker,
  AuthRuntimeBlockerCode,
  AuthRuntimeEnvironment,
  AuthRuntimeReadinessDecision,
  AuthRuntimeReadinessInput,
  AuthRuntimeReadinessResult,
  AuthRuntimeSafeSummary,
} from "./auth-runtime-readiness.js";

export type {
  AuthRouteGuardDecision,
  AuthRouteGuardInput,
  AuthRouteGuardOutcome,
  AuthRouteGuardReason,
  AuthRouteGuardRoute,
  AuthRouteGuardSafeMetadataKey,
  AuthRouteKind,
  AuthRouteTenantScope,
  AuthRouteTenantScopeSource,
} from "./auth-route-guard.js";

export type {
  AuthStaleAccessBlocker,
  AuthStaleAccessBlockerCode,
  AuthStaleAccessContractInput,
  AuthStaleAccessContractResult,
  AuthStaleAccessDecision,
  AuthStaleAccessMembershipStatus,
  AuthStaleAccessSafeSummary,
  AuthStaleAccessSessionStatus,
} from "./auth-stale-access-contract.js";

export type {
  AuthRouteRegistryEntry,
  AuthRouteRegistryPath,
  AuthRouteRegistrySummary,
  AuthRouteRegistrySurface,
} from "./auth-route-registry.js";

export type {
  AuthProviderCandidate,
  AuthProviderCandidateDecision,
  AuthProviderCriterionId,
  AuthProviderCriterionScore,
  RealAuthAdapterContractBlocker,
  RealAuthAdapterContractBlockerCode,
  RealAuthAdapterContractDecision,
  RealAuthAdapterContractInput,
  RealAuthAdapterContractResult,
  RealAuthAdapterSafeSummary,
  RealAuthProvider,
  RealAuthSessionStrategy,
} from "./real-auth-adapter-contract.js";

export type {
  AuthProviderSelectionAdapterKind,
  AuthProviderSelectionDecision,
  AuthProviderSelectionInput,
  AuthProviderSelectionOutcome,
  AuthProviderSelectionReasonCode,
  AuthProviderSelectionSafeSummary,
} from "./auth-provider-selection.js";

export type {
  AuthAuditEventAction,
  AuthAuditEventBlocker,
  AuthAuditEventBlockerCode,
  AuthAuditEventContractInput,
  AuthAuditEventContractResult,
  AuthAuditEventDecision,
  AuthAuditEventSafeSummary,
} from "./auth-audit-event-contract.js";

export type {
  AuthSafeMetadata,
  AuthSafeMetadataKey,
} from "./auth-safe-metadata.js";

export type {
  InternalIdentityMappingCandidate,
  ProviderIdentityClaimSource,
  ProviderIdentityMappingBlocker,
  ProviderIdentityMappingBlockerCode,
  ProviderIdentityMappingDecision,
  ProviderIdentityMappingInput,
  ProviderIdentityMappingResult,
  ProviderIdentityMappingSafeSummary,
} from "./provider-identity-mapping.js";

export type {
  ProviderIdentityLinkStatus,
  ProviderIdentityRepositoryBlocker,
  ProviderIdentityRepositoryBlockerCode,
  ProviderIdentityRepositoryContractInput,
  ProviderIdentityRepositoryContractResult,
  ProviderIdentityRepositoryDecision,
  ProviderIdentityRepositorySafeSummary,
} from "./provider-identity-repository-contract.js";

export {
  buildAuthProviderError,
  mapAuthFailureToAdapterError,
} from "./provider-adapter.js";

export type { LocalAuthAdapterOptions } from "./local-auth-adapter.js";

export {
  LocalAuthAdapter,
  createLocalAuthAdapter,
} from "./local-auth-adapter.js";

export type {
  LocalAuthGuardAllowedDecision,
  LocalAuthGuardDecision,
  LocalAuthGuardDeniedDecision,
  LocalAuthGuardFailureCode,
  LocalAuthRuntimeCategory,
  LocalAuthRuntimeGuardInput,
} from "./local-auth-guard.js";

export {
  LocalAuthProductionGuardError,
  assertLocalAuthRuntimeAllowed,
  evaluateLocalAuthRuntimeGuard,
  getLocalAuthRuntimeCategory,
  isLocalAuthRuntimeAllowed,
} from "./local-auth-guard.js";

export {
  DEFAULT_DEV_SESSION_ID,
  DEV_AUTH_CLINICAL_PROFILES,
  DEV_AUTH_EXPIRED_AT,
  DEV_AUTH_FIXTURE_EXPIRES_AT,
  DEV_AUTH_FIXTURE_NOW,
  DEV_AUTH_IDENTITIES,
  DEV_AUTH_MEMBERSHIPS,
  DEV_AUTH_ORGANIZATIONS,
  DEV_AUTH_ORGANIZATION_IDS,
  DEV_AUTH_SESSIONS,
  DEV_AUTH_SESSION_IDS,
  DEV_AUTH_USER_IDS,
  DEV_AUTH_USER_PROFILES,
  findDevSessionFixture,
} from "./dev-session-fixtures.js";

export {
  buildSessionPrincipal,
  decideAuthAccess,
  hasSessionMembership,
  isAuthenticatedSession,
  isSessionExpired,
  isSessionTimestampMalformed,
} from "./auth-policy.js";

export {
  AUTH_RUNTIME_READINESS_BOUNDARY,
  buildDefaultQuickVetAuthRuntimeReadiness,
  evaluateAuthRuntimeReadiness,
} from "./auth-runtime-readiness.js";

export {
  AUTH_ROUTE_GUARD_BOUNDARY,
  createAuthRouteGuardSafeMetadata,
  evaluateAuthRouteGuard,
} from "./auth-route-guard.js";

export {
  AUTH_STALE_ACCESS_CONTRACT_BOUNDARY,
  buildDefaultAuthStaleAccessContractInput,
  evaluateAuthStaleAccessContract,
} from "./auth-stale-access-contract.js";

export {
  AUTH_ROUTE_REGISTRY,
  AUTH_ROUTE_REGISTRY_BOUNDARY,
  getAuthRouteRegistryEntry,
  getAuthRouteRegistrySummary,
  listAuthRouteRegistryEntries,
  listAuthRouteRegistryPermissions,
} from "./auth-route-registry.js";

export {
  AUTH_PROVIDER_CANDIDATES,
  REAL_AUTH_ADAPTER_CONTRACT_BOUNDARY,
  buildDefaultRealAuthAdapterContractInput,
  evaluateRealAuthAdapterContract,
  getAuthProviderCandidate,
  getInitialAuthProviderRecommendation,
} from "./real-auth-adapter-contract.js";

export {
  AUTH_PROVIDER_SELECTION_BOUNDARY,
  UnavailableRealAuthAdapter,
  createUnavailableRealAuthAdapter,
  selectAuthProviderAdapter,
} from "./auth-provider-selection.js";

export {
  AUTH_AUDIT_EVENT_CONTRACT_BOUNDARY,
  buildDefaultAuthAuditEventContractInput,
  evaluateAuthAuditEventContract,
} from "./auth-audit-event-contract.js";

export {
  AUTH_SAFE_METADATA_ALLOWED_KEYS,
  AUTH_SAFE_METADATA_BOUNDARY,
  AUTH_SAFE_METADATA_PROFILE,
  createAuthSafeMetadata,
  mergeAuthSafeMetadata,
  redactAuthSafeMetadata,
} from "./auth-safe-metadata.js";

export {
  PROVIDER_IDENTITY_MAPPING_BOUNDARY,
  buildDefaultProviderIdentityMappingInput,
  evaluateProviderIdentityMapping,
} from "./provider-identity-mapping.js";

export {
  PROVIDER_IDENTITY_REPOSITORY_CONTRACT_BOUNDARY,
  buildDefaultProviderIdentityRepositoryContractInput,
  evaluateProviderIdentityRepositoryContract,
} from "./provider-identity-repository-contract.js";
