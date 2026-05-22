import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditRecoveryContractResult,
  AuditRecoveryPlanCandidate,
} from "./audit-recovery-contract.js";
import type { AuditEventSeverity, AuditSafeMetadata } from "./types.js";

export type AuditIncidentReviewDecision =
  | "incident_review_contract_ready"
  | "incident_review_blocked"
  | "must_ask_user";

export type AuditIncidentKind =
  | "audit_delivery_failure"
  | "security_anomaly"
  | "clinical_safety_signal"
  | "privacy_lgpd_signal"
  | "billing_trial_signal"
  | "operational_reconciliation_gap";

export type AuditIncidentReviewAction =
  | "classify_incident"
  | "plan_containment_review"
  | "plan_timeline_review"
  | "plan_lgpd_triage"
  | "plan_clinical_safety_review"
  | "plan_provider_boundary_review"
  | "plan_postmortem_draft"
  | "close_no_incident";

export type AuditIncidentReviewDisposition =
  | "incident_classification_ready"
  | "containment_review_ready"
  | "timeline_review_ready"
  | "lgpd_triage_ready"
  | "clinical_safety_review_ready"
  | "provider_boundary_review_ready"
  | "postmortem_draft_ready"
  | "no_incident_noop_closed";

export type AuditIncidentReviewBlockerCode =
  | "recovery_contract_not_ready"
  | "recovery_plan_missing"
  | "incident_review_plan_missing"
  | "incident_review_interface_missing"
  | "incident_policy_missing"
  | "reviewer_permission_missing"
  | "reviewer_tenant_scope_missing"
  | "support_grant_time_scope_missing"
  | "justification_code_missing"
  | "original_correlation_missing"
  | "incident_correlation_missing"
  | "idempotency_hash_missing"
  | "current_state_snapshot_missing"
  | "same_tenant_resource_missing"
  | "incident_action_invalid"
  | "incident_kind_invalid"
  | "incident_severity_invalid"
  | "incident_time_window_invalid"
  | "affected_scope_unbounded"
  | "root_cause_taxonomy_missing"
  | "containment_plan_missing"
  | "escalation_policy_missing"
  | "customer_notification_policy_missing"
  | "data_minimization_missing"
  | "lgpd_assessment_missing"
  | "clinical_safety_assessment_missing"
  | "cross_tenant_assessment_missing"
  | "provider_boundary_assessment_missing"
  | "remediation_owner_role_missing"
  | "follow_up_audit_event_missing"
  | "security_reviewer_missing"
  | "clinical_safety_reviewer_missing"
  | "privacy_reviewer_missing"
  | "billing_reviewer_missing"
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
  | "ticket_creation_requested"
  | "incident_record_write_requested"
  | "customer_notification_requires_approval"
  | "remediation_execution_requested"
  | "legal_or_clinical_approval_required"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditIncidentReviewContractInput {
  readonly auditRecoveryContractResult: AuditRecoveryContractResult;
  readonly reviewAction: AuditIncidentReviewAction;
  readonly incidentKind: AuditIncidentKind;
  readonly incidentSeverity: AuditEventSeverity;
  readonly incidentReviewInterfaceDeclared: boolean;
  readonly incidentPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly originalCorrelationPreserved: boolean;
  readonly incidentCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly currentStateSnapshotRedacted: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly incidentTimeWindowMs?: number;
  readonly affectedScopeBounded: boolean;
  readonly rootCauseTaxonomyDeclared: boolean;
  readonly containmentPlanDeclared: boolean;
  readonly escalationPolicyDeclared: boolean;
  readonly customerNotificationPolicyDeclared: boolean;
  readonly dataMinimizationConfirmed: boolean;
  readonly lgpdAssessmentPrepared: boolean;
  readonly clinicalSafetyAssessmentPrepared: boolean;
  readonly crossTenantAssessmentPrepared: boolean;
  readonly providerBoundaryAssessmentPrepared: boolean;
  readonly remediationOwnerRoleAssigned: boolean;
  readonly followUpAuditEventPlanned: boolean;
  readonly securityReviewerValidated?: boolean;
  readonly clinicalSafetyReviewerValidated?: boolean;
  readonly privacyReviewerValidated?: boolean;
  readonly billingReviewerValidated?: boolean;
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
  readonly ticketCreationRequested?: boolean;
  readonly incidentRecordWriteRequested?: boolean;
  readonly customerNotificationRequested?: boolean;
  readonly remediationExecutionRequested?: boolean;
  readonly legalApprovalRequired?: boolean;
  readonly clinicalApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditIncidentReviewBlocker {
  readonly code: AuditIncidentReviewBlockerCode;
  readonly requiredAction: string;
  readonly blocksIncidentReview: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditIncidentReviewPlanCandidate {
  readonly sourceAction: AuditRecoveryPlanCandidate["sourceAction"];
  readonly sourceCategory: AuditRecoveryPlanCandidate["sourceCategory"];
  readonly sourceSeverity: AuditRecoveryPlanCandidate["sourceSeverity"];
  readonly sourceOutcome: AuditRecoveryPlanCandidate["sourceOutcome"];
  readonly targetType: AuditRecoveryPlanCandidate["targetType"];
  readonly recoveryAction: AuditRecoveryPlanCandidate["recoveryAction"];
  readonly recoveryDisposition: AuditRecoveryPlanCandidate["recoveryDisposition"];
  readonly reviewAction: AuditIncidentReviewAction;
  readonly incidentKind: AuditIncidentKind;
  readonly incidentSeverity: AuditEventSeverity;
  readonly incidentDisposition: AuditIncidentReviewDisposition;
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly reviewerPermissionValidated: true;
  readonly reviewerTenantScopeConfirmed: true;
  readonly supportGrantTimeScoped: true;
  readonly justificationCodeProvided: true;
  readonly originalCorrelationPreserved: true;
  readonly incidentCorrelationPrepared: true;
  readonly currentStateSnapshotRedacted: true;
  readonly sameTenantResourceConfirmed: true;
  readonly incidentTimeWindowMs: number;
  readonly affectedScopeBounded: true;
  readonly rootCauseTaxonomyDeclared: true;
  readonly containmentPlanDeclared: true;
  readonly escalationPolicyDeclared: true;
  readonly customerNotificationPolicyDeclared: true;
  readonly dataMinimizationConfirmed: true;
  readonly lgpdAssessmentPrepared: true;
  readonly clinicalSafetyAssessmentPrepared: true;
  readonly crossTenantAssessmentPrepared: true;
  readonly providerBoundaryAssessmentPrepared: true;
  readonly remediationOwnerRoleAssigned: true;
  readonly followUpAuditEventPlanned: true;
  readonly securityReviewerValidated: boolean;
  readonly clinicalSafetyReviewerValidated: boolean;
  readonly privacyReviewerValidated: boolean;
  readonly billingReviewerValidated: boolean;
  readonly incidentReviewExecuted: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
  readonly sideEffectsStarted: false;
  readonly queueJobCreated: false;
  readonly databaseWritePerformed: false;
  readonly externalApiCalled: false;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly payloadIncluded: false;
}

export interface AuditIncidentReviewSafeSummary {
  readonly decision: AuditIncidentReviewDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly recoveryContractReady: boolean;
  readonly incidentReviewContractReady: boolean;
  readonly reviewAction: AuditIncidentReviewAction;
  readonly incidentKind: AuditIncidentKind;
  readonly incidentSeverity: AuditEventSeverity;
  readonly incidentDisposition?: AuditIncidentReviewDisposition;
  readonly incidentReviewInterfaceDeclared: boolean;
  readonly incidentPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly originalCorrelationPreserved: boolean;
  readonly incidentCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly currentStateSnapshotRedacted: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly dataMinimizationConfirmed: boolean;
  readonly affectedScopeBounded: boolean;
  readonly lgpdAssessmentPrepared: boolean;
  readonly clinicalSafetyAssessmentPrepared: boolean;
  readonly crossTenantAssessmentPrepared: boolean;
  readonly providerBoundaryAssessmentPrepared: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly incidentReviewExecuted: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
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

export interface AuditIncidentReviewContractResult {
  readonly decision: AuditIncidentReviewDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly incidentReviewContractReady: boolean;
  readonly incidentReviewExecuted: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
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
  readonly recoveryContractReady: boolean;
  readonly planCandidate?: AuditIncidentReviewPlanCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditIncidentReviewBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditIncidentReviewSafeSummary;
}

export const AUDIT_INCIDENT_REVIEW_CONTRACT_BOUNDARY = {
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
} as const;

const DEFAULT_INCIDENT_TIME_WINDOW_MS = 86_400_000;

const INCIDENT_REVIEW_ACTIONS: readonly AuditIncidentReviewAction[] = [
  "classify_incident",
  "plan_containment_review",
  "plan_timeline_review",
  "plan_lgpd_triage",
  "plan_clinical_safety_review",
  "plan_provider_boundary_review",
  "plan_postmortem_draft",
  "close_no_incident",
];

const INCIDENT_KINDS: readonly AuditIncidentKind[] = [
  "audit_delivery_failure",
  "security_anomaly",
  "clinical_safety_signal",
  "privacy_lgpd_signal",
  "billing_trial_signal",
  "operational_reconciliation_gap",
];

const INCIDENT_SEVERITIES: readonly AuditEventSeverity[] = [
  "warning",
  "high",
  "critical",
];

const BLOCKER_ACTIONS: Record<AuditIncidentReviewBlockerCode, string> = {
  recovery_contract_not_ready:
    "Prepare an approved audit recovery contract before incident review planning.",
  recovery_plan_missing:
    "Provide a minimized recovery plan candidate before incident review planning.",
  incident_review_plan_missing:
    "Use a recovery plan with incident review disposition before incident review planning.",
  incident_review_interface_missing:
    "Declare a provider-free incident review interface before any incident workflow.",
  incident_policy_missing:
    "Define incident classification, containment, escalation and notification policy before planning.",
  reviewer_permission_missing:
    "Validate reviewer permission before incident review planning.",
  reviewer_tenant_scope_missing:
    "Confirm reviewer tenant scope before incident review planning.",
  support_grant_time_scope_missing:
    "Use a time-scoped support grant before incident review planning.",
  justification_code_missing:
    "Require a coded justification before incident review planning.",
  original_correlation_missing:
    "Preserve the original correlation id before incident review planning.",
  incident_correlation_missing:
    "Prepare a new incident correlation id before incident review planning.",
  idempotency_hash_missing:
    "Preserve the tenant-scoped idempotency hash before incident review planning.",
  current_state_snapshot_missing:
    "Prepare only a redacted current state snapshot before incident review planning.",
  same_tenant_resource_missing:
    "Confirm the incident target remains in the same trusted tenant scope before review.",
  incident_action_invalid:
    "Use a supported incident review action before incident review planning.",
  incident_kind_invalid:
    "Use a supported incident kind before incident review planning.",
  incident_severity_invalid:
    "Use warning, high, or critical severity for incident review planning.",
  incident_time_window_invalid:
    "Use a bounded incident review time window before planning.",
  affected_scope_unbounded:
    "Bound affected tenant, system, clinical and provider scope before incident review planning.",
  root_cause_taxonomy_missing:
    "Declare a root-cause taxonomy before incident review planning.",
  containment_plan_missing:
    "Declare a containment plan before incident review planning.",
  escalation_policy_missing:
    "Declare escalation policy before incident review planning.",
  customer_notification_policy_missing:
    "Declare customer notification policy before incident review planning; do not notify in this contract.",
  data_minimization_missing:
    "Confirm data minimization and redaction before incident review planning.",
  lgpd_assessment_missing:
    "Prepare a provider-free LGPD assessment plan before privacy incident review.",
  clinical_safety_assessment_missing:
    "Prepare a provider-free clinical safety assessment plan before clinical incident review.",
  cross_tenant_assessment_missing:
    "Prepare a cross-tenant exposure assessment without confirming foreign tenant existence.",
  provider_boundary_assessment_missing:
    "Prepare a provider-boundary assessment before incident review planning.",
  remediation_owner_role_missing:
    "Assign only a role-based remediation owner before incident review planning.",
  follow_up_audit_event_missing:
    "Plan a follow-up audit event before incident review planning.",
  security_reviewer_missing:
    "Validate a security reviewer for security anomaly incident review.",
  clinical_safety_reviewer_missing:
    "Validate a clinical safety reviewer for clinical safety incident review.",
  privacy_reviewer_missing:
    "Validate a privacy/LGPD reviewer for privacy incident review.",
  billing_reviewer_missing:
    "Validate a billing reviewer for billing or trial incident review.",
  raw_payload_included:
    "Remove raw job, provider, webhook, request, response, file, message, prompt, and tool payloads before incident review planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts, and RAG snippets before incident review planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before incident review planning.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic, and institutional identifiers from incident review metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs, and credentials before incident review planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit incident review contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit incident review contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit incident review contract.",
  queue_dequeue_requested:
    "Do not dequeue real queue jobs from the provider-free audit incident review contract.",
  queue_ack_requested:
    "Do not acknowledge real queue jobs from the provider-free audit incident review contract.",
  database_write_requested:
    "Do not perform database writes in the provider-free audit incident review contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit incident review contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit incident review contract.",
  provider_backed_requested:
    "Keep incident review provider-free until database, ticketing, alerting and notification providers are approved.",
  external_api_requested:
    "Do not call external APIs from the provider-free audit incident review contract.",
  whatsapp_send_requested:
    "Do not send WhatsApp messages from audit incident review.",
  billing_mutation_requested:
    "Do not mutate billing or subscription state from audit incident review.",
  trial_mutation_requested:
    "Do not mutate trial usage, message counters, or access gates from audit incident review.",
  clinical_processing_requested:
    "Do not restart clinical, file, triage, diagnostic, medication, compliance, or image processing from audit incident review.",
  ai_or_rag_requested:
    "Do not call AI, RAG, embeddings, vector DB, or medication tools from audit incident review.",
  ticket_creation_requested:
    "Do not create support tickets from the provider-free audit incident review contract.",
  incident_record_write_requested:
    "Do not write incident records from the provider-free audit incident review contract.",
  customer_notification_requires_approval:
    "Ask the user before notifying customers, DPO, legal, providers or any external party.",
  remediation_execution_requested:
    "Do not execute remediation from the provider-free audit incident review contract.",
  legal_or_clinical_approval_required:
    "Ask the user before any legal, DPO, clinical safety or professional approval step.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, audit or incident data.",
  production_requested:
    "Ask the user before enabling production incident review or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, ticketing, alerting or notification integrations.",
};

export function evaluateAuditIncidentReviewContract(
  input: AuditIncidentReviewContractInput,
): AuditIncidentReviewContractResult {
  const recoveryPlan = input.auditRecoveryContractResult.planCandidate;
  const blockers = buildAuditIncidentReviewBlockers(input, recoveryPlan);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested" ||
    item.code === "customer_notification_requires_approval" ||
    item.code === "legal_or_clinical_approval_required",
  );
  const decision = resolveAuditIncidentReviewDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const incidentReviewContractReady = decision === "incident_review_contract_ready";
  const incidentDisposition = isAuditIncidentReviewAction(input.reviewAction)
    ? resolveAuditIncidentReviewDisposition(input.reviewAction)
    : undefined;
  const planCandidate =
    incidentReviewContractReady && recoveryPlan && incidentDisposition
      ? buildAuditIncidentReviewPlanCandidate(input, recoveryPlan, incidentDisposition)
      : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_incident_review_contract_ready",
    outcome: decision,
    targetFamily: recoveryPlan?.targetType ?? "system_job",
    appendOnly: true,
    correlationId: input.auditRecoveryContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    incidentReviewContractReady,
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
    canUseRealData: false,
    productionAllowed: false,
    recoveryContractReady: input.auditRecoveryContractResult.recoveryContractReady,
    planCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      recoveryContractReady: input.auditRecoveryContractResult.recoveryContractReady,
      incidentReviewContractReady,
      reviewAction: input.reviewAction,
      incidentKind: input.incidentKind,
      incidentSeverity: input.incidentSeverity,
      incidentDisposition: planCandidate?.incidentDisposition,
      incidentReviewInterfaceDeclared: input.incidentReviewInterfaceDeclared,
      incidentPolicyDeclared: input.incidentPolicyDeclared,
      reviewerPermissionValidated: input.reviewerPermissionValidated,
      reviewerTenantScopeConfirmed: input.reviewerTenantScopeConfirmed,
      supportGrantTimeScoped: input.supportGrantTimeScoped,
      justificationCodeProvided: input.justificationCodeProvided,
      originalCorrelationPreserved: input.originalCorrelationPreserved,
      incidentCorrelationPrepared: input.incidentCorrelationPrepared,
      idempotencyHashPreserved: input.idempotencyHashPreserved,
      currentStateSnapshotRedacted: input.currentStateSnapshotRedacted,
      sameTenantResourceConfirmed: input.sameTenantResourceConfirmed,
      dataMinimizationConfirmed: input.dataMinimizationConfirmed,
      affectedScopeBounded: input.affectedScopeBounded,
      lgpdAssessmentPrepared: input.lgpdAssessmentPrepared,
      clinicalSafetyAssessmentPrepared: input.clinicalSafetyAssessmentPrepared,
      crossTenantAssessmentPrepared: input.crossTenantAssessmentPrepared,
      providerBoundaryAssessmentPrepared: input.providerBoundaryAssessmentPrepared,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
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

export function buildDefaultAuditIncidentReviewContractInput(
  auditRecoveryContractResult: AuditRecoveryContractResult,
  incidentKind: AuditIncidentKind = "audit_delivery_failure",
  reviewAction: AuditIncidentReviewAction = "classify_incident",
): AuditIncidentReviewContractInput {
  return {
    auditRecoveryContractResult,
    reviewAction,
    incidentKind,
    incidentSeverity: "high",
    incidentReviewInterfaceDeclared: true,
    incidentPolicyDeclared: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    originalCorrelationPreserved: true,
    incidentCorrelationPrepared: true,
    idempotencyHashPreserved: true,
    currentStateSnapshotRedacted: true,
    sameTenantResourceConfirmed: true,
    incidentTimeWindowMs: DEFAULT_INCIDENT_TIME_WINDOW_MS,
    affectedScopeBounded: true,
    rootCauseTaxonomyDeclared: true,
    containmentPlanDeclared: true,
    escalationPolicyDeclared: true,
    customerNotificationPolicyDeclared: true,
    dataMinimizationConfirmed: true,
    lgpdAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    crossTenantAssessmentPrepared: true,
    providerBoundaryAssessmentPrepared: true,
    remediationOwnerRoleAssigned: true,
    followUpAuditEventPlanned: true,
    securityReviewerValidated: true,
    clinicalSafetyReviewerValidated: true,
    privacyReviewerValidated: true,
    billingReviewerValidated: true,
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
    ticketCreationRequested: false,
    incidentRecordWriteRequested: false,
    customerNotificationRequested: false,
    remediationExecutionRequested: false,
    legalApprovalRequired: false,
    clinicalApprovalRequired: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit recovery contract",
      "incident review policy",
      "redacted current-state snapshot",
    ],
  };
}

function buildAuditIncidentReviewBlockers(
  input: AuditIncidentReviewContractInput,
  recoveryPlan: AuditRecoveryPlanCandidate | undefined,
): readonly AuditIncidentReviewBlocker[] {
  const blockers: AuditIncidentReviewBlocker[] = [];

  if (!input.auditRecoveryContractResult.recoveryContractReady) {
    blockers.push(blocker("recovery_contract_not_ready"));
  }

  if (!recoveryPlan) {
    blockers.push(blocker("recovery_plan_missing"));
  }

  if (recoveryPlan?.recoveryDisposition !== "incident_review_ready") {
    blockers.push(blocker("incident_review_plan_missing"));
  }

  if (!input.incidentReviewInterfaceDeclared) {
    blockers.push(blocker("incident_review_interface_missing"));
  }

  if (!input.incidentPolicyDeclared) {
    blockers.push(blocker("incident_policy_missing"));
  }

  if (!input.reviewerPermissionValidated) {
    blockers.push(blocker("reviewer_permission_missing"));
  }

  if (!input.reviewerTenantScopeConfirmed) {
    blockers.push(blocker("reviewer_tenant_scope_missing"));
  }

  if (!input.supportGrantTimeScoped) {
    blockers.push(blocker("support_grant_time_scope_missing"));
  }

  if (!input.justificationCodeProvided) {
    blockers.push(blocker("justification_code_missing"));
  }

  if (!input.originalCorrelationPreserved || recoveryPlan?.hasCorrelationId !== true) {
    blockers.push(blocker("original_correlation_missing"));
  }

  if (!input.incidentCorrelationPrepared) {
    blockers.push(blocker("incident_correlation_missing"));
  }

  if (!input.idempotencyHashPreserved || recoveryPlan?.hasIdempotencyHash !== true) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (!input.currentStateSnapshotRedacted) {
    blockers.push(blocker("current_state_snapshot_missing"));
  }

  if (!input.sameTenantResourceConfirmed) {
    blockers.push(blocker("same_tenant_resource_missing"));
  }

  if (!isAuditIncidentReviewAction(input.reviewAction)) {
    blockers.push(blocker("incident_action_invalid"));
  }

  if (!isAuditIncidentKind(input.incidentKind)) {
    blockers.push(blocker("incident_kind_invalid"));
  }

  if (!isAuditIncidentSeverity(input.incidentSeverity)) {
    blockers.push(blocker("incident_severity_invalid"));
  }

  if (!isValidIncidentTimeWindow(input.incidentTimeWindowMs)) {
    blockers.push(blocker("incident_time_window_invalid"));
  }

  blockers.push(...buildPolicyBlockers(input));
  blockers.push(...buildSpecialistReviewerBlockers(input));
  blockers.push(...buildUnsafeSurfaceBlockers(input));
  blockers.push(...buildRuntimeBlockers(input));

  return blockers;
}

function buildPolicyBlockers(
  input: AuditIncidentReviewContractInput,
): readonly AuditIncidentReviewBlocker[] {
  const blockers: AuditIncidentReviewBlocker[] = [];

  if (!input.affectedScopeBounded) {
    blockers.push(blocker("affected_scope_unbounded"));
  }

  if (!input.rootCauseTaxonomyDeclared) {
    blockers.push(blocker("root_cause_taxonomy_missing"));
  }

  if (!input.containmentPlanDeclared) {
    blockers.push(blocker("containment_plan_missing"));
  }

  if (!input.escalationPolicyDeclared) {
    blockers.push(blocker("escalation_policy_missing"));
  }

  if (!input.customerNotificationPolicyDeclared) {
    blockers.push(blocker("customer_notification_policy_missing"));
  }

  if (!input.dataMinimizationConfirmed) {
    blockers.push(blocker("data_minimization_missing"));
  }

  if (requiresLgpdAssessment(input) && !input.lgpdAssessmentPrepared) {
    blockers.push(blocker("lgpd_assessment_missing"));
  }

  if (requiresClinicalSafetyAssessment(input) && !input.clinicalSafetyAssessmentPrepared) {
    blockers.push(blocker("clinical_safety_assessment_missing"));
  }

  if (!input.crossTenantAssessmentPrepared) {
    blockers.push(blocker("cross_tenant_assessment_missing"));
  }

  if (!input.providerBoundaryAssessmentPrepared) {
    blockers.push(blocker("provider_boundary_assessment_missing"));
  }

  if (!input.remediationOwnerRoleAssigned) {
    blockers.push(blocker("remediation_owner_role_missing"));
  }

  if (!input.followUpAuditEventPlanned) {
    blockers.push(blocker("follow_up_audit_event_missing"));
  }

  return blockers;
}

function buildSpecialistReviewerBlockers(
  input: AuditIncidentReviewContractInput,
): readonly AuditIncidentReviewBlocker[] {
  const blockers: AuditIncidentReviewBlocker[] = [];

  if (input.incidentKind === "security_anomaly" && input.securityReviewerValidated !== true) {
    blockers.push(blocker("security_reviewer_missing"));
  }

  if (
    input.incidentKind === "clinical_safety_signal" &&
    input.clinicalSafetyReviewerValidated !== true
  ) {
    blockers.push(blocker("clinical_safety_reviewer_missing"));
  }

  if (input.incidentKind === "privacy_lgpd_signal" && input.privacyReviewerValidated !== true) {
    blockers.push(blocker("privacy_reviewer_missing"));
  }

  if (input.incidentKind === "billing_trial_signal" && input.billingReviewerValidated !== true) {
    blockers.push(blocker("billing_reviewer_missing"));
  }

  return blockers;
}

function buildUnsafeSurfaceBlockers(
  input: AuditIncidentReviewContractInput,
): readonly AuditIncidentReviewBlocker[] {
  const blockers: AuditIncidentReviewBlocker[] = [];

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
  input: AuditIncidentReviewContractInput,
): readonly AuditIncidentReviewBlocker[] {
  const blockers: AuditIncidentReviewBlocker[] = [];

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

  if (input.ticketCreationRequested) {
    blockers.push(blocker("ticket_creation_requested"));
  }

  if (input.incidentRecordWriteRequested) {
    blockers.push(blocker("incident_record_write_requested"));
  }

  if (input.customerNotificationRequested) {
    blockers.push(blocker("customer_notification_requires_approval"));
  }

  if (input.remediationExecutionRequested) {
    blockers.push(blocker("remediation_execution_requested"));
  }

  if (input.legalApprovalRequired || input.clinicalApprovalRequired) {
    blockers.push(blocker("legal_or_clinical_approval_required"));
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

function buildAuditIncidentReviewPlanCandidate(
  input: AuditIncidentReviewContractInput,
  recoveryPlan: AuditRecoveryPlanCandidate,
  incidentDisposition: AuditIncidentReviewDisposition,
): AuditIncidentReviewPlanCandidate {
  return {
    sourceAction: recoveryPlan.sourceAction,
    sourceCategory: recoveryPlan.sourceCategory,
    sourceSeverity: recoveryPlan.sourceSeverity,
    sourceOutcome: recoveryPlan.sourceOutcome,
    targetType: recoveryPlan.targetType,
    recoveryAction: recoveryPlan.recoveryAction,
    recoveryDisposition: recoveryPlan.recoveryDisposition,
    reviewAction: input.reviewAction,
    incidentKind: input.incidentKind,
    incidentSeverity: input.incidentSeverity,
    incidentDisposition,
    hasOrganizationScope: recoveryPlan.hasOrganizationScope,
    hasCorrelationId: recoveryPlan.hasCorrelationId,
    hasIdempotencyHash: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    originalCorrelationPreserved: true,
    incidentCorrelationPrepared: true,
    currentStateSnapshotRedacted: true,
    sameTenantResourceConfirmed: true,
    incidentTimeWindowMs: input.incidentTimeWindowMs ?? DEFAULT_INCIDENT_TIME_WINDOW_MS,
    affectedScopeBounded: true,
    rootCauseTaxonomyDeclared: true,
    containmentPlanDeclared: true,
    escalationPolicyDeclared: true,
    customerNotificationPolicyDeclared: true,
    dataMinimizationConfirmed: true,
    lgpdAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    crossTenantAssessmentPrepared: true,
    providerBoundaryAssessmentPrepared: true,
    remediationOwnerRoleAssigned: true,
    followUpAuditEventPlanned: true,
    securityReviewerValidated: input.securityReviewerValidated === true,
    clinicalSafetyReviewerValidated: input.clinicalSafetyReviewerValidated === true,
    privacyReviewerValidated: input.privacyReviewerValidated === true,
    billingReviewerValidated: input.billingReviewerValidated === true,
    incidentReviewExecuted: false,
    incidentRecordCreated: false,
    ticketCreated: false,
    customerNotificationSent: false,
    remediationExecuted: false,
    sideEffectsStarted: false,
    queueJobCreated: false,
    databaseWritePerformed: false,
    externalApiCalled: false,
    metadataRedacted: recoveryPlan.metadataRedacted,
    payloadIncluded: false,
  };
}

function resolveAuditIncidentReviewDisposition(
  action: AuditIncidentReviewAction,
): AuditIncidentReviewDisposition {
  if (action === "plan_containment_review") {
    return "containment_review_ready";
  }

  if (action === "plan_timeline_review") {
    return "timeline_review_ready";
  }

  if (action === "plan_lgpd_triage") {
    return "lgpd_triage_ready";
  }

  if (action === "plan_clinical_safety_review") {
    return "clinical_safety_review_ready";
  }

  if (action === "plan_provider_boundary_review") {
    return "provider_boundary_review_ready";
  }

  if (action === "plan_postmortem_draft") {
    return "postmortem_draft_ready";
  }

  if (action === "close_no_incident") {
    return "no_incident_noop_closed";
  }

  return "incident_classification_ready";
}

function isAuditIncidentReviewAction(value: unknown): value is AuditIncidentReviewAction {
  return (
    typeof value === "string" &&
    INCIDENT_REVIEW_ACTIONS.includes(value as AuditIncidentReviewAction)
  );
}

function isAuditIncidentKind(value: unknown): value is AuditIncidentKind {
  return typeof value === "string" && INCIDENT_KINDS.includes(value as AuditIncidentKind);
}

function requiresLgpdAssessment(input: AuditIncidentReviewContractInput): boolean {
  return input.incidentKind === "privacy_lgpd_signal" || input.reviewAction === "plan_lgpd_triage";
}

function requiresClinicalSafetyAssessment(input: AuditIncidentReviewContractInput): boolean {
  return (
    input.incidentKind === "clinical_safety_signal" ||
    input.reviewAction === "plan_clinical_safety_review"
  );
}

function isAuditIncidentSeverity(value: unknown): value is AuditEventSeverity {
  return typeof value === "string" && INCIDENT_SEVERITIES.includes(value as AuditEventSeverity);
}

function isValidIncidentTimeWindow(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_592_000_000;
}

function resolveAuditIncidentReviewDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditIncidentReviewDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "incident_review_blocked";
  }

  return "incident_review_contract_ready";
}

function blocker(code: AuditIncidentReviewBlockerCode): AuditIncidentReviewBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksIncidentReview: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
