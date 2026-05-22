import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditOutboxContractResult,
  AuditOutboxDeliveryDisposition,
  AuditOutboxEnvelopeCandidate,
} from "./audit-outbox-contract.js";
import type { AuditSafeMetadata } from "./types.js";

export type AuditWorkerDecision =
  | "worker_contract_ready"
  | "worker_blocked"
  | "must_ask_user";

export type AuditWorkerDisposition =
  | "ready_to_process"
  | "duplicate_ignored"
  | "retry_planned"
  | "dead_letter_planned";

export type AuditWorkerFailureCode =
  | "none"
  | "transient_provider_unavailable"
  | "rate_limited"
  | "timeout"
  | "stale_access"
  | "unsafe_payload"
  | "unknown";

export type AuditWorkerBlockerCode =
  | "outbox_contract_not_ready"
  | "envelope_candidate_missing"
  | "worker_interface_missing"
  | "dequeue_contract_missing"
  | "safe_log_metadata_missing"
  | "enqueue_timestamp_missing"
  | "now_timestamp_missing"
  | "max_staleness_invalid"
  | "job_stale"
  | "lease_plan_missing"
  | "attempt_number_invalid"
  | "idempotency_hash_missing"
  | "correlation_id_missing"
  | "tenant_scope_missing"
  | "tenant_revalidation_missing"
  | "organization_revalidation_missing"
  | "organization_not_active"
  | "membership_revalidation_missing"
  | "membership_not_active"
  | "billing_revalidation_missing"
  | "billing_or_trial_blocked"
  | "clinical_access_revalidation_missing"
  | "clinical_access_blocked"
  | "raw_payload_included"
  | "raw_clinical_data_included"
  | "raw_provider_reference_included"
  | "pii_included"
  | "credential_included"
  | "redis_requested"
  | "bullmq_requested"
  | "queue_dequeue_requested"
  | "queue_ack_requested"
  | "database_write_requested"
  | "prisma_requested"
  | "storage_write_requested"
  | "provider_backed_requested"
  | "external_api_requested"
  | "whatsapp_send_requested"
  | "ai_or_rag_requested"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditWorkerCurrentStateInput {
  readonly tenantRevalidated?: boolean;
  readonly organizationRevalidated?: boolean;
  readonly organizationActive?: boolean;
  readonly membershipRevalidated?: boolean;
  readonly membershipActive?: boolean;
  readonly billingRevalidated?: boolean;
  readonly billingOrTrialAllowsClinicalAccess?: boolean;
  readonly clinicalAccessRevalidated?: boolean;
  readonly clinicalAccessAllowsRequestedAction?: boolean;
}

export interface AuditWorkerContractInput {
  readonly auditOutboxContractResult: AuditOutboxContractResult;
  readonly workerInterfaceDeclared: boolean;
  readonly dequeueContractDeclared: boolean;
  readonly safeLogMetadataPrepared: boolean;
  readonly idempotencyHashPrepared: boolean;
  readonly enqueuedAt?: string;
  readonly now?: string;
  readonly maxStalenessMs?: number;
  readonly leasePlanDeclared?: boolean;
  readonly currentStateRevalidationRequired?: boolean;
  readonly currentState?: AuditWorkerCurrentStateInput;
  readonly attemptNumber: number;
  readonly retryFailureCode?: AuditWorkerFailureCode;
  readonly tenantScopeRequired?: boolean;
  readonly correlationIdRequired?: boolean;
  readonly rawPayloadIncluded?: boolean;
  readonly rawClinicalDataIncluded?: boolean;
  readonly rawProviderReferenceIncluded?: boolean;
  readonly piiIncluded?: boolean;
  readonly credentialIncluded?: boolean;
  readonly redisRequested?: boolean;
  readonly bullmqRequested?: boolean;
  readonly queueDequeueRequested?: boolean;
  readonly queueAckRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly prismaRequested?: boolean;
  readonly storageWriteRequested?: boolean;
  readonly providerBackedRequested?: boolean;
  readonly externalApiRequested?: boolean;
  readonly whatsappSendRequested?: boolean;
  readonly aiOrRagRequested?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditWorkerBlocker {
  readonly code: AuditWorkerBlockerCode;
  readonly requiredAction: string;
  readonly blocksWorker: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditWorkerPlanCandidate {
  readonly sourceAction: AuditOutboxEnvelopeCandidate["sourceAction"];
  readonly sourceCategory: AuditOutboxEnvelopeCandidate["sourceCategory"];
  readonly sourceSeverity: AuditOutboxEnvelopeCandidate["sourceSeverity"];
  readonly sourceOutcome: AuditOutboxEnvelopeCandidate["sourceOutcome"];
  readonly targetType: AuditOutboxEnvelopeCandidate["targetType"];
  readonly outboxDisposition: AuditOutboxDeliveryDisposition;
  readonly workerDisposition: AuditWorkerDisposition;
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly attemptNumber: number;
  readonly enqueuedAtPresent: boolean;
  readonly nowPresent: boolean;
  readonly maxStalenessMs: number;
  readonly staleJob: boolean;
  readonly leasePlanDeclared: boolean;
  readonly retryMaxAttempts: number;
  readonly retryBaseDelayMs: number;
  readonly retryMaxDelayMs: number;
  readonly retryPlanned: boolean;
  readonly deadLetterPlanned: boolean;
  readonly duplicateIgnored: boolean;
  readonly workerRevalidatesTenantAndAccess: true;
  readonly sideEffectsStarted: false;
  readonly jobDequeued: false;
  readonly queueAckSent: false;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly payloadIncluded: false;
}

export interface AuditWorkerSafeSummary {
  readonly decision: AuditWorkerDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly outboxContractReady: boolean;
  readonly workerContractReady: boolean;
  readonly workerDisposition?: AuditWorkerDisposition;
  readonly workerInterfaceDeclared: boolean;
  readonly dequeueContractDeclared: boolean;
  readonly safeLogMetadataPrepared: boolean;
  readonly idempotencyHashPrepared: boolean;
  readonly enqueuedAtPresent: boolean;
  readonly nowPresent: boolean;
  readonly maxStalenessMs?: number;
  readonly leasePlanDeclared: boolean;
  readonly currentStateRevalidationRequired: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly workerStarted: false;
  readonly jobDequeued: false;
  readonly queueAckSent: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly clinicalSideEffectStarted: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawPayloadIncluded: false;
  readonly rawClinicalDataIncluded: false;
  readonly rawProviderReferenceIncluded: false;
  readonly piiIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuditWorkerContractResult {
  readonly decision: AuditWorkerDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly workerContractReady: boolean;
  readonly workerStarted: false;
  readonly jobDequeued: false;
  readonly queueAckSent: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly clinicalSideEffectStarted: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly outboxContractReady: boolean;
  readonly planCandidate?: AuditWorkerPlanCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditWorkerBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditWorkerSafeSummary;
}

export const AUDIT_WORKER_CONTRACT_BOUNDARY = {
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
  workerStarted: false,
  jobDequeued: false,
  queueAckSent: false,
  databaseWritePerformed: false,
  externalApiCalled: false,
  clinicalSideEffectStarted: false,
  rawPayloadAllowed: false,
  rawClinicalDataAllowed: false,
  rawProviderReferenceAllowed: false,
  piiAllowed: false,
  credentialAllowed: false,
  deterministicOnly: true,
} as const;

const BLOCKER_ACTIONS: Record<AuditWorkerBlockerCode, string> = {
  outbox_contract_not_ready:
    "Prepare an approved audit outbox contract before any worker delivery plan.",
  envelope_candidate_missing:
    "Provide a minimized outbox envelope candidate before worker planning.",
  worker_interface_missing:
    "Declare a provider-free worker interface before planning audit delivery.",
  dequeue_contract_missing:
    "Declare the future dequeue contract before any Redis, BullMQ, or worker runtime is introduced.",
  safe_log_metadata_missing:
    "Prepare minimized worker safe-log metadata before any future job handling.",
  enqueue_timestamp_missing:
    "Preserve the original enqueue timestamp before worker staleness evaluation.",
  now_timestamp_missing:
    "Provide a server clock timestamp before worker staleness evaluation.",
  max_staleness_invalid:
    "Use a bounded max staleness window before retrying or dead-lettering future jobs.",
  job_stale:
    "Stop stale jobs and plan revalidation, retry, or dead-letter without executing side effects.",
  lease_plan_missing:
    "Declare a future lease or lock plan before any real dequeue, retry, or ack behavior.",
  attempt_number_invalid:
    "Use a positive integer attempt number bounded by the outbox retry policy.",
  idempotency_hash_missing:
    "Preserve a tenant-scoped idempotency hash before worker planning.",
  correlation_id_missing:
    "Preserve a server-generated correlation id before worker planning.",
  tenant_scope_missing:
    "Preserve server-resolved tenant scope before worker planning.",
  tenant_revalidation_missing:
    "Revalidate tenant scope at worker time before any side effect.",
  organization_revalidation_missing:
    "Revalidate organization state at worker time before any side effect.",
  organization_not_active:
    "Stop stale jobs when the organization is suspended, disabled, deleted, or no longer active.",
  membership_revalidation_missing:
    "Revalidate membership state at worker time before any side effect.",
  membership_not_active:
    "Stop stale jobs when membership was removed, suspended, invited-only, or no longer active.",
  billing_revalidation_missing:
    "Revalidate billing and trial state at worker time before any side effect.",
  billing_or_trial_blocked:
    "Stop stale jobs when billing or trial no longer permits clinical work.",
  clinical_access_revalidation_missing:
    "Revalidate clinical/profile access at worker time before any clinical, RAG, WhatsApp, file, or billing side effect.",
  clinical_access_blocked:
    "Stop stale jobs when the current clinical/profile gate no longer allows the requested action.",
  raw_payload_included:
    "Remove raw job, provider, webhook, request, response, file, message, prompt, and tool payloads before worker planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts, and RAG snippets before worker planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before worker planning.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic, and institutional identifiers from worker metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs, and credentials before worker planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit worker contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit worker contract.",
  queue_dequeue_requested:
    "Do not dequeue real queue jobs from the provider-free audit worker contract.",
  queue_ack_requested:
    "Do not acknowledge real queue jobs from the provider-free audit worker contract.",
  database_write_requested:
    "Do not perform database writes in the provider-free audit worker contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit worker contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit worker contract.",
  provider_backed_requested:
    "Keep this contract provider-free until Redis/BullMQ/database providers are approved and covered by integration tests.",
  external_api_requested:
    "Do not call external APIs from the provider-free audit worker contract.",
  whatsapp_send_requested:
    "Do not send WhatsApp messages from the provider-free audit worker contract.",
  ai_or_rag_requested:
    "Do not call AI, RAG, embeddings, vector DB, or medication tools from the provider-free audit worker contract.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, or audit data.",
  production_requested:
    "Ask the user before enabling production audit workers or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, or production integrations.",
};

export function evaluateAuditWorkerContract(
  input: AuditWorkerContractInput,
): AuditWorkerContractResult {
  const envelopeCandidate = input.auditOutboxContractResult.envelopeCandidate;
  const blockers = buildAuditWorkerBlockers(input, envelopeCandidate);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested",
  );
  const decision = resolveAuditWorkerDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const workerContractReady = decision === "worker_contract_ready";
  const workerDisposition = envelopeCandidate
    ? resolveAuditWorkerDisposition(input, envelopeCandidate)
    : undefined;
  const planCandidate =
    workerContractReady && envelopeCandidate && workerDisposition
      ? buildAuditWorkerPlanCandidate(input, envelopeCandidate, workerDisposition)
      : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_worker_contract_ready",
    outcome: decision,
    targetFamily: envelopeCandidate?.targetType ?? "system_job",
    appendOnly: true,
    correlationId: input.auditOutboxContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    workerContractReady,
    workerStarted: false,
    jobDequeued: false,
    queueAckSent: false,
    databaseWritePerformed: false,
    externalApiCalled: false,
    clinicalSideEffectStarted: false,
    canUseRealData: false,
    productionAllowed: false,
    outboxContractReady: input.auditOutboxContractResult.outboxContractReady,
    planCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      outboxContractReady: input.auditOutboxContractResult.outboxContractReady,
      workerContractReady,
      workerDisposition: planCandidate?.workerDisposition,
      workerInterfaceDeclared: input.workerInterfaceDeclared,
      dequeueContractDeclared: input.dequeueContractDeclared,
      safeLogMetadataPrepared: input.safeLogMetadataPrepared,
      idempotencyHashPrepared: input.idempotencyHashPrepared,
      enqueuedAtPresent: Boolean(input.enqueuedAt),
      nowPresent: Boolean(input.now),
      maxStalenessMs: input.maxStalenessMs,
      leasePlanDeclared: input.leasePlanDeclared === true,
      currentStateRevalidationRequired: input.currentStateRevalidationRequired ?? true,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
      workerStarted: false,
      jobDequeued: false,
      queueAckSent: false,
      databaseWritePerformed: false,
      externalApiCalled: false,
      clinicalSideEffectStarted: false,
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

export function buildDefaultAuditWorkerContractInput(
  auditOutboxContractResult: AuditOutboxContractResult,
): AuditWorkerContractInput {
  return {
    auditOutboxContractResult,
    workerInterfaceDeclared: true,
    dequeueContractDeclared: true,
    safeLogMetadataPrepared: true,
    idempotencyHashPrepared: true,
    enqueuedAt: "2026-05-21T20:00:00.000Z",
    now: "2026-05-21T20:01:00.000Z",
    maxStalenessMs: 300_000,
    leasePlanDeclared: true,
    currentStateRevalidationRequired: true,
    currentState: {
      tenantRevalidated: true,
      organizationRevalidated: true,
      organizationActive: true,
      membershipRevalidated: true,
      membershipActive: true,
      billingRevalidated: true,
      billingOrTrialAllowsClinicalAccess: true,
      clinicalAccessRevalidated: true,
      clinicalAccessAllowsRequestedAction: true,
    },
    attemptNumber: 1,
    retryFailureCode: "none",
    tenantScopeRequired: false,
    correlationIdRequired: false,
    rawPayloadIncluded: false,
    rawClinicalDataIncluded: false,
    rawProviderReferenceIncluded: false,
    piiIncluded: false,
    credentialIncluded: false,
    redisRequested: false,
    bullmqRequested: false,
    queueDequeueRequested: false,
    queueAckRequested: false,
    databaseWriteRequested: false,
    prismaRequested: false,
    storageWriteRequested: false,
    providerBackedRequested: false,
    externalApiRequested: false,
    whatsappSendRequested: false,
    aiOrRagRequested: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit outbox contract",
      "provider-free worker interface",
      "current state revalidation",
    ],
  };
}

function buildAuditWorkerBlockers(
  input: AuditWorkerContractInput,
  envelopeCandidate: AuditOutboxEnvelopeCandidate | undefined,
): readonly AuditWorkerBlocker[] {
  const blockers: AuditWorkerBlocker[] = [];

  if (!input.auditOutboxContractResult.outboxContractReady) {
    blockers.push(blocker("outbox_contract_not_ready"));
  }

  if (!envelopeCandidate) {
    blockers.push(blocker("envelope_candidate_missing"));
  }

  if (!input.workerInterfaceDeclared) {
    blockers.push(blocker("worker_interface_missing"));
  }

  if (!input.dequeueContractDeclared) {
    blockers.push(blocker("dequeue_contract_missing"));
  }

  if (!input.safeLogMetadataPrepared) {
    blockers.push(blocker("safe_log_metadata_missing"));
  }

  if (!input.enqueuedAt) {
    blockers.push(blocker("enqueue_timestamp_missing"));
  }

  if (!input.now) {
    blockers.push(blocker("now_timestamp_missing"));
  }

  if (!isValidMaxStaleness(input.maxStalenessMs)) {
    blockers.push(blocker("max_staleness_invalid"));
  }

  if (isStaleJob(input)) {
    blockers.push(blocker("job_stale"));
  }

  if (input.leasePlanDeclared !== true) {
    blockers.push(blocker("lease_plan_missing"));
  }

  if (!isValidAttemptNumber(input, envelopeCandidate)) {
    blockers.push(blocker("attempt_number_invalid"));
  }

  if (!input.idempotencyHashPrepared || envelopeCandidate?.hasIdempotencyHash !== true) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (input.correlationIdRequired === true && envelopeCandidate?.hasCorrelationId !== true) {
    blockers.push(blocker("correlation_id_missing"));
  }

  if (input.tenantScopeRequired === true && envelopeCandidate?.hasOrganizationScope !== true) {
    blockers.push(blocker("tenant_scope_missing"));
  }

  blockers.push(...buildCurrentStateBlockers(input, envelopeCandidate));
  blockers.push(...buildUnsafeSurfaceBlockers(input));
  blockers.push(...buildRuntimeBlockers(input));

  return blockers;
}

function buildCurrentStateBlockers(
  input: AuditWorkerContractInput,
  envelopeCandidate: AuditOutboxEnvelopeCandidate | undefined,
): readonly AuditWorkerBlocker[] {
  if (input.currentStateRevalidationRequired === false) {
    return [];
  }

  if (!envelopeCandidate || envelopeCandidate.hasOrganizationScope !== true) {
    return [];
  }

  const state = input.currentState ?? {};
  const blockers: AuditWorkerBlocker[] = [];

  if (state.tenantRevalidated !== true) {
    blockers.push(blocker("tenant_revalidation_missing"));
  }

  if (state.organizationRevalidated !== true) {
    blockers.push(blocker("organization_revalidation_missing"));
  }

  if (state.organizationActive !== true) {
    blockers.push(blocker("organization_not_active"));
  }

  if (state.membershipRevalidated !== true) {
    blockers.push(blocker("membership_revalidation_missing"));
  }

  if (state.membershipActive !== true) {
    blockers.push(blocker("membership_not_active"));
  }

  if (state.billingRevalidated !== true) {
    blockers.push(blocker("billing_revalidation_missing"));
  }

  if (state.billingOrTrialAllowsClinicalAccess !== true) {
    blockers.push(blocker("billing_or_trial_blocked"));
  }

  if (state.clinicalAccessRevalidated !== true) {
    blockers.push(blocker("clinical_access_revalidation_missing"));
  }

  if (state.clinicalAccessAllowsRequestedAction !== true) {
    blockers.push(blocker("clinical_access_blocked"));
  }

  return blockers;
}

function buildUnsafeSurfaceBlockers(
  input: AuditWorkerContractInput,
): readonly AuditWorkerBlocker[] {
  const blockers: AuditWorkerBlocker[] = [];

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

  return blockers;
}

function buildRuntimeBlockers(input: AuditWorkerContractInput): readonly AuditWorkerBlocker[] {
  const blockers: AuditWorkerBlocker[] = [];

  if (input.redisRequested) {
    blockers.push(blocker("redis_requested"));
  }

  if (input.bullmqRequested) {
    blockers.push(blocker("bullmq_requested"));
  }

  if (input.queueDequeueRequested) {
    blockers.push(blocker("queue_dequeue_requested"));
  }

  if (input.queueAckRequested) {
    blockers.push(blocker("queue_ack_requested"));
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

  if (input.externalApiRequested) {
    blockers.push(blocker("external_api_requested"));
  }

  if (input.whatsappSendRequested) {
    blockers.push(blocker("whatsapp_send_requested"));
  }

  if (input.aiOrRagRequested) {
    blockers.push(blocker("ai_or_rag_requested"));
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

function buildAuditWorkerPlanCandidate(
  input: AuditWorkerContractInput,
  envelopeCandidate: AuditOutboxEnvelopeCandidate,
  workerDisposition: AuditWorkerDisposition,
): AuditWorkerPlanCandidate {
  return {
    sourceAction: envelopeCandidate.sourceAction,
    sourceCategory: envelopeCandidate.sourceCategory,
    sourceSeverity: envelopeCandidate.sourceSeverity,
    sourceOutcome: envelopeCandidate.sourceOutcome,
    targetType: envelopeCandidate.targetType,
    outboxDisposition: envelopeCandidate.deliveryDisposition,
    workerDisposition,
    hasOrganizationScope: envelopeCandidate.hasOrganizationScope,
    hasCorrelationId: envelopeCandidate.hasCorrelationId,
    hasIdempotencyHash: true,
    attemptNumber: input.attemptNumber,
    enqueuedAtPresent: Boolean(input.enqueuedAt),
    nowPresent: Boolean(input.now),
    maxStalenessMs: input.maxStalenessMs ?? 0,
    staleJob: false,
    leasePlanDeclared: true,
    retryMaxAttempts: envelopeCandidate.retryMaxAttempts,
    retryBaseDelayMs: envelopeCandidate.retryBaseDelayMs,
    retryMaxDelayMs: envelopeCandidate.retryMaxDelayMs,
    retryPlanned: workerDisposition === "retry_planned",
    deadLetterPlanned: workerDisposition === "dead_letter_planned",
    duplicateIgnored: workerDisposition === "duplicate_ignored",
    workerRevalidatesTenantAndAccess: true,
    sideEffectsStarted: false,
    jobDequeued: false,
    queueAckSent: false,
    metadataRedacted: envelopeCandidate.metadataRedacted,
    payloadIncluded: false,
  };
}

function resolveAuditWorkerDisposition(
  input: AuditWorkerContractInput,
  envelopeCandidate: AuditOutboxEnvelopeCandidate,
): AuditWorkerDisposition {
  if (envelopeCandidate.deliveryDisposition === "duplicate_ignored") {
    return "duplicate_ignored";
  }

  if (envelopeCandidate.deliveryDisposition === "dead_letter_planned") {
    return "dead_letter_planned";
  }

  if (
    envelopeCandidate.deliveryDisposition === "retry_scheduled" ||
    input.retryFailureCode === "transient_provider_unavailable" ||
    input.retryFailureCode === "rate_limited" ||
    input.retryFailureCode === "timeout"
  ) {
    return input.attemptNumber >= envelopeCandidate.retryMaxAttempts
      ? "dead_letter_planned"
      : "retry_planned";
  }

  return "ready_to_process";
}

function isValidAttemptNumber(
  input: AuditWorkerContractInput,
  envelopeCandidate: AuditOutboxEnvelopeCandidate | undefined,
): boolean {
  return (
    Number.isInteger(input.attemptNumber) &&
    input.attemptNumber >= 1 &&
    input.attemptNumber <= Math.max(envelopeCandidate?.retryMaxAttempts ?? 10, 10)
  );
}

function isValidMaxStaleness(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 86_400_000;
}

function isStaleJob(input: AuditWorkerContractInput): boolean {
  const maxStalenessMs = input.maxStalenessMs;

  if (
    !input.enqueuedAt ||
    !input.now ||
    typeof maxStalenessMs !== "number" ||
    !isValidMaxStaleness(maxStalenessMs)
  ) {
    return false;
  }

  const enqueuedAtMs = Date.parse(input.enqueuedAt);
  const nowMs = Date.parse(input.now);

  if (!Number.isFinite(enqueuedAtMs) || !Number.isFinite(nowMs)) {
    return true;
  }

  return nowMs - enqueuedAtMs > maxStalenessMs;
}

function resolveAuditWorkerDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditWorkerDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "worker_blocked";
  }

  return "worker_contract_ready";
}

function blocker(code: AuditWorkerBlockerCode): AuditWorkerBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksWorker: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
