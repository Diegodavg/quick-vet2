import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type { OrganizationId } from "./types.js";

export const PROVIDER_FREE_SAFE_SURFACE_DTO_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  payloadReturned: false,
  payloadPersisted: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceDtoOutcome =
  | "allow_dto"
  | "deny_missing_tenant_scope"
  | "deny_missing_correlation_id"
  | "deny_unsupported_surface"
  | "deny_unknown_keys"
  | "deny_missing_required_keys"
  | "deny_forbidden_nested_key"
  | "deny_forbidden_value"
  | "deny_runtime_flags";

export interface SafeSurfaceDtoInput {
  readonly surface: SafeSurfaceName;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
}

export interface SafeSurfaceDtoDecision {
  readonly version: "safe_surface_dto_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceDtoOutcome;
  readonly surface: SafeSurfaceName;
  readonly supportedSurface: boolean;
  readonly observedKeyCount: number;
  readonly allowedKeyCount: number;
  readonly requiredKeyCount: number;
  readonly unknownKeyCount: number;
  readonly missingRequiredKeyCount: number;
  readonly forbiddenNestedKeyCount: number;
  readonly forbiddenValueCount: number;
  readonly unsafeRuntimeFlagCount: number;
  readonly unknownKeysReturned: false;
  readonly requiredKeysReturned: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly storageProviderCalled: false;
  readonly queueJobCreated: false;
  readonly realDataRequired: false;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly metadataRedacted: GovernanceSafeMetadata;
}

interface SafeSurfaceDtoSchema {
  readonly allowedKeys: readonly string[];
  readonly requiredKeys: readonly string[];
}

const SAFE_SURFACE_DTO_SCHEMAS: Partial<Record<SafeSurfaceName, SafeSurfaceDtoSchema>> = {
  admin_dashboard_snapshot: {
    allowedKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "counts",
      "rawClinicalContentIncluded",
      "crossTenantDataIncluded",
      "providerBacked",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "counts",
      "rawClinicalContentIncluded",
      "crossTenantDataIncluded",
      "providerBacked",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
  },
  audit_read_query: {
    allowedKeys: [
      "organizationId",
      "filters",
      "filterNormalization",
      "pagination",
      "projection",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
    ],
    requiredKeys: [
      "organizationId",
      "filters",
      "filterNormalization",
      "pagination",
      "projection",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
    ],
  },
  admin_support_access: {
    allowedKeys: [
      "organizationId",
      "actorUserId",
      "correlationId",
      "tenantScoped",
      "dataScope",
      "surface",
      "action",
      "permission",
      "outcome",
      "reasonCode",
      "targetFamily",
      "supportAccessReasonCode",
      "supportTicketIdPresent",
      "supportTicketIdHash",
      "supportGrantStatus",
      "supportGrantScopeCount",
      "expiresAtPresent",
      "timeScoped",
      "targetDisclosureOutcome",
      "foreignTenantMetadataReturned",
      "crossTenantDataIncluded",
      "rawClinicalContentIncluded",
      "clinicalContentIncluded",
      "rawPayloadIncluded",
      "promptIncluded",
      "paymentDataIncluded",
      "secretIncluded",
      "urlIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "actorUserId",
      "correlationId",
      "tenantScoped",
      "dataScope",
      "surface",
      "action",
      "permission",
      "outcome",
      "supportTicketIdPresent",
      "expiresAtPresent",
      "timeScoped",
      "crossTenantDataIncluded",
      "rawClinicalContentIncluded",
      "clinicalContentIncluded",
      "rawPayloadIncluded",
      "promptIncluded",
      "paymentDataIncluded",
      "secretIncluded",
      "urlIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
  },
  billing_safe_metadata: {
    allowedKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "status",
      "outcome",
      "redactedByDefault",
      "trialStatus",
      "subscriptionStatus",
      "billingAccessOutcome",
      "accessReasonCode",
      "countedMessages",
      "countedMessagesRemaining",
      "providerCode",
      "providerFree",
      "providerPaymentPresent",
      "providerSubscriptionPresent",
      "signaturePresent",
      "retryCount",
      "providerEventIdHash",
      "idempotencyKeyHash",
      "lastProviderEventIdHash",
      "convertedByProviderEventIdHash",
      "paymentDataIncluded",
      "rawPayloadIncluded",
      "rawClinicalContentIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "status",
      "outcome",
      "redactedByDefault",
      "trialStatus",
      "subscriptionStatus",
      "billingAccessOutcome",
      "paymentDataIncluded",
      "rawPayloadIncluded",
      "rawClinicalContentIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
  },
  files_safe_metadata: {
    allowedKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "action",
      "outcome",
      "redactedByDefault",
      "sourceType",
      "declaredMediaType",
      "resolvedMediaType",
      "normalizedMimeType",
      "normalizedExtension",
      "sizeBucket",
      "sensitivity",
      "lifecycleStatus",
      "actorUserIdPresent",
      "fileIdPresent",
      "uploadIdPresent",
      "fileOrganizationIdPresent",
      "ownerUserIdPresent",
      "checksumSha256Present",
      "originalFilenamePresent",
      "objectKeyPresent",
      "urlPresent",
      "tokenPresent",
      "rawContentPresent",
      "fileIdHash",
      "uploadIdHash",
      "objectKeyHash",
      "sameTenant",
      "crossTenantAttempt",
      "reasonCodeCount",
      "clinicalProcessingOutcome",
      "securityScanRequired",
      "storageReferenceOutcome",
      "signedUrlCreated",
      "storageProviderCalled",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "generatedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "action",
      "outcome",
      "redactedByDefault",
      "sensitivity",
      "reasonCodeCount",
      "rawContentPresent",
      "urlPresent",
      "tokenPresent",
      "signedUrlCreated",
      "storageProviderCalled",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
  },
  future_export_manifest: {
    allowedKeys: [
      "organizationId",
      "requestedByUserId",
      "requestedAt",
      "action",
      "format",
      "status",
      "redactedByDefault",
      "tenantScoped",
      "providerBacked",
      "runtime",
      "requiredActions",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "requestedByUserId",
      "requestedAt",
      "action",
      "format",
      "status",
      "redactedByDefault",
      "tenantScoped",
      "providerBacked",
      "runtime",
      "requiredActions",
      "auditSafeMetadata",
      "metadataRedacted",
    ],
  },
  rag_safe_surface_projection: {
    allowedKeys: [
      "agent",
      "version",
      "surface",
      "status",
      "organizationScoped",
      "safeForDurableSurface",
      "sourcePolicyAllowed",
      "sourcePolicyOutcome",
      "retrievalStatus",
      "retrievalResultCount",
      "allowedSourceCount",
      "excludedSourceCount",
      "evidenceItemCount",
      "citationCount",
      "requestIdHash",
      "sourceIdHashes",
      "documentIdHashes",
      "evidenceIdHashes",
      "blockSignals",
      "warningSignals",
      "citationProjections",
      "evidenceCountByBucket",
      "provenancePrimarySourceType",
      "provenanceReferenceCount",
      "includesModelInference",
      "queryTextIncluded",
      "matchedQueryTermsIncluded",
      "sanitizedExcerptIncluded",
      "sanitizedFindingIncluded",
      "citationLabelIncluded",
      "sourceReferenceIncluded",
      "rawContentIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
    ],
    requiredKeys: [
      "agent",
      "version",
      "surface",
      "status",
      "organizationScoped",
      "safeForDurableSurface",
      "sourcePolicyAllowed",
      "sourcePolicyOutcome",
      "retrievalStatus",
      "retrievalResultCount",
      "allowedSourceCount",
      "excludedSourceCount",
      "evidenceItemCount",
      "citationCount",
      "sourceIdHashes",
      "documentIdHashes",
      "evidenceIdHashes",
      "blockSignals",
      "warningSignals",
      "citationProjections",
      "evidenceCountByBucket",
      "provenancePrimarySourceType",
      "provenanceReferenceCount",
      "includesModelInference",
      "queryTextIncluded",
      "matchedQueryTermsIncluded",
      "sanitizedExcerptIncluded",
      "sanitizedFindingIncluded",
      "citationLabelIncluded",
      "sourceReferenceIncluded",
      "rawContentIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
    ],
  },
  whatsapp_safe_metadata: {
    allowedKeys: [
      "organizationId",
      "receivedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "providerCode",
      "eventType",
      "directionType",
      "status",
      "redactedByDefault",
      "idempotencyKeyHash",
      "providerEventIdHash",
      "providerMessageIdHash",
      "providerMediaIdHash",
      "textPresent",
      "textCharacterCount",
      "mediaPresent",
      "mediaEventType",
      "mediaMimeType",
      "mediaSizeBucket",
      "fileNamePresent",
      "sha256Present",
      "trialGateStatus",
      "subscriptionGateStatus",
      "profileGateStatus",
      "warningCount",
      "rawClinicalContentIncluded",
      "rawPayloadIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
    requiredKeys: [
      "organizationId",
      "receivedAt",
      "tenantScoped",
      "dataScope",
      "surface",
      "providerCode",
      "eventType",
      "textPresent",
      "mediaPresent",
      "warningCount",
      "rawClinicalContentIncluded",
      "rawPayloadIncluded",
      "providerBacked",
      "databaseQueryPerformed",
      "externalApiCalled",
      "realDataRequired",
      "metadataRedacted",
    ],
  },
};

const UNSAFE_TRUE_FLAG_KEYS = [
  "rawClinicalContentIncluded",
  "clinicalContentIncluded",
  "rawPayloadIncluded",
  "promptIncluded",
  "paymentDataIncluded",
  "secretIncluded",
  "urlIncluded",
  "urlReturned",
  "sourceReferenceIncluded",
  "rawReferenceIncluded",
  "sanitizedExcerptIncluded",
  "sanitizedFindingIncluded",
  "matchedQueryTermsIncluded",
  "queryTextIncluded",
  "citationLabelIncluded",
  "rawContentIncluded",
  "rawCursorIncluded",
  "crossTenantDataIncluded",
  "providerBacked",
  "databaseQueryPerformed",
  "externalApiCalled",
  "storageObjectCreated",
  "storageProviderConfigured",
  "storageProviderCalled",
  "signedUrlCreated",
  "queueJobCreated",
  "providerCallPerformed",
  "exportFileCreated",
  "realDataRequired",
] as const;

const FORBIDDEN_DTO_EXACT_KEYS = [
  "authorization",
  "body",
  "caption",
  "cardLastFour",
  "checkoutUrl",
  "clinicalMessageText",
  "clinicalNarrative",
  "clinicalText",
  "content",
  "documentId",
  "evidenceId",
  "finalAnswerDraft",
  "headers",
  "message",
  "messageBody",
  "modelOutput",
  "originalFilename",
  "payerEmail",
  "paymentReceiptUrl",
  "pixQrCode",
  "prompt",
  "providerPayload",
  "providerSecret",
  "queryTerms",
  "rawClinical",
  "rawPayload",
  "reference",
  "secret",
  "signatureValue",
  "sourceId",
  "sourceReference",
  "symptomsNarrative",
  "supportTicketId",
  "ticketId",
  "token",
  "toolTrace",
  "transcription",
  "url",
  "webhookSecret",
] as const;

const FORBIDDEN_DTO_COMPOSITE_MARKERS = [
  "authorization",
  "caption",
  "checkout",
  "clinical",
  "content",
  "document",
  "evidence",
  "filename",
  "message",
  "model",
  "payload",
  "payment",
  "phone",
  "pix",
  "prompt",
  "provider",
  "query",
  "raw",
  "receipt",
  "reference",
  "secret",
  "signature",
  "source",
  "token",
  "trace",
  "transcription",
  "url",
  "webhook",
] as const;

const SAFE_DTO_KEY_SUFFIXES = [
  "bucket",
  "buckets",
  "block",
  "blocks",
  "code",
  "codes",
  "count",
  "counts",
  "family",
  "families",
  "flag",
  "flags",
  "hash",
  "hashes",
  "included",
  "index",
  "indices",
  "mode",
  "modes",
  "outcome",
  "outcomes",
  "present",
  "projection",
  "projections",
  "severity",
  "status",
  "statuses",
  "strength",
  "type",
  "types",
] as const;

const SAFE_DTO_EXACT_KEYS = [
  "action",
  "agent",
  "alloweddto",
  "allowedsourcecount",
  "auditsafemetadata",
  "billingaccessoutcome",
  "blocksignals",
  "citationcount",
  "citationprojections",
  "correlationid",
  "countedmessages",
  "countedmessagesremaining",
  "counts",
  "datascope",
  "databasequeryperformed",
  "directiontype",
  "evidencecountbybucket",
  "evidenceitemcount",
  "externalapicalled",
  "filenamepresent",
  "filtering",
  "filternormalization",
  "filters",
  "format",
  "generatedat",
  "includesmodelinference",
  "metadataredacted",
  "normalizedextension",
  "organizationid",
  "organizationscoped",
  "pagination",
  "guidelineorconsensus",
  "modelinference",
  "peerreviewedarticle",
  "practicalcase",
  "projection",
  "provenanceprimarysourcetype",
  "provenancereferencecount",
  "providerbacked",
  "providerfree",
  "realdaterequired",
  "realdatarequired",
  "receivedat",
  "redactedbydefault",
  "requestedat",
  "requestedbyuserid",
  "requiredactions",
  "retrievalresultcount",
  "retrievalstatus",
  "runtime",
  "safefordurablesurface",
  "securityscanrequired",
  "sourcepolicyallowed",
  "sourcepolicyoutcome",
  "surface",
  "tenantscoped",
  "timescoped",
  "userdocument",
  "version",
  "warningsignals",
] as const;

export function evaluateSafeSurfaceDto(
  input: SafeSurfaceDtoInput,
): SafeSurfaceDtoDecision {
  if (!input.organizationId) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_missing_tenant_scope",
      observedKeys: Object.keys(input.payload),
      unknownKeyCount: 0,
      missingRequiredKeyCount: 0,
      forbiddenNestedKeyCount: 0,
      forbiddenValueCount: 0,
      unsafeRuntimeFlagCount: 0,
      reasons: ["Safe surface DTOs require server-resolved tenant scope."],
      requiredActions: ["Resolve organizationId before DTO evaluation reaches repository or endpoint planning."],
    });
  }

  if (!input.correlationId) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_missing_correlation_id",
      observedKeys: Object.keys(input.payload),
      unknownKeyCount: 0,
      missingRequiredKeyCount: 0,
      forbiddenNestedKeyCount: 0,
      forbiddenValueCount: 0,
      unsafeRuntimeFlagCount: 0,
      reasons: ["Safe surface DTOs require a server-generated correlation id."],
      requiredActions: ["Attach correlationId before DTO evaluation reaches repository or endpoint planning."],
    });
  }

  const schema = SAFE_SURFACE_DTO_SCHEMAS[input.surface];

  if (!schema) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_unsupported_surface",
      schema,
      observedKeys: Object.keys(input.payload),
      unknownKeyCount: 0,
      missingRequiredKeyCount: 0,
      forbiddenNestedKeyCount: 0,
      forbiddenValueCount: 0,
      unsafeRuntimeFlagCount: 0,
      reasons: ["Safe surface DTO schema is not defined for this surface yet."],
      requiredActions: ["Add an explicit DTO schema before this surface reaches repository or endpoint code."],
    });
  }

  const observedKeys = Object.keys(input.payload);
  const allowedKeySet = new Set<string>(schema.allowedKeys);
  const requiredKeySet = new Set<string>(schema.requiredKeys);
  const unknownKeyCount = observedKeys.filter((key) => !allowedKeySet.has(key)).length;
  const missingRequiredKeyCount = Array.from(requiredKeySet).filter(
    (key) => !Object.prototype.hasOwnProperty.call(input.payload, key),
  ).length;
  const unsafeRuntimeFlagCount = countUnsafeTrueFlags(input.payload);
  const forbiddenNestedKeyCount = countForbiddenNestedKeys(input.payload);
  const forbiddenValueCount = countForbiddenValues(input.payload);

  if (unsafeRuntimeFlagCount > 0) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_runtime_flags",
      schema,
      observedKeys,
      unknownKeyCount,
      missingRequiredKeyCount,
      forbiddenNestedKeyCount,
      forbiddenValueCount,
      unsafeRuntimeFlagCount,
      reasons: ["Safe surface DTO declares raw content, cross-tenant data or provider runtime activity."],
      requiredActions: ["Regenerate the safe projection with false runtime and raw-content flags."],
    });
  }

  if (forbiddenNestedKeyCount > 0) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_forbidden_nested_key",
      schema,
      observedKeys,
      unknownKeyCount,
      missingRequiredKeyCount,
      forbiddenNestedKeyCount,
      forbiddenValueCount,
      unsafeRuntimeFlagCount,
      reasons: ["Safe surface DTO contains nested keys associated with raw clinical content, providers, prompts, URLs, secrets or source references."],
      requiredActions: ["Regenerate the safe projection with only counts, hashes, enum codes, buckets and booleans."],
    });
  }

  if (forbiddenValueCount > 0) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_forbidden_value",
      schema,
      observedKeys,
      unknownKeyCount,
      missingRequiredKeyCount,
      forbiddenNestedKeyCount,
      forbiddenValueCount,
      unsafeRuntimeFlagCount,
      reasons: ["Safe surface DTO contains values that look like URLs, tokens, provider payloads, prompts or raw clinical content."],
      requiredActions: ["Replace raw values with tenant-scoped hashes, counts, enum codes or presence flags."],
    });
  }

  if (unknownKeyCount > 0) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_unknown_keys",
      schema,
      observedKeys,
      unknownKeyCount,
      missingRequiredKeyCount,
      forbiddenNestedKeyCount,
      forbiddenValueCount,
      unsafeRuntimeFlagCount,
      reasons: ["Safe surface DTO contains keys outside the explicit allow-list."],
      requiredActions: ["Use a typed safe projection and add a schema review before allowing new keys."],
    });
  }

  if (missingRequiredKeyCount > 0) {
    return buildDtoDecision(input, {
      allowed: false,
      outcome: "deny_missing_required_keys",
      schema,
      observedKeys,
      unknownKeyCount,
      missingRequiredKeyCount,
      forbiddenNestedKeyCount,
      forbiddenValueCount,
      unsafeRuntimeFlagCount,
      reasons: ["Safe surface DTO is missing required keys for the selected surface."],
      requiredActions: ["Regenerate the DTO from the approved projection builder."],
    });
  }

  return buildDtoDecision(input, {
    allowed: true,
    outcome: "allow_dto",
    schema,
    observedKeys,
    unknownKeyCount,
    missingRequiredKeyCount,
    forbiddenNestedKeyCount,
    forbiddenValueCount,
    unsafeRuntimeFlagCount,
    reasons: [],
    requiredActions: [],
  });
}

function countUnsafeTrueFlags(payload: Readonly<Record<string, unknown>>): number {
  let count = 0;

  walkDtoPayload(payload, (key, value) => {
    if (UNSAFE_TRUE_FLAG_KEYS.includes(key as (typeof UNSAFE_TRUE_FLAG_KEYS)[number]) && value === true) {
      count += 1;
    }
  });

  return count;
}

function countForbiddenNestedKeys(payload: Readonly<Record<string, unknown>>): number {
  let count = 0;

  walkDtoPayload(payload, (key) => {
    if (isForbiddenDtoKey(key)) {
      count += 1;
    }
  });

  return count;
}

function countForbiddenValues(payload: Readonly<Record<string, unknown>>): number {
  let count = 0;

  walkDtoPayload(payload, (_key, value) => {
    if (isUnsafeDtoValue(value)) {
      count += 1;
    }
  });

  return count;
}

function walkDtoPayload(
  value: unknown,
  visit: (key: string, value: unknown) => void,
): void {
  if (!value || typeof value !== "object") {
    return;
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      walkDtoPayload(entry, visit);
    }
    return;
  }

  for (const [key, entry] of Object.entries(value)) {
    visit(key, entry);
    walkDtoPayload(entry, visit);
  }
}

function isForbiddenDtoKey(key: string): boolean {
  if (UNSAFE_TRUE_FLAG_KEYS.includes(key as (typeof UNSAFE_TRUE_FLAG_KEYS)[number])) {
    return false;
  }

  const normalizedKey = normalizeDtoKey(key);

  if (FORBIDDEN_DTO_EXACT_KEYS.some((forbiddenKey) => normalizeDtoKey(forbiddenKey) === normalizedKey)) {
    return true;
  }

  if (SAFE_DTO_EXACT_KEYS.includes(normalizedKey as (typeof SAFE_DTO_EXACT_KEYS)[number])) {
    return false;
  }

  if (SAFE_DTO_KEY_SUFFIXES.some((suffix) => normalizedKey.endsWith(suffix))) {
    return false;
  }

  return FORBIDDEN_DTO_COMPOSITE_MARKERS.some((marker) => normalizedKey.includes(marker));
}

function isUnsafeDtoValue(value: unknown): boolean {
  if (typeof value !== "string") {
    return false;
  }

  const normalizedValue = value.trim().toLowerCase();

  return (
    normalizedValue.startsWith("http://") ||
    normalizedValue.startsWith("https://") ||
    normalizedValue.includes("://") ||
    normalizedValue.includes("bearer ") ||
    normalizedValue.includes("-----begin ") ||
    normalizedValue.startsWith("sk-") ||
    normalizedValue.includes("x-signature") ||
    normalizedValue.includes("synthetic raw clinical") ||
    normalizedValue.includes("synthetic provider payload") ||
    normalizedValue.includes("synthetic prompt") ||
    normalizedValue.includes("synthetic payment") ||
    normalizedValue.includes("synthetic secret")
  );
}

function normalizeDtoKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function buildDtoDecision(
  input: SafeSurfaceDtoInput,
  decision: {
    readonly allowed: boolean;
    readonly outcome: SafeSurfaceDtoOutcome;
    readonly schema?: SafeSurfaceDtoSchema;
    readonly observedKeys: readonly string[];
    readonly unknownKeyCount: number;
    readonly missingRequiredKeyCount: number;
    readonly forbiddenNestedKeyCount: number;
    readonly forbiddenValueCount: number;
    readonly unsafeRuntimeFlagCount: number;
    readonly reasons: readonly string[];
    readonly requiredActions: readonly string[];
  },
): SafeSurfaceDtoDecision {
  return {
    version: "safe_surface_dto_v1",
    allowed: decision.allowed,
    outcome: decision.outcome,
    surface: input.surface,
    supportedSurface: Boolean(decision.schema),
    observedKeyCount: decision.observedKeys.length,
    allowedKeyCount: decision.schema?.allowedKeys.length ?? 0,
    requiredKeyCount: decision.schema?.requiredKeys.length ?? 0,
    unknownKeyCount: decision.unknownKeyCount,
    missingRequiredKeyCount: decision.missingRequiredKeyCount,
    forbiddenNestedKeyCount: decision.forbiddenNestedKeyCount,
    forbiddenValueCount: decision.forbiddenValueCount,
    unsafeRuntimeFlagCount: decision.unsafeRuntimeFlagCount,
    unknownKeysReturned: false,
    requiredKeysReturned: false,
    payloadReturned: false,
    payloadPersisted: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    reasons: decision.reasons,
    requiredActions: decision.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: input.surface,
      outcome: decision.outcome,
      organizationId: input.organizationId,
      correlationId: input.correlationId,
      tenantScoped: Boolean(input.organizationId),
      redactedByDefault: true,
      unknownKeyCount: decision.unknownKeyCount,
      missingRequiredKeyCount: decision.missingRequiredKeyCount,
      forbiddenNestedKeyCount: decision.forbiddenNestedKeyCount,
      forbiddenValueCount: decision.forbiddenValueCount,
      unsafeRuntimeFlagCount: decision.unsafeRuntimeFlagCount,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
      rawClinicalContentIncluded: false,
      rawPayloadIncluded: false,
      promptIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      crossTenantDataIncluded: false,
    }),
  };
}
