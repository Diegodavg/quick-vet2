import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_APPEND_REPOSITORY_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_append_fixture" as OrganizationId;
const USER_ID = "user_audit_append_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T18:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-append-correlation-fixture-001");

const RAW_PAYLOAD = "{\"message\":\"raw provider payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic animal clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-message-id-raw-audit-append";
const PII = "vet.audit.append@example.test";
const CREDENTIAL = "Bearer audit-append-token";

describe("audit append repository provider-free contract", () => {
  test("keeps append repository boundary provider-free and non-persistent", () => {
    assert.deepEqual(AUDIT_APPEND_REPOSITORY_CONTRACT_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      networkRequired: false,
      storageRequired: false,
      queueRequired: false,
      credentialsRequired: false,
      realDataRequired: false,
      eventPersisted: false,
      databaseWritePerformed: false,
      appendOnlyRequired: true,
      rawPayloadAllowed: false,
      rawClinicalDataAllowed: false,
      piiAllowed: false,
      credentialAllowed: false,
      deterministicOnly: true,
    });
  });

  test("accepts a policy-approved append candidate without writing to a database", () => {
    const decision = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
    );

    assert.equal(decision.decision, "append_contract_ready");
    assert.equal(decision.appendContractReady, true);
    assert.equal(decision.eventPersisted, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.auditPolicyAllowed, true);
    assert.equal(decision.eventCandidate?.action, "ai.unsafe_answer_blocked");
    assert.equal(decision.eventCandidate?.category, "ai_clinical_safety");
    assert.equal(decision.eventCandidate?.severity, "critical");
    assert.equal(decision.eventCandidate?.hasOrganizationScope, true);
    assert.equal(decision.eventCandidate?.hasActor, true);
    assert.equal(decision.eventCandidate?.hasCorrelationId, true);
    assert.equal(decision.eventCandidate?.appendOnly, true);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_append_repository_ready",
      outcome: "append_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("blocks denied audit policy decisions before repository append", () => {
    const policyDecision = evaluateAuditEventPolicy({
      action: "ai.unsafe_answer_blocked",
      occurredAt: OCCURRED_AT,
      organizationId: ORG_ID,
      actorUserId: USER_ID,
      target: {
        type: "ai_request",
        id: "ai-audit-append-fixture",
        organizationId: ORG_ID,
      },
      metadata: {
        riskTriggerCode: "unsafe_fixture",
      },
    });
    const decision = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(policyDecision),
    );

    assert.equal(policyDecision.allowed, false);
    assert.equal(decision.decision, "append_blocked");
    assert.equal(decision.appendContractReady, false);
    assert.equal(decision.eventCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "audit_policy_denied"));
    assert.ok(decision.blockers.some((item) => item.code === "event_draft_missing"));
  });

  test("blocks forged non-append-only event drafts", () => {
    const policyDecision = allowedAuditPolicyDecision();
    const forgedDecision = {
      ...policyDecision,
      event: {
        ...policyDecision.event!,
        appendOnly: false,
        metadataRedacted: {
          ...policyDecision.event!.metadataRedacted,
          appendOnly: false,
        },
      },
    } as unknown as AuditEventPolicyDecision;
    const decision = evaluateAuditAppendRepositoryContract(
      buildDefaultAuditAppendRepositoryContractInput(forgedDecision),
    );

    assert.equal(decision.decision, "append_blocked");
    assert.ok(decision.blockers.some((item) => item.code === "append_only_missing"));
    assert.equal(decision.eventCandidate, undefined);
  });

  test("requires repository interface idempotency correlation tenant scope and redacted metadata when requested", () => {
    const eventWithoutCorrelation = evaluateAuditEventPolicy({
      action: "trial.usage_counted",
      occurredAt: OCCURRED_AT,
      organizationId: ORG_ID,
      actorUserId: USER_ID,
      target: {
        type: "trial",
        id: "trial-audit-append-fixture",
        organizationId: ORG_ID,
      },
      metadata: {
        usageKind: "USER_TEXT",
        counted: true,
      },
    });
    const decision = evaluateAuditAppendRepositoryContract({
      ...buildDefaultAuditAppendRepositoryContractInput(eventWithoutCorrelation),
      repositoryInterfaceDeclared: false,
      idempotencyKeyPrepared: false,
      metadataRedacted: false,
      tenantScopeRequired: true,
      correlationIdRequired: true,
    });

    assert.equal(eventWithoutCorrelation.allowed, true);
    assert.equal(decision.decision, "append_blocked");
    for (const code of [
      "repository_interface_missing",
      "idempotency_key_missing",
      "correlation_id_missing",
      "metadata_not_redacted",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(
      decision.blockers.some((item) => item.code === "tenant_scope_missing"),
      false,
    );
  });

  test("blocks tenant-required appends when the event is global pre-tenant", () => {
    const globalDecision = evaluateAuditEventPolicy({
      action: "auth.provider_callback_rejected",
      occurredAt: OCCURRED_AT,
      metadata: {
        reasonCode: "provider_callback_fixture",
      },
    });
    const decision = evaluateAuditAppendRepositoryContract({
      ...buildDefaultAuditAppendRepositoryContractInput(globalDecision),
      tenantScopeRequired: true,
    });

    assert.equal(globalDecision.allowed, true);
    assert.equal(globalDecision.event?.scope.kind, "global_pre_tenant");
    assert.equal(decision.decision, "append_blocked");
    assert.ok(decision.blockers.some((item) => item.code === "tenant_scope_missing"));
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text PII or credentials", () => {
    const decision = evaluateAuditAppendRepositoryContract({
      ...buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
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

    assert.equal(decision.decision, "append_blocked");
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

  test("blocks provider database prisma storage and queue writes in the provider-free contract", () => {
    const decision = evaluateAuditAppendRepositoryContract({
      ...buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
      providerBackedRequested: true,
      databaseWriteRequested: true,
      prismaRequested: true,
      storageWriteRequested: true,
      queuePublishRequested: true,
    });

    assert.equal(decision.decision, "append_blocked");
    for (const code of [
      "provider_backed_requested",
      "database_write_requested",
      "prisma_requested",
      "storage_write_requested",
      "queue_publish_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.eventPersisted, false);
    assert.equal(decision.databaseWritePerformed, false);
  });

  test("asks before cost credentials real data or production audit writes", () => {
    const decision = evaluateAuditAppendRepositoryContract({
      ...buildDefaultAuditAppendRepositoryContractInput(allowedAuditPolicyDecision()),
      costApprovalRequired: true,
      realDataRequested: true,
      productionUseRequested: true,
    });

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.appendContractReady, false);
    assert.equal(decision.eventCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(decision.blockers.some((item) => item.code === "production_requested"));
  });
});

function allowedAuditPolicyDecision(): AuditEventPolicyDecision {
  return evaluateAuditEventPolicy({
    action: "ai.unsafe_answer_blocked",
    occurredAt: OCCURRED_AT,
    organizationId: ORG_ID,
    actorUserId: USER_ID,
    target: {
      type: "ai_request",
      id: "ai-audit-append-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_guardrail_fixture",
    },
  });
}
