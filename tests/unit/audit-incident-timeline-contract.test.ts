import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_INCIDENT_TIMELINE_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditIncidentReviewContractInput,
  buildDefaultAuditIncidentTimelineContractInput,
  buildDefaultAuditOutboxContractInput,
  buildDefaultAuditRecoveryContractInput,
  buildDefaultAuditWorkerContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditIncidentReviewContract,
  evaluateAuditIncidentTimelineContract,
  evaluateAuditOutboxContract,
  evaluateAuditRecoveryContract,
  evaluateAuditWorkerContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditIncidentReviewContractResult,
  AuditIncidentTimelineAction,
  AuditRecoveryContractResult,
  AuditWorkerContractResult,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_timeline_fixture" as OrganizationId;
const USER_ID = "user_audit_timeline_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T23:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-timeline-correlation-fixture-001");

const RAW_PAYLOAD = "{\"timeline\":\"raw timeline payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic timeline clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-timeline-job-id-raw";
const PII = "vet.audit.timeline@example.test";
const CREDENTIAL = "Bearer audit-timeline-token";

describe("audit incident timeline provider-free contract", () => {
  test("keeps timeline boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_INCIDENT_TIMELINE_CONTRACT_BOUNDARY, {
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
      timelineExecuted: false,
      auditStoreQueried: false,
      databaseReadPerformed: false,
      databaseWritePerformed: false,
      timelineExportCreated: false,
      incidentRecordCreated: false,
      ticketCreated: false,
      customerNotificationSent: false,
      remediationExecuted: false,
      queueJobCreated: false,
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

  test("assembles redacted timeline only from an incident review timeline plan", () => {
    const decision = evaluateAuditIncidentTimelineContract(
      buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
    );

    assert.equal(decision.decision, "incident_timeline_contract_ready");
    assert.equal(decision.timelineContractReady, true);
    assert.equal(decision.timelineExecuted, false);
    assert.equal(decision.auditStoreQueried, false);
    assert.equal(decision.databaseReadPerformed, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.timelineExportCreated, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
    assert.equal(decision.customerNotificationSent, false);
    assert.equal(decision.remediationExecuted, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
    assert.equal(decision.billingMutationPerformed, false);
    assert.equal(decision.trialMutationPerformed, false);
    assert.equal(decision.whatsappSendPerformed, false);
    assert.equal(decision.aiOrRagCalled, false);
    assert.equal(decision.planCandidate?.timelineAction, "assemble_redacted_timeline");
    assert.equal(decision.planCandidate?.timelineDisposition, "redacted_timeline_ready");
    assert.equal(decision.planCandidate?.timelineEntryCount, 3);
    assert.equal(decision.planCandidate?.timelineOrderGuaranteed, true);
    assert.equal(decision.planCandidate?.timelineEntrySourceTrusted, true);
    assert.equal(decision.planCandidate?.sourceMetadataMinimized, true);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_incident_timeline_contract_ready",
      outcome: "incident_timeline_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("maps supported timeline actions to safe dispositions", () => {
    const expected = [
      ["assemble_redacted_timeline", "redacted_timeline_ready"],
      ["classify_timeline_gaps", "timeline_gaps_classified"],
      ["plan_sequence_review", "sequence_review_ready"],
      ["plan_correlation_review", "correlation_review_ready"],
      ["plan_actor_scope_review", "actor_scope_review_ready"],
      ["plan_containment_checkpoint_review", "containment_checkpoint_review_ready"],
      ["plan_follow_up_event_review", "follow_up_event_review_ready"],
      ["close_timeline_noop", "timeline_noop_closed"],
    ] as const;

    for (const [action, disposition] of expected) {
      const decision = evaluateAuditIncidentTimelineContract(
        buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract(), action),
      );

      assert.equal(decision.decision, "incident_timeline_contract_ready");
      assert.equal(decision.planCandidate?.timelineAction, action);
      assert.equal(decision.planCandidate?.timelineDisposition, disposition);
      assert.equal(decision.planCandidate?.timelineExecuted, false);
      assert.equal(decision.planCandidate?.auditStoreQueried, false);
      assert.equal(decision.planCandidate?.databaseReadPerformed, false);
      assert.equal(decision.planCandidate?.timelineExportCreated, false);
    }
  });

  test("blocks when incident review is not ready or did not request timeline review", () => {
    const notReady = evaluateAuditIncidentTimelineContract(
      buildDefaultAuditIncidentTimelineContractInput(blockedIncidentReviewContract()),
    );
    const wrongDisposition = evaluateAuditIncidentTimelineContract(
      buildDefaultAuditIncidentTimelineContractInput(nonTimelineIncidentReviewContract()),
    );

    assert.equal(notReady.decision, "incident_timeline_blocked");
    assert.ok(notReady.blockers.some((item) => item.code === "incident_review_contract_not_ready"));
    assert.ok(notReady.blockers.some((item) => item.code === "incident_review_plan_missing"));

    assert.equal(wrongDisposition.decision, "incident_timeline_blocked");
    assert.ok(
      wrongDisposition.blockers.some((item) => item.code === "timeline_review_not_requested"),
    );
  });

  test("requires governance correlation idempotency redacted entries trusted sources and timeline policies", () => {
    const decision = evaluateAuditIncidentTimelineContract({
      ...buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
      timelineInterfaceDeclared: false,
      timelinePolicyDeclared: false,
      reviewerPermissionValidated: false,
      reviewerTenantScopeConfirmed: false,
      supportGrantTimeScoped: false,
      justificationCodeProvided: false,
      incidentCorrelationPreserved: false,
      timelineCorrelationPrepared: false,
      idempotencyHashPreserved: false,
      sameTenantResourceConfirmed: false,
      timelineWindowMs: 0,
      currentStateSnapshotRedacted: false,
      redactedTimelineEntriesPrepared: false,
      timelineEntryCount: 0,
      timelineOrderGuaranteed: false,
      timelineEntrySourceTrusted: false,
      correlationContinuityConfirmed: false,
      tenantScopeContinuityConfirmed: false,
      eventFamilyScopeBounded: false,
      gapPolicyDeclared: false,
      clockSkewPolicyDeclared: false,
      sequencePolicyDeclared: false,
      sourceMetadataMinimized: false,
      crossTenantAssessmentPrepared: false,
      clinicalSafetyAssessmentPrepared: false,
      lgpdAssessmentPrepared: false,
      timelineExportDisabled: false,
    });

    assert.equal(decision.decision, "incident_timeline_blocked");
    for (const code of [
      "timeline_interface_missing",
      "timeline_policy_missing",
      "reviewer_permission_missing",
      "reviewer_tenant_scope_missing",
      "support_grant_time_scope_missing",
      "justification_code_missing",
      "incident_correlation_missing",
      "timeline_correlation_missing",
      "idempotency_hash_missing",
      "same_tenant_resource_missing",
      "timeline_window_invalid",
      "current_state_snapshot_missing",
      "timeline_entries_missing",
      "entry_count_invalid",
      "timeline_entry_order_invalid",
      "timeline_entry_source_untrusted",
      "correlation_continuity_missing",
      "tenant_scope_continuity_missing",
      "event_family_scope_unbounded",
      "timeline_gap_policy_missing",
      "clock_skew_policy_missing",
      "sequence_policy_missing",
      "redaction_missing",
      "cross_tenant_assessment_missing",
      "clinical_safety_assessment_missing",
      "lgpd_assessment_missing",
      "timeline_export_disabled_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
  });

  test("blocks unsupported timeline action", () => {
    const decision = evaluateAuditIncidentTimelineContract({
      ...buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
      timelineAction: "export_pdf" as AuditIncidentTimelineAction,
    });

    assert.equal(decision.decision, "incident_timeline_blocked");
    assert.ok(decision.blockers.some((item) => item.code === "timeline_action_invalid"));
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditIncidentTimelineContract({
      ...buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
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

    assert.equal(decision.decision, "incident_timeline_blocked");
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

  test("blocks provider runtime audit store reads exports tickets remediation and clinical business side effects", () => {
    const decision = evaluateAuditIncidentTimelineContract({
      ...buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
      redisRequested: true,
      bullmqRequested: true,
      queuePublishRequested: true,
      queueDequeueRequested: true,
      queueAckRequested: true,
      databaseReadRequested: true,
      databaseWriteRequested: true,
      auditStoreQueryRequested: true,
      prismaRequested: true,
      storageWriteRequested: true,
      providerBackedRequested: true,
      externalApiRequested: true,
      whatsappSendRequested: true,
      billingMutationRequested: true,
      trialMutationRequested: true,
      clinicalProcessingRequested: true,
      aiOrRagRequested: true,
      ticketCreationRequested: true,
      incidentRecordWriteRequested: true,
      timelineExportRequested: true,
      remediationExecutionRequested: true,
    });

    assert.equal(decision.decision, "incident_timeline_blocked");
    for (const code of [
      "redis_requested",
      "bullmq_requested",
      "queue_publish_requested",
      "queue_dequeue_requested",
      "queue_ack_requested",
      "database_read_requested",
      "database_write_requested",
      "audit_store_query_requested",
      "prisma_requested",
      "storage_write_requested",
      "provider_backed_requested",
      "external_api_requested",
      "whatsapp_send_requested",
      "billing_mutation_requested",
      "trial_mutation_requested",
      "clinical_processing_requested",
      "ai_or_rag_requested",
      "ticket_creation_requested",
      "incident_record_write_requested",
      "timeline_export_requested",
      "remediation_execution_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.timelineExecuted, false);
    assert.equal(decision.auditStoreQueried, false);
    assert.equal(decision.databaseReadPerformed, false);
    assert.equal(decision.timelineExportCreated, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
  });

  test("asks before cost credentials real data production customer notification or legal clinical approval", () => {
    const decision = evaluateAuditIncidentTimelineContract({
      ...buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
      costApprovalRequired: true,
      realDataRequested: true,
      productionUseRequested: true,
      customerNotificationRequested: true,
      legalApprovalRequired: true,
      clinicalApprovalRequired: true,
    });

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.timelineContractReady, false);
    assert.equal(decision.planCandidate, undefined);
    assert.ok(decision.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(decision.blockers.some((item) => item.code === "production_requested"));
    assert.ok(
      decision.blockers.some((item) => item.code === "customer_notification_requires_approval"),
    );
    assert.ok(
      decision.blockers.some((item) => item.code === "legal_or_clinical_approval_required"),
    );
  });
});

function timelineIncidentReviewContract(): AuditIncidentReviewContractResult {
  return evaluateAuditIncidentReviewContract(
    buildDefaultAuditIncidentReviewContractInput(
      incidentRecoveryContract(),
      "audit_delivery_failure",
      "plan_timeline_review",
    ),
  );
}

function nonTimelineIncidentReviewContract(): AuditIncidentReviewContractResult {
  return evaluateAuditIncidentReviewContract(
    buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
  );
}

function blockedIncidentReviewContract(): AuditIncidentReviewContractResult {
  return evaluateAuditIncidentReviewContract(
    buildDefaultAuditIncidentReviewContractInput(blockedRecoveryContract()),
  );
}

function incidentRecoveryContract(): AuditRecoveryContractResult {
  return evaluateAuditRecoveryContract(
    buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "incident_review"),
  );
}

function blockedRecoveryContract(): AuditRecoveryContractResult {
  return evaluateAuditRecoveryContract(
    buildDefaultAuditRecoveryContractInput(blockedWorkerContract(), "incident_review"),
  );
}

function deadLetterWorkerContract(): AuditWorkerContractResult {
  return evaluateAuditWorkerContract(
    buildDefaultAuditWorkerContractInput(readyOutboxContract("dead_letter_planned")),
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
      id: "ai-timeline-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_timeline_fixture",
    },
  });
}
