import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_OUTBOX_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditOutboxContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditOutboxContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditAppendRepositoryContractResult,
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_outbox_fixture" as OrganizationId;
const USER_ID = "user_audit_outbox_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T19:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-outbox-correlation-fixture-001");

const RAW_PAYLOAD = "{\"message\":\"raw outbox payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic outbox clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-outbox-message-id-raw";
const PII = "vet.audit.outbox@example.test";
const CREDENTIAL = "Bearer audit-outbox-token";

describe("audit outbox provider-free contract", () => {
  test("keeps audit outbox boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_OUTBOX_CONTRACT_BOUNDARY, {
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
    });
  });

  test("accepts a provider-free outbox envelope plan without creating a job", () => {
    const decision = evaluateAuditOutboxContract(
      buildDefaultAuditOutboxContractInput(readyAppendContract()),
    );

    assert.equal(decision.decision, "outbox_contract_ready");
    assert.equal(decision.outboxContractReady, true);
    assert.equal(decision.outboxRecordPersisted, false);
    assert.equal(decision.queueJobCreated, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.appendContractReady, true);
    assert.equal(decision.envelopeCandidate?.sourceAction, "ai.unsafe_answer_blocked");
    assert.equal(decision.envelopeCandidate?.sourceSeverity, "critical");
    assert.equal(decision.envelopeCandidate?.deliveryDisposition, "first_seen");
    assert.equal(decision.envelopeCandidate?.hasOrganizationScope, true);
    assert.equal(decision.envelopeCandidate?.hasCorrelationId, true);
    assert.equal(decision.envelopeCandidate?.hasIdempotencyHash, true);
    assert.equal(decision.envelopeCandidate?.retryMaxAttempts, 3);
    assert.equal(decision.envelopeCandidate?.retryBaseDelayMs, 1000);
    assert.equal(decision.envelopeCandidate?.retryMaxDelayMs, 60000);
    assert.equal(decision.envelopeCandidate?.deadLetterAfterMaxAttempts, true);
    assert.equal(decision.envelopeCandidate?.failClosedForSensitiveEvents, true);
    assert.equal(decision.envelopeCandidate?.workerRevalidatesTenantAndAccess, true);
    assert.equal(decision.envelopeCandidate?.payloadIncluded, false);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_outbox_contract_ready",
      outcome: "outbox_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("blocks outbox planning when append repository contract is not ready", () => {
    const deniedPolicy = evaluateAuditEventPolicy({
      action: "ai.unsafe_answer_blocked",
      occurredAt: OCCURRED_AT,
      organizationId: ORG_ID,
      actorUserId: USER_ID,
      target: {
        type: "ai_request",
        id: "ai-outbox-fixture",
        organizationId: ORG_ID,
      },
      metadata: {
        riskTriggerCode: "unsafe_fixture",
      },
    });
    const appendBlocked = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(deniedPolicy),
    );
    const decision = evaluateAuditOutboxContract(
      buildDefaultAuditOutboxContractInput(appendBlocked),
    );

    assert.equal(appendBlocked.appendContractReady, false);
    assert.equal(decision.decision, "outbox_blocked");
    assert.equal(decision.envelopeCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "append_contract_not_ready"));
    assert.ok(decision.blockers.some((item) => item.code === "event_candidate_missing"));
  });

  test("requires interface delivery retry dead-letter fail-closed worker revalidation and idempotency hash", () => {
    const decision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(readyAppendContract()),
      outboxInterfaceDeclared: false,
      deliveryPolicyDeclared: false,
      deliveryDisposition: undefined,
      retryPolicyDeclared: false,
      retryPolicy: {
        maxAttempts: 0,
        baseDelayMs: 0,
        maxDelayMs: 10,
        deadLetterAfterMaxAttempts: false,
        failClosedForSensitiveEvents: false,
        workerRevalidatesTenantAndAccess: false,
        preservesCorrelationId: false,
        preservesIdempotencyHash: false,
      },
      idempotencyHashPrepared: false,
    });

    assert.equal(decision.decision, "outbox_blocked");
    for (const code of [
      "outbox_interface_missing",
      "delivery_policy_missing",
      "delivery_disposition_missing",
      "retry_policy_missing",
      "retry_max_attempts_invalid",
      "retry_delay_invalid",
      "dead_letter_policy_missing",
      "fail_closed_policy_missing",
      "worker_revalidation_missing",
      "idempotency_hash_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
  });

  test("supports explicit duplicate retry and dead-letter dispositions without publishing jobs", () => {
    for (const deliveryDisposition of [
      "duplicate_ignored",
      "retry_scheduled",
      "dead_letter_planned",
    ] as const) {
      const decision = evaluateAuditOutboxContract({
        ...buildDefaultAuditOutboxContractInput(readyAppendContract()),
        deliveryDisposition,
      });

      assert.equal(decision.decision, "outbox_contract_ready");
      assert.equal(decision.envelopeCandidate?.deliveryDisposition, deliveryDisposition);
      assert.equal(decision.outboxRecordPersisted, false);
      assert.equal(decision.queueJobCreated, false);
    }
  });

  test("requires correlation and tenant scope when requested", () => {
    const eventWithoutCorrelation = evaluateAuditEventPolicy({
      action: "trial.usage_counted",
      occurredAt: OCCURRED_AT,
      organizationId: ORG_ID,
      actorUserId: USER_ID,
      target: {
        type: "trial",
        id: "trial-outbox-fixture",
        organizationId: ORG_ID,
      },
      metadata: {
        usageKind: "USER_TEXT",
        counted: true,
      },
    });
    const appendReady = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(eventWithoutCorrelation),
    );
    const correlationDecision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(appendReady),
      tenantScopeRequired: true,
      correlationIdRequired: true,
    });
    const globalDecision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(globalAppendContract()),
      tenantScopeRequired: true,
    });

    assert.equal(appendReady.appendContractReady, true);
    assert.equal(correlationDecision.decision, "outbox_blocked");
    assert.ok(correlationDecision.blockers.some((item) => item.code === "correlation_id_missing"));
    assert.equal(
      correlationDecision.blockers.some((item) => item.code === "tenant_scope_missing"),
      false,
    );

    assert.equal(globalDecision.decision, "outbox_blocked");
    assert.ok(globalDecision.blockers.some((item) => item.code === "tenant_scope_missing"));
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(readyAppendContract()),
      metadataRedacted: false,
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

    assert.equal(decision.decision, "outbox_blocked");
    for (const code of [
      "metadata_not_redacted",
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

  test("blocks Redis BullMQ queue database Prisma storage and provider usage", () => {
    const decision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(readyAppendContract()),
      redisRequested: true,
      bullmqRequested: true,
      queuePublishRequested: true,
      databaseWriteRequested: true,
      prismaRequested: true,
      storageWriteRequested: true,
      providerBackedRequested: true,
    });

    assert.equal(decision.decision, "outbox_blocked");
    for (const code of [
      "redis_requested",
      "bullmq_requested",
      "queue_publish_requested",
      "database_write_requested",
      "prisma_requested",
      "storage_write_requested",
      "provider_backed_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.outboxRecordPersisted, false);
    assert.equal(decision.queueJobCreated, false);
  });

  test("asks before cost credentials real data or production outbox delivery", () => {
    const decision = evaluateAuditOutboxContract({
      ...buildDefaultAuditOutboxContractInput(readyAppendContract()),
      costApprovalRequired: true,
      realDataRequested: true,
      productionUseRequested: true,
    });

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.outboxContractReady, false);
    assert.equal(decision.envelopeCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(decision.blockers.some((item) => item.code === "production_requested"));
  });
});

function readyAppendContract(): AuditAppendRepositoryContractResult {
  return evaluateAuditAppendRepositoryContract(
    buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
  );
}

function globalAppendContract(): AuditAppendRepositoryContractResult {
  const policyDecision = evaluateAuditEventPolicy({
    action: "auth.provider_callback_rejected",
    occurredAt: OCCURRED_AT,
    metadata: {
      reasonCode: "provider_callback_rejected_fixture",
    },
  });

  return evaluateAuditAppendRepositoryContract(
    buildDefaultAuditAppendRepositoryContractInput(policyDecision),
  );
}

function allowedAuditPolicyDecision(): AuditEventPolicyDecision {
  return evaluateAuditEventPolicy({
    action: "ai.unsafe_answer_blocked",
    occurredAt: OCCURRED_AT,
    organizationId: ORG_ID,
    actorUserId: USER_ID,
    target: {
      type: "ai_request",
      id: "ai-outbox-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_outbox_fixture",
    },
  });
}
