import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditAppendRepositoryContractResult,
  AuditAppendRepositoryEventCandidate,
} from "./audit-append-repository-contract.js";
import type { AuditSafeMetadata } from "./types.js";

export type AuditOutboxDecision =
  | "outbox_contract_ready"
  | "outbox_blocked"
  | "must_ask_user";

export type AuditOutboxDeliveryDisposition =
  | "first_seen"
  | "duplicate_ignored"
  | "retry_scheduled"
  | "dead_letter_planned";

export type AuditOutboxBlockerCode =
  | "append_contract_not_ready"
  | "event_candidate_missing"
  | "outbox_interface_missing"
  | "delivery_policy_missing"
  | "delivery_disposition_missing"
  | "retry_policy_missing"
  | "retry_max_attempts_invalid"
  | "retry_delay_invalid"
  | "dead_letter_policy_missing"
  | "fail_closed_policy_missing"
  | "worker_revalidation_missing"
  | "idempotency_hash_missing"
  | "correlation_id_missing"
  | "tenant_scope_missing"
  | "metadata_not_redacted"
  | "raw_payload_included"
  | "raw_clinical_data_included"
  | "raw_provider_reference_included"
  | "pii_included"
  | "credential_included"
  | "redis_requested"
  | "bullmq_requested"
  | "queue_publish_requested"
  | "database_write_requested"
  | "prisma_requested"
  | "storage_write_requested"
  | "provider_backed_requested"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditOutboxRetryPolicyInput {
  readonly maxAttempts?: number;
  readonly baseDelayMs?: number;
  readonly maxDelayMs?: number;
  readonly deadLetterAfterMaxAttempts?: boolean;
  readonly failClosedForSensitiveEvents?: boolean;
  readonly workerRevalidatesTenantAndAccess?: boolean;
  readonly preservesCorrelationId?: boolean;
  readonly preservesIdempotencyHash?: boolean;
}

export interface AuditOutboxContractInput {
  readonly appendRepositoryContractResult: AuditAppendRepositoryContractResult;
  readonly outboxInterfaceDeclared: boolean;
  readonly deliveryPolicyDeclared: boolean;
  readonly deliveryDisposition?: AuditOutboxDeliveryDisposition;
  readonly retryPolicyDeclared: boolean;
  readonly retryPolicy: AuditOutboxRetryPolicyInput;
  readonly idempotencyHashPrepared: boolean;
  readonly metadataRedacted: boolean;
  readonly tenantScopeRequired?: boolean;
  readonly correlationIdRequired?: boolean;
  readonly rawPayloadIncluded?: boolean;
  readonly rawClinicalDataIncluded?: boolean;
  readonly rawProviderReferenceIncluded?: boolean;
  readonly piiIncluded?: boolean;
  readonly credentialIncluded?: boolean;
  readonly redisRequested?: boolean;
  readonly bullmqRequested?: boolean;
  readonly queuePublishRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly prismaRequested?: boolean;
  readonly storageWriteRequested?: boolean;
  readonly providerBackedRequested?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditOutboxBlocker {
  readonly code: AuditOutboxBlockerCode;
  readonly requiredAction: string;
  readonly blocksOutbox: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditOutboxEnvelopeCandidate {
  readonly sourceAction: AuditAppendRepositoryEventCandidate["action"];
  readonly sourceCategory: AuditAppendRepositoryEventCandidate["category"];
  readonly sourceSeverity: AuditAppendRepositoryEventCandidate["severity"];
  readonly sourceOutcome: AuditAppendRepositoryEventCandidate["outcome"];
  readonly deliveryDisposition: AuditOutboxDeliveryDisposition;
  readonly scopeKind: AuditAppendRepositoryEventCandidate["scopeKind"];
  readonly targetType: AuditAppendRepositoryEventCandidate["targetType"];
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly retryMaxAttempts: number;
  readonly retryBaseDelayMs: number;
  readonly retryMaxDelayMs: number;
  readonly deadLetterAfterMaxAttempts: true;
  readonly failClosedForSensitiveEvents: true;
  readonly workerRevalidatesTenantAndAccess: true;
  readonly preservesCorrelationId: true;
  readonly preservesIdempotencyHash: true;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly payloadIncluded: false;
}

export interface AuditOutboxSafeSummary {
  readonly decision: AuditOutboxDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly appendContractReady: boolean;
  readonly outboxContractReady: boolean;
  readonly outboxInterfaceDeclared: boolean;
  readonly deliveryPolicyDeclared: boolean;
  readonly deliveryDisposition?: AuditOutboxDeliveryDisposition;
  readonly retryPolicyDeclared: boolean;
  readonly idempotencyHashPrepared: boolean;
  readonly metadataRedacted: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly outboxRecordPersisted: false;
  readonly queueJobCreated: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawPayloadIncluded: false;
  readonly rawClinicalDataIncluded: false;
  readonly rawProviderReferenceIncluded: false;
  readonly piiIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuditOutboxContractResult {
  readonly decision: AuditOutboxDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly outboxContractReady: boolean;
  readonly outboxRecordPersisted: false;
  readonly queueJobCreated: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly appendContractReady: boolean;
  readonly envelopeCandidate?: AuditOutboxEnvelopeCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditOutboxBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditOutboxSafeSummary;
}

export const AUDIT_OUTBOX_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  prismaClientRequired: false,
  redisRequired: false,
  bullmqRequired: false,
  queueRequired: false,
  networkRequired: false,
  storageRequired: false,
  credentialsRequired: false,
  realDataRequired: false,
  outboxRecordPersisted: false,
  queueJobCreated: false,
  rawPayloadAllowed: false,
  rawClinicalDataAllowed: false,
  rawProviderReferenceAllowed: false,
  piiAllowed: false,
  credentialAllowed: false,
  deterministicOnly: true,
} as const;

const DEFAULT_RETRY_POLICY = {
  maxAttempts: 3,
  baseDelayMs: 1_000,
  maxDelayMs: 60_000,
  deadLetterAfterMaxAttempts: true,
  failClosedForSensitiveEvents: true,
  workerRevalidatesTenantAndAccess: true,
  preservesCorrelationId: true,
  preservesIdempotencyHash: true,
} as const satisfies Required<AuditOutboxRetryPolicyInput>;

const BLOCKER_ACTIONS: Record<AuditOutboxBlockerCode, string> = {
  append_contract_not_ready:
    "Prepare an approved append repository contract before an audit outbox envelope can be planned.",
  event_candidate_missing:
    "Provide a minimized append event candidate before building an outbox envelope.",
  outbox_interface_missing:
    "Declare a provider-free outbox interface before planning durable audit delivery.",
  delivery_policy_missing:
    "Define when sensitive actions fail closed versus recover through a future durable outbox.",
  delivery_disposition_missing:
    "Declare whether this outbox envelope is first_seen, duplicate_ignored, retry_scheduled, or dead_letter_planned.",
  retry_policy_missing:
    "Declare retry settings before any future queue or outbox integration.",
  retry_max_attempts_invalid:
    "Use a bounded retry count between 1 and 10 attempts.",
  retry_delay_invalid:
    "Use bounded retry delays with baseDelayMs greater than zero and maxDelayMs greater than or equal to baseDelayMs.",
  dead_letter_policy_missing:
    "Define dead-letter behavior for exhausted audit delivery attempts.",
  fail_closed_policy_missing:
    "Sensitive audit events must fail closed when they cannot be appended or durably queued.",
  worker_revalidation_missing:
    "Future workers must revalidate tenant, access, billing and clinical gates before processing stale jobs.",
  idempotency_hash_missing:
    "Prepare a tenant-scoped idempotency hash before outbox delivery planning.",
  correlation_id_missing:
    "Preserve a server-generated correlation id for sensitive audit outbox delivery.",
  tenant_scope_missing:
    "Preserve server-resolved tenant scope before outbox delivery planning.",
  metadata_not_redacted:
    "Pass only redacted audit metadata into the outbox boundary.",
  raw_payload_included:
    "Remove raw provider, webhook, request, response, file, message, prompt, and tool payloads before outbox planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts, and RAG snippets before outbox planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before durable outbox storage.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic, and institutional identifiers from outbox metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs, and credentials before outbox planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit outbox contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit outbox contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit outbox contract.",
  database_write_requested:
    "Do not perform database writes in the provider-free audit outbox contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit outbox contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit outbox contract.",
  provider_backed_requested:
    "Keep this contract provider-free until Redis/BullMQ/database providers are approved and covered by integration tests.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, or audit data.",
  production_requested:
    "Ask the user before enabling production audit outbox delivery or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, or production integrations.",
};

export function evaluateAuditOutboxContract(
  input: AuditOutboxContractInput,
): AuditOutboxContractResult {
  const eventCandidate = input.appendRepositoryContractResult.eventCandidate;
  const blockers = buildAuditOutboxBlockers(input, eventCandidate);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested",
  );
  const decision = resolveAuditOutboxDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const outboxContractReady = decision === "outbox_contract_ready";
  const envelopeCandidate = outboxContractReady && eventCandidate
    ? buildAuditOutboxEnvelopeCandidate(
        eventCandidate,
        normalizeRetryPolicy(input.retryPolicy),
        input.deliveryDisposition,
      )
    : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_outbox_contract_ready",
    outcome: decision,
    targetFamily: eventCandidate?.targetType ?? "system_job",
    appendOnly: true,
    correlationId: input.appendRepositoryContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    outboxContractReady,
    outboxRecordPersisted: false,
    queueJobCreated: false,
    canUseRealData: false,
    productionAllowed: false,
    appendContractReady: input.appendRepositoryContractResult.appendContractReady,
    envelopeCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      appendContractReady: input.appendRepositoryContractResult.appendContractReady,
      outboxContractReady,
      outboxInterfaceDeclared: input.outboxInterfaceDeclared,
      deliveryPolicyDeclared: input.deliveryPolicyDeclared,
      deliveryDisposition: input.deliveryDisposition,
      retryPolicyDeclared: input.retryPolicyDeclared,
      idempotencyHashPrepared: input.idempotencyHashPrepared,
      metadataRedacted: input.metadataRedacted,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
      outboxRecordPersisted: false,
      queueJobCreated: false,
      canUseRealData: false,
      productionAllowed: false,
      rawPayloadIncluded: false,
      rawClinicalDataIncluded: false,
      rawProviderReferenceIncluded: false,
      piiIncluded: false,
      credentialIncluded: false,
    },
  };
}

export function buildDefaultAuditOutboxContractInput(
  appendRepositoryContractResult: AuditAppendRepositoryContractResult,
): AuditOutboxContractInput {
  return {
    appendRepositoryContractResult,
    outboxInterfaceDeclared: true,
    deliveryPolicyDeclared: true,
    deliveryDisposition: "first_seen",
    retryPolicyDeclared: true,
    retryPolicy: DEFAULT_RETRY_POLICY,
    idempotencyHashPrepared: true,
    metadataRedacted: true,
    tenantScopeRequired: false,
    correlationIdRequired: false,
    rawPayloadIncluded: false,
    rawClinicalDataIncluded: false,
    rawProviderReferenceIncluded: false,
    piiIncluded: false,
    credentialIncluded: false,
    redisRequested: false,
    bullmqRequested: false,
    queuePublishRequested: false,
    databaseWriteRequested: false,
    prismaRequested: false,
    storageWriteRequested: false,
    providerBackedRequested: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit append repository contract",
      "provider-free outbox interface",
      "retry and fail-closed policy",
    ],
  };
}

function buildAuditOutboxBlockers(
  input: AuditOutboxContractInput,
  eventCandidate: AuditAppendRepositoryEventCandidate | undefined,
): readonly AuditOutboxBlocker[] {
  const blockers: AuditOutboxBlocker[] = [];

  if (!input.appendRepositoryContractResult.appendContractReady) {
    blockers.push(blocker("append_contract_not_ready"));
  }

  if (!eventCandidate) {
    blockers.push(blocker("event_candidate_missing"));
  }

  if (!input.outboxInterfaceDeclared) {
    blockers.push(blocker("outbox_interface_missing"));
  }

  if (!input.deliveryPolicyDeclared) {
    blockers.push(blocker("delivery_policy_missing"));
  }

  if (!input.deliveryDisposition) {
    blockers.push(blocker("delivery_disposition_missing"));
  }

  if (!input.retryPolicyDeclared) {
    blockers.push(blocker("retry_policy_missing"));
  }

  if (!isValidRetryMaxAttempts(input.retryPolicy.maxAttempts)) {
    blockers.push(blocker("retry_max_attempts_invalid"));
  }

  if (!isValidRetryDelay(input.retryPolicy)) {
    blockers.push(blocker("retry_delay_invalid"));
  }

  if (input.retryPolicy.deadLetterAfterMaxAttempts !== true) {
    blockers.push(blocker("dead_letter_policy_missing"));
  }

  if (input.retryPolicy.failClosedForSensitiveEvents !== true) {
    blockers.push(blocker("fail_closed_policy_missing"));
  }

  if (
    input.retryPolicy.workerRevalidatesTenantAndAccess !== true ||
    input.retryPolicy.preservesCorrelationId !== true ||
    input.retryPolicy.preservesIdempotencyHash !== true
  ) {
    blockers.push(blocker("worker_revalidation_missing"));
  }

  if (!input.idempotencyHashPrepared) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (input.correlationIdRequired === true && eventCandidate?.hasCorrelationId !== true) {
    blockers.push(blocker("correlation_id_missing"));
  }

  if (input.tenantScopeRequired === true && eventCandidate?.hasOrganizationScope !== true) {
    blockers.push(blocker("tenant_scope_missing"));
  }

  if (!input.metadataRedacted) {
    blockers.push(blocker("metadata_not_redacted"));
  }

  if (input.rawPayloadIncluded) {
    blockers.push(blocker("raw_payload_included"));
  }

  if (input.rawClinicalDataIncluded) {
    blockers.push(blocker("raw_clinical_data_included"));
  }

  if (input.rawProviderReferenceIncluded) {
    blockers.push(blocker("raw_provider_reference_included"));
  }

  if (input.piiIncluded) {
    blockers.push(blocker("pii_included"));
  }

  if (input.credentialIncluded) {
    blockers.push(blocker("credential_included"));
  }

  if (input.redisRequested) {
    blockers.push(blocker("redis_requested"));
  }

  if (input.bullmqRequested) {
    blockers.push(blocker("bullmq_requested"));
  }

  if (input.queuePublishRequested) {
    blockers.push(blocker("queue_publish_requested"));
  }

  if (input.databaseWriteRequested) {
    blockers.push(blocker("database_write_requested"));
  }

  if (input.prismaRequested) {
    blockers.push(blocker("prisma_requested"));
  }

  if (input.storageWriteRequested) {
    blockers.push(blocker("storage_write_requested"));
  }

  if (input.providerBackedRequested) {
    blockers.push(blocker("provider_backed_requested"));
  }

  if (input.realDataRequested) {
    blockers.push(blocker("real_data_requested"));
  }

  if (input.productionUseRequested) {
    blockers.push(blocker("production_requested"));
  }

  if (input.costApprovalRequired) {
    blockers.push(blocker("cost_or_credentials_required"));
  }

  return blockers;
}

function buildAuditOutboxEnvelopeCandidate(
  eventCandidate: AuditAppendRepositoryEventCandidate,
  retryPolicy: Required<AuditOutboxRetryPolicyInput>,
  deliveryDisposition: AuditOutboxDeliveryDisposition = "first_seen",
): AuditOutboxEnvelopeCandidate {
  return {
    sourceAction: eventCandidate.action,
    sourceCategory: eventCandidate.category,
    sourceSeverity: eventCandidate.severity,
    sourceOutcome: eventCandidate.outcome,
    deliveryDisposition,
    scopeKind: eventCandidate.scopeKind,
    targetType: eventCandidate.targetType,
    hasOrganizationScope: eventCandidate.hasOrganizationScope,
    hasCorrelationId: eventCandidate.hasCorrelationId,
    hasIdempotencyHash: true,
    retryMaxAttempts: retryPolicy.maxAttempts,
    retryBaseDelayMs: retryPolicy.baseDelayMs,
    retryMaxDelayMs: retryPolicy.maxDelayMs,
    deadLetterAfterMaxAttempts: true,
    failClosedForSensitiveEvents: true,
    workerRevalidatesTenantAndAccess: true,
    preservesCorrelationId: true,
    preservesIdempotencyHash: true,
    metadataRedacted: eventCandidate.metadataRedacted,
    payloadIncluded: false,
  };
}

function normalizeRetryPolicy(
  retryPolicy: AuditOutboxRetryPolicyInput,
): Required<AuditOutboxRetryPolicyInput> {
  return {
    maxAttempts: retryPolicy.maxAttempts ?? DEFAULT_RETRY_POLICY.maxAttempts,
    baseDelayMs: retryPolicy.baseDelayMs ?? DEFAULT_RETRY_POLICY.baseDelayMs,
    maxDelayMs: retryPolicy.maxDelayMs ?? DEFAULT_RETRY_POLICY.maxDelayMs,
    deadLetterAfterMaxAttempts:
      retryPolicy.deadLetterAfterMaxAttempts ?? DEFAULT_RETRY_POLICY.deadLetterAfterMaxAttempts,
    failClosedForSensitiveEvents:
      retryPolicy.failClosedForSensitiveEvents ?? DEFAULT_RETRY_POLICY.failClosedForSensitiveEvents,
    workerRevalidatesTenantAndAccess:
      retryPolicy.workerRevalidatesTenantAndAccess ??
      DEFAULT_RETRY_POLICY.workerRevalidatesTenantAndAccess,
    preservesCorrelationId:
      retryPolicy.preservesCorrelationId ?? DEFAULT_RETRY_POLICY.preservesCorrelationId,
    preservesIdempotencyHash:
      retryPolicy.preservesIdempotencyHash ?? DEFAULT_RETRY_POLICY.preservesIdempotencyHash,
  };
}

function isValidRetryMaxAttempts(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 10;
}

function isValidRetryDelay(input: AuditOutboxRetryPolicyInput): boolean {
  const baseDelayMs = input.baseDelayMs;
  const maxDelayMs = input.maxDelayMs;

  return (
    Number.isInteger(baseDelayMs) &&
    Number.isInteger(maxDelayMs) &&
    baseDelayMs !== undefined &&
    maxDelayMs !== undefined &&
    baseDelayMs > 0 &&
    baseDelayMs <= 60_000 &&
    maxDelayMs >= baseDelayMs &&
    maxDelayMs <= 86_400_000
  );
}

function resolveAuditOutboxDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditOutboxDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "outbox_blocked";
  }

  return "outbox_contract_ready";
}

function blocker(code: AuditOutboxBlockerCode): AuditOutboxBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksOutbox: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
