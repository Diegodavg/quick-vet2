import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type {
  ISODateTimeString,
  OrganizationId,
} from "./types.js";

export const PROVIDER_FREE_SAFE_SURFACE_CONTRACT_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  payloadPersisted: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceConsumer =
  | "repository"
  | "endpoint"
  | "queue"
  | "support"
  | "export"
  | "observability";

export type SafeSurfaceName =
  | "admin_dashboard_snapshot"
  | "admin_support_access"
  | "audit_event_draft"
  | "audit_read_query"
  | "future_export_manifest"
  | "rag_safe_surface_projection"
  | "billing_safe_metadata"
  | "files_safe_metadata"
  | "whatsapp_safe_metadata";

export type SafeSurfaceContractOutcome =
  | "allow"
  | "deny_missing_tenant_scope"
  | "deny_missing_correlation_id"
  | "deny_forbidden_key"
  | "deny_forbidden_value"
  | "deny_raw_content_flag"
  | "deny_cross_tenant_flag"
  | "deny_provider_runtime_flag";

export type SafeSurfaceContractViolationCode =
  | "missing_tenant_scope"
  | "missing_correlation_id"
  | "forbidden_key"
  | "forbidden_value"
  | "raw_content_included"
  | "cross_tenant_data_included"
  | "provider_backed"
  | "database_query_performed"
  | "external_api_called"
  | "storage_provider_configured"
  | "storage_object_created"
  | "signed_url_created"
  | "url_returned"
  | "queue_job_created"
  | "provider_call_performed"
  | "export_file_created"
  | "real_data_required";

export interface SafeSurfaceContractInput {
  readonly surface: SafeSurfaceName;
  readonly consumer: SafeSurfaceConsumer;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
  readonly evaluatedAt?: ISODateTimeString;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface SafeSurfaceContractDecision {
  readonly version: "safe_surface_contract_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceContractOutcome;
  readonly surface: SafeSurfaceName;
  readonly consumer: SafeSurfaceConsumer;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
  readonly evaluatedAt?: ISODateTimeString;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
  readonly payloadInspected: true;
  readonly safeForRepository: boolean;
  readonly safeForEndpoint: boolean;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly storageProviderCalled: false;
  readonly queueJobCreated: false;
  readonly realDataRequired: false;
  readonly rawContentIncluded: false;
  readonly violationCodes: readonly SafeSurfaceContractViolationCode[];
  readonly forbiddenKeyCount: number;
  readonly forbiddenValueCount: number;
  readonly unsafeFlagCount: number;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly metadataRedacted: GovernanceSafeMetadata;
}

const FORBIDDEN_EXACT_KEYS = [
  "authorization",
  "bearer",
  "body",
  "caption",
  "citationid",
  "citationlabel",
  "clinicalnarrative",
  "clinicaltext",
  "content",
  "cookie",
  "documentcontent",
  "documentid",
  "email",
  "evidenceid",
  "examcontent",
  "extractedtext",
  "finding",
  "header",
  "headers",
  "imagebytes",
  "laudocontent",
  "matchedqueryterms",
  "message",
  "messagebody",
  "modeloutput",
  "modelprompt",
  "ocrtext",
  "password",
  "payload",
  "paymentpayload",
  "phone",
  "prompt",
  "providerpayload",
  "query",
  "queryterms",
  "raw",
  "rawclinical",
  "rawcontent",
  "rawpayload",
  "rawtext",
  "reference",
  "sanitizedexcerpt",
  "sanitizedfinding",
  "sanitizedquestion",
  "secret",
  "signedurl",
  "sourceid",
  "sourceReference",
  "storageurl",
  "text",
  "token",
  "transcript",
  "url",
] as const;

const FORBIDDEN_COMPOSITE_KEY_MARKERS = [
  "authorization",
  "body",
  "caption",
  "citation",
  "clinical",
  "content",
  "cookie",
  "document",
  "email",
  "evidence",
  "exam",
  "excerpt",
  "finding",
  "header",
  "image",
  "laudo",
  "message",
  "model",
  "password",
  "payload",
  "payment",
  "phone",
  "prompt",
  "provider",
  "query",
  "raw",
  "reference",
  "secret",
  "signed",
  "source",
  "storage",
  "text",
  "token",
  "transcript",
  "url",
] as const;

const SAFE_COMPOSITE_KEY_SUFFIXES = [
  "bucket",
  "buckets",
  "code",
  "codes",
  "count",
  "counts",
  "families",
  "family",
  "hash",
  "hashes",
  "mode",
  "modes",
  "outcome",
  "outcomes",
  "severity",
  "status",
  "statuses",
  "strength",
  "type",
  "types",
] as const;

const SAFE_COMPOSITE_EXACT_KEYS = [
  "allowed",
  "clinicalsafetyblocks",
  "databasequeryperformed",
  "externalapicalled",
  "payloadinspected",
  "payloadpersisted",
  "payloadreturned",
  "providerbacked",
  "queuedjobcreated",
  "queuejobcreated",
  "realdaterequired",
  "realdatarequired",
  "redactedbydefault",
  "repositorywriteexecuted",
  "responsebodycreated",
  "routehandlerexecuted",
  "storageprovidercalled",
  "tenantscoped",
  "version",
] as const;

const RAW_CONTENT_FLAG_KEYS = [
  "rawClinicalContentIncluded",
  "clinicalContentIncluded",
  "rawPayloadIncluded",
  "promptIncluded",
  "paymentDataIncluded",
  "secretIncluded",
  "urlIncluded",
  "sourceReferenceIncluded",
  "sanitizedExcerptIncluded",
  "sanitizedFindingIncluded",
  "matchedQueryTermsIncluded",
  "queryTextIncluded",
  "citationLabelIncluded",
  "rawContentIncluded",
  "rawCursorIncluded",
] as const;

const PROVIDER_RUNTIME_FLAG_CODES = {
  providerBacked: "provider_backed",
  databaseQueryPerformed: "database_query_performed",
  externalApiCalled: "external_api_called",
  storageProviderConfigured: "storage_provider_configured",
  storageObjectCreated: "storage_object_created",
  signedUrlCreated: "signed_url_created",
  urlReturned: "url_returned",
  queueJobCreated: "queue_job_created",
  providerCallPerformed: "provider_call_performed",
  exportFileCreated: "export_file_created",
  realDataRequired: "real_data_required",
} as const satisfies Record<string, SafeSurfaceContractViolationCode>;

export function evaluateSafeSurfaceContract(
  input: SafeSurfaceContractInput,
): SafeSurfaceContractDecision {
  if (!input.organizationId) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_missing_tenant_scope",
      violationCodes: ["missing_tenant_scope"],
      reasons: ["Safe repository/endpoint contracts require a server-resolved tenant scope."],
      requiredActions: ["Resolve organizationId before accepting a safe surface payload."],
      forbiddenKeyCount: 0,
      forbiddenValueCount: 0,
      unsafeFlagCount: 0,
    });
  }

  if (!input.correlationId) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_missing_correlation_id",
      violationCodes: ["missing_correlation_id"],
      reasons: ["Safe repository/endpoint contracts require a correlation id."],
      requiredActions: ["Attach a server-generated correlation id before accepting the payload."],
      forbiddenKeyCount: 0,
      forbiddenValueCount: 0,
      unsafeFlagCount: 0,
    });
  }

  const inspection = inspectSafeSurfacePayload(input.payload);

  if (inspection.rawContentFlagCount > 0) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_raw_content_flag",
      violationCodes: inspection.violationCodes,
      reasons: ["Payload declares raw clinical, prompt, URL, payment, secret, reference or content exposure."],
      requiredActions: ["Project the payload through a safe surface before repository, endpoint or export use."],
      forbiddenKeyCount: inspection.forbiddenKeyCount,
      forbiddenValueCount: inspection.forbiddenValueCount,
      unsafeFlagCount: inspection.unsafeFlagCount,
    });
  }

  if (inspection.crossTenantDataIncluded) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_cross_tenant_flag",
      violationCodes: inspection.violationCodes,
      reasons: ["Payload declares cross-tenant data exposure."],
      requiredActions: ["Stop before repository/endpoint use and rebuild the payload from server tenant scope."],
      forbiddenKeyCount: inspection.forbiddenKeyCount,
      forbiddenValueCount: inspection.forbiddenValueCount,
      unsafeFlagCount: inspection.unsafeFlagCount,
    });
  }

  if (inspection.providerRuntimeFlagCount > 0) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_provider_runtime_flag",
      violationCodes: inspection.violationCodes,
      reasons: ["Provider-backed runtime activity is not allowed in this provider-free contract."],
      requiredActions: ["Move provider, DB, storage, queue and export runtime behind future approved adapters."],
      forbiddenKeyCount: inspection.forbiddenKeyCount,
      forbiddenValueCount: inspection.forbiddenValueCount,
      unsafeFlagCount: inspection.unsafeFlagCount,
    });
  }

  if (inspection.forbiddenKeyCount > 0) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_forbidden_key",
      violationCodes: inspection.violationCodes,
      reasons: ["Payload contains keys associated with raw content, provider payloads, prompts, URLs or secrets."],
      requiredActions: ["Use an explicit safe projection that exposes counts, codes, hashes and booleans only."],
      forbiddenKeyCount: inspection.forbiddenKeyCount,
      forbiddenValueCount: inspection.forbiddenValueCount,
      unsafeFlagCount: inspection.unsafeFlagCount,
    });
  }

  if (inspection.forbiddenValueCount > 0) {
    return buildSafeSurfaceDecision(input, {
      allowed: false,
      outcome: "deny_forbidden_value",
      violationCodes: inspection.violationCodes,
      reasons: ["Payload contains string values that look like URLs, tokens, secrets, prompts, payloads or raw clinical text."],
      requiredActions: ["Replace raw values with tenant-scoped hashes, counts, enum codes or presence flags."],
      forbiddenKeyCount: inspection.forbiddenKeyCount,
      forbiddenValueCount: inspection.forbiddenValueCount,
      unsafeFlagCount: inspection.unsafeFlagCount,
    });
  }

  return buildSafeSurfaceDecision(input, {
    allowed: true,
    outcome: "allow",
    violationCodes: [],
    reasons: [],
    requiredActions: [],
    forbiddenKeyCount: 0,
    forbiddenValueCount: 0,
    unsafeFlagCount: 0,
  });
}

function inspectSafeSurfacePayload(payload: Readonly<Record<string, unknown>>): {
  readonly violationCodes: readonly SafeSurfaceContractViolationCode[];
  readonly forbiddenKeyCount: number;
  readonly forbiddenValueCount: number;
  readonly unsafeFlagCount: number;
  readonly rawContentFlagCount: number;
  readonly providerRuntimeFlagCount: number;
  readonly crossTenantDataIncluded: boolean;
} {
  const violationCodes: SafeSurfaceContractViolationCode[] = [];
  let forbiddenKeyCount = 0;
  let forbiddenValueCount = 0;
  let unsafeFlagCount = 0;
  let rawContentFlagCount = 0;
  let providerRuntimeFlagCount = 0;
  let crossTenantDataIncluded = false;

  walkPayload(payload, (key, value) => {
    const normalizedKey = normalizeSurfaceKey(key);

    if (isForbiddenSurfaceKey(key, normalizedKey)) {
      forbiddenKeyCount += 1;
      violationCodes.push("forbidden_key");
    }

    if (isUnsafeStringValue(value)) {
      forbiddenValueCount += 1;
      violationCodes.push("forbidden_value");
    }

    if (RAW_CONTENT_FLAG_KEYS.includes(key as (typeof RAW_CONTENT_FLAG_KEYS)[number]) && value === true) {
      unsafeFlagCount += 1;
      rawContentFlagCount += 1;
      violationCodes.push("raw_content_included");
    }

    if (key === "crossTenantDataIncluded" && value === true) {
      unsafeFlagCount += 1;
      crossTenantDataIncluded = true;
      violationCodes.push("cross_tenant_data_included");
    }

    const providerRuntimeCode = isProviderRuntimeFlagKey(key)
      ? PROVIDER_RUNTIME_FLAG_CODES[key]
      : undefined;

    if (providerRuntimeCode && value === true) {
      unsafeFlagCount += 1;
      providerRuntimeFlagCount += 1;
      violationCodes.push(providerRuntimeCode);
    }
  });

  return {
    violationCodes: uniqueValues(violationCodes),
    forbiddenKeyCount,
    forbiddenValueCount,
    unsafeFlagCount,
    rawContentFlagCount,
    providerRuntimeFlagCount,
    crossTenantDataIncluded,
  };
}

function walkPayload(
  value: unknown,
  visit: (key: string, value: unknown) => void,
): void {
  if (!value || typeof value !== "object") {
    return;
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      walkPayload(entry, visit);
    }
    return;
  }

  for (const [key, entry] of Object.entries(value)) {
    visit(key, entry);
    walkPayload(entry, visit);
  }
}

function buildSafeSurfaceDecision(
  input: SafeSurfaceContractInput,
  decision: Pick<
    SafeSurfaceContractDecision,
    | "allowed"
    | "outcome"
    | "violationCodes"
    | "forbiddenKeyCount"
    | "forbiddenValueCount"
    | "unsafeFlagCount"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceContractDecision {
  const safeForRepository = decision.allowed && input.consumer === "repository";
  const safeForEndpoint = decision.allowed && input.consumer === "endpoint";

  return {
    version: "safe_surface_contract_v1",
    allowed: decision.allowed,
    outcome: decision.outcome,
    surface: input.surface,
    consumer: input.consumer,
    organizationId: input.organizationId,
    correlationId: input.correlationId,
    evaluatedAt: input.evaluatedAt,
    payloadReturned: false,
    payloadPersisted: false,
    payloadInspected: true,
    safeForRepository,
    safeForEndpoint,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    rawContentIncluded: false,
    violationCodes: decision.violationCodes,
    forbiddenKeyCount: decision.forbiddenKeyCount,
    forbiddenValueCount: decision.forbiddenValueCount,
    unsafeFlagCount: decision.unsafeFlagCount,
    reasons: decision.reasons,
    requiredActions: decision.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: input.surface,
      outcome: decision.outcome,
      organizationId: input.organizationId,
      correlationId: input.correlationId,
      tenantScoped: Boolean(input.organizationId),
      redactedByDefault: true,
      forbiddenFieldCount: decision.forbiddenKeyCount,
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      rawPayloadIncluded: false,
      promptIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      crossTenantDataIncluded: false,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
    }),
  };
}

function isForbiddenSurfaceKey(key: string, normalizedKey: string): boolean {
  if (FORBIDDEN_EXACT_KEYS.some((forbiddenKey) => normalizeSurfaceKey(forbiddenKey) === normalizedKey)) {
    return true;
  }

  if (RAW_CONTENT_FLAG_KEYS.includes(key as (typeof RAW_CONTENT_FLAG_KEYS)[number])) {
    return false;
  }

  if (isProviderRuntimeFlagKey(key)) {
    return false;
  }

  if (SAFE_COMPOSITE_EXACT_KEYS.includes(normalizedKey as (typeof SAFE_COMPOSITE_EXACT_KEYS)[number])) {
    return false;
  }

  if (
    SAFE_COMPOSITE_KEY_SUFFIXES.some((suffix) => normalizedKey.endsWith(suffix))
  ) {
    return false;
  }

  return FORBIDDEN_COMPOSITE_KEY_MARKERS.some((marker) => normalizedKey.includes(marker));
}

function isProviderRuntimeFlagKey(
  key: string,
): key is keyof typeof PROVIDER_RUNTIME_FLAG_CODES {
  return Object.prototype.hasOwnProperty.call(PROVIDER_RUNTIME_FLAG_CODES, key);
}

function isUnsafeStringValue(value: unknown): boolean {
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

function normalizeSurfaceKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function uniqueValues<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}
