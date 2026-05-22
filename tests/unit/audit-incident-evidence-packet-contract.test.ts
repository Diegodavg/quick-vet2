import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_INCIDENT_EVIDENCE_PACKET_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditIncidentEvidencePacketContractInput,
  buildDefaultAuditIncidentReviewContractInput,
  buildDefaultAuditIncidentTimelineContractInput,
  buildDefaultAuditOutboxContractInput,
  buildDefaultAuditRecoveryContractInput,
  buildDefaultAuditWorkerContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditIncidentEvidencePacketContract,
  evaluateAuditIncidentReviewContract,
  evaluateAuditIncidentTimelineContract,
  evaluateAuditOutboxContract,
  evaluateAuditRecoveryContract,
  evaluateAuditWorkerContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditIncidentEvidencePacketAction,
  AuditIncidentEvidencePacketContractInput,
  AuditIncidentReviewContractResult,
  AuditIncidentTimelineContractResult,
  AuditRecoveryContractResult,
  AuditWorkerContractResult,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_evidence_packet_fixture" as OrganizationId;
const USER_ID = "user_audit_evidence_packet_fixture" as UserId;
const OCCURRED_AT = "2026-05-22T01:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-evidence-correlation-fixture-001");

const RAW_PAYLOAD = "{\"evidence\":\"raw packet payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic evidence packet clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-evidence-packet-job-id-raw";
const PII = "vet.audit.evidence@example.test";
const CREDENTIAL = "Bearer audit-evidence-packet-token";

describe("audit incident evidence packet provider-free contract", () => {
  test("keeps evidence packet boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_INCIDENT_EVIDENCE_PACKET_CONTRACT_BOUNDARY, {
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
      evidencePacketCreated: false,
      evidenceExportCreated: false,
      rawFileAttached: false,
      auditStoreQueried: false,
      databaseReadPerformed: false,
      databaseWritePerformed: false,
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

  test("assembles minimal evidence packet only from a redacted timeline plan", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract(
      buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
    );

    assert.equal(decision.decision, "incident_evidence_packet_contract_ready");
    assert.equal(decision.evidencePacketContractReady, true);
    assert.equal(decision.evidencePacketCreated, false);
    assert.equal(decision.evidenceExportCreated, false);
    assert.equal(decision.rawFileAttached, false);
    assert.equal(decision.auditStoreQueried, false);
    assert.equal(decision.databaseReadPerformed, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
    assert.equal(decision.customerNotificationSent, false);
    assert.equal(decision.remediationExecuted, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
    assert.equal(decision.billingMutationPerformed, false);
    assert.equal(decision.trialMutationPerformed, false);
    assert.equal(decision.whatsappSendPerformed, false);
    assert.equal(decision.aiOrRagCalled, false);
    assert.equal(decision.planCandidate?.packetAction, "assemble_minimal_evidence_packet");
    assert.equal(decision.planCandidate?.packetDisposition, "minimal_evidence_packet_ready");
    assert.equal(decision.planCandidate?.timelineDisposition, "redacted_timeline_ready");
    assert.equal(decision.planCandidate?.sourceManifestPrepared, true);
    assert.equal(decision.planCandidate?.tenantScopedHashesOnly, true);
    assert.equal(decision.planCandidate?.noRawFilesAttached, true);
    assert.equal(decision.planCandidate?.noExportFileCreated, true);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_incident_evidence_packet_contract_ready",
      outcome: "incident_evidence_packet_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("maps supported evidence packet actions to safe dispositions", () => {
    const expected = [
      ["assemble_minimal_evidence_packet", "minimal_evidence_packet_ready"],
      ["plan_security_handoff_packet", "security_handoff_packet_ready"],
      ["plan_lgpd_handoff_packet", "lgpd_handoff_packet_ready"],
      ["plan_clinical_safety_handoff_packet", "clinical_safety_handoff_packet_ready"],
      ["plan_provider_boundary_handoff_packet", "provider_boundary_handoff_packet_ready"],
      ["plan_billing_trial_handoff_packet", "billing_trial_handoff_packet_ready"],
      ["plan_postmortem_evidence_packet", "postmortem_evidence_packet_ready"],
      ["close_evidence_packet_noop", "evidence_packet_noop_closed"],
    ] as const;

    for (const [action, disposition] of expected) {
      const decision = evaluateAuditIncidentEvidencePacketContract(
        buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract(), action),
      );

      assert.equal(decision.decision, "incident_evidence_packet_contract_ready");
      assert.equal(decision.planCandidate?.packetAction, action);
      assert.equal(decision.planCandidate?.packetDisposition, disposition);
      assert.equal(decision.planCandidate?.evidencePacketCreated, false);
      assert.equal(decision.planCandidate?.evidenceExportCreated, false);
      assert.equal(decision.planCandidate?.rawFileAttached, false);
      assert.equal(decision.planCandidate?.auditStoreQueried, false);
      assert.equal(decision.planCandidate?.databaseReadPerformed, false);
    }
  });

  test("blocks when timeline is not ready missing or not the canonical redacted timeline", () => {
    const notReady = evaluateAuditIncidentEvidencePacketContract(
      buildDefaultAuditIncidentEvidencePacketContractInput(blockedTimelineContract()),
    );
    const wrongDisposition = evaluateAuditIncidentEvidencePacketContract(
      buildDefaultAuditIncidentEvidencePacketContractInput(
        nonCanonicalTimelineContract(),
      ),
    );

    assert.equal(notReady.decision, "incident_evidence_packet_blocked");
    assert.ok(notReady.blockers.some((item) => item.code === "timeline_contract_not_ready"));
    assert.ok(notReady.blockers.some((item) => item.code === "timeline_plan_missing"));

    assert.equal(wrongDisposition.decision, "incident_evidence_packet_blocked");
    assert.ok(
      wrongDisposition.blockers.some((item) => item.code === "timeline_packet_not_ready"),
    );
  });

  test("requires governance correlations bounded handoff redacted content policies and assessments", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract({
      ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
      evidencePacketInterfaceDeclared: false,
      evidencePacketPolicyDeclared: false,
      reviewerPermissionValidated: false,
      reviewerTenantScopeConfirmed: false,
      supportGrantTimeScoped: false,
      justificationCodeProvided: false,
      incidentCorrelationPreserved: false,
      timelineCorrelationPreserved: false,
      evidencePacketCorrelationPrepared: false,
      idempotencyHashPreserved: false,
      sameTenantResourceConfirmed: false,
      packetScopeBounded: false,
      recipientRoleDeclared: false,
      handoffPurposeDeclared: false,
      packetReviewWindowMs: 0,
      maxPacketItems: 0,
      redactedTimelineSummaryPrepared: false,
      redactedIncidentSummaryPrepared: false,
      sourceManifestPrepared: false,
      evidenceMinimizationConfirmed: false,
      redactedFindingCodesPrepared: false,
      redactedEvidenceIndexPrepared: false,
      tenantScopedHashesOnly: false,
      noRawFilesAttached: false,
      noExportFileCreated: false,
      retentionPolicyDeclared: false,
      accessPolicyDeclared: false,
      appendOnlyFollowUpPlanned: false,
      securityAssessmentPrepared: false,
      lgpdAssessmentPrepared: false,
      clinicalSafetyAssessmentPrepared: false,
      providerBoundaryAssessmentPrepared: false,
      billingTrialAssessmentPrepared: false,
    });

    assert.equal(decision.decision, "incident_evidence_packet_blocked");
    for (const code of [
      "evidence_packet_interface_missing",
      "evidence_packet_policy_missing",
      "reviewer_permission_missing",
      "reviewer_tenant_scope_missing",
      "support_grant_time_scope_missing",
      "justification_code_missing",
      "incident_correlation_missing",
      "timeline_correlation_missing",
      "evidence_packet_correlation_missing",
      "idempotency_hash_missing",
      "same_tenant_resource_missing",
      "packet_scope_unbounded",
      "recipient_role_missing",
      "handoff_purpose_missing",
      "packet_review_window_invalid",
      "packet_items_invalid",
      "redacted_timeline_summary_missing",
      "redacted_incident_summary_missing",
      "source_manifest_missing",
      "evidence_minimization_missing",
      "redacted_finding_codes_missing",
      "redacted_evidence_index_missing",
      "tenant_scoped_hashes_missing",
      "raw_files_disabled_missing",
      "export_disabled_missing",
      "retention_policy_missing",
      "access_policy_missing",
      "append_only_follow_up_missing",
      "security_assessment_missing",
      "lgpd_assessment_missing",
      "clinical_safety_assessment_missing",
      "provider_boundary_assessment_missing",
      "billing_trial_assessment_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
  });

  test("requires specialist reviewers for handoff-specific packets", () => {
    const cases: readonly [
      AuditIncidentEvidencePacketAction,
      keyof AuditIncidentEvidencePacketContractInput,
      string,
    ][] = [
      ["plan_security_handoff_packet", "securityReviewerValidated", "security_reviewer_missing"],
      ["plan_lgpd_handoff_packet", "privacyReviewerValidated", "privacy_reviewer_missing"],
      [
        "plan_clinical_safety_handoff_packet",
        "clinicalSafetyReviewerValidated",
        "clinical_safety_reviewer_missing",
      ],
      [
        "plan_provider_boundary_handoff_packet",
        "providerBoundaryReviewerValidated",
        "provider_boundary_reviewer_missing",
      ],
      ["plan_billing_trial_handoff_packet", "billingReviewerValidated", "billing_reviewer_missing"],
    ];

    for (const [action, reviewerFlag, blockerCode] of cases) {
      const input = {
        ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract(), action),
        [reviewerFlag]: false,
      };
      const decision = evaluateAuditIncidentEvidencePacketContract(input);

      assert.equal(decision.decision, "incident_evidence_packet_blocked");
      assert.ok(decision.blockers.some((item) => item.code === blockerCode));
    }
  });

  test("blocks unsupported evidence packet action", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract({
      ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
      packetAction: "export_pdf" as AuditIncidentEvidencePacketAction,
    });

    assert.equal(decision.decision, "incident_evidence_packet_blocked");
    assert.ok(decision.blockers.some((item) => item.code === "packet_action_invalid"));
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract({
      ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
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

    assert.equal(decision.decision, "incident_evidence_packet_blocked");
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

  test("blocks provider runtime audit reads exports tickets notifications and clinical business side effects", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract({
      ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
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
      fileExportRequested: true,
      pdfExportRequested: true,
      evidenceExportRequested: true,
      remediationExecutionRequested: true,
    });

    assert.equal(decision.decision, "incident_evidence_packet_blocked");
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
      "file_export_requested",
      "pdf_export_requested",
      "evidence_export_requested",
      "remediation_execution_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.evidencePacketCreated, false);
    assert.equal(decision.evidenceExportCreated, false);
    assert.equal(decision.rawFileAttached, false);
    assert.equal(decision.auditStoreQueried, false);
    assert.equal(decision.databaseReadPerformed, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
  });

  test("asks before cost credentials real data production customer notification or legal clinical approval", () => {
    const decision = evaluateAuditIncidentEvidencePacketContract({
      ...buildDefaultAuditIncidentEvidencePacketContractInput(redactedTimelineContract()),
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
    assert.equal(decision.evidencePacketContractReady, false);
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

function redactedTimelineContract(): AuditIncidentTimelineContractResult {
  return evaluateAuditIncidentTimelineContract(
    buildDefaultAuditIncidentTimelineContractInput(timelineIncidentReviewContract()),
  );
}

function nonCanonicalTimelineContract(): AuditIncidentTimelineContractResult {
  return evaluateAuditIncidentTimelineContract(
    buildDefaultAuditIncidentTimelineContractInput(
      timelineIncidentReviewContract(),
      "classify_timeline_gaps",
    ),
  );
}

function blockedTimelineContract(): AuditIncidentTimelineContractResult {
  return evaluateAuditIncidentTimelineContract(
    buildDefaultAuditIncidentTimelineContractInput(blockedIncidentReviewContract()),
  );
}

function timelineIncidentReviewContract(): AuditIncidentReviewContractResult {
  return evaluateAuditIncidentReviewContract(
    buildDefaultAuditIncidentReviewContractInput(
      incidentRecoveryContract(),
      "audit_delivery_failure",
      "plan_timeline_review",
    ),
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
      id: "ai-evidence-packet-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_evidence_packet_fixture",
    },
  });
}
