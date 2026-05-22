import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_INCIDENT_REVIEW_CONTRACT_BOUNDARY,
  buildDefaultAuditAppendRepositoryContractInput,
  buildDefaultAuditIncidentReviewContractInput,
  buildDefaultAuditOutboxContractInput,
  buildDefaultAuditRecoveryContractInput,
  buildDefaultAuditWorkerContractInput,
  createAuditCorrelationId,
  evaluateAuditAppendRepositoryContract,
  evaluateAuditEventPolicy,
  evaluateAuditIncidentReviewContract,
  evaluateAuditOutboxContract,
  evaluateAuditRecoveryContract,
  evaluateAuditWorkerContract,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventPolicyDecision,
  AuditEventPolicyInput,
  AuditIncidentKind,
  AuditIncidentReviewAction,
  AuditRecoveryContractResult,
  AuditWorkerContractResult,
} from "../../src/modules/audit/index.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const ORG_ID = "org_audit_incident_fixture" as OrganizationId;
const USER_ID = "user_audit_incident_fixture" as UserId;
const OCCURRED_AT = "2026-05-21T22:00:00.000Z" as OccurredAt;
const CORRELATION_ID = createAuditCorrelationId("audit-incident-correlation-fixture-001");

const RAW_PAYLOAD = "{\"incident\":\"raw incident payload must not leak\"}";
const RAW_CLINICAL_TEXT = "synthetic incident clinical narrative must not leak";
const RAW_PROVIDER_REFERENCE = "provider-incident-job-id-raw";
const PII = "vet.audit.incident@example.test";
const CREDENTIAL = "Bearer audit-incident-token";

describe("audit incident review provider-free contract", () => {
  test("keeps incident review boundary provider-free and non-executing", () => {
    assert.deepEqual(AUDIT_INCIDENT_REVIEW_CONTRACT_BOUNDARY, {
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
      incidentReviewExecuted: false,
      incidentRecordCreated: false,
      ticketCreated: false,
      customerNotificationSent: false,
      remediationExecuted: false,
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

  test("accepts incident classification from a recovery incident review plan", () => {
    const decision = evaluateAuditIncidentReviewContract(
      buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
    );

    assert.equal(decision.decision, "incident_review_contract_ready");
    assert.equal(decision.incidentReviewContractReady, true);
    assert.equal(decision.incidentReviewExecuted, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
    assert.equal(decision.customerNotificationSent, false);
    assert.equal(decision.remediationExecuted, false);
    assert.equal(decision.databaseWritePerformed, false);
    assert.equal(decision.externalApiCalled, false);
    assert.equal(decision.clinicalSideEffectStarted, false);
    assert.equal(decision.billingMutationPerformed, false);
    assert.equal(decision.trialMutationPerformed, false);
    assert.equal(decision.whatsappSendPerformed, false);
    assert.equal(decision.aiOrRagCalled, false);
    assert.equal(decision.planCandidate?.reviewAction, "classify_incident");
    assert.equal(decision.planCandidate?.incidentKind, "audit_delivery_failure");
    assert.equal(decision.planCandidate?.incidentSeverity, "high");
    assert.equal(decision.planCandidate?.incidentDisposition, "incident_classification_ready");
    assert.equal(decision.planCandidate?.affectedScopeBounded, true);
    assert.equal(decision.planCandidate?.lgpdAssessmentPrepared, true);
    assert.equal(decision.planCandidate?.clinicalSafetyAssessmentPrepared, true);
    assert.equal(decision.planCandidate?.crossTenantAssessmentPrepared, true);
    assert.equal(decision.planCandidate?.providerBoundaryAssessmentPrepared, true);
    assert.deepEqual(decision.metadataRedacted, {
      reasonCode: "audit_incident_review_contract_ready",
      outcome: "incident_review_contract_ready",
      targetFamily: "ai_request",
      appendOnly: true,
      correlationId: CORRELATION_ID,
    });
  });

  test("maps supported incident review actions to safe dispositions", () => {
    const expected = [
      ["classify_incident", "incident_classification_ready"],
      ["plan_containment_review", "containment_review_ready"],
      ["plan_timeline_review", "timeline_review_ready"],
      ["plan_lgpd_triage", "lgpd_triage_ready"],
      ["plan_clinical_safety_review", "clinical_safety_review_ready"],
      ["plan_provider_boundary_review", "provider_boundary_review_ready"],
      ["plan_postmortem_draft", "postmortem_draft_ready"],
      ["close_no_incident", "no_incident_noop_closed"],
    ] as const;

    for (const [action, disposition] of expected) {
      const decision = evaluateAuditIncidentReviewContract(
        buildDefaultAuditIncidentReviewContractInput(
          incidentRecoveryContract(),
          "audit_delivery_failure",
          action,
        ),
      );

      assert.equal(decision.decision, "incident_review_contract_ready");
      assert.equal(decision.planCandidate?.reviewAction, action);
      assert.equal(decision.planCandidate?.incidentDisposition, disposition);
      assert.equal(decision.planCandidate?.incidentReviewExecuted, false);
      assert.equal(decision.planCandidate?.incidentRecordCreated, false);
      assert.equal(decision.planCandidate?.ticketCreated, false);
      assert.equal(decision.planCandidate?.customerNotificationSent, false);
    }
  });

  test("blocks when recovery is not ready or did not request incident review", () => {
    const notReady = evaluateAuditIncidentReviewContract(
      buildDefaultAuditIncidentReviewContractInput(blockedRecoveryContract()),
    );
    const wrongRecoveryDisposition = evaluateAuditIncidentReviewContract(
      buildDefaultAuditIncidentReviewContractInput(nonIncidentRecoveryContract()),
    );

    assert.equal(notReady.decision, "incident_review_blocked");
    assert.ok(notReady.blockers.some((item) => item.code === "recovery_contract_not_ready"));
    assert.ok(notReady.blockers.some((item) => item.code === "recovery_plan_missing"));

    assert.equal(wrongRecoveryDisposition.decision, "incident_review_blocked");
    assert.ok(
      wrongRecoveryDisposition.blockers.some(
        (item) => item.code === "incident_review_plan_missing",
      ),
    );
  });

  test("requires governance permission scope justification correlations assessments and bounded affected scope", () => {
    const decision = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(
        incidentRecoveryContract(),
        "privacy_lgpd_signal",
        "plan_lgpd_triage",
      ),
      incidentReviewInterfaceDeclared: false,
      incidentPolicyDeclared: false,
      reviewerPermissionValidated: false,
      reviewerTenantScopeConfirmed: false,
      supportGrantTimeScoped: false,
      justificationCodeProvided: false,
      originalCorrelationPreserved: false,
      incidentCorrelationPrepared: false,
      idempotencyHashPreserved: false,
      currentStateSnapshotRedacted: false,
      sameTenantResourceConfirmed: false,
      incidentTimeWindowMs: 0,
      affectedScopeBounded: false,
      rootCauseTaxonomyDeclared: false,
      containmentPlanDeclared: false,
      escalationPolicyDeclared: false,
      customerNotificationPolicyDeclared: false,
      dataMinimizationConfirmed: false,
      lgpdAssessmentPrepared: false,
      crossTenantAssessmentPrepared: false,
      providerBoundaryAssessmentPrepared: false,
      remediationOwnerRoleAssigned: false,
      followUpAuditEventPlanned: false,
    });

    assert.equal(decision.decision, "incident_review_blocked");
    for (const code of [
      "incident_review_interface_missing",
      "incident_policy_missing",
      "reviewer_permission_missing",
      "reviewer_tenant_scope_missing",
      "support_grant_time_scope_missing",
      "justification_code_missing",
      "original_correlation_missing",
      "incident_correlation_missing",
      "idempotency_hash_missing",
      "current_state_snapshot_missing",
      "same_tenant_resource_missing",
      "incident_time_window_invalid",
      "affected_scope_unbounded",
      "root_cause_taxonomy_missing",
      "containment_plan_missing",
      "escalation_policy_missing",
      "customer_notification_policy_missing",
      "data_minimization_missing",
      "lgpd_assessment_missing",
      "cross_tenant_assessment_missing",
      "provider_boundary_assessment_missing",
      "remediation_owner_role_missing",
      "follow_up_audit_event_missing",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
  });

  test("requires specialist reviewers and assessments for clinical security privacy and billing incidents", () => {
    const expected = [
      ["security_anomaly", "security_reviewer_missing"],
      ["clinical_safety_signal", "clinical_safety_reviewer_missing"],
      ["privacy_lgpd_signal", "privacy_reviewer_missing"],
      ["billing_trial_signal", "billing_reviewer_missing"],
    ] as const;

    for (const [kind, code] of expected) {
      const decision = evaluateAuditIncidentReviewContract({
        ...buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract(), kind),
        securityReviewerValidated: kind !== "security_anomaly",
        clinicalSafetyReviewerValidated: kind !== "clinical_safety_signal",
        privacyReviewerValidated: kind !== "privacy_lgpd_signal",
        billingReviewerValidated: kind !== "billing_trial_signal",
      });

      assert.equal(decision.decision, "incident_review_blocked");
      assert.ok(decision.blockers.some((item) => item.code === code));
    }

    const clinicalAssessment = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(
        incidentRecoveryContract(),
        "audit_delivery_failure",
        "plan_clinical_safety_review",
      ),
      clinicalSafetyAssessmentPrepared: false,
    });

    assert.ok(
      clinicalAssessment.blockers.some(
        (item) => item.code === "clinical_safety_assessment_missing",
      ),
    );
  });

  test("blocks unsupported incident action kind and severity", () => {
    const decision = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
      reviewAction: "open_real_ticket" as AuditIncidentReviewAction,
      incidentKind: "unknown_incident" as AuditIncidentKind,
      incidentSeverity: "info",
    });

    assert.equal(decision.decision, "incident_review_blocked");
    assert.ok(decision.blockers.some((item) => item.code === "incident_action_invalid"));
    assert.ok(decision.blockers.some((item) => item.code === "incident_kind_invalid"));
    assert.ok(decision.blockers.some((item) => item.code === "incident_severity_invalid"));
  });

  test("blocks unsafe evidence and does not echo raw payload clinical text provider reference PII or credentials", () => {
    const decision = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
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

    assert.equal(decision.decision, "incident_review_blocked");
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

  test("blocks provider runtime ticket notification remediation and clinical business side effects", () => {
    const decision = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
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
      ticketCreationRequested: true,
      incidentRecordWriteRequested: true,
      remediationExecutionRequested: true,
    });

    assert.equal(decision.decision, "incident_review_blocked");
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
      "ticket_creation_requested",
      "incident_record_write_requested",
      "remediation_execution_requested",
    ]) {
      assert.ok(decision.blockers.some((item) => item.code === code));
    }
    assert.equal(decision.incidentReviewExecuted, false);
    assert.equal(decision.incidentRecordCreated, false);
    assert.equal(decision.ticketCreated, false);
    assert.equal(decision.customerNotificationSent, false);
    assert.equal(decision.remediationExecuted, false);
  });

  test("asks before cost credentials real data production customer notification or legal clinical approval", () => {
    const decision = evaluateAuditIncidentReviewContract({
      ...buildDefaultAuditIncidentReviewContractInput(incidentRecoveryContract()),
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
    assert.equal(decision.incidentReviewContractReady, false);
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

function incidentRecoveryContract(): AuditRecoveryContractResult {
  return evaluateAuditRecoveryContract(
    buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "incident_review"),
  );
}

function nonIncidentRecoveryContract(): AuditRecoveryContractResult {
  return evaluateAuditRecoveryContract(
    buildDefaultAuditRecoveryContractInput(deadLetterWorkerContract(), "review_dead_letter"),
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
      id: "ai-incident-fixture",
      organizationId: ORG_ID,
    },
    correlationId: CORRELATION_ID,
    metadata: {
      riskTriggerCode: "unsafe_fixture",
      reasonCode: "clinical_safety_incident_fixture",
    },
  });
}
