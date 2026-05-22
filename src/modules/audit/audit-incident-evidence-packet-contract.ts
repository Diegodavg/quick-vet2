import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditIncidentTimelineContractResult,
  AuditIncidentTimelinePlanCandidate,
} from "./audit-incident-timeline-contract.js";
import type { AuditSafeMetadata } from "./types.js";

export type AuditIncidentEvidencePacketDecision =
  | "incident_evidence_packet_contract_ready"
  | "incident_evidence_packet_blocked"
  | "must_ask_user";

export type AuditIncidentEvidencePacketAction =
  | "assemble_minimal_evidence_packet"
  | "plan_security_handoff_packet"
  | "plan_lgpd_handoff_packet"
  | "plan_clinical_safety_handoff_packet"
  | "plan_provider_boundary_handoff_packet"
  | "plan_billing_trial_handoff_packet"
  | "plan_postmortem_evidence_packet"
  | "close_evidence_packet_noop";

export type AuditIncidentEvidencePacketDisposition =
  | "minimal_evidence_packet_ready"
  | "security_handoff_packet_ready"
  | "lgpd_handoff_packet_ready"
  | "clinical_safety_handoff_packet_ready"
  | "provider_boundary_handoff_packet_ready"
  | "billing_trial_handoff_packet_ready"
  | "postmortem_evidence_packet_ready"
  | "evidence_packet_noop_closed";

export type AuditIncidentEvidencePacketBlockerCode =
  | "timeline_contract_not_ready"
  | "timeline_plan_missing"
  | "timeline_packet_not_ready"
  | "evidence_packet_interface_missing"
  | "evidence_packet_policy_missing"
  | "reviewer_permission_missing"
  | "reviewer_tenant_scope_missing"
  | "support_grant_time_scope_missing"
  | "justification_code_missing"
  | "incident_correlation_missing"
  | "timeline_correlation_missing"
  | "evidence_packet_correlation_missing"
  | "idempotency_hash_missing"
  | "same_tenant_resource_missing"
  | "packet_scope_unbounded"
  | "recipient_role_missing"
  | "handoff_purpose_missing"
  | "packet_action_invalid"
  | "packet_review_window_invalid"
  | "packet_items_invalid"
  | "redacted_timeline_summary_missing"
  | "redacted_incident_summary_missing"
  | "source_manifest_missing"
  | "evidence_minimization_missing"
  | "redacted_finding_codes_missing"
  | "redacted_evidence_index_missing"
  | "tenant_scoped_hashes_missing"
  | "raw_files_disabled_missing"
  | "export_disabled_missing"
  | "retention_policy_missing"
  | "access_policy_missing"
  | "append_only_follow_up_missing"
  | "security_assessment_missing"
  | "lgpd_assessment_missing"
  | "clinical_safety_assessment_missing"
  | "provider_boundary_assessment_missing"
  | "billing_trial_assessment_missing"
  | "security_reviewer_missing"
  | "privacy_reviewer_missing"
  | "clinical_safety_reviewer_missing"
  | "provider_boundary_reviewer_missing"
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
  | "database_read_requested"
  | "database_write_requested"
  | "audit_store_query_requested"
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
  | "file_export_requested"
  | "pdf_export_requested"
  | "evidence_export_requested"
  | "customer_notification_requires_approval"
  | "remediation_execution_requested"
  | "legal_or_clinical_approval_required"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditIncidentEvidencePacketContractInput {
  readonly auditIncidentTimelineContractResult: AuditIncidentTimelineContractResult;
  readonly packetAction: AuditIncidentEvidencePacketAction;
  readonly evidencePacketInterfaceDeclared: boolean;
  readonly evidencePacketPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly incidentCorrelationPreserved: boolean;
  readonly timelineCorrelationPreserved: boolean;
  readonly evidencePacketCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly packetScopeBounded: boolean;
  readonly recipientRoleDeclared: boolean;
  readonly handoffPurposeDeclared: boolean;
  readonly packetReviewWindowMs?: number;
  readonly maxPacketItems?: number;
  readonly redactedTimelineSummaryPrepared: boolean;
  readonly redactedIncidentSummaryPrepared: boolean;
  readonly sourceManifestPrepared: boolean;
  readonly evidenceMinimizationConfirmed: boolean;
  readonly redactedFindingCodesPrepared: boolean;
  readonly redactedEvidenceIndexPrepared: boolean;
  readonly tenantScopedHashesOnly: boolean;
  readonly noRawFilesAttached: boolean;
  readonly noExportFileCreated: boolean;
  readonly retentionPolicyDeclared: boolean;
  readonly accessPolicyDeclared: boolean;
  readonly appendOnlyFollowUpPlanned: boolean;
  readonly securityAssessmentPrepared: boolean;
  readonly lgpdAssessmentPrepared: boolean;
  readonly clinicalSafetyAssessmentPrepared: boolean;
  readonly providerBoundaryAssessmentPrepared: boolean;
  readonly billingTrialAssessmentPrepared: boolean;
  readonly securityReviewerValidated?: boolean;
  readonly privacyReviewerValidated?: boolean;
  readonly clinicalSafetyReviewerValidated?: boolean;
  readonly providerBoundaryReviewerValidated?: boolean;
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
  readonly databaseReadRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly auditStoreQueryRequested?: boolean;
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
  readonly fileExportRequested?: boolean;
  readonly pdfExportRequested?: boolean;
  readonly evidenceExportRequested?: boolean;
  readonly customerNotificationRequested?: boolean;
  readonly remediationExecutionRequested?: boolean;
  readonly legalApprovalRequired?: boolean;
  readonly clinicalApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditIncidentEvidencePacketBlocker {
  readonly code: AuditIncidentEvidencePacketBlockerCode;
  readonly requiredAction: string;
  readonly blocksEvidencePacket: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditIncidentEvidencePacketPlanCandidate {
  readonly sourceAction: AuditIncidentTimelinePlanCandidate["sourceAction"];
  readonly sourceCategory: AuditIncidentTimelinePlanCandidate["sourceCategory"];
  readonly sourceSeverity: AuditIncidentTimelinePlanCandidate["sourceSeverity"];
  readonly sourceOutcome: AuditIncidentTimelinePlanCandidate["sourceOutcome"];
  readonly targetType: AuditIncidentTimelinePlanCandidate["targetType"];
  readonly incidentKind: AuditIncidentTimelinePlanCandidate["incidentKind"];
  readonly incidentSeverity: AuditIncidentTimelinePlanCandidate["incidentSeverity"];
  readonly incidentDisposition: AuditIncidentTimelinePlanCandidate["incidentDisposition"];
  readonly timelineAction: AuditIncidentTimelinePlanCandidate["timelineAction"];
  readonly timelineDisposition: AuditIncidentTimelinePlanCandidate["timelineDisposition"];
  readonly packetAction: AuditIncidentEvidencePacketAction;
  readonly packetDisposition: AuditIncidentEvidencePacketDisposition;
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly reviewerPermissionValidated: true;
  readonly reviewerTenantScopeConfirmed: true;
  readonly supportGrantTimeScoped: true;
  readonly justificationCodeProvided: true;
  readonly incidentCorrelationPreserved: true;
  readonly timelineCorrelationPreserved: true;
  readonly evidencePacketCorrelationPrepared: true;
  readonly sameTenantResourceConfirmed: true;
  readonly packetScopeBounded: true;
  readonly recipientRoleDeclared: true;
  readonly handoffPurposeDeclared: true;
  readonly packetReviewWindowMs: number;
  readonly maxPacketItems: number;
  readonly redactedTimelineSummaryPrepared: true;
  readonly redactedIncidentSummaryPrepared: true;
  readonly sourceManifestPrepared: true;
  readonly evidenceMinimizationConfirmed: true;
  readonly redactedFindingCodesPrepared: true;
  readonly redactedEvidenceIndexPrepared: true;
  readonly tenantScopedHashesOnly: true;
  readonly noRawFilesAttached: true;
  readonly noExportFileCreated: true;
  readonly retentionPolicyDeclared: true;
  readonly accessPolicyDeclared: true;
  readonly appendOnlyFollowUpPlanned: true;
  readonly securityAssessmentPrepared: true;
  readonly lgpdAssessmentPrepared: true;
  readonly clinicalSafetyAssessmentPrepared: true;
  readonly providerBoundaryAssessmentPrepared: true;
  readonly billingTrialAssessmentPrepared: true;
  readonly securityReviewerValidated: boolean;
  readonly privacyReviewerValidated: boolean;
  readonly clinicalSafetyReviewerValidated: boolean;
  readonly providerBoundaryReviewerValidated: boolean;
  readonly billingReviewerValidated: boolean;
  readonly evidencePacketCreated: false;
  readonly evidenceExportCreated: false;
  readonly rawFileAttached: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
  readonly sideEffectsStarted: false;
  readonly queueJobCreated: false;
  readonly externalApiCalled: false;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly payloadIncluded: false;
}

export interface AuditIncidentEvidencePacketSafeSummary {
  readonly decision: AuditIncidentEvidencePacketDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly timelineContractReady: boolean;
  readonly evidencePacketContractReady: boolean;
  readonly packetAction: AuditIncidentEvidencePacketAction;
  readonly packetDisposition?: AuditIncidentEvidencePacketDisposition;
  readonly evidencePacketInterfaceDeclared: boolean;
  readonly evidencePacketPolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly incidentCorrelationPreserved: boolean;
  readonly timelineCorrelationPreserved: boolean;
  readonly evidencePacketCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly packetScopeBounded: boolean;
  readonly recipientRoleDeclared: boolean;
  readonly handoffPurposeDeclared: boolean;
  readonly redactedTimelineSummaryPrepared: boolean;
  readonly redactedIncidentSummaryPrepared: boolean;
  readonly sourceManifestPrepared: boolean;
  readonly evidenceMinimizationConfirmed: boolean;
  readonly redactedFindingCodesPrepared: boolean;
  readonly redactedEvidenceIndexPrepared: boolean;
  readonly tenantScopedHashesOnly: boolean;
  readonly noRawFilesAttached: boolean;
  readonly noExportFileCreated: boolean;
  readonly retentionPolicyDeclared: boolean;
  readonly accessPolicyDeclared: boolean;
  readonly appendOnlyFollowUpPlanned: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly evidencePacketCreated: false;
  readonly evidenceExportCreated: false;
  readonly rawFileAttached: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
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

export interface AuditIncidentEvidencePacketContractResult {
  readonly decision: AuditIncidentEvidencePacketDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly evidencePacketContractReady: boolean;
  readonly evidencePacketCreated: false;
  readonly evidenceExportCreated: false;
  readonly rawFileAttached: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly incidentRecordCreated: false;
  readonly ticketCreated: false;
  readonly customerNotificationSent: false;
  readonly remediationExecuted: false;
  readonly queueJobCreated: false;
  readonly externalApiCalled: false;
  readonly clinicalSideEffectStarted: false;
  readonly billingMutationPerformed: false;
  readonly trialMutationPerformed: false;
  readonly whatsappSendPerformed: false;
  readonly aiOrRagCalled: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly timelineContractReady: boolean;
  readonly planCandidate?: AuditIncidentEvidencePacketPlanCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditIncidentEvidencePacketBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditIncidentEvidencePacketSafeSummary;
}

export const AUDIT_INCIDENT_EVIDENCE_PACKET_CONTRACT_BOUNDARY = {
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
} as const;

const DEFAULT_PACKET_REVIEW_WINDOW_MS = 604_800_000;
const DEFAULT_MAX_PACKET_ITEMS = 25;
const MAX_PACKET_ITEMS = 100;

const EVIDENCE_PACKET_ACTIONS: readonly AuditIncidentEvidencePacketAction[] = [
  "assemble_minimal_evidence_packet",
  "plan_security_handoff_packet",
  "plan_lgpd_handoff_packet",
  "plan_clinical_safety_handoff_packet",
  "plan_provider_boundary_handoff_packet",
  "plan_billing_trial_handoff_packet",
  "plan_postmortem_evidence_packet",
  "close_evidence_packet_noop",
];

const BLOCKER_ACTIONS: Record<AuditIncidentEvidencePacketBlockerCode, string> = {
  timeline_contract_not_ready:
    "Prepare an approved redacted incident timeline contract before evidence packet planning.",
  timeline_plan_missing:
    "Provide a minimized timeline plan candidate before evidence packet planning.",
  timeline_packet_not_ready:
    "Use a timeline plan with redacted timeline disposition before evidence packet planning.",
  evidence_packet_interface_missing:
    "Declare a provider-free incident evidence packet interface before planning handoff.",
  evidence_packet_policy_missing:
    "Define evidence packet minimization, retention, access and no-export policy before handoff.",
  reviewer_permission_missing:
    "Validate reviewer permission before incident evidence packet planning.",
  reviewer_tenant_scope_missing:
    "Confirm reviewer tenant scope before incident evidence packet planning.",
  support_grant_time_scope_missing:
    "Use a time-scoped support grant before incident evidence packet planning.",
  justification_code_missing:
    "Require a coded justification before incident evidence packet planning.",
  incident_correlation_missing:
    "Preserve incident correlation before incident evidence packet planning.",
  timeline_correlation_missing:
    "Preserve timeline correlation before incident evidence packet planning.",
  evidence_packet_correlation_missing:
    "Prepare a new evidence packet correlation before incident evidence packet planning.",
  idempotency_hash_missing:
    "Preserve the tenant-scoped idempotency hash before incident evidence packet planning.",
  same_tenant_resource_missing:
    "Confirm evidence packet resources remain in the same trusted tenant scope before review.",
  packet_scope_unbounded:
    "Bound the evidence packet scope to approved redacted incident metadata.",
  recipient_role_missing:
    "Declare the internal recipient role before evidence handoff planning.",
  handoff_purpose_missing:
    "Declare the handoff purpose before evidence packet planning.",
  packet_action_invalid:
    "Use a supported evidence packet action before incident evidence packet planning.",
  packet_review_window_invalid:
    "Use a bounded evidence packet review window before handoff planning.",
  packet_items_invalid:
    "Use a bounded evidence packet item count before handoff planning.",
  redacted_timeline_summary_missing:
    "Prepare a redacted timeline summary before evidence packet planning.",
  redacted_incident_summary_missing:
    "Prepare a redacted incident summary before evidence packet planning.",
  source_manifest_missing:
    "Prepare a minimized source manifest with only codes, hashes and safe metadata.",
  evidence_minimization_missing:
    "Confirm evidence minimization before evidence packet planning.",
  redacted_finding_codes_missing:
    "Prepare redacted finding codes before evidence packet planning.",
  redacted_evidence_index_missing:
    "Prepare a redacted evidence index before evidence packet planning.",
  tenant_scoped_hashes_missing:
    "Use tenant-scoped hashes instead of raw ids before evidence packet planning.",
  raw_files_disabled_missing:
    "Keep raw files detached from the provider-free evidence packet contract.",
  export_disabled_missing:
    "Keep file, PDF and evidence export disabled in this provider-free contract.",
  retention_policy_missing:
    "Declare evidence retention policy before handoff planning.",
  access_policy_missing:
    "Declare access policy and role limits before handoff planning.",
  append_only_follow_up_missing:
    "Plan append-only follow-up audit events before evidence handoff.",
  security_assessment_missing:
    "Prepare a provider-free security assessment before evidence packet planning.",
  lgpd_assessment_missing:
    "Prepare a provider-free LGPD assessment before evidence packet planning.",
  clinical_safety_assessment_missing:
    "Prepare a provider-free clinical safety assessment before evidence packet planning.",
  provider_boundary_assessment_missing:
    "Prepare a provider boundary assessment before evidence packet planning.",
  billing_trial_assessment_missing:
    "Prepare a billing and trial assessment before evidence packet planning.",
  security_reviewer_missing:
    "Validate a security reviewer before security handoff packet planning.",
  privacy_reviewer_missing:
    "Validate a privacy/LGPD reviewer before LGPD handoff packet planning.",
  clinical_safety_reviewer_missing:
    "Validate a clinical safety reviewer before clinical safety handoff packet planning.",
  provider_boundary_reviewer_missing:
    "Validate a provider-boundary reviewer before provider handoff packet planning.",
  billing_reviewer_missing:
    "Validate a billing reviewer before billing/trial handoff packet planning.",
  raw_payload_included:
    "Remove raw audit, dead-letter, job, provider, webhook, request, response, file, message, prompt and tool payloads before evidence packet planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts and RAG snippets before evidence packet planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before evidence packet planning.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic and institutional identifiers from evidence packet metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs and credentials before evidence packet planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit incident evidence packet contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit incident evidence packet contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit incident evidence packet contract.",
  queue_dequeue_requested:
    "Do not dequeue real queue jobs from the provider-free audit incident evidence packet contract.",
  queue_ack_requested:
    "Do not acknowledge real queue jobs from the provider-free audit incident evidence packet contract.",
  database_read_requested:
    "Do not read database records from the provider-free audit incident evidence packet contract.",
  database_write_requested:
    "Do not write database records from the provider-free audit incident evidence packet contract.",
  audit_store_query_requested:
    "Do not query real audit storage from the provider-free audit incident evidence packet contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit incident evidence packet contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit incident evidence packet contract.",
  provider_backed_requested:
    "Keep evidence packet planning provider-free until audit storage, database and export providers are approved.",
  external_api_requested:
    "Do not call external APIs from the provider-free audit incident evidence packet contract.",
  whatsapp_send_requested:
    "Do not send WhatsApp messages from evidence packet planning.",
  billing_mutation_requested:
    "Do not mutate billing or subscription state from evidence packet planning.",
  trial_mutation_requested:
    "Do not mutate trial usage, message counters or access state from evidence packet planning.",
  clinical_processing_requested:
    "Do not run clinical processing from evidence packet planning.",
  ai_or_rag_requested:
    "Do not call AI, RAG, embeddings or tools from evidence packet planning.",
  ticket_creation_requested:
    "Do not create support tickets from the provider-free evidence packet contract.",
  incident_record_write_requested:
    "Do not write incident records from the provider-free evidence packet contract.",
  file_export_requested:
    "Do not export files from the provider-free evidence packet contract.",
  pdf_export_requested:
    "Do not export PDFs from the provider-free evidence packet contract.",
  evidence_export_requested:
    "Do not create evidence packet exports from the provider-free evidence packet contract.",
  customer_notification_requires_approval:
    "Ask the user before notifying customers, DPO, legal, providers or external parties.",
  remediation_execution_requested:
    "Do not execute remediation from evidence packet planning.",
  legal_or_clinical_approval_required:
    "Ask the user before any step that requires legal or clinical approval.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, audit or incident data.",
  production_requested:
    "Ask the user before running evidence packet planning in production.",
  cost_or_credentials_required:
    "Ask the user before using paid providers, live credentials, hosted databases, queues, storage, ticketing, alerting, export or notification integrations.",
};

export function evaluateAuditIncidentEvidencePacketContract(
  input: AuditIncidentEvidencePacketContractInput,
): AuditIncidentEvidencePacketContractResult {
  const timelinePlan = input.auditIncidentTimelineContractResult.planCandidate;
  const blockers = buildAuditIncidentEvidencePacketBlockers(input, timelinePlan);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested" ||
    item.code === "customer_notification_requires_approval" ||
    item.code === "legal_or_clinical_approval_required",
  );
  const decision = resolveAuditIncidentEvidencePacketDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const evidencePacketContractReady =
    decision === "incident_evidence_packet_contract_ready";
  const packetDisposition = isAuditIncidentEvidencePacketAction(input.packetAction)
    ? resolveAuditIncidentEvidencePacketDisposition(input.packetAction)
    : undefined;
  const planCandidate =
    evidencePacketContractReady && timelinePlan && packetDisposition
      ? buildAuditIncidentEvidencePacketPlanCandidate(input, timelinePlan, packetDisposition)
      : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_incident_evidence_packet_contract_ready",
    outcome: decision,
    targetFamily: timelinePlan?.targetType ?? "system_job",
    appendOnly: true,
    correlationId:
      input.auditIncidentTimelineContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    evidencePacketContractReady,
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
    canUseRealData: false,
    productionAllowed: false,
    timelineContractReady: input.auditIncidentTimelineContractResult.timelineContractReady,
    planCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      timelineContractReady: input.auditIncidentTimelineContractResult.timelineContractReady,
      evidencePacketContractReady,
      packetAction: input.packetAction,
      packetDisposition: planCandidate?.packetDisposition,
      evidencePacketInterfaceDeclared: input.evidencePacketInterfaceDeclared,
      evidencePacketPolicyDeclared: input.evidencePacketPolicyDeclared,
      reviewerPermissionValidated: input.reviewerPermissionValidated,
      reviewerTenantScopeConfirmed: input.reviewerTenantScopeConfirmed,
      supportGrantTimeScoped: input.supportGrantTimeScoped,
      justificationCodeProvided: input.justificationCodeProvided,
      incidentCorrelationPreserved: input.incidentCorrelationPreserved,
      timelineCorrelationPreserved: input.timelineCorrelationPreserved,
      evidencePacketCorrelationPrepared: input.evidencePacketCorrelationPrepared,
      idempotencyHashPreserved: input.idempotencyHashPreserved,
      sameTenantResourceConfirmed: input.sameTenantResourceConfirmed,
      packetScopeBounded: input.packetScopeBounded,
      recipientRoleDeclared: input.recipientRoleDeclared,
      handoffPurposeDeclared: input.handoffPurposeDeclared,
      redactedTimelineSummaryPrepared: input.redactedTimelineSummaryPrepared,
      redactedIncidentSummaryPrepared: input.redactedIncidentSummaryPrepared,
      sourceManifestPrepared: input.sourceManifestPrepared,
      evidenceMinimizationConfirmed: input.evidenceMinimizationConfirmed,
      redactedFindingCodesPrepared: input.redactedFindingCodesPrepared,
      redactedEvidenceIndexPrepared: input.redactedEvidenceIndexPrepared,
      tenantScopedHashesOnly: input.tenantScopedHashesOnly,
      noRawFilesAttached: input.noRawFilesAttached,
      noExportFileCreated: input.noExportFileCreated,
      retentionPolicyDeclared: input.retentionPolicyDeclared,
      accessPolicyDeclared: input.accessPolicyDeclared,
      appendOnlyFollowUpPlanned: input.appendOnlyFollowUpPlanned,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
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

export function buildDefaultAuditIncidentEvidencePacketContractInput(
  auditIncidentTimelineContractResult: AuditIncidentTimelineContractResult,
  packetAction: AuditIncidentEvidencePacketAction = "assemble_minimal_evidence_packet",
): AuditIncidentEvidencePacketContractInput {
  return {
    auditIncidentTimelineContractResult,
    packetAction,
    evidencePacketInterfaceDeclared: true,
    evidencePacketPolicyDeclared: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    incidentCorrelationPreserved: true,
    timelineCorrelationPreserved: true,
    evidencePacketCorrelationPrepared: true,
    idempotencyHashPreserved: true,
    sameTenantResourceConfirmed: true,
    packetScopeBounded: true,
    recipientRoleDeclared: true,
    handoffPurposeDeclared: true,
    packetReviewWindowMs: DEFAULT_PACKET_REVIEW_WINDOW_MS,
    maxPacketItems: DEFAULT_MAX_PACKET_ITEMS,
    redactedTimelineSummaryPrepared: true,
    redactedIncidentSummaryPrepared: true,
    sourceManifestPrepared: true,
    evidenceMinimizationConfirmed: true,
    redactedFindingCodesPrepared: true,
    redactedEvidenceIndexPrepared: true,
    tenantScopedHashesOnly: true,
    noRawFilesAttached: true,
    noExportFileCreated: true,
    retentionPolicyDeclared: true,
    accessPolicyDeclared: true,
    appendOnlyFollowUpPlanned: true,
    securityAssessmentPrepared: true,
    lgpdAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    providerBoundaryAssessmentPrepared: true,
    billingTrialAssessmentPrepared: true,
    securityReviewerValidated: true,
    privacyReviewerValidated: true,
    clinicalSafetyReviewerValidated: true,
    providerBoundaryReviewerValidated: true,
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
    databaseReadRequested: false,
    databaseWriteRequested: false,
    auditStoreQueryRequested: false,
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
    fileExportRequested: false,
    pdfExportRequested: false,
    evidenceExportRequested: false,
    customerNotificationRequested: false,
    remediationExecutionRequested: false,
    legalApprovalRequired: false,
    clinicalApprovalRequired: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "redacted incident timeline",
      "metadata-only source manifest",
      "tenant-scoped evidence hashes",
    ],
  };
}

function buildAuditIncidentEvidencePacketBlockers(
  input: AuditIncidentEvidencePacketContractInput,
  timelinePlan: AuditIncidentTimelinePlanCandidate | undefined,
): readonly AuditIncidentEvidencePacketBlocker[] {
  const blockers: AuditIncidentEvidencePacketBlocker[] = [];

  if (!input.auditIncidentTimelineContractResult.timelineContractReady) {
    blockers.push(blocker("timeline_contract_not_ready"));
  }

  if (!timelinePlan) {
    blockers.push(blocker("timeline_plan_missing"));
  }

  if (timelinePlan?.timelineDisposition !== "redacted_timeline_ready") {
    blockers.push(blocker("timeline_packet_not_ready"));
  }

  if (!input.evidencePacketInterfaceDeclared) {
    blockers.push(blocker("evidence_packet_interface_missing"));
  }

  if (!input.evidencePacketPolicyDeclared) {
    blockers.push(blocker("evidence_packet_policy_missing"));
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

  if (!input.incidentCorrelationPreserved || timelinePlan?.hasCorrelationId !== true) {
    blockers.push(blocker("incident_correlation_missing"));
  }

  if (!input.timelineCorrelationPreserved) {
    blockers.push(blocker("timeline_correlation_missing"));
  }

  if (!input.evidencePacketCorrelationPrepared) {
    blockers.push(blocker("evidence_packet_correlation_missing"));
  }

  if (!input.idempotencyHashPreserved || timelinePlan?.hasIdempotencyHash !== true) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (!input.sameTenantResourceConfirmed) {
    blockers.push(blocker("same_tenant_resource_missing"));
  }

  if (!input.packetScopeBounded) {
    blockers.push(blocker("packet_scope_unbounded"));
  }

  if (!input.recipientRoleDeclared) {
    blockers.push(blocker("recipient_role_missing"));
  }

  if (!input.handoffPurposeDeclared) {
    blockers.push(blocker("handoff_purpose_missing"));
  }

  if (!isAuditIncidentEvidencePacketAction(input.packetAction)) {
    blockers.push(blocker("packet_action_invalid"));
  }

  if (!isValidPacketReviewWindow(input.packetReviewWindowMs)) {
    blockers.push(blocker("packet_review_window_invalid"));
  }

  if (!isValidPacketItemCount(input.maxPacketItems)) {
    blockers.push(blocker("packet_items_invalid"));
  }

  blockers.push(...buildPacketEvidenceBlockers(input));
  blockers.push(...buildSpecialistReviewerBlockers(input));
  blockers.push(...buildUnsafeSurfaceBlockers(input));
  blockers.push(...buildRuntimeBlockers(input));

  return blockers;
}

function buildPacketEvidenceBlockers(
  input: AuditIncidentEvidencePacketContractInput,
): readonly AuditIncidentEvidencePacketBlocker[] {
  const blockers: AuditIncidentEvidencePacketBlocker[] = [];

  if (!input.redactedTimelineSummaryPrepared) {
    blockers.push(blocker("redacted_timeline_summary_missing"));
  }

  if (!input.redactedIncidentSummaryPrepared) {
    blockers.push(blocker("redacted_incident_summary_missing"));
  }

  if (!input.sourceManifestPrepared) {
    blockers.push(blocker("source_manifest_missing"));
  }

  if (!input.evidenceMinimizationConfirmed) {
    blockers.push(blocker("evidence_minimization_missing"));
  }

  if (!input.redactedFindingCodesPrepared) {
    blockers.push(blocker("redacted_finding_codes_missing"));
  }

  if (!input.redactedEvidenceIndexPrepared) {
    blockers.push(blocker("redacted_evidence_index_missing"));
  }

  if (!input.tenantScopedHashesOnly) {
    blockers.push(blocker("tenant_scoped_hashes_missing"));
  }

  if (!input.noRawFilesAttached) {
    blockers.push(blocker("raw_files_disabled_missing"));
  }

  if (!input.noExportFileCreated) {
    blockers.push(blocker("export_disabled_missing"));
  }

  if (!input.retentionPolicyDeclared) {
    blockers.push(blocker("retention_policy_missing"));
  }

  if (!input.accessPolicyDeclared) {
    blockers.push(blocker("access_policy_missing"));
  }

  if (!input.appendOnlyFollowUpPlanned) {
    blockers.push(blocker("append_only_follow_up_missing"));
  }

  if (!input.securityAssessmentPrepared) {
    blockers.push(blocker("security_assessment_missing"));
  }

  if (!input.lgpdAssessmentPrepared) {
    blockers.push(blocker("lgpd_assessment_missing"));
  }

  if (!input.clinicalSafetyAssessmentPrepared) {
    blockers.push(blocker("clinical_safety_assessment_missing"));
  }

  if (!input.providerBoundaryAssessmentPrepared) {
    blockers.push(blocker("provider_boundary_assessment_missing"));
  }

  if (!input.billingTrialAssessmentPrepared) {
    blockers.push(blocker("billing_trial_assessment_missing"));
  }

  return blockers;
}

function buildSpecialistReviewerBlockers(
  input: AuditIncidentEvidencePacketContractInput,
): readonly AuditIncidentEvidencePacketBlocker[] {
  const blockers: AuditIncidentEvidencePacketBlocker[] = [];

  if (
    input.packetAction === "plan_security_handoff_packet" &&
    input.securityReviewerValidated !== true
  ) {
    blockers.push(blocker("security_reviewer_missing"));
  }

  if (
    input.packetAction === "plan_lgpd_handoff_packet" &&
    input.privacyReviewerValidated !== true
  ) {
    blockers.push(blocker("privacy_reviewer_missing"));
  }

  if (
    input.packetAction === "plan_clinical_safety_handoff_packet" &&
    input.clinicalSafetyReviewerValidated !== true
  ) {
    blockers.push(blocker("clinical_safety_reviewer_missing"));
  }

  if (
    input.packetAction === "plan_provider_boundary_handoff_packet" &&
    input.providerBoundaryReviewerValidated !== true
  ) {
    blockers.push(blocker("provider_boundary_reviewer_missing"));
  }

  if (
    input.packetAction === "plan_billing_trial_handoff_packet" &&
    input.billingReviewerValidated !== true
  ) {
    blockers.push(blocker("billing_reviewer_missing"));
  }

  return blockers;
}

function buildUnsafeSurfaceBlockers(
  input: AuditIncidentEvidencePacketContractInput,
): readonly AuditIncidentEvidencePacketBlocker[] {
  const blockers: AuditIncidentEvidencePacketBlocker[] = [];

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
  input: AuditIncidentEvidencePacketContractInput,
): readonly AuditIncidentEvidencePacketBlocker[] {
  const blockers: AuditIncidentEvidencePacketBlocker[] = [];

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

  if (input.databaseReadRequested) {
    blockers.push(blocker("database_read_requested"));
  }

  if (input.databaseWriteRequested) {
    blockers.push(blocker("database_write_requested"));
  }

  if (input.auditStoreQueryRequested) {
    blockers.push(blocker("audit_store_query_requested"));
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

  if (input.fileExportRequested) {
    blockers.push(blocker("file_export_requested"));
  }

  if (input.pdfExportRequested) {
    blockers.push(blocker("pdf_export_requested"));
  }

  if (input.evidenceExportRequested) {
    blockers.push(blocker("evidence_export_requested"));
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

function buildAuditIncidentEvidencePacketPlanCandidate(
  input: AuditIncidentEvidencePacketContractInput,
  timelinePlan: AuditIncidentTimelinePlanCandidate,
  packetDisposition: AuditIncidentEvidencePacketDisposition,
): AuditIncidentEvidencePacketPlanCandidate {
  return {
    sourceAction: timelinePlan.sourceAction,
    sourceCategory: timelinePlan.sourceCategory,
    sourceSeverity: timelinePlan.sourceSeverity,
    sourceOutcome: timelinePlan.sourceOutcome,
    targetType: timelinePlan.targetType,
    incidentKind: timelinePlan.incidentKind,
    incidentSeverity: timelinePlan.incidentSeverity,
    incidentDisposition: timelinePlan.incidentDisposition,
    timelineAction: timelinePlan.timelineAction,
    timelineDisposition: timelinePlan.timelineDisposition,
    packetAction: input.packetAction,
    packetDisposition,
    hasOrganizationScope: timelinePlan.hasOrganizationScope,
    hasCorrelationId: timelinePlan.hasCorrelationId,
    hasIdempotencyHash: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    incidentCorrelationPreserved: true,
    timelineCorrelationPreserved: true,
    evidencePacketCorrelationPrepared: true,
    sameTenantResourceConfirmed: true,
    packetScopeBounded: true,
    recipientRoleDeclared: true,
    handoffPurposeDeclared: true,
    packetReviewWindowMs: input.packetReviewWindowMs ?? DEFAULT_PACKET_REVIEW_WINDOW_MS,
    maxPacketItems: input.maxPacketItems ?? DEFAULT_MAX_PACKET_ITEMS,
    redactedTimelineSummaryPrepared: true,
    redactedIncidentSummaryPrepared: true,
    sourceManifestPrepared: true,
    evidenceMinimizationConfirmed: true,
    redactedFindingCodesPrepared: true,
    redactedEvidenceIndexPrepared: true,
    tenantScopedHashesOnly: true,
    noRawFilesAttached: true,
    noExportFileCreated: true,
    retentionPolicyDeclared: true,
    accessPolicyDeclared: true,
    appendOnlyFollowUpPlanned: true,
    securityAssessmentPrepared: true,
    lgpdAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    providerBoundaryAssessmentPrepared: true,
    billingTrialAssessmentPrepared: true,
    securityReviewerValidated: input.securityReviewerValidated === true,
    privacyReviewerValidated: input.privacyReviewerValidated === true,
    clinicalSafetyReviewerValidated: input.clinicalSafetyReviewerValidated === true,
    providerBoundaryReviewerValidated: input.providerBoundaryReviewerValidated === true,
    billingReviewerValidated: input.billingReviewerValidated === true,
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
    sideEffectsStarted: false,
    queueJobCreated: false,
    externalApiCalled: false,
    metadataRedacted: timelinePlan.metadataRedacted,
    payloadIncluded: false,
  };
}

function resolveAuditIncidentEvidencePacketDisposition(
  action: AuditIncidentEvidencePacketAction,
): AuditIncidentEvidencePacketDisposition {
  if (action === "plan_security_handoff_packet") {
    return "security_handoff_packet_ready";
  }

  if (action === "plan_lgpd_handoff_packet") {
    return "lgpd_handoff_packet_ready";
  }

  if (action === "plan_clinical_safety_handoff_packet") {
    return "clinical_safety_handoff_packet_ready";
  }

  if (action === "plan_provider_boundary_handoff_packet") {
    return "provider_boundary_handoff_packet_ready";
  }

  if (action === "plan_billing_trial_handoff_packet") {
    return "billing_trial_handoff_packet_ready";
  }

  if (action === "plan_postmortem_evidence_packet") {
    return "postmortem_evidence_packet_ready";
  }

  if (action === "close_evidence_packet_noop") {
    return "evidence_packet_noop_closed";
  }

  return "minimal_evidence_packet_ready";
}

function isAuditIncidentEvidencePacketAction(
  value: unknown,
): value is AuditIncidentEvidencePacketAction {
  return (
    typeof value === "string" &&
    EVIDENCE_PACKET_ACTIONS.includes(value as AuditIncidentEvidencePacketAction)
  );
}

function isValidPacketReviewWindow(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_592_000_000;
}

function isValidPacketItemCount(value: number | undefined): boolean {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_PACKET_ITEMS
  );
}

function resolveAuditIncidentEvidencePacketDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditIncidentEvidencePacketDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "incident_evidence_packet_blocked";
  }

  return "incident_evidence_packet_contract_ready";
}

function blocker(
  code: AuditIncidentEvidencePacketBlockerCode,
): AuditIncidentEvidencePacketBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksEvidencePacket: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
