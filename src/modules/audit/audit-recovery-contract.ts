import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditWorkerContractResult,
  AuditWorkerFailureCode,
  AuditWorkerPlanCandidate,
} from "./audit-worker-contract.js";
import type { AuditSafeMetadata } from "./types.js";

export type AuditRecoveryDecision =
  | "recovery_contract_ready"
  | "recovery_blocked"
  | "must_ask_user";

export type AuditRecoveryAction =
  | "review_dead_letter"
  | "plan_audit_delivery_replay"
  | "close_dead_letter_without_replay"
  | "mark_duplicate_noop"
  | "incident_review"
  | "reconciliation_review";

export type AuditRecoveryDisposition =
  | "manual_review_ready"
  | "audit_delivery_replay_planned"
  | "dead_letter_closed_without_replay"
  | "duplicate_noop_closed"
  | "incident_review_ready"
  | "reconciliation_review_ready";

export type AuditRecoveryBlockerCode =
  | "worker_contract_not_ready"
  | "worker_plan_missing"
  | "recovery_interface_missing"
  | "manual_review_policy_missing"
  | "reviewer_permission_missing"
  | "reviewer_tenant_scope_missing"
  | "justification_code_missing"
  | "original_correlation_missing"
  | "recovery_correlation_missing"
  | "idempotency_hash_missing"
  | "replay_idempotency_hash_missing"
  | "current_state_revalidation_missing"
  | "same_tenant_resource_missing"
  | "dead_letter_required"
  | "duplicate_required"
  | "replay_attempt_invalid"
  | "replay_window_invalid"
  | "audit_only_replay_missing"
  | "duplicate_trial_prevention_missing"
  | "duplicate_billing_prevention_missing"
  | "duplicate_whatsapp_prevention_missing"
  | "duplicate_clinical_prevention_missing"
  | "duplicate_ai_rag_prevention_missing"
  | "raw_payload_included"
  | "raw_clinical_data_included"
  | "raw_provider_reference_included"
  | "pii_included"
  | "credential_included"
  | "redis_requested"
  | "bullmq_requested"
  | "queue_publish_requested"
  | "queue_dequeue_requested"
  | "queue_ack_requested"
  | "database_write_requested"
  | "prisma_requested"
  | "storage_write_requested"
  | "provider_backed_requested"
  | "external_api_requested"
  | "whatsapp_send_requested"
  | "billing_mutation_requested"
  | "trial_mutation_requested"
  | "clinical_processing_requested"
  | "ai_or_rag_requested"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditRecoveryContractInput {
  readonly auditWorkerContractResult: AuditWorkerContractResult;
  readonly recoveryAction: AuditRecoveryAction;
  readonly recoveryInterfaceDeclared: boolean;
  readonly manualReviewPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly justificationCodeProvided: boolean;
  readonly originalCorrelationPreserved: boolean;
  readonly recoveryCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly replayIdempotencyHashPrepared: boolean;
  readonly currentStateRevalidationConfirmed: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly replayAttemptNumber?: number;
  readonly maxReplayAttempts?: number;
  readonly replayWindowMs?: number;
  readonly deadLetterReasonCode?: AuditWorkerFailureCode;
  readonly auditOnlyReplay: boolean;
  readonly duplicateTrialConsumptionPrevented: boolean;
  readonly duplicateBillingMutationPrevented: boolean;
  readonly duplicateWhatsAppSendPrevented: boolean;
  readonly duplicateClinicalProcessingPrevented: boolean;
  readonly duplicateAiOrRagPrevented: boolean;
  readonly rawPayloadIncluded?: boolean;
  readonly rawClinicalDataIncluded?: boolean;
  readonly rawProviderReferenceIncluded?: boolean;
  readonly piiIncluded?: boolean;
  readonly credentialIncluded?: boolean;
  readonly redisRequested?: boolean;
  readonly bullmqRequested?: boolean;
  readonly queuePublishRequested?: boolean;
  readonly queueDequeueRequested?: boolean;
  readonly queueAckRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly prismaRequested?: boolean;
  readonly storageWriteRequested?: boolean;
  readonly providerBackedRequested?: boolean;
  readonly externalApiRequested?: boolean;
  readonly whatsappSendRequested?: boolean;
  readonly billingMutationRequested?: boolean;
  readonly trialMutationRequested?: boolean;
  readonly clinicalProcessingRequested?: boolean;
  readonly aiOrRagRequested?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditRecoveryBlocker {
  readonly code: AuditRecoveryBlockerCode;
  readonly requiredAction: string;
  readonly blocksRecovery: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditRecoveryPlanCandidate {
  readonly sourceAction: AuditWorkerPlanCandidate["sourceAction"];
  readonly sourceCategory: AuditWorkerPlanCandidate["sourceCategory"];
  readonly sourceSeverity: AuditWorkerPlanCandidate["sourceSeverity"];
  readonly sourceOutcome: AuditWorkerPlanCandidate["sourceOutcome"];
  readonly targetType: AuditWorkerPlanCandidate["targetType"];
  readonly recoveryAction: AuditRecoveryAction;
  readonly recoveryDisposition: AuditRecoveryDisposition;
  readonly deadLetterReasonCode: AuditWorkerFailureCode;
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly originalCorrelationPreserved: true;
  readonly recoveryCorrelationPrepared: true;
  readonly replayIdempotencyHashPrepared: true;
  readonly currentStateRevalidationConfirmed: true;
  readonly sameTenantResourceConfirmed: true;
  readonly reviewerPermissionValidated: true;
  readonly reviewerTenantScopeConfirmed: true;
  readonly justificationCodeProvided: true;
  readonly replayAttemptNumber: number;
  readonly maxReplayAttempts: number;
  readonly replayWindowMs: number;
  readonly auditOnlyReplay: true;
  readonly duplicateTrialConsumptionPrevented: true;
  readonly duplicateBillingMutationPrevented: true;
  readonly duplicateWhatsAppSendPrevented: true;
  readonly duplicateClinicalProcessingPrevented: true;
  readonly duplicateAiOrRagPrevented: true;
  readonly replayExecuted: false;
  readonly sideEffectsStarted: false;
  readonly queueJobCreated: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly payloadIncluded: false;
}

export interface AuditRecoverySafeSummary {
  readonly decision: AuditRecoveryDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly workerContractReady: boolean;
  readonly recoveryContractReady: boolean;
  readonly recoveryAction: AuditRecoveryAction;
  readonly recoveryDisposition?: AuditRecoveryDisposition;
  readonly recoveryInterfaceDeclared: boolean;
  readonly manualReviewPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly justificationCodeProvided: boolean;
  readonly originalCorrelationPreserved: boolean;
  readonly recoveryCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly replayIdempotencyHashPrepared: boolean;
  readonly currentStateRevalidationConfirmed: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly auditOnlyReplay: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly recoveryExecuted: false;
  readonly queueJobCreated: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly clinicalSideEffectStarted: false;
  readonly billingMutationPerformed: false;
  readonly trialMutationPerformed: false;
  readonly whatsappSendPerformed: false;
  readonly aiOrRagCalled: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawPayloadIncluded: false;
  readonly rawClinicalDataIncluded: false;
  readonly rawProviderReferenceIncluded: false;
  readonly piiIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuditRecoveryContractResult {
  readonly decision: AuditRecoveryDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly recoveryContractReady: boolean;
  readonly recoveryExecuted: false;
  readonly queueJobCreated: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly clinicalSideEffectStarted: false;
  readonly billingMutationPerformed: false;
  readonly trialMutationPerformed: false;
  readonly whatsappSendPerformed: false;
  readonly aiOrRagCalled: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly workerContractReady: boolean;
  readonly planCandidate?: AuditRecoveryPlanCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditRecoveryBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditRecoverySafeSummary;
}

export const AUDIT_RECOVERY_CONTRACT_BOUNDARY = {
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
  recoveryExecuted: false,
  queueJobCreated: false,
  databaseWritePerformed: false,
  externalApiCalled: false,
  clinicalSideEffectStarted: false,
  billingMutationPerformed: false,
  trialMutationPerformed: false,
  whatsappSendPerformed: false,
  aiOrRagCalled: false,
  rawPayloadAllowed: false,
  rawClinicalDataAllowed: false,
  rawProviderReferenceAllowed: false,
  piiAllowed: false,
  credentialAllowed: false,
  deterministicOnly: true,
} as const;

const DEFAULT_REPLAY_ATTEMPTS = 1;
const DEFAULT_MAX_REPLAY_ATTEMPTS = 3;
const DEFAULT_REPLAY_WINDOW_MS = 86_400_000;

const BLOCKER_ACTIONS: Record<AuditRecoveryBlockerCode, string> = {
  worker_contract_not_ready:
    "Prepare an approved audit worker contract before recovery or replay planning.",
  worker_plan_missing:
    "Provide a minimized worker plan candidate before recovery or replay planning.",
  recovery_interface_missing:
    "Declare a provider-free recovery interface before any manual review or replay plan.",
  manual_review_policy_missing:
    "Define manual review policy before dead-letter review, close, or replay decisions.",
  reviewer_permission_missing:
    "Validate reviewer permission before any dead-letter review or replay plan.",
  reviewer_tenant_scope_missing:
    "Confirm reviewer tenant scope before any dead-letter review or replay plan.",
  justification_code_missing:
    "Require a coded justification before manual recovery or replay planning.",
  original_correlation_missing:
    "Preserve the original correlation id for investigation and replay traceability.",
  recovery_correlation_missing:
    "Prepare a new recovery correlation id before manual recovery or replay planning.",
  idempotency_hash_missing:
    "Preserve the original tenant-scoped idempotency hash before recovery or replay planning.",
  replay_idempotency_hash_missing:
    "Prepare a distinct replay idempotency hash before audit delivery replay planning.",
  current_state_revalidation_missing:
    "Confirm current organization, membership, billing/trial and clinical access state before any future recovery replay.",
  same_tenant_resource_missing:
    "Confirm the dead-letter/replay target remains in the same trusted tenant scope before recovery planning.",
  dead_letter_required:
    "Manual review, replay, or close requires a worker plan that reached dead-letter disposition.",
  duplicate_required:
    "Duplicate no-op close requires a worker plan that marked the item as duplicate.",
  replay_attempt_invalid:
    "Use a bounded replay attempt number between 1 and the maximum replay attempts.",
  replay_window_invalid:
    "Use a bounded replay review window before manual replay planning.",
  audit_only_replay_missing:
    "Manual replay may replay audit delivery only, never the original clinical, billing, trial, WhatsApp, AI, RAG, or file side effect.",
  duplicate_trial_prevention_missing:
    "Prove replay cannot increment trial usage or message consumption again.",
  duplicate_billing_prevention_missing:
    "Prove replay cannot mutate billing or subscription state again.",
  duplicate_whatsapp_prevention_missing:
    "Prove replay cannot send duplicate WhatsApp messages.",
  duplicate_clinical_prevention_missing:
    "Prove replay cannot restart clinical processing, file interpretation, diagnosis, triage, medication, or compliance work.",
  duplicate_ai_rag_prevention_missing:
    "Prove replay cannot call AI, RAG, embeddings, vector DB, or medication tools.",
  raw_payload_included:
    "Remove raw dead-letter, job, provider, webhook, request, response, file, message, prompt, and tool payloads before recovery planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts, and RAG snippets before recovery planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before recovery planning.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic, and institutional identifiers from recovery metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs, and credentials before recovery planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit recovery contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit recovery contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit recovery contract.",
  queue_dequeue_requested:
    "Do not dequeue real queue jobs from the provider-free audit recovery contract.",
  queue_ack_requested:
    "Do not acknowledge real queue jobs from the provider-free audit recovery contract.",
  database_write_requested:
    "Do not perform database writes in the provider-free audit recovery contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit recovery contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit recovery contract.",
  provider_backed_requested:
    "Keep this contract provider-free until queue/database providers are approved and covered by integration tests.",
  external_api_requested:
    "Do not call external APIs from the provider-free audit recovery contract.",
  whatsapp_send_requested:
    "Do not send WhatsApp messages from audit recovery or replay.",
  billing_mutation_requested:
    "Do not mutate billing or subscription state from audit recovery or replay.",
  trial_mutation_requested:
    "Do not mutate trial usage, message counters, or access gates from audit recovery or replay.",
  clinical_processing_requested:
    "Do not restart clinical, file, triage, diagnostic, medication, compliance, or image processing from audit recovery or replay.",
  ai_or_rag_requested:
    "Do not call AI, RAG, embeddings, vector DB, or medication tools from audit recovery or replay.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, or audit data.",
  production_requested:
    "Ask the user before enabling production audit recovery or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, or production integrations.",
};

export function evaluateAuditRecoveryContract(
  input: AuditRecoveryContractInput,
): AuditRecoveryContractResult {
  const workerPlan = input.auditWorkerContractResult.planCandidate;
  const blockers = buildAuditRecoveryBlockers(input, workerPlan);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested",
  );
  const decision = resolveAuditRecoveryDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const recoveryContractReady = decision === "recovery_contract_ready";
  const recoveryDisposition = workerPlan
    ? resolveAuditRecoveryDisposition(input.recoveryAction)
    : undefined;
  const planCandidate =
    recoveryContractReady && workerPlan && recoveryDisposition
      ? buildAuditRecoveryPlanCandidate(input, workerPlan, recoveryDisposition)
      : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_recovery_contract_ready",
    outcome: decision,
    targetFamily: workerPlan?.targetType ?? "system_job",
    appendOnly: true,
    correlationId: input.auditWorkerContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    recoveryContractReady,
    recoveryExecuted: false,
    queueJobCreated: false,
    databaseWritePerformed: false,
    externalApiCalled: false,
    clinicalSideEffectStarted: false,
    billingMutationPerformed: false,
    trialMutationPerformed: false,
    whatsappSendPerformed: false,
    aiOrRagCalled: false,
    canUseRealData: false,
    productionAllowed: false,
    workerContractReady: input.auditWorkerContractResult.workerContractReady,
    planCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      workerContractReady: input.auditWorkerContractResult.workerContractReady,
      recoveryContractReady,
      recoveryAction: input.recoveryAction,
      recoveryDisposition: planCandidate?.recoveryDisposition,
      recoveryInterfaceDeclared: input.recoveryInterfaceDeclared,
      manualReviewPolicyDeclared: input.manualReviewPolicyDeclared,
      reviewerPermissionValidated: input.reviewerPermissionValidated,
      reviewerTenantScopeConfirmed: input.reviewerTenantScopeConfirmed,
      justificationCodeProvided: input.justificationCodeProvided,
      originalCorrelationPreserved: input.originalCorrelationPreserved,
      recoveryCorrelationPrepared: input.recoveryCorrelationPrepared,
      idempotencyHashPreserved: input.idempotencyHashPreserved,
      replayIdempotencyHashPrepared: input.replayIdempotencyHashPrepared,
      currentStateRevalidationConfirmed: input.currentStateRevalidationConfirmed,
      sameTenantResourceConfirmed: input.sameTenantResourceConfirmed,
      auditOnlyReplay: input.auditOnlyReplay,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
      recoveryExecuted: false,
      queueJobCreated: false,
      databaseWritePerformed: false,
      externalApiCalled: false,
      clinicalSideEffectStarted: false,
      billingMutationPerformed: false,
      trialMutationPerformed: false,
      whatsappSendPerformed: false,
      aiOrRagCalled: false,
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

export function buildDefaultAuditRecoveryContractInput(
  auditWorkerContractResult: AuditWorkerContractResult,
  recoveryAction: AuditRecoveryAction = "review_dead_letter",
): AuditRecoveryContractInput {
  return {
    auditWorkerContractResult,
    recoveryAction,
    recoveryInterfaceDeclared: true,
    manualReviewPolicyDeclared: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    justificationCodeProvided: true,
    originalCorrelationPreserved: true,
    recoveryCorrelationPrepared: true,
    idempotencyHashPreserved: true,
    replayIdempotencyHashPrepared: true,
    currentStateRevalidationConfirmed: true,
    sameTenantResourceConfirmed: true,
    replayAttemptNumber: DEFAULT_REPLAY_ATTEMPTS,
    maxReplayAttempts: DEFAULT_MAX_REPLAY_ATTEMPTS,
    replayWindowMs: DEFAULT_REPLAY_WINDOW_MS,
    deadLetterReasonCode: "none",
    auditOnlyReplay: true,
    duplicateTrialConsumptionPrevented: true,
    duplicateBillingMutationPrevented: true,
    duplicateWhatsAppSendPrevented: true,
    duplicateClinicalProcessingPrevented: true,
    duplicateAiOrRagPrevented: true,
    rawPayloadIncluded: false,
    rawClinicalDataIncluded: false,
    rawProviderReferenceIncluded: false,
    piiIncluded: false,
    credentialIncluded: false,
    redisRequested: false,
    bullmqRequested: false,
    queuePublishRequested: false,
    queueDequeueRequested: false,
    queueAckRequested: false,
    databaseWriteRequested: false,
    prismaRequested: false,
    storageWriteRequested: false,
    providerBackedRequested: false,
    externalApiRequested: false,
    whatsappSendRequested: false,
    billingMutationRequested: false,
    trialMutationRequested: false,
    clinicalProcessingRequested: false,
    aiOrRagRequested: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit worker contract",
      "manual review policy",
      "audit-only replay guard",
    ],
  };
}

function buildAuditRecoveryBlockers(
  input: AuditRecoveryContractInput,
  workerPlan: AuditWorkerPlanCandidate | undefined,
): readonly AuditRecoveryBlocker[] {
  const blockers: AuditRecoveryBlocker[] = [];

  if (!input.auditWorkerContractResult.workerContractReady) {
    blockers.push(blocker("worker_contract_not_ready"));
  }

  if (!workerPlan) {
    blockers.push(blocker("worker_plan_missing"));
  }

  if (!input.recoveryInterfaceDeclared) {
    blockers.push(blocker("recovery_interface_missing"));
  }

  if (!input.manualReviewPolicyDeclared) {
    blockers.push(blocker("manual_review_policy_missing"));
  }

  if (!input.reviewerPermissionValidated) {
    blockers.push(blocker("reviewer_permission_missing"));
  }

  if (!input.reviewerTenantScopeConfirmed) {
    blockers.push(blocker("reviewer_tenant_scope_missing"));
  }

  if (!input.justificationCodeProvided) {
    blockers.push(blocker("justification_code_missing"));
  }

  if (!input.originalCorrelationPreserved || workerPlan?.hasCorrelationId !== true) {
    blockers.push(blocker("original_correlation_missing"));
  }

  if (!input.recoveryCorrelationPrepared) {
    blockers.push(blocker("recovery_correlation_missing"));
  }

  if (!input.idempotencyHashPreserved || workerPlan?.hasIdempotencyHash !== true) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (!input.replayIdempotencyHashPrepared) {
    blockers.push(blocker("replay_idempotency_hash_missing"));
  }

  if (!input.currentStateRevalidationConfirmed) {
    blockers.push(blocker("current_state_revalidation_missing"));
  }

  if (!input.sameTenantResourceConfirmed) {
    blockers.push(blocker("same_tenant_resource_missing"));
  }

  if (requiresDeadLetter(input.recoveryAction) && workerPlan?.deadLetterPlanned !== true) {
    blockers.push(blocker("dead_letter_required"));
  }

  if (input.recoveryAction === "mark_duplicate_noop" && workerPlan?.duplicateIgnored !== true) {
    blockers.push(blocker("duplicate_required"));
  }

  if (!isValidReplayAttempt(input)) {
    blockers.push(blocker("replay_attempt_invalid"));
  }

  if (!isValidReplayWindow(input.replayWindowMs)) {
    blockers.push(blocker("replay_window_invalid"));
  }

  blockers.push(...buildSideEffectBlockers(input));
  blockers.push(...buildUnsafeSurfaceBlockers(input));
  blockers.push(...buildRuntimeBlockers(input));

  return blockers;
}

function buildSideEffectBlockers(
  input: AuditRecoveryContractInput,
): readonly AuditRecoveryBlocker[] {
  const blockers: AuditRecoveryBlocker[] = [];

  if (!input.auditOnlyReplay) {
    blockers.push(blocker("audit_only_replay_missing"));
  }

  if (!input.duplicateTrialConsumptionPrevented) {
    blockers.push(blocker("duplicate_trial_prevention_missing"));
  }

  if (!input.duplicateBillingMutationPrevented) {
    blockers.push(blocker("duplicate_billing_prevention_missing"));
  }

  if (!input.duplicateWhatsAppSendPrevented) {
    blockers.push(blocker("duplicate_whatsapp_prevention_missing"));
  }

  if (!input.duplicateClinicalProcessingPrevented) {
    blockers.push(blocker("duplicate_clinical_prevention_missing"));
  }

  if (!input.duplicateAiOrRagPrevented) {
    blockers.push(blocker("duplicate_ai_rag_prevention_missing"));
  }

  return blockers;
}

function buildUnsafeSurfaceBlockers(
  input: AuditRecoveryContractInput,
): readonly AuditRecoveryBlocker[] {
  const blockers: AuditRecoveryBlocker[] = [];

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

function buildRuntimeBlockers(
  input: AuditRecoveryContractInput,
): readonly AuditRecoveryBlocker[] {
  const blockers: AuditRecoveryBlocker[] = [];

  if (input.redisRequested) {
    blockers.push(blocker("redis_requested"));
  }

  if (input.bullmqRequested) {
    blockers.push(blocker("bullmq_requested"));
  }

  if (input.queuePublishRequested) {
    blockers.push(blocker("queue_publish_requested"));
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

  if (input.billingMutationRequested) {
    blockers.push(blocker("billing_mutation_requested"));
  }

  if (input.trialMutationRequested) {
    blockers.push(blocker("trial_mutation_requested"));
  }

  if (input.clinicalProcessingRequested) {
    blockers.push(blocker("clinical_processing_requested"));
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

function buildAuditRecoveryPlanCandidate(
  input: AuditRecoveryContractInput,
  workerPlan: AuditWorkerPlanCandidate,
  recoveryDisposition: AuditRecoveryDisposition,
): AuditRecoveryPlanCandidate {
  return {
    sourceAction: workerPlan.sourceAction,
    sourceCategory: workerPlan.sourceCategory,
    sourceSeverity: workerPlan.sourceSeverity,
    sourceOutcome: workerPlan.sourceOutcome,
    targetType: workerPlan.targetType,
    recoveryAction: input.recoveryAction,
    recoveryDisposition,
    deadLetterReasonCode: input.deadLetterReasonCode ?? "none",
    hasOrganizationScope: workerPlan.hasOrganizationScope,
    hasCorrelationId: workerPlan.hasCorrelationId,
    hasIdempotencyHash: true,
    originalCorrelationPreserved: true,
    recoveryCorrelationPrepared: true,
    replayIdempotencyHashPrepared: true,
    currentStateRevalidationConfirmed: true,
    sameTenantResourceConfirmed: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    justificationCodeProvided: true,
    replayAttemptNumber: input.replayAttemptNumber ?? DEFAULT_REPLAY_ATTEMPTS,
    maxReplayAttempts: input.maxReplayAttempts ?? DEFAULT_MAX_REPLAY_ATTEMPTS,
    replayWindowMs: input.replayWindowMs ?? DEFAULT_REPLAY_WINDOW_MS,
    auditOnlyReplay: true,
    duplicateTrialConsumptionPrevented: true,
    duplicateBillingMutationPrevented: true,
    duplicateWhatsAppSendPrevented: true,
    duplicateClinicalProcessingPrevented: true,
    duplicateAiOrRagPrevented: true,
    replayExecuted: false,
    sideEffectsStarted: false,
    queueJobCreated: false,
    databaseWritePerformed: false,
    externalApiCalled: false,
    metadataRedacted: workerPlan.metadataRedacted,
    payloadIncluded: false,
  };
}

function resolveAuditRecoveryDisposition(
  action: AuditRecoveryAction,
): AuditRecoveryDisposition {
  if (action === "plan_audit_delivery_replay") {
    return "audit_delivery_replay_planned";
  }

  if (action === "close_dead_letter_without_replay") {
    return "dead_letter_closed_without_replay";
  }

  if (action === "mark_duplicate_noop") {
    return "duplicate_noop_closed";
  }

  if (action === "incident_review") {
    return "incident_review_ready";
  }

  if (action === "reconciliation_review") {
    return "reconciliation_review_ready";
  }

  return "manual_review_ready";
}

function requiresDeadLetter(action: AuditRecoveryAction): boolean {
  return (
    action === "review_dead_letter" ||
    action === "plan_audit_delivery_replay" ||
    action === "close_dead_letter_without_replay"
  );
}

function isValidReplayAttempt(input: AuditRecoveryContractInput): boolean {
  const replayAttemptNumber = input.replayAttemptNumber;
  const maxReplayAttempts = input.maxReplayAttempts;

  return (
    typeof replayAttemptNumber === "number" &&
    typeof maxReplayAttempts === "number" &&
    Number.isInteger(replayAttemptNumber) &&
    Number.isInteger(maxReplayAttempts) &&
    maxReplayAttempts >= 1 &&
    maxReplayAttempts <= 10 &&
    replayAttemptNumber >= 1 &&
    replayAttemptNumber <= maxReplayAttempts
  );
}

function isValidReplayWindow(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_592_000_000;
}

function resolveAuditRecoveryDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditRecoveryDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "recovery_blocked";
  }

  return "recovery_contract_ready";
}

function blocker(code: AuditRecoveryBlockerCode): AuditRecoveryBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksRecovery: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
