import {
  createSafeMetadata,
  mergeSafeMetadata,
  redactSafeMetadata,
} from "../core/safe-metadata.js";
import type {
  SafeMetadata,
  SafeMetadataProfile,
  SafeMetadataRedactionResult,
} from "../core/safe-metadata.js";

export type AuthSafeMetadataKey =
  | "surface"
  | "eventType"
  | "action"
  | "provider"
  | "providerCandidate"
  | "decision"
  | "outcome"
  | "allowed"
  | "reasonCode"
  | "reasonCount"
  | "blockerCount"
  | "requiredActionCount"
  | "adapterKind"
  | "routeKind"
  | "protectedRoute"
  | "requiredPermission"
  | "tenantSource"
  | "tenantEvaluated"
  | "sessionStatus"
  | "assuranceLevel"
  | "providerFree"
  | "subjectPresent"
  | "subjectTrusted"
  | "subjectHashUsed"
  | "internalUserLinkResolved"
  | "identityLinkStatus"
  | "repositoryInterfaceDeclared"
  | "repositoryImplemented"
  | "databaseQueryPerformed"
  | "candidateReady"
  | "canAuthenticateUser"
  | "tenantScoped"
  | "activeOrganizationResolvedServerSide"
  | "activeMembershipResolved"
  | "rbacMappingDeclared"
  | "roleProfileBoundaryEnforced"
  | "clinicalProfileInternal"
  | "providerRoleClinicalAuthority"
  | "localAuthAllowed"
  | "realDataRequested"
  | "costApprovalRequired"
  | "auditMetadataOnly"
  | "runtimeDecision"
  | "realSdkInstalled"
  | "middlewareInstalled"
  | "canUseRealData"
  | "productionAllowed"
  | "rawProviderPayloadIncluded"
  | "rawSubjectIncluded"
  | "membershipReturned"
  | "clinicalProfileReturned"
  | "piiIncluded"
  | "clinicalDataIncluded"
  | "credentialIncluded";

export type AuthSafeMetadata = SafeMetadata<AuthSafeMetadataKey>;

export const AUTH_SAFE_METADATA_ALLOWED_KEYS = [
  "surface",
  "eventType",
  "action",
  "provider",
  "providerCandidate",
  "decision",
  "outcome",
  "allowed",
  "reasonCode",
  "reasonCount",
  "blockerCount",
  "requiredActionCount",
  "adapterKind",
  "routeKind",
  "protectedRoute",
  "requiredPermission",
  "tenantSource",
  "tenantEvaluated",
  "sessionStatus",
  "assuranceLevel",
  "providerFree",
  "subjectPresent",
  "subjectTrusted",
  "subjectHashUsed",
  "internalUserLinkResolved",
  "identityLinkStatus",
  "repositoryInterfaceDeclared",
  "repositoryImplemented",
  "databaseQueryPerformed",
  "candidateReady",
  "canAuthenticateUser",
  "tenantScoped",
  "activeOrganizationResolvedServerSide",
  "activeMembershipResolved",
  "rbacMappingDeclared",
  "roleProfileBoundaryEnforced",
  "clinicalProfileInternal",
  "providerRoleClinicalAuthority",
  "localAuthAllowed",
  "realDataRequested",
  "costApprovalRequired",
  "auditMetadataOnly",
  "runtimeDecision",
  "realSdkInstalled",
  "middlewareInstalled",
  "canUseRealData",
  "productionAllowed",
  "rawProviderPayloadIncluded",
  "rawSubjectIncluded",
  "membershipReturned",
  "clinicalProfileReturned",
  "piiIncluded",
  "clinicalDataIncluded",
  "credentialIncluded",
] as const satisfies readonly AuthSafeMetadataKey[];

export const AUTH_SAFE_METADATA_PROFILE = {
  profileName: "auth_safe_metadata",
  allowedKeys: AUTH_SAFE_METADATA_ALLOWED_KEYS,
  additionalForbiddenKeyMarkers: [
    "claim",
    "displayname",
    "identityid",
    "metadata",
    "name",
    "sessionid",
    "subject",
    "userid",
  ],
  maxStringLength: 80,
} as const satisfies SafeMetadataProfile<AuthSafeMetadataKey>;

export const AUTH_SAFE_METADATA_BOUNDARY = {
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
  piiAllowed: false,
} as const;

export function redactAuthSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): SafeMetadataRedactionResult<AuthSafeMetadataKey> {
  return redactSafeMetadata(metadata, AUTH_SAFE_METADATA_PROFILE);
}

export function createAuthSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): AuthSafeMetadata {
  return createSafeMetadata(metadata, AUTH_SAFE_METADATA_PROFILE);
}

export function mergeAuthSafeMetadata(
  ...entries: readonly (Readonly<Record<string, unknown>> | undefined)[]
): AuthSafeMetadata {
  return mergeSafeMetadata(AUTH_SAFE_METADATA_PROFILE, ...entries);
}
