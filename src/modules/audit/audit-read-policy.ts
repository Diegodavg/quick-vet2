import {
  createAuditSafeMetadata,
  evaluateAuditEventPolicy,
  isForbiddenAuditMetadataKey,
  mergeAuditSafeMetadata,
} from "./audit-policy.js";
import { createGovernanceSafeMetadata } from "../core/governance-safe-metadata.js";
import type {
  AuditCorrelationId,
  AuditEventAction,
  AuditEventCategory,
  AuditEventOutcome,
  AuditEventPolicyDecision,
  AuditEventRecord,
  AuditEventSeverity,
  AuditReadActorContext,
  AuditReadFilterInput,
  AuditReadFilterNormalizationResult,
  AuditReadPaginationContract,
  AuditReadPaginationInput,
  AuditReadPolicyDecision,
  AuditReadPolicyInput,
  AuditReadProjectedRecord,
  AuditReadProjectionContract,
  AuditReadProjectionField,
  AuditReadProjectionInput,
  AuditReadQueryContract,
  AuditReadQueryFilters,
  AuditTargetType,
} from "./types.js";

export const PROVIDER_FREE_AUDIT_READ_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  realDataRequired: false,
  queryExecuted: false,
  deterministicOnly: true,
} as const;

export const AUDIT_READ_DEFAULT_PAGE_LIMIT = 25;
export const AUDIT_READ_MAX_PAGE_LIMIT = 100;
export const AUDIT_READ_MAX_PAGE_WALK_DEPTH = 10;

export const AUDIT_READ_ALLOWED_FILTER_KEYS = [
  "organizationId",
  "category",
  "severity",
  "action",
  "outcome",
  "actorUserId",
  "targetType",
  "correlationId",
  "fromOccurredAt",
  "toOccurredAt",
  "reasonCode",
] as const;

export const AUDIT_READ_ALLOWED_PROJECTION_FIELDS = [
  "id",
  "occurredAt",
  "persistedAt",
  "action",
  "category",
  "severity",
  "outcome",
  "reasonCode",
  "correlationId",
  "organizationId",
  "actorUserId",
  "targetType",
  "targetId",
  "targetFamily",
  "metadataRedacted",
  "appendOnly",
] as const satisfies readonly AuditReadProjectionField[];

export const AUDIT_READ_DEFAULT_PROJECTION_FIELDS = [
  "id",
  "occurredAt",
  "action",
  "category",
  "severity",
  "outcome",
  "reasonCode",
  "correlationId",
  "organizationId",
  "actorUserId",
  "targetType",
  "metadataRedacted",
  "appendOnly",
] as const satisfies readonly AuditReadProjectionField[];

export const AUDIT_READ_FORBIDDEN_SURFACE_MARKERS = [
  "authorization",
  "bearer",
  "card",
  "clinical",
  "cookie",
  "document",
  "email",
  "exam",
  "header",
  "image",
  "jwt",
  "laudo",
  "message",
  "otp",
  "password",
  "payload",
  "payer",
  "payment",
  "pdf",
  "phone",
  "prompt",
  "raw",
  "secret",
  "signedurl",
  "storageurl",
  "token",
  "url",
  "uri",
  "whatsapp",
] as const;

type AuditReadDenyInput = {
  readonly input: AuditReadPolicyInput;
  readonly outcome: Exclude<AuditReadPolicyDecision["outcome"], "allow">;
  readonly organizationId?: AuditReadPolicyDecision["organizationId"];
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly auditEventCandidate?: AuditEventPolicyDecision;
};

export function evaluateAuditReadPolicy(
  input: AuditReadPolicyInput,
): AuditReadPolicyDecision {
  const actorUserId = input.actor?.userId;
  const actorOrganizationId = input.actor?.organizationId;

  if (!actorUserId) {
    return denyAuditRead({
      input,
      outcome: "deny_missing_actor",
      reasons: ["Audit reads require a server-resolved actor user id."],
      requiredActions: ["Resolve the actor from an authenticated session before reading audit events."],
    });
  }

  const actorKind = input.actor?.kind ?? "tenant_member";

  if (actorKind === "internal_support") {
    const supportDecision = evaluateInternalSupportAuditRead(input);

    if (supportDecision) {
      return supportDecision;
    }
  } else if (!actorOrganizationId) {
    return denyAuditRead({
      input,
      outcome: "deny_missing_actor_tenant",
      reasons: ["Audit reads require a server-resolved actor tenant."],
      requiredActions: ["Resolve the actor organization from membership context before reading audit events."],
    });
  } else if (actorOrganizationId !== input.requestedOrganizationId) {
    const auditEventCandidate = buildAuditReadEventCandidate({
      action: "security.cross_tenant_blocked",
      actor: input.actor,
      organizationId: actorOrganizationId,
      occurredAt: input.occurredAt,
      correlationId: input.correlationId,
      outcome: "blocked",
      reasonCode: "cross_tenant_blocked",
    });

    return denyAuditRead({
      input,
      outcome: "deny_cross_tenant",
      organizationId: actorOrganizationId,
      reasons: ["Requested audit tenant does not match the server-resolved actor tenant."],
      requiredActions: input.correlationId
        ? ["Block the read before projection and keep the denial audit candidate minimized."]
        : ["Attach a server-generated correlation id and audit security.cross_tenant_blocked before continuing."],
      auditEventCandidate,
    });
  }

  if (!hasAuditReadPermission(input.actor)) {
    const auditEventCandidate = buildAuditReadEventCandidate({
      action: "admin.tenant_data_viewed",
      actor: input.actor,
      organizationId: input.requestedOrganizationId,
      occurredAt: input.occurredAt,
      correlationId: input.correlationId,
      outcome: "denied",
      reasonCode: "audit_read_permission_denied",
    });

    return denyAuditRead({
      input,
      outcome: "deny_permission",
      organizationId: input.requestedOrganizationId,
      reasons: ["Actor lacks the audit.read permission for this tenant."],
      requiredActions: input.correlationId
        ? ["Grant the explicit audit.read permission before audit events are projected."]
        : ["Attach a correlation id before recording the denied audit read attempt."],
      auditEventCandidate,
    });
  }

  if (input.sensitiveRead !== false && !input.correlationId) {
    return denyAuditRead({
      input,
      outcome: "deny_missing_correlation_id",
      reasons: ["Audit event reads are sensitive and require a correlation id."],
      requiredActions: ["Attach a server-generated correlation id before projecting audit events."],
    });
  }

  const filterNormalization = normalizeAuditReadFilters({
    filters: input.filters,
    organizationId: input.requestedOrganizationId,
  });
  const pagination = normalizeAuditReadPagination(input.pagination);

  if (pagination.pageWalkDepthExceeded) {
    const auditEventCandidate = input.correlationId
      ? buildAuditReadEventCandidate({
          action: "admin.tenant_data_viewed",
          actor: input.actor,
          organizationId: input.requestedOrganizationId,
          occurredAt: input.occurredAt,
          correlationId: input.correlationId,
          outcome: "denied",
          reasonCode: "audit_read_export_like_denied",
        })
      : undefined;

    return denyAuditRead({
      input,
      outcome: "deny_export_like_read",
      organizationId: input.requestedOrganizationId,
      reasons: ["Audit read page walking exceeded the provider-free safety threshold."],
      requiredActions: [
        "Stop the read and use the future redacted export manifest workflow instead of paginating around export controls.",
      ],
      auditEventCandidate,
    });
  }

  const projection = buildAuditReadProjection(input.projection);
  const query = buildAuditReadQueryContract({
    organizationId: input.requestedOrganizationId,
    filterNormalization,
    pagination,
    projection,
  });
  const auditEventCandidate = input.correlationId
    ? buildAuditReadEventCandidate({
        action: "admin.tenant_data_viewed",
        actor: input.actor,
        organizationId: input.requestedOrganizationId,
        occurredAt: input.occurredAt,
        correlationId: input.correlationId,
        outcome: "success",
        reasonCode: "audit_read_allowed",
      })
    : undefined;

  return {
    allowed: true,
    outcome: "allow",
    organizationId: input.requestedOrganizationId,
    actorUserId,
    query,
    auditEventCandidate,
    projectionEvaluated: true,
    reasons: ["same_tenant_allowed"],
    limitations: buildAuditReadLimitations(filterNormalization, pagination, projection),
    requiredActions: [],
    metadataRedacted: buildAuditReadGovernanceMetadata({
      input,
      outcome: "allow",
      organizationId: input.requestedOrganizationId,
      actorUserId,
      filterNormalization,
      pagination,
      projection,
    }),
  };
}

export function normalizeAuditReadFilters(input: {
  readonly filters?: AuditReadFilterInput;
  readonly organizationId: AuditReadQueryFilters["organizationId"];
}): AuditReadFilterNormalizationResult {
  const source = input.filters ?? {};
  const ignoredFilterKeys: string[] = [];
  const droppedFilterKeys: string[] = [];
  const forbiddenFilterKeys: string[] = [];

  for (const key of Object.keys(source)) {
    if (key === "organizationId") {
      ignoredFilterKeys.push(key);
      continue;
    }

    if (isAuditReadAllowedFilterKey(key)) {
      continue;
    }

    if (isForbiddenAuditReadSurfaceKey(key) || isForbiddenAuditMetadataKey(key)) {
      forbiddenFilterKeys.push(key);
      continue;
    }

    droppedFilterKeys.push(key);
  }

  return {
    filters: {
      organizationId: input.organizationId,
      category: normalizeStringArray<AuditEventCategory>(source.category),
      severity: normalizeStringArray<AuditEventSeverity>(source.severity),
      action: normalizeStringArray<AuditEventAction>(source.action),
      outcome: normalizeStringArray<AuditEventOutcome>(source.outcome),
      actorUserId: normalizeIdFilter(source.actorUserId),
      targetType: normalizeStringArray<AuditTargetType>(source.targetType),
      correlationId: normalizeIdFilter(source.correlationId) as AuditCorrelationId | undefined,
      fromOccurredAt: normalizeDateFilter(source.fromOccurredAt),
      toOccurredAt: normalizeDateFilter(source.toOccurredAt),
      reasonCode: normalizeShortString(source.reasonCode),
    },
    enforcedTenantScope: true,
    ignoredFilterKeys: uniqueStrings(ignoredFilterKeys),
    droppedFilterKeys: uniqueStrings(droppedFilterKeys),
    forbiddenFilterKeys: uniqueStrings(forbiddenFilterKeys),
  };
}

export function normalizeAuditReadPagination(
  input: AuditReadPaginationInput = {},
): AuditReadPaginationContract {
  const requestedLimit = Number.isFinite(input.limit) ? Math.floor(input.limit as number) : undefined;
  const positiveLimit =
    requestedLimit !== undefined && requestedLimit > 0
      ? requestedLimit
      : AUDIT_READ_DEFAULT_PAGE_LIMIT;
  const limit = Math.min(positiveLimit, AUDIT_READ_MAX_PAGE_LIMIT);
  const pageWalkDepth = normalizePageWalkDepth(input.pageWalkDepth);

  return {
    limit,
    requestedLimit,
    maxLimit: AUDIT_READ_MAX_PAGE_LIMIT,
    limitCapped: positiveLimit > AUDIT_READ_MAX_PAGE_LIMIT,
    cursor: normalizeShortString(input.cursor),
    pageWalkDepth,
    maxPageWalkDepth: AUDIT_READ_MAX_PAGE_WALK_DEPTH,
    pageWalkDepthExceeded: pageWalkDepth > AUDIT_READ_MAX_PAGE_WALK_DEPTH,
    orderBy: [
      {
        field: "occurredAt",
        direction: "desc",
      },
      {
        field: "id",
        direction: "desc",
      },
    ],
  };
}

export function buildAuditReadProjection(
  input: AuditReadProjectionInput = {},
): AuditReadProjectionContract {
  const requestedFields = input.fields ?? AUDIT_READ_DEFAULT_PROJECTION_FIELDS;
  const fields: AuditReadProjectionField[] = [];
  const droppedFields: string[] = [];
  const forbiddenFields: string[] = [];

  for (const field of requestedFields) {
    const normalizedField = field.trim();

    if (normalizedField.length === 0) {
      droppedFields.push(field);
      continue;
    }

    if (isAuditReadProjectionField(normalizedField)) {
      fields.push(normalizedField);
      continue;
    }

    if (isForbiddenAuditReadSurfaceKey(normalizedField) || isForbiddenAuditMetadataKey(normalizedField)) {
      forbiddenFields.push(field);
      continue;
    }

    droppedFields.push(field);
  }

  return {
    fields: fields.length > 0 ? uniqueStrings(fields) : AUDIT_READ_DEFAULT_PROJECTION_FIELDS,
    mode: "minimized_redacted",
    rawPayloadIncluded: false,
    promptIncluded: false,
    clinicalContentIncluded: false,
    paymentDataIncluded: false,
    secretIncluded: false,
    urlIncluded: false,
    droppedFields: uniqueStrings(droppedFields),
    forbiddenFields: uniqueStrings(forbiddenFields),
    metadataRedacted: createGovernanceSafeMetadata({
      surface: "audit_read_projection",
      projectionMode: "minimized_redacted",
      projectionFieldCount: (fields.length > 0 ? uniqueStrings(fields) : AUDIT_READ_DEFAULT_PROJECTION_FIELDS).length,
      droppedFieldCount: uniqueStrings(droppedFields).length,
      forbiddenFieldCount: uniqueStrings(forbiddenFields).length,
      rawPayloadIncluded: false,
      promptIncluded: false,
      clinicalContentIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      rawClinicalContentIncluded: false,
      redactedByDefault: true,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
    }),
  };
}

export function projectAuditReadRecord(input: {
  readonly record: AuditEventRecord;
  readonly projection?: AuditReadProjectionInput | AuditReadProjectionContract;
}): AuditReadProjectedRecord {
  const projection =
    input.projection && "mode" in input.projection
      ? input.projection
      : buildAuditReadProjection(input.projection);
  const projected: Partial<Record<AuditReadProjectionField, unknown>> = {};

  for (const field of projection.fields) {
    projected[field] = resolveAuditReadProjectedField(input.record, field);
  }

  return projected;
}

export function buildAuditReadEventCandidate(input: {
  readonly action: "admin.tenant_data_viewed" | "security.cross_tenant_blocked";
  readonly actor?: AuditReadActorContext;
  readonly organizationId: AuditReadQueryFilters["organizationId"];
  readonly occurredAt: AuditReadPolicyInput["occurredAt"];
  readonly correlationId?: AuditCorrelationId;
  readonly outcome: AuditEventOutcome;
  readonly reasonCode: string;
}): AuditEventPolicyDecision | undefined {
  if (!input.actor?.userId || !input.correlationId) {
    return undefined;
  }

  return evaluateAuditEventPolicy({
    action: input.action,
    occurredAt: input.occurredAt,
    organizationId: input.organizationId,
    actorUserId: input.actor.userId,
    outcome: input.outcome,
    reasonCode: input.reasonCode,
    correlationId: input.correlationId,
    target: {
      type: input.action === "security.cross_tenant_blocked" ? "security_boundary" : "admin_view",
      organizationId: input.organizationId,
    },
    metadata: mergeAuditSafeMetadata({
      adminAction: "audit.events.search",
      permission: "audit.read",
      targetFamily: "audit",
      reasonCode: input.reasonCode,
      outcome: input.outcome,
      correlationId: input.correlationId,
    }),
  });
}

export function isAuditReadProjectionField(
  value: string,
): value is AuditReadProjectionField {
  return (AUDIT_READ_ALLOWED_PROJECTION_FIELDS as readonly string[]).includes(value);
}

export function isAuditReadAllowedFilterKey(value: string): boolean {
  return (AUDIT_READ_ALLOWED_FILTER_KEYS as readonly string[]).includes(value);
}

export function isForbiddenAuditReadSurfaceKey(value: string): boolean {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]/g, "");

  return AUDIT_READ_FORBIDDEN_SURFACE_MARKERS.some((marker) => normalized.includes(marker));
}

function buildAuditReadQueryContract(input: {
  readonly organizationId: AuditReadQueryFilters["organizationId"];
  readonly filterNormalization: AuditReadFilterNormalizationResult;
  readonly pagination: AuditReadPaginationContract;
  readonly projection: AuditReadProjectionContract;
}): AuditReadQueryContract {
  return {
    organizationId: input.organizationId,
    filters: input.filterNormalization.filters,
    filterNormalization: input.filterNormalization,
    pagination: input.pagination,
    projection: input.projection,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  };
}

function resolveAuditReadProjectedField(
  record: AuditEventRecord,
  field: AuditReadProjectionField,
): unknown {
  if (field === "targetType") {
    return record.target?.type;
  }

  if (field === "targetId") {
    return record.target?.id;
  }

  if (field === "targetFamily") {
    return record.metadataRedacted.targetFamily;
  }

  if (field === "metadataRedacted") {
    return createAuditSafeMetadata(record.metadataRedacted);
  }

  return record[field];
}

function denyAuditRead(input: AuditReadDenyInput): AuditReadPolicyDecision {
  return {
    allowed: false,
    outcome: input.outcome,
    organizationId: input.organizationId ?? input.input.actor?.organizationId,
    actorUserId: input.input.actor?.userId,
    auditEventCandidate: input.auditEventCandidate,
    projectionEvaluated: false,
    reasons: input.reasons,
    limitations: ["Audit read was denied before query or projection construction."],
    requiredActions: input.requiredActions,
    metadataRedacted: buildAuditReadGovernanceMetadata({
      input: input.input,
      outcome: input.outcome,
      organizationId: input.organizationId ?? input.input.actor?.organizationId,
      actorUserId: input.input.actor?.userId,
    }),
  };
}

function hasAuditReadPermission(actor?: AuditReadActorContext): boolean {
  if (actor?.kind === "internal_support") {
    return Boolean(actor.permissions?.includes("audit.support_read"));
  }

  return Boolean(actor?.permissions?.includes("audit.read"));
}

function evaluateInternalSupportAuditRead(
  input: AuditReadPolicyInput,
): AuditReadPolicyDecision | undefined {
  const supportGrant = input.actor?.supportGrant;

  if (!supportGrant || !supportGrant.approved || supportGrant.status !== "open") {
    return denyAuditRead({
      input,
      outcome: "deny_support_grant_not_open",
      reasons: ["Internal support audit reads require an approved open support grant."],
      requiredActions: ["Open an approved, time-bounded support grant before reading tenant audit events."],
    });
  }

  if (supportGrant.organizationId !== input.requestedOrganizationId) {
    return denyAuditRead({
      input,
      outcome: "deny_support_wrong_tenant",
      organizationId: supportGrant.organizationId,
      reasons: ["Support grant tenant does not match the requested audit tenant."],
      requiredActions: ["Stop the read before projection and request a tenant-specific support grant."],
    });
  }

  if (!supportGrant.scopes.includes("audit.read_redacted")) {
    return denyAuditRead({
      input,
      outcome: "deny_support_wrong_scope",
      organizationId: supportGrant.organizationId,
      reasons: ["Support grant scope does not include redacted audit read."],
      requiredActions: ["Request an explicit audit.read_redacted support scope before audit projection."],
    });
  }

  if (!supportGrant.expiresAt || Number.isNaN(Date.parse(supportGrant.expiresAt))) {
    return denyAuditRead({
      input,
      outcome: "deny_support_time_scope_missing",
      organizationId: supportGrant.organizationId,
      reasons: ["Support grant must include a valid expiration timestamp."],
      requiredActions: ["Attach a valid support grant expiration before reading tenant audit events."],
    });
  }

  if (Date.parse(supportGrant.expiresAt) <= Date.parse(input.occurredAt)) {
    return denyAuditRead({
      input,
      outcome: "deny_support_grant_expired",
      organizationId: supportGrant.organizationId,
      reasons: ["Support grant is expired at audit read time."],
      requiredActions: ["Renew the support grant before reading tenant audit events."],
    });
  }

  return undefined;
}

function buildAuditReadLimitations(
  filters: AuditReadFilterNormalizationResult,
  pagination: AuditReadPaginationContract,
  projection: AuditReadProjectionContract,
): readonly string[] {
  const limitations: string[] = [
    "Provider-free audit read contract only builds a tenant-scoped query shape; it does not query storage.",
    "Projection is minimized and exposes redacted metadata only.",
  ];

  if (filters.ignoredFilterKeys.length > 0) {
    limitations.push("Client-provided tenant filters were ignored and replaced with server-resolved organization scope.");
  }

  if (filters.droppedFilterKeys.length > 0) {
    limitations.push("Unsupported audit read filters were dropped.");
  }

  if (filters.forbiddenFilterKeys.length > 0) {
    limitations.push("Forbidden sensitive filter keys were removed before query construction.");
  }

  if (pagination.limitCapped) {
    limitations.push("Requested page limit exceeded the audit read maximum and was capped.");
  }

  if (projection.forbiddenFields.length > 0 || projection.droppedFields.length > 0) {
    limitations.push("Projection fields outside the minimized allow-list were removed.");
  }

  return limitations;
}

function buildAuditReadGovernanceMetadata(input: {
  readonly input: AuditReadPolicyInput;
  readonly outcome: AuditReadPolicyDecision["outcome"];
  readonly organizationId?: AuditReadPolicyDecision["organizationId"];
  readonly actorUserId?: AuditReadPolicyDecision["actorUserId"];
  readonly filterNormalization?: AuditReadFilterNormalizationResult;
  readonly pagination?: AuditReadPaginationContract;
  readonly projection?: AuditReadProjectionContract;
}) {
  return createGovernanceSafeMetadata({
    surface: "audit_read",
    outcome: input.outcome,
    organizationId: input.organizationId,
    actorUserId: input.actorUserId,
    correlationId: input.input.correlationId,
    tenantScoped: Boolean(input.organizationId),
    projectionMode: input.projection?.mode,
    projectionFieldCount: input.projection?.fields.length,
    filterCount: countActiveAuditReadFilters(input.filterNormalization?.filters),
    forbiddenFieldCount: input.projection?.forbiddenFields.length,
    forbiddenFilterCount: input.filterNormalization?.forbiddenFilterKeys.length,
    droppedFieldCount: input.projection?.droppedFields.length,
    droppedFilterCount: input.filterNormalization?.droppedFilterKeys.length,
    ignoredTenantFilter: Boolean(input.filterNormalization?.ignoredFilterKeys.includes("organizationId")),
    pageLimit: input.pagination?.limit,
    pageLimitCapped: input.pagination?.limitCapped,
    pageWalkDepth: input.pagination?.pageWalkDepth,
    pageWalkDepthExceeded: input.pagination?.pageWalkDepthExceeded,
    supportGrantStatus: input.input.actor?.supportGrant?.status,
    supportGrantScopeCount: input.input.actor?.supportGrant?.scopes.length,
    expiresAtPresent: Boolean(input.input.actor?.supportGrant?.expiresAt),
    timeScoped: Boolean(input.input.actor?.supportGrant?.expiresAt),
    redactedByDefault: true,
    rawClinicalContentIncluded: false,
    clinicalContentIncluded: false,
    rawPayloadIncluded: false,
    promptIncluded: false,
    paymentDataIncluded: false,
    secretIncluded: false,
    urlIncluded: false,
    crossTenantDataIncluded: false,
    targetExistsDisclosed: false,
    foreignTenantMetadataReturned: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  });
}

function countActiveAuditReadFilters(filters?: AuditReadQueryFilters): number | undefined {
  if (!filters) {
    return undefined;
  }

  return Object.values(filters).filter((value) => {
    if (Array.isArray(value)) {
      return value.length > 0;
    }

    return value !== undefined;
  }).length;
}

function normalizeStringArray<T extends string>(value: unknown): readonly T[] | undefined {
  const values = Array.isArray(value) ? value : [value];
  const normalized = values
    .filter((entry): entry is string => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) => entry as T);

  return normalized.length > 0 ? uniqueStrings(normalized) : undefined;
}

function normalizeIdFilter<T extends string>(value: unknown): T | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = normalizeShortString(value);

  return normalized as T | undefined;
}

function normalizeDateFilter(value: unknown): AuditReadPolicyInput["occurredAt"] | undefined {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
    return undefined;
  }

  return value.trim() as AuditReadPolicyInput["occurredAt"];
}

function normalizePageWalkDepth(value: unknown): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value as number));
}

function normalizeShortString(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return undefined;
  }

  return trimmed.length > 120 ? "[redacted:value_too_long]" : trimmed;
}

function uniqueStrings<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}
