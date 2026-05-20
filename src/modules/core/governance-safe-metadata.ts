import {
  createSafeMetadata,
  mergeSafeMetadata,
} from "./safe-metadata.js";
import type {
  SafeMetadata,
  SafeMetadataProfile,
} from "./safe-metadata.js";

export type GovernanceSafeMetadataKey =
  | "surface"
  | "action"
  | "permission"
  | "outcome"
  | "reasonCode"
  | "targetFamily"
  | "organizationId"
  | "actorUserId"
  | "correlationId"
  | "tenantScoped"
  | "dataScope"
  | "supportAccessReasonCode"
  | "supportTicketIdPresent"
  | "supportTicketIdHash"
  | "supportGrantStatus"
  | "supportGrantScopeCount"
  | "expiresAtPresent"
  | "timeScoped"
  | "redactedByDefault"
  | "projectionMode"
  | "projectionFieldCount"
  | "filterCount"
  | "forbiddenFieldCount"
  | "forbiddenFilterCount"
  | "droppedFieldCount"
  | "droppedFilterCount"
  | "ignoredTenantFilter"
  | "pageLimit"
  | "pageLimitCapped"
  | "pageWalkDepth"
  | "pageWalkDepthExceeded"
  | "cursorRequested"
  | "cursorValid"
  | "cursorOutcome"
  | "cursorBound"
  | "exportFormat"
  | "exportRuntimeImplemented"
  | "storageObjectCreated"
  | "signedUrlCreated"
  | "queueJobCreated"
  | "providerCallPerformed"
  | "rawClinicalContentIncluded"
  | "clinicalContentIncluded"
  | "rawPayloadIncluded"
  | "promptIncluded"
  | "paymentDataIncluded"
  | "secretIncluded"
  | "urlIncluded"
  | "crossTenantDataIncluded"
  | "targetExistsDisclosed"
  | "foreignTenantMetadataReturned"
  | "providerBacked"
  | "databaseQueryPerformed"
  | "externalApiCalled"
  | "realDataRequired";

export type GovernanceSafeMetadata = SafeMetadata<GovernanceSafeMetadataKey>;

export const GOVERNANCE_SAFE_METADATA_ALLOWED_KEYS = [
  "surface",
  "action",
  "permission",
  "outcome",
  "reasonCode",
  "targetFamily",
  "organizationId",
  "actorUserId",
  "correlationId",
  "tenantScoped",
  "dataScope",
  "supportAccessReasonCode",
  "supportTicketIdPresent",
  "supportTicketIdHash",
  "supportGrantStatus",
  "supportGrantScopeCount",
  "expiresAtPresent",
  "timeScoped",
  "redactedByDefault",
  "projectionMode",
  "projectionFieldCount",
  "filterCount",
  "forbiddenFieldCount",
  "forbiddenFilterCount",
  "droppedFieldCount",
  "droppedFilterCount",
  "ignoredTenantFilter",
  "pageLimit",
  "pageLimitCapped",
  "pageWalkDepth",
  "pageWalkDepthExceeded",
  "cursorRequested",
  "cursorValid",
  "cursorOutcome",
  "cursorBound",
  "exportFormat",
  "exportRuntimeImplemented",
  "storageObjectCreated",
  "signedUrlCreated",
  "queueJobCreated",
  "providerCallPerformed",
  "rawClinicalContentIncluded",
  "clinicalContentIncluded",
  "rawPayloadIncluded",
  "promptIncluded",
  "paymentDataIncluded",
  "secretIncluded",
  "urlIncluded",
  "crossTenantDataIncluded",
  "targetExistsDisclosed",
  "foreignTenantMetadataReturned",
  "providerBacked",
  "databaseQueryPerformed",
  "externalApiCalled",
  "realDataRequired",
] as const satisfies readonly GovernanceSafeMetadataKey[];

export const GOVERNANCE_SAFE_METADATA_PROFILE = {
  profileName: "governance_surface_safe",
  allowedKeys: GOVERNANCE_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<GovernanceSafeMetadataKey>;

export function createGovernanceSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): GovernanceSafeMetadata {
  return createSafeMetadata(metadata, GOVERNANCE_SAFE_METADATA_PROFILE);
}

export function mergeGovernanceSafeMetadata(
  ...entries: readonly (Readonly<Record<string, unknown>> | undefined)[]
): GovernanceSafeMetadata {
  return mergeSafeMetadata(GOVERNANCE_SAFE_METADATA_PROFILE, ...entries);
}
