import type {
  AuditAppendOnlyDecision,
  AuditCorrelationId,
  AuditEventAction,
  AuditEventCategory,
  AuditEventDraft,
  AuditEventOutcome,
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditEventPolicyOutcome,
  AuditEventSeverity,
  AuditExportRequestContract,
  AuditGlobalEventReason,
  AuditMetadataAllowedKey,
  AuditMetadataRedactionResult,
  AuditMetadataValue,
  AuditMutationKind,
  AuditRetentionDisposition,
  AuditRetentionPolicySnapshot,
  AuditSafeMetadata,
  AuditTenantScope,
  AuditTenantScopeSource,
} from "./types.js";

export const PROVIDER_FREE_AUDIT_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  realDataRequired: false,
  deterministicOnly: true,
} as const;

export const AUDIT_ALLOWED_METADATA_KEYS = [
  "reasonCode",
  "outcome",
  "duplicate",
  "provider",
  "providerEventId",
  "providerMessageId",
  "resourceStatus",
  "oldRole",
  "newRole",
  "profileType",
  "validationStatus",
  "trialStatus",
  "messagesConsumedBefore",
  "messagesConsumedAfter",
  "usageKind",
  "counted",
  "quantity",
  "riskTriggerCode",
  "filePurpose",
  "fileSensitivity",
  "storageProvider",
  "routeFamily",
  "permission",
  "targetFamily",
  "adminAction",
  "supportAccessReasonCode",
  "supportTicketId",
  "retentionPolicyCode",
  "exportFormat",
  "appendOnly",
  "correlationId",
] as const satisfies readonly AuditMetadataAllowedKey[];

export const AUDIT_FORBIDDEN_METADATA_KEY_MARKERS = [
  "authorization",
  "bearer",
  "card",
  "clinical",
  "cookie",
  "crmv",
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
  "pdf",
  "phone",
  "prompt",
  "raw",
  "secret",
  "tenantname",
  "token",
  "trace",
  "whatsapp",
] as const;

const MAX_METADATA_STRING_LENGTH = 120;

type NormalizedAuditMetadataValue =
  | {
      readonly accepted: true;
      readonly value: AuditMetadataValue;
      readonly redacted: boolean;
    }
  | {
      readonly accepted: false;
      readonly redacted: false;
    };

const GLOBAL_ALLOWED_ACTIONS: readonly AuditEventAction[] = [
  "auth.login_failed_pre_tenant",
  "auth.provider_callback_rejected",
  "security.invalid_webhook_signature",
  "security.rate_limited",
  "system.job_started",
];

const CORRELATION_REQUIRED_ACTIONS: readonly AuditEventAction[] = [
  "billing.provider_webhook_accepted",
  "billing.provider_webhook_duplicate",
  "billing.provider_webhook_rejected",
  "files.downloaded",
  "files.deleted",
  "whatsapp.invalid_signature",
  "ai.clinical_gate_denied",
  "ai.emergency_escalation_detected",
  "ai.compliance_block",
  "ai.prompt_injection_block",
  "ai.unsafe_answer_blocked",
  "rag.retrieval_denied",
  "rag.source_policy_violation",
  "rag.cross_tenant_source_blocked",
  "admin.dashboard_viewed",
  "admin.tenant_data_viewed",
  "admin.sensitive_setting_changed",
  "admin.member_role_changed",
  "admin.member_suspended",
  "admin.member_removed",
  "support.access_opened",
  "support.access_closed",
  "support.access_denied",
  "security.cross_tenant_blocked",
  "lgpd.export_requested",
];

export function evaluateAuditEventPolicy(
  input: AuditEventPolicyInput,
): AuditEventPolicyDecision {
  const category = resolveAuditEventCategory(input.action);
  const severity = resolveAuditEventSeverity(input.action);
  const metadata = redactAuditMetadata({
    ...input.metadata,
    reasonCode: input.reasonCode ?? input.metadata?.reasonCode,
    outcome: input.outcome ?? input.metadata?.outcome,
    correlationId: input.correlationId ?? input.metadata?.correlationId,
  });
  const limitations = buildMetadataLimitations(metadata);

  if (isCrossTenantTarget(input)) {
    return denyAuditEvent({
      outcome: "deny_cross_tenant_target",
      category,
      severity,
      metadata,
      limitations,
      reasons: ["Audit target organization does not match the resolved tenant scope."],
      requiredActions: [
        "Record the denial as security.cross_tenant_blocked under the actor tenant, without foreign tenant identifiers.",
      ],
    });
  }

  const tenantRequired = auditActionRequiresTenantScope(input);

  if (tenantRequired && !input.organizationId) {
    return denyAuditEvent({
      outcome: "deny_missing_tenant_scope",
      category,
      severity,
      metadata,
      limitations,
      reasons: ["Tenant-scoped audit events require a server-resolved organization id."],
      requiredActions: ["Resolve organizationId from session, membership, route context, provider mapping, or target resource."],
    });
  }

  if (!tenantRequired && !input.organizationId && !auditActionAllowsGlobalScope(input.action)) {
    return denyAuditEvent({
      outcome: "deny_global_scope_not_allowed",
      category,
      severity,
      metadata,
      limitations,
      reasons: ["This action is not approved as a global pre-tenant audit event."],
      requiredActions: ["Provide a tenant scope before appending the audit event."],
    });
  }

  if (auditActionRequiresCorrelation(input.action) && !input.correlationId) {
    return denyAuditEvent({
      outcome: "deny_missing_correlation_id",
      category,
      severity,
      metadata,
      limitations,
      reasons: ["Sensitive audit events require a correlation id."],
      requiredActions: ["Attach a server-generated correlation id before the sensitive action proceeds."],
    });
  }

  const scope = resolveAuditTenantScope(input, tenantRequired);
  const event = buildAuditEventDraft(input, category, severity, scope, metadata.metadataRedacted);

  return {
    allowed: true,
    outcome: "allow",
    category,
    severity,
    event,
    metadata,
    reasons: [],
    limitations,
    requiredActions: [],
  };
}

export function buildAuditEventDraft(
  input: AuditEventPolicyInput,
  category: AuditEventCategory = resolveAuditEventCategory(input.action),
  severity: AuditEventSeverity = resolveAuditEventSeverity(input.action),
  scope: AuditTenantScope = resolveAuditTenantScope(input, auditActionRequiresTenantScope(input)),
  metadataRedacted: AuditSafeMetadata = createAuditSafeMetadata(input.metadata),
): AuditEventDraft {
  return {
    action: input.action,
    category,
    severity,
    scope,
    organizationId: "organizationId" in scope ? scope.organizationId : undefined,
    actorUserId: input.actorUserId,
    target: sanitizeAuditTarget(input.target, scope),
    outcome: input.outcome ?? inferAuditOutcome(input.action),
    reasonCode: input.reasonCode,
    occurredAt: input.occurredAt,
    correlationId: input.correlationId,
    metadataRedacted: mergeAuditSafeMetadata(metadataRedacted, {
      appendOnly: true,
    }),
    appendOnly: true,
  };
}

export function redactAuditMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): AuditMetadataRedactionResult {
  const metadataRedacted: Partial<Record<AuditMetadataAllowedKey, AuditMetadataValue>> = {};
  const allowedKeys: AuditMetadataAllowedKey[] = [];
  const droppedKeys: string[] = [];
  const forbiddenKeys: string[] = [];
  const redactedKeys: AuditMetadataAllowedKey[] = [];

  for (const [key, value] of Object.entries(metadata)) {
    if (isForbiddenAuditMetadataKey(key)) {
      forbiddenKeys.push(key);
      continue;
    }

    if (!isAuditMetadataAllowedKey(key)) {
      droppedKeys.push(key);
      continue;
    }

    const normalized = normalizeAuditMetadataValue(value);
    if (!normalized.accepted) {
      droppedKeys.push(key);
      continue;
    }

    metadataRedacted[key] = normalized.value;
    allowedKeys.push(key);

    if (normalized.redacted) {
      redactedKeys.push(key);
    }
  }

  return {
    metadataRedacted,
    allowedKeys: uniqueStrings(allowedKeys),
    droppedKeys: uniqueStrings(droppedKeys),
    forbiddenKeys: uniqueStrings(forbiddenKeys),
    redactedKeys: uniqueStrings(redactedKeys),
  };
}

export function createAuditSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): AuditSafeMetadata {
  return redactAuditMetadata(metadata).metadataRedacted;
}

export function mergeAuditSafeMetadata(
  ...entries: readonly (AuditSafeMetadata | undefined)[]
): AuditSafeMetadata {
  const merged: Partial<Record<AuditMetadataAllowedKey, AuditMetadataValue>> = {};

  for (const entry of entries) {
    if (!entry) {
      continue;
    }

    for (const [key, value] of Object.entries(entry)) {
      if (isAuditMetadataAllowedKey(key)) {
        merged[key] = value;
      }
    }
  }

  return merged;
}

export function resolveAuditEventCategory(action: AuditEventAction): AuditEventCategory {
  if (action.startsWith("auth.")) {
    return "auth";
  }

  if (action.startsWith("organization.")) {
    return "organization";
  }

  if (action.startsWith("membership.")) {
    return "membership";
  }

  if (action.startsWith("clinical_profile.")) {
    return "clinical_profile";
  }

  if (action.startsWith("trial.")) {
    return "trial";
  }

  if (action.startsWith("billing.")) {
    return "billing";
  }

  if (action.startsWith("files.")) {
    return "files";
  }

  if (action.startsWith("whatsapp.")) {
    return "whatsapp";
  }

  if (action.startsWith("ai.")) {
    return "ai_clinical_safety";
  }

  if (action.startsWith("rag.")) {
    return "rag";
  }

  if (action.startsWith("admin.")) {
    return "admin";
  }

  if (action.startsWith("support.")) {
    return "support";
  }

  if (action.startsWith("security.")) {
    return "security";
  }

  if (action.startsWith("lgpd.")) {
    return "lgpd";
  }

  return "system";
}

export function resolveAuditEventSeverity(action: AuditEventAction): AuditEventSeverity {
  if (
    action === "ai.emergency_escalation_detected" ||
    action === "ai.unsafe_answer_blocked" ||
    action === "rag.cross_tenant_source_blocked" ||
    action === "security.cross_tenant_blocked"
  ) {
    return "critical";
  }

  if (
    action.includes("rejected") ||
    action.includes("quarantined") ||
    action.includes("invalid_signature") ||
    action.includes("prompt_injection") ||
    action.includes("compliance_block") ||
    action.includes("sensitive_setting") ||
    action.includes("access_opened") ||
    action.includes("tenant_data_viewed")
  ) {
    return "high";
  }

  if (
    action.includes("failed") ||
    action.includes("denied") ||
    action.includes("blocked") ||
    action.includes("expired") ||
    action.includes("past_due") ||
    action.includes("removed") ||
    action.includes("suspended")
  ) {
    return "warning";
  }

  return "info";
}

export function auditActionAllowsGlobalScope(action: AuditEventAction): boolean {
  return GLOBAL_ALLOWED_ACTIONS.includes(action);
}

export function auditActionRequiresTenantScope(input: Pick<AuditEventPolicyInput, "action" | "organizationId" | "target">): boolean {
  if (input.organizationId || input.target?.organizationId) {
    return true;
  }

  return !auditActionAllowsGlobalScope(input.action);
}

export function auditActionRequiresCorrelation(action: AuditEventAction): boolean {
  return CORRELATION_REQUIRED_ACTIONS.includes(action);
}

export function evaluateAuditAppendOnlyMutation(
  mutation: AuditMutationKind,
): AuditAppendOnlyDecision {
  if (mutation === "append_event") {
    return {
      allowed: true,
      mutation,
      reason: "append_allowed",
      appendOnly: true,
      requiredActions: [],
    };
  }

  if (mutation === "read_event") {
    return {
      allowed: true,
      mutation,
      reason: "read_allowed",
      appendOnly: true,
      requiredActions: [],
    };
  }

  if (mutation === "export_events") {
    return {
      allowed: true,
      mutation,
      reason: "export_contract_allowed",
      appendOnly: true,
      requiredActions: ["Use tenant-scoped export policy and audit the export request."],
    };
  }

  if (mutation === "redact_event" || mutation === "anonymize_for_retention") {
    return {
      allowed: false,
      mutation,
      reason: "retention_exception_requires_future_adr",
      appendOnly: true,
      requiredActions: ["Define a retention/anonymization ADR before controlled audit record transformation."],
    };
  }

  return {
    allowed: false,
    mutation,
    reason: "append_only_blocks_mutation",
    appendOnly: true,
    requiredActions: ["Append a compensating event instead of updating or deleting an existing audit record."],
  };
}

export function buildAuditRetentionPolicySnapshot(input: {
  readonly policyCode: string;
  readonly evaluatedAt: AuditRetentionPolicySnapshot["evaluatedAt"];
  readonly disposition?: AuditRetentionDisposition;
  readonly retentionDays?: number;
  readonly notes?: readonly string[];
}): AuditRetentionPolicySnapshot {
  return {
    policyCode: input.policyCode,
    evaluatedAt: input.evaluatedAt,
    disposition: input.disposition ?? "manual_review_required",
    retentionDays: input.retentionDays,
    appendOnly: true,
    exportSupportedByContract: true,
    destructiveChangeRequiresAdr: true,
    notes: input.notes ?? [
      "Audit retention/export is a future contract only; no provider, database, or destructive operation is invoked.",
    ],
  };
}

export function buildAuditExportRequestContract(
  input: Omit<AuditExportRequestContract, "metadataRedacted"> & {
    readonly metadata?: Readonly<Record<string, unknown>>;
  },
): AuditExportRequestContract {
  return {
    organizationId: input.organizationId,
    requestedByUserId: input.requestedByUserId,
    requestedAt: input.requestedAt,
    format: input.format,
    categoryFilter: input.categoryFilter,
    severityFilter: input.severityFilter,
    correlationId: input.correlationId,
    metadataRedacted: mergeAuditSafeMetadata(createAuditSafeMetadata(input.metadata), {
      exportFormat: input.format,
      correlationId: input.correlationId,
    }),
  };
}

export function createAuditCorrelationId(value: string): AuditCorrelationId {
  return encodeAuditIdPart(value) as AuditCorrelationId;
}

export function isAuditMetadataAllowedKey(key: string): key is AuditMetadataAllowedKey {
  return (AUDIT_ALLOWED_METADATA_KEYS as readonly string[]).includes(key);
}

export function isForbiddenAuditMetadataKey(key: string): boolean {
  if (isAuditMetadataAllowedKey(key)) {
    return false;
  }

  const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");

  return AUDIT_FORBIDDEN_METADATA_KEY_MARKERS.some((marker) => normalizedKey.includes(marker));
}

function resolveAuditTenantScope(
  input: AuditEventPolicyInput,
  tenantRequired: boolean,
): AuditTenantScope {
  const source = input.tenantScopeSource ?? inferTenantScopeSource(input.action);

  if (input.organizationId && input.action === "security.cross_tenant_blocked") {
    return {
      kind: "actor_tenant_security_denial",
      organizationId: input.organizationId,
      source,
      attemptedTargetFamily: input.target?.type,
    };
  }

  if (input.organizationId) {
    return {
      kind: "tenant",
      organizationId: input.organizationId,
      source,
    };
  }

  if (tenantRequired && input.target?.organizationId) {
    return {
      kind: "tenant",
      organizationId: input.target.organizationId,
      source: "target_resource",
    };
  }

  return {
    kind: "global_pre_tenant",
    reason: resolveGlobalEventReason(input.action),
  };
}

function sanitizeAuditTarget(
  target: AuditEventPolicyInput["target"],
  scope: AuditTenantScope,
): AuditEventPolicyInput["target"] {
  if (!target) {
    return undefined;
  }

  if (scope.kind === "actor_tenant_security_denial") {
    return {
      type: target.type,
    };
  }

  return target;
}

function inferTenantScopeSource(action: AuditEventAction): AuditTenantScopeSource {
  if (action.startsWith("billing.") || action.startsWith("whatsapp.")) {
    return "provider_mapping";
  }

  if (action.startsWith("system.")) {
    return "system_job";
  }

  return "session";
}

function resolveGlobalEventReason(action: AuditEventAction): AuditGlobalEventReason {
  if (action === "auth.login_failed_pre_tenant") {
    return "pre_tenant_auth";
  }

  if (action === "auth.provider_callback_rejected") {
    return "pre_tenant_provider_rejection";
  }

  if (action === "security.rate_limited") {
    return "public_endpoint_rate_limit";
  }

  if (action === "system.job_started") {
    return "global_system_job_without_tenant_data";
  }

  return "pre_tenant_security";
}

function inferAuditOutcome(action: AuditEventAction): AuditEventOutcome {
  if (action.includes("accepted") || action.includes("activated") || action.includes("approved")) {
    return "accepted";
  }

  if (action.includes("ignored") || action.includes("duplicate")) {
    return "ignored";
  }

  if (action.includes("requested")) {
    return "requested";
  }

  if (action.includes("opened")) {
    return "opened";
  }

  if (action.includes("closed")) {
    return "closed";
  }

  if (action.includes("denied")) {
    return "denied";
  }

  if (action.includes("blocked") || action.includes("quarantined")) {
    return "blocked";
  }

  if (action.includes("failed") || action.includes("rejected") || action.includes("invalid_signature")) {
    return "failed";
  }

  return "success";
}

function isCrossTenantTarget(input: AuditEventPolicyInput): boolean {
  return Boolean(
    input.organizationId &&
      input.target?.organizationId &&
      input.organizationId !== input.target.organizationId &&
      input.action !== "security.cross_tenant_blocked",
  );
}

function denyAuditEvent(input: {
  readonly outcome: AuditEventPolicyOutcome;
  readonly category: AuditEventCategory;
  readonly severity: AuditEventSeverity;
  readonly metadata: AuditMetadataRedactionResult;
  readonly reasons: readonly string[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
}): AuditEventPolicyDecision {
  return {
    allowed: false,
    outcome: input.outcome,
    category: input.category,
    severity: input.severity,
    metadata: input.metadata,
    reasons: input.reasons,
    limitations: input.limitations,
    requiredActions: input.requiredActions,
  };
}

function buildMetadataLimitations(metadata: AuditMetadataRedactionResult): readonly string[] {
  const limitations: string[] = [];

  if (metadata.forbiddenKeys.length > 0) {
    limitations.push("Forbidden metadata keys were removed before audit event construction.");
  }

  if (metadata.droppedKeys.length > 0) {
    limitations.push("Non-allow-listed metadata keys were dropped.");
  }

  if (metadata.redactedKeys.length > 0) {
    limitations.push("Overlong metadata values were replaced with a redaction marker.");
  }

  return limitations;
}

function normalizeAuditMetadataValue(value: unknown): NormalizedAuditMetadataValue {
  if (value === null || typeof value === "boolean") {
    return { accepted: true, value, redacted: false };
  }

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? { accepted: true, value, redacted: false }
      : { accepted: false, redacted: false };
  }

  if (typeof value !== "string") {
    return { accepted: false, redacted: false };
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return { accepted: false, redacted: false };
  }

  if (trimmed.length > MAX_METADATA_STRING_LENGTH) {
    return {
      accepted: true,
      value: "[redacted:value_too_long]",
      redacted: true,
    };
  }

  return { accepted: true, value: trimmed, redacted: false };
}

function uniqueStrings<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}

function encodeAuditIdPart(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}
