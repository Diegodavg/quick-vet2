import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_RECOVERY_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditOutboxContractInput,
  buildDefaultAuditRecoveryContractInput,
  buildDefaultAuditWorkerContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditOutboxContract,
  evaluateAuditRecoveryContract,
  evaluateAuditWorkerContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditWorkerContractResult,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_recovery_fixture" as OrganizationId;
const USER_ID = "user_audit_recovery_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T21:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-recovery-correlation-fixture-001");

const RAW_PAYLOAD = "{\"deadLetter\":\"raw recovery payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic recovery clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-recovery-job-id-raw";
const PII = "vet.audit.recovery@example.test";
const CREDENTIAL = "Bearer audit-recovery-token";

describe("audit recovery provider-free contract", () => {
  test("keeps audit recovery boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_RECOVERY_CONTRACT_BOUNDARY, {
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
    });
  });

  test("plans manual dead-letter review without replay or side effects", () => {
    const decision = evaluateAuditRecoveryContract(
      buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "review_dead_letter"),
    );

    assert.equal(decision.decision, "recovery_contract_ready");
    assert.equal(decision.recoveryContractReady, true);
    assert.equal(decision.recoveryExecuted, false);
    assert.equal(decision.queueJobCreated, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.externalApiCalled, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
    assert.equal(decision.billingMutationPerformed, false);
    assert.equal(decision.trialMutationPerformed, false);
    assert.equal(decision.whatsappSendPerformed, false);
    assert.equal(decision.aiOrRagCalled, false);
    assert.equal(decision.planCandidate?.recoveryAction, "review_dead_letter");
    assert.equal(decision.planCandidate?.recoveryDisposition, "manual_review_ready");
    assert.equal(decision.planCandidate?.auditOnlyReplay, true);
    assert.equal(decision.planCandidate?.duplicateTrialConsumptionPrevented, true);
    assert.equal(decision.planCandidate?.duplicateBillingMutationPrevented, true);
    assert.equal(decision.planCandidate?.duplicateWhatsAppSendPrevented, true);
    assert.equal(decision.planCandidate?.duplicateClinicalProcessingPrevented, true);
    assert.equal(decision.planCandidate?.duplicateAiOrRagPrevented, true);
    assert.equal(decision.planCandidate?.replayExecuted, false);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_recovery_contract_ready",
      outcome: "recovery_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("plans audit-only replay and close decisions for dead-lettered delivery", () => {
    const expected = [
      ["plan_audit_delivery_replay", "audit_delivery_replay_planned"],
      ["close_dead_letter_without_replay", "dead_letter_closed_without_replay"],
    ] as const;

    for (const [action, disposition] of expected) {
      const decision = evaluateAuditRecoveryContract(
        buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), action),
      );

      assert.equal(decision.decision, "recovery_contract_ready");
      assert.equal(decision.planCandidate?.recoveryAction, action);
      assert.equal(decision.planCandidate?.recoveryDisposition, disposition);
      assert.equal(decision.planCandidate?.queueJobCreated, false);
      assert.equal(decision.planCandidate?.databaseWritePerformed, false);
      assert.equal(decision.planCandidate?.externalApiCalled, false);
    }
  });

  test("plans incident and reconciliation review without executing replay", () => {
    const expected = [
      ["incident_review", "incident_review_ready"],
      ["reconciliation_review", "reconciliation_review_ready"],
    ] as const;

    for (const [action, disposition] of expected) {
      const decision = evaluateAuditRecoveryContract(
        buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), action),
      );

      assert.equal(decision.decision, "recovery_contract_ready");
      assert.equal(decision.planCandidate?.recoveryAction, action);
      assert.equal(decision.planCandidate?.recoveryDisposition, disposition);
      assert.equal(decision.planCandidate?.replayExecuted, false);
      assert.equal(decision.externalApiCalled, false);
    }
  });

  test("closes duplicate no-op only when the worker marked duplicate ignored", () => {
    const allowed = evaluateAuditRecoveryContract(
      buildDefaultAuditRecoveryContractInput(duplicateWorkerContract(), "mark_duplicate_noop"),
    );
    const denied = evaluateAuditRecoveryContract(
      buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "mark_duplicate_noop"),
    );

    assert.equal(allowed.decision, "recovery_contract_ready");
    assert.equal(allowed.planCandidate?.recoveryDisposition, "duplicate_noop_closed");
    assert.equal(denied.decision, "recovery_blocked");
    assert.ok(denied.blockers.some((item) => item.code === "duplicate_required"));
  });

  test("blocks replay when the worker result is not ready or not dead-lettered", () => {
    const notReady = evaluateAuditRecoveryContract(
      buildDefaultAuditRecoveryContractInput(blockedWorkerContract(), "plan_audit_delivery_replay"),
    );
    const readyButNotDeadLetter = evaluateAuditRecoveryContract(
      buildDefaultAuditRecoveryContractInput(readyWorkerContract(), "plan_audit_delivery_replay"),
    );

    assert.equal(notReady.decision, "recovery_blocked");
    assert.ok(notReady.blockers.some((item) => item.code === "worker_contract_not_ready"));
    assert.ok(notReady.blockers.some((item) => item.code === "worker_plan_missing"));

    assert.equal(readyButNotDeadLetter.decision, "recovery_blocked");
    assert.ok(readyButNotDeadLetter.blockers.some((item) => item.code === "dead_letter_required"));
  });

  test("requires review policy permission tenant justification correlation idempotency audit-only guards and valid replay window", () => {
    const decision = evaluateAuditRecoveryContract({
      ...buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "plan_audit_delivery_replay"),
      recoveryInterfaceDeclared: false,
      manualReviewPolicyDeclared: false,
      reviewerPermissionValidated: false,
      reviewerTenantScopeConfirmed: false,
      justificationCodeProvided: false,
      originalCorrelationPreserved: false,
      recoveryCorrelationPrepared: false,
      idempotencyHashPreserved: false,
      replayIdempotencyHashPrepared: false,
      currentStateRevalidationConfirmed: false,
      sameTenantResourceConfirmed: false,
      replayAttemptNumber: 0,
      maxReplayAttempts: 0,
      replayWindowMs: 0,
      auditOnlyReplay: false,
      duplicateTrialConsumptionPrevented: false,
      duplicateBillingMutationPrevented: false,
      duplicateWhatsAppSendPrevented: false,
      duplicateClinicalProcessingPrevented: false,
      duplicateAiOrRagPrevented: false,
    });

    assert.equal(decision.decision, "recovery_blocked");
    for (const code of [
      "recovery_interface_missing",
      "manual_review_policy_missing",
      "reviewer_permission_missing",
      "reviewer_tenant_scope_missing",
      "justification_code_missing",
      "original_correlation_missing",
      "recovery_correlation_missing",
      "idempotency_hash_missing",
      "replay_idempotency_hash_missing",
      "current_state_revalidation_missing",
      "same_tenant_resource_missing",
      "replay_attempt_invalid",
      "replay_window_invalid",
      "audit_only_replay_missing",
      "duplicate_trial_prevention_missing",
      "duplicate_billing_prevention_missing",
      "duplicate_whatsapp_prevention_missing",
      "duplicate_clinical_prevention_missing",
      "duplicate_ai_rag_prevention_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditRecoveryContract({
      ...buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "review_dead_letter"),
      rawPayloadIncluded: true,
      rawClinicalDataIncluded: true,
      rawProviderReferenceIncluded: true,
      piiIncluded: true,
      credentialIncluded: true,
      localEvidence: [
        RAW_PAYLOAD,
        RAW_CLINICAL_TEXT,
        RAW_PROVIDER_REFERENCE,
        PII,
        CREDENTIAL,
      ],
    });
    const serialized = JSON.stringify(decision);

    assert.equal(decision.decision, "recovery_blocked");
    for (const code of [
      "raw_payload_included",
      "raw_clinical_data_included",
      "raw_provider_reference_included",
      "pii_included",
      "credential_included",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    for (const unsafe of [
      RAW_PAYLOAD,
      RAW_CLINICAL_TEXT,
      RAW_PROVIDER_REFERENCE,
      PII,
      CREDENTIAL,
    ]) {
      assert.equal(serialized.includes(unsafe), false);
    }
    assert.equal(decision.safeSummary.localEvidenceCount, 5);
    assert.equal(decision.safeSummary.rawPayloadIncluded, false);
    assert.equal(decision.safeSummary.rawClinicalDataIncluded, false);
    assert.equal(decision.safeSummary.rawProviderReferenceIncluded, false);
    assert.equal(decision.safeSummary.piiIncluded, false);
    assert.equal(decision.safeSummary.credentialIncluded, false);
  });

  test("blocks queue database Prisma storage providers WhatsApp billing trial clinical AI RAG and external API usage", () => {
    const decision = evaluateAuditRecoveryContract({
      ...buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "plan_audit_delivery_replay"),
      redisRequested: true,
      bullmqRequested: true,
      queuePublishRequested: true,
      queueDequeueRequested: true,
      queueAckRequested: true,
      databaseWriteRequested: true,
      prismaRequested: true,
      storageWriteRequested: true,
      providerBackedRequested: true,
      externalApiRequested: true,
      whatsappSendRequested: true,
      billingMutationRequested: true,
      trialMutationRequested: true,
      clinicalProcessingRequested: true,
      aiOrRagRequested: true,
    });

    assert.equal(decision.decision, "recovery_blocked");
    for (const code of [
      "redis_requested",
      "bullmq_requested",
      "queue_publish_requested",
      "queue_dequeue_requested",
      "queue_ack_requested",
      "database_write_requested",
      "prisma_requested",
      "storage_write_requested",
      "provider_backed_requested",
      "external_api_requested",
      "whatsapp_send_requested",
      "billing_mutation_requested",
      "trial_mutation_requested",
      "clinical_processing_requested",
      "ai_or_rag_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.recoveryExecuted, false);
    assert.equal(decision.queueJobCreated, false);
    assert.equal(decision.externalApiCalled, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
  });

  test("asks before cost credentials real data or production recovery", () => {
    const decision = evaluateAuditRecoveryContract({
      ...buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "plan_audit_delivery_replay"),
      costApprovalRequired: true,
      realDataRequested: true,
      productionUseRequested: true,
    });

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.recoveryContractReady, false);
    assert.equal(decision.planCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(decision.blockers.some((item) => item.code === "production_requested"));
  });
});

function readyWorkerContract(): AuditWorkerContractResult {
  return evaluateAuditWorkerContract(
    buildDefaultAuditWorkerContractInput(readyOutboxContract("first_seen")),
  );
}

function deadLetterWorkerContract(): AuditWorkerContractResult {
  return evaluateAuditWorkerContract(
    buildDefaultAuditWorkerContractInput(readyOutboxContract("dead_letter_planned")),
  );
}

function duplicateWorkerContract(): AuditWorkerContractResult {
  return evaluateAuditWorkerContract(
    buildDefaultAuditWorkerContractInput(readyOutboxContract("duplicate_ignored")),
  );
}

function blockedWorkerContract(): AuditWorkerContractResult {
  return evaluateAuditWorkerContract({
    ...buildDefaultAuditWorkerContractInput(readyOutboxContract("dead_letter_planned")),
    currentState: {
      organizationActive: false,
    },
  });
}

function readyOutboxContract(
  deliveryDisposition: "first_seen" | "duplicate_ignored" | "retry_scheduled" | "dead_letter_planned",
) {
  const appendReady = evaluateAuditAppendRepositoryContract(
    buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
  );

  return evaluateAuditOutboxContract({
    ...buildDefaultAuditOutboxContractInput(appendReady),
    deliveryDisposition,
  });
}

function allowedAuditPolicyDecision(): AuditEventPolicyDecision {
  return evaluateAuditEventPolicy({
    action: "ai.unsafe_answer_blocked",
    occurredAt: OCCURRED_AT,
    organizationId: ORG_ID,
    actorUserId: USER_ID,
    target: {
      type: "ai_request",
      id: "ai-recovery-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_recovery_fixture",
    },
  });
}
