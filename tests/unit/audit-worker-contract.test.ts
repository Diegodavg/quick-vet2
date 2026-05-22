import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_WORKER_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditOutboxContractInput,
  buildDefaultAuditWorkerContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditOutboxContract,
  evaluateAuditWorkerContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditOutboxContractResult,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_worker_fixture" as OrganizationId;
const USER_ID = "user_audit_worker_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T20:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-worker-correlation-fixture-001");

const RAW_PAYLOAD = "{\"job\":\"raw worker payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic worker clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-worker-job-id-raw";
const PII = "vet.audit.worker@example.test";
const CREDENTIAL = "Bearer audit-worker-token";

describe("audit worker provider-free contract", () => {
  test("keeps audit worker boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_WORKER_CONTRACT_BOUNDARY, {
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
    });
  });

  test("accepts a revalidated worker plan without starting a worker or dequeueing a job", () => {
    const decision = evaluateAuditWorkerContract(
      buildDefaultAuditWorkerContractInput(readyOutboxContract()),
    );

    assert.equal(decision.decision, "worker_contract_ready");
    assert.equal(decision.workerContractReady, true);
    assert.equal(decision.workerStarted, false);
    assert.equal(decision.jobDequeued, false);
    assert.equal(decision.queueAckSent, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.externalApiCalled, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.planCandidate?.sourceAction, "ai.unsafe_answer_blocked");
    assert.equal(decision.planCandidate?.sourceSeverity, "critical");
    assert.equal(decision.planCandidate?.outboxDisposition, "first_seen");
    assert.equal(decision.planCandidate?.workerDisposition, "ready_to_process");
    assert.equal(decision.planCandidate?.hasOrganizationScope, true);
    assert.equal(decision.planCandidate?.hasCorrelationId, true);
    assert.equal(decision.planCandidate?.hasIdempotencyHash, true);
    assert.equal(decision.planCandidate?.enqueuedAtPresent, true);
    assert.equal(decision.planCandidate?.nowPresent, true);
    assert.equal(decision.planCandidate?.maxStalenessMs, 300000);
    assert.equal(decision.planCandidate?.staleJob, false);
    assert.equal(decision.planCandidate?.leasePlanDeclared, true);
    assert.equal(decision.planCandidate?.sideEffectsStarted, false);
    assert.equal(decision.planCandidate?.payloadIncluded, false);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_worker_contract_ready",
      outcome: "worker_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("supports duplicate retry and dead-letter dispositions without queue side effects", () => {
    const expected = [
      ["duplicate_ignored", "duplicate_ignored"],
      ["retry_scheduled", "retry_planned"],
      ["dead_letter_planned", "dead_letter_planned"],
    ] as const;

    for (const [outboxDisposition, workerDisposition] of expected) {
      const decision = evaluateAuditWorkerContract(
        buildDefaultAuditWorkerContractInput(readyOutboxContract(outboxDisposition)),
      );

      assert.equal(decision.decision, "worker_contract_ready");
      assert.equal(decision.planCandidate?.outboxDisposition, outboxDisposition);
      assert.equal(decision.planCandidate?.workerDisposition, workerDisposition);
      assert.equal(decision.jobDequeued, false);
      assert.equal(decision.queueAckSent, false);
    }
  });

  test("plans dead-letter when a retryable failure reaches the max attempt", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract("first_seen")),
      attemptNumber: 3,
      retryFailureCode: "timeout",
    });

    assert.equal(decision.decision, "worker_contract_ready");
    assert.equal(decision.planCandidate?.workerDisposition, "dead_letter_planned");
    assert.equal(decision.planCandidate?.retryPlanned, false);
    assert.equal(decision.planCandidate?.deadLetterPlanned, true);
    assert.equal(decision.planCandidate?.attemptNumber, 3);
    assert.equal(decision.planCandidate?.retryMaxAttempts, 3);
  });

  test("blocks worker planning when outbox contract is not ready", () => {
    const deniedPolicy = evaluateAuditEventPolicy({
      action: "ai.unsafe_answer_blocked",
      occurredAt: OCCURRED_AT,
      organizationId: ORG_ID,
      actorUserId: USER_ID,
      target: {
        type: "ai_request",
        id: "ai-worker-fixture",
        organizationId: ORG_ID,
      },
      metadata: {
        riskTriggerCode: "unsafe_fixture",
      },
    });
    const appendBlocked = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(deniedPolicy),
    );
    const outboxBlocked = evaluateAuditOutboxContract(
      buildDefaultAuditOutboxContractInput(appendBlocked),
    );
    const decision = evaluateAuditWorkerContract(
      buildDefaultAuditWorkerContractInput(outboxBlocked),
    );

    assert.equal(outboxBlocked.outboxContractReady, false);
    assert.equal(decision.decision, "worker_blocked");
    assert.equal(decision.planCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "outbox_contract_not_ready"));
    assert.ok(decision.blockers.some((item) => item.code === "envelope_candidate_missing"));
  });

  test("requires worker interface dequeue contract safe log stale window lease attempt idempotency tenant and correlation", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
      workerInterfaceDeclared: false,
      dequeueContractDeclared: false,
      safeLogMetadataPrepared: false,
      idempotencyHashPrepared: false,
      enqueuedAt: undefined,
      now: undefined,
      maxStalenessMs: 0,
      leasePlanDeclared: false,
      attemptNumber: 0,
      tenantScopeRequired: true,
      correlationIdRequired: true,
    });

    assert.equal(decision.decision, "worker_blocked");
    for (const code of [
      "worker_interface_missing",
      "dequeue_contract_missing",
      "safe_log_metadata_missing",
      "enqueue_timestamp_missing",
      "now_timestamp_missing",
      "max_staleness_invalid",
      "lease_plan_missing",
      "attempt_number_invalid",
      "idempotency_hash_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(
      decision.blockers.some((item) => item.code === "tenant_scope_missing"),
      false,
    );
    assert.equal(
      decision.blockers.some((item) => item.code === "correlation_id_missing"),
      false,
    );
  });

  test("blocks stale jobs before dequeue ack or side effects", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
      enqueuedAt: "2026-05-21T20:00:00.000Z",
      now: "2026-05-21T20:30:00.000Z",
      maxStalenessMs: 300000,
    });

    assert.equal(decision.decision, "worker_blocked");
    assert.equal(decision.planCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "job_stale"));
    assert.equal(decision.jobDequeued, false);
    assert.equal(decision.queueAckSent, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
  });

  test("blocks stale jobs when current server state no longer allows processing", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
      currentState: {
        tenantRevalidated: false,
        organizationRevalidated: false,
        organizationActive: false,
        membershipRevalidated: false,
        membershipActive: false,
        billingRevalidated: false,
        billingOrTrialAllowsClinicalAccess: false,
        clinicalAccessRevalidated: false,
        clinicalAccessAllowsRequestedAction: false,
      },
    });

    assert.equal(decision.decision, "worker_blocked");
    assert.equal(decision.planCandidate, undefined);
    for (const code of [
      "tenant_revalidation_missing",
      "organization_revalidation_missing",
      "organization_not_active",
      "membership_revalidation_missing",
      "membership_not_active",
      "billing_revalidation_missing",
      "billing_or_trial_blocked",
      "clinical_access_revalidation_missing",
      "clinical_access_blocked",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.clinicalSideEffectStarted, false);
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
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

    assert.equal(decision.decision, "worker_blocked");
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

  test("blocks Redis BullMQ queue database Prisma storage providers WhatsApp AI RAG and external API usage", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
      redisRequested: true,
      bullmqRequested: true,
      queueDequeueRequested: true,
      queueAckRequested: true,
      databaseWriteRequested: true,
      prismaRequested: true,
      storageWriteRequested: true,
      providerBackedRequested: true,
      externalApiRequested: true,
      whatsappSendRequested: true,
      aiOrRagRequested: true,
    });

    assert.equal(decision.decision, "worker_blocked");
    for (const code of [
      "redis_requested",
      "bullmq_requested",
      "queue_dequeue_requested",
      "queue_ack_requested",
      "database_write_requested",
      "prisma_requested",
      "storage_write_requested",
      "provider_backed_requested",
      "external_api_requested",
      "whatsapp_send_requested",
      "ai_or_rag_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.workerStarted, false);
    assert.equal(decision.jobDequeued, false);
    assert.equal(decision.externalApiCalled, false);
  });

  test("asks before cost credentials real data or production worker delivery", () => {
    const decision = evaluateAuditWorkerContract({
      ...buildDefaultAuditWorkerContractInput(readyOutboxContract()),
      costApprovalRequired: true,
      realDataRequested: true,
      productionUseRequested: true,
    });

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.workerContractReady, false);
    assert.equal(decision.planCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(decision.blockers.some((item) => item.code === "production_requested"));
  });
});

function readyOutboxContract(
  deliveryDisposition: "first_seen" | "duplicate_ignored" | "retry_scheduled" | "dead_letter_planned" = "first_seen",
): AuditOutboxContractResult {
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
      id: "ai-worker-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_worker_fixture",
    },
  });
}
