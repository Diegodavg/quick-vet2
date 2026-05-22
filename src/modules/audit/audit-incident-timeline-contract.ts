import { createAuditSafeMetadata } from "./audit-policy.js";
import type {
  AuditIncidentReviewContractResult,
  AuditIncidentReviewPlanCandidate,
} from "./audit-incident-review-contract.js";
import type { AuditSafeMetadata } from "./types.js";

export type AuditIncidentTimelineDecision =
  | "incident_timeline_contract_ready"
  | "incident_timeline_blocked"
  | "must_ask_user";

export type AuditIncidentTimelineAction =
  | "assemble_redacted_timeline"
  | "classify_timeline_gaps"
  | "plan_sequence_review"
  | "plan_correlation_review"
  | "plan_actor_scope_review"
  | "plan_containment_checkpoint_review"
  | "plan_follow_up_event_review"
  | "close_timeline_noop";

export type AuditIncidentTimelineDisposition =
  | "redacted_timeline_ready"
  | "timeline_gaps_classified"
  | "sequence_review_ready"
  | "correlation_review_ready"
  | "actor_scope_review_ready"
  | "containment_checkpoint_review_ready"
  | "follow_up_event_review_ready"
  | "timeline_noop_closed";

export type AuditIncidentTimelineBlockerCode =
  | "incident_review_contract_not_ready"
  | "incident_review_plan_missing"
  | "timeline_review_not_requested"
  | "timeline_interface_missing"
  | "timeline_policy_missing"
  | "reviewer_permission_missing"
  | "reviewer_tenant_scope_missing"
  | "support_grant_time_scope_missing"
  | "justification_code_missing"
  | "incident_correlation_missing"
  | "timeline_correlation_missing"
  | "idempotency_hash_missing"
  | "same_tenant_resource_missing"
  | "timeline_action_invalid"
  | "timeline_window_invalid"
  | "timeline_entries_missing"
  | "entry_count_invalid"
  | "timeline_entry_order_invalid"
  | "timeline_entry_source_untrusted"
  | "correlation_continuity_missing"
  | "tenant_scope_continuity_missing"
  | "event_family_scope_unbounded"
  | "timeline_gap_policy_missing"
  | "clock_skew_policy_missing"
  | "sequence_policy_missing"
  | "redaction_missing"
  | "current_state_snapshot_missing"
  | "cross_tenant_assessment_missing"
  | "clinical_safety_assessment_missing"
  | "lgpd_assessment_missing"
  | "timeline_export_disabled_missing"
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
  | "timeline_export_requested"
  | "customer_notification_requires_approval"
  | "remediation_execution_requested"
  | "legal_or_clinical_approval_required"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditIncidentTimelineContractInput {
  readonly auditIncidentReviewContractResult: AuditIncidentReviewContractResult;
  readonly timelineAction: AuditIncidentTimelineAction;
  readonly timelineInterfaceDeclared: boolean;
  readonly timelinePolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly incidentCorrelationPreserved: boolean;
  readonly timelineCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly timelineWindowMs?: number;
  readonly currentStateSnapshotRedacted: boolean;
  readonly redactedTimelineEntriesPrepared: boolean;
  readonly timelineEntryCount?: number;
  readonly timelineOrderGuaranteed: boolean;
  readonly timelineEntrySourceTrusted: boolean;
  readonly correlationContinuityConfirmed: boolean;
  readonly tenantScopeContinuityConfirmed: boolean;
  readonly eventFamilyScopeBounded: boolean;
  readonly gapPolicyDeclared: boolean;
  readonly clockSkewPolicyDeclared: boolean;
  readonly sequencePolicyDeclared: boolean;
  readonly sourceMetadataMinimized: boolean;
  readonly crossTenantAssessmentPrepared: boolean;
  readonly clinicalSafetyAssessmentPrepared: boolean;
  readonly lgpdAssessmentPrepared: boolean;
  readonly timelineExportDisabled: boolean;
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
  readonly timelineExportRequested?: boolean;
  readonly customerNotificationRequested?: boolean;
  readonly remediationExecutionRequested?: boolean;
  readonly legalApprovalRequired?: boolean;
  readonly clinicalApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditIncidentTimelineBlocker {
  readonly code: AuditIncidentTimelineBlockerCode;
  readonly requiredAction: string;
  readonly blocksTimeline: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditIncidentTimelinePlanCandidate {
  readonly sourceAction: AuditIncidentReviewPlanCandidate["sourceAction"];
  readonly sourceCategory: AuditIncidentReviewPlanCandidate["sourceCategory"];
  readonly sourceSeverity: AuditIncidentReviewPlanCandidate["sourceSeverity"];
  readonly sourceOutcome: AuditIncidentReviewPlanCandidate["sourceOutcome"];
  readonly targetType: AuditIncidentReviewPlanCandidate["targetType"];
  readonly incidentKind: AuditIncidentReviewPlanCandidate["incidentKind"];
  readonly incidentSeverity: AuditIncidentReviewPlanCandidate["incidentSeverity"];
  readonly incidentDisposition: AuditIncidentReviewPlanCandidate["incidentDisposition"];
  readonly timelineAction: AuditIncidentTimelineAction;
  readonly timelineDisposition: AuditIncidentTimelineDisposition;
  readonly hasOrganizationScope: boolean;
  readonly hasCorrelationId: boolean;
  readonly hasIdempotencyHash: true;
  readonly reviewerPermissionValidated: true;
  readonly reviewerTenantScopeConfirmed: true;
  readonly supportGrantTimeScoped: true;
  readonly justificationCodeProvided: true;
  readonly incidentCorrelationPreserved: true;
  readonly timelineCorrelationPrepared: true;
  readonly sameTenantResourceConfirmed: true;
  readonly timelineWindowMs: number;
  readonly currentStateSnapshotRedacted: true;
  readonly redactedTimelineEntriesPrepared: true;
  readonly timelineEntryCount: number;
  readonly timelineOrderGuaranteed: true;
  readonly timelineEntrySourceTrusted: true;
  readonly correlationContinuityConfirmed: true;
  readonly tenantScopeContinuityConfirmed: true;
  readonly eventFamilyScopeBounded: true;
  readonly gapPolicyDeclared: true;
  readonly clockSkewPolicyDeclared: true;
  readonly sequencePolicyDeclared: true;
  readonly sourceMetadataMinimized: true;
  readonly crossTenantAssessmentPrepared: true;
  readonly clinicalSafetyAssessmentPrepared: true;
  readonly lgpdAssessmentPrepared: true;
  readonly timelineExportDisabled: true;
  readonly timelineExecuted: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly timelineExportCreated: false;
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

export interface AuditIncidentTimelineSafeSummary {
  readonly decision: AuditIncidentTimelineDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly incidentReviewContractReady: boolean;
  readonly timelineContractReady: boolean;
  readonly timelineAction: AuditIncidentTimelineAction;
  readonly timelineDisposition?: AuditIncidentTimelineDisposition;
  readonly timelineInterfaceDeclared: boolean;
  readonly timelinePolicyDeclared: boolean;
  readonly reviewerPermissionValidated: boolean;
  readonly reviewerTenantScopeConfirmed: boolean;
  readonly supportGrantTimeScoped: boolean;
  readonly justificationCodeProvided: boolean;
  readonly incidentCorrelationPreserved: boolean;
  readonly timelineCorrelationPrepared: boolean;
  readonly idempotencyHashPreserved: boolean;
  readonly sameTenantResourceConfirmed: boolean;
  readonly currentStateSnapshotRedacted: boolean;
  readonly redactedTimelineEntriesPrepared: boolean;
  readonly timelineEntryCount?: number;
  readonly timelineOrderGuaranteed: boolean;
  readonly timelineEntrySourceTrusted: boolean;
  readonly correlationContinuityConfirmed: boolean;
  readonly tenantScopeContinuityConfirmed: boolean;
  readonly sourceMetadataMinimized: boolean;
  readonly crossTenantAssessmentPrepared: boolean;
  readonly clinicalSafetyAssessmentPrepared: boolean;
  readonly lgpdAssessmentPrepared: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly redisRequired: false;
  readonly bullmqRequired: false;
  readonly queueRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly credentialsRequired: false;
  readonly timelineExecuted: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly timelineExportCreated: false;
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

export interface AuditIncidentTimelineContractResult {
  readonly decision: AuditIncidentTimelineDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly timelineContractReady: boolean;
  readonly timelineExecuted: false;
  readonly auditStoreQueried: false;
  readonly databaseReadPerformed: false;
  readonly databaseWritePerformed: false;
  readonly timelineExportCreated: false;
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
  readonly incidentReviewContractReady: boolean;
  readonly planCandidate?: AuditIncidentTimelinePlanCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditIncidentTimelineBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditIncidentTimelineSafeSummary;
}

export const AUDIT_INCIDENT_TIMELINE_CONTRACT_BOUNDARY = {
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
} as const;

const DEFAULT_TIMELINE_WINDOW_MS = 86_400_000;
const DEFAULT_TIMELINE_ENTRY_COUNT = 3;
const MAX_TIMELINE_ENTRY_COUNT = 500;

const TIMELINE_ACTIONS: readonly AuditIncidentTimelineAction[] = [
  "assemble_redacted_timeline",
  "classify_timeline_gaps",
  "plan_sequence_review",
  "plan_correlation_review",
  "plan_actor_scope_review",
  "plan_containment_checkpoint_review",
  "plan_follow_up_event_review",
  "close_timeline_noop",
];

const BLOCKER_ACTIONS: Record<AuditIncidentTimelineBlockerCode, string> = {
  incident_review_contract_not_ready:
    "Prepare an approved audit incident review contract before timeline planning.",
  incident_review_plan_missing:
    "Provide a minimized incident review plan candidate before timeline planning.",
  timeline_review_not_requested:
    "Use an incident review plan with timeline review disposition before timeline planning.",
  timeline_interface_missing:
    "Declare a provider-free incident timeline interface before planning chronology.",
  timeline_policy_missing:
    "Define timeline ordering, gap, correlation and tenant-scope policy before planning chronology.",
  reviewer_permission_missing:
    "Validate reviewer permission before incident timeline planning.",
  reviewer_tenant_scope_missing:
    "Confirm reviewer tenant scope before incident timeline planning.",
  support_grant_time_scope_missing:
    "Use a time-scoped support grant before incident timeline planning.",
  justification_code_missing:
    "Require a coded justification before incident timeline planning.",
  incident_correlation_missing:
    "Preserve the incident correlation id before timeline planning.",
  timeline_correlation_missing:
    "Prepare a new timeline correlation id before timeline planning.",
  idempotency_hash_missing:
    "Preserve the tenant-scoped idempotency hash before timeline planning.",
  same_tenant_resource_missing:
    "Confirm timeline entries remain in the same trusted tenant scope before review.",
  timeline_action_invalid:
    "Use a supported timeline action before timeline planning.",
  timeline_window_invalid:
    "Use a bounded incident timeline window before planning chronology.",
  timeline_entries_missing:
    "Prepare redacted timeline entry summaries before timeline planning.",
  entry_count_invalid:
    "Use a bounded redacted timeline entry count before timeline planning.",
  timeline_entry_order_invalid:
    "Guarantee deterministic timeline ordering before timeline planning.",
  timeline_entry_source_untrusted:
    "Trust only provider-free redacted timeline entry sources before timeline planning.",
  correlation_continuity_missing:
    "Confirm correlation continuity without raw payloads before timeline planning.",
  tenant_scope_continuity_missing:
    "Confirm tenant-scope continuity without foreign tenant disclosure before timeline planning.",
  event_family_scope_unbounded:
    "Bound the audit event families included in the timeline plan.",
  timeline_gap_policy_missing:
    "Declare how missing, delayed, duplicated or dead-lettered events are represented.",
  clock_skew_policy_missing:
    "Declare clock-skew handling before timeline planning.",
  sequence_policy_missing:
    "Declare deterministic sequence handling before timeline planning.",
  redaction_missing:
    "Confirm timeline sources are minimized to codes, hashes, timestamps and safe metadata only.",
  current_state_snapshot_missing:
    "Prepare only a redacted current state snapshot before timeline planning.",
  cross_tenant_assessment_missing:
    "Prepare a cross-tenant timeline assessment without confirming foreign tenant existence.",
  clinical_safety_assessment_missing:
    "Prepare a provider-free clinical safety timeline assessment before chronology planning.",
  lgpd_assessment_missing:
    "Prepare a provider-free LGPD timeline assessment before chronology planning.",
  timeline_export_disabled_missing:
    "Keep timeline export disabled in this provider-free contract.",
  raw_payload_included:
    "Remove raw audit, dead-letter, job, provider, webhook, request, response, file, message, prompt and tool payloads before timeline planning.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts and RAG snippets before timeline planning.",
  raw_provider_reference_included:
    "Replace raw provider event, message or job ids with tenant-scoped hashes before timeline planning.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic and institutional identifiers from timeline metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs and credentials before timeline planning.",
  redis_requested:
    "Do not connect Redis in the provider-free audit incident timeline contract.",
  bullmq_requested:
    "Do not connect BullMQ in the provider-free audit incident timeline contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit incident timeline contract.",
  queue_dequeue_requested:
    "Do not dequeue real queue jobs from the provider-free audit incident timeline contract.",
  queue_ack_requested:
    "Do not acknowledge real queue jobs from the provider-free audit incident timeline contract.",
  database_read_requested:
    "Do not read database records from the provider-free audit incident timeline contract.",
  database_write_requested:
    "Do not write database records from the provider-free audit incident timeline contract.",
  audit_store_query_requested:
    "Do not query real audit storage from the provider-free audit incident timeline contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit incident timeline contract.",
  storage_write_requested:
    "Do not write files or raw payloads to storage in the provider-free audit incident timeline contract.",
  provider_backed_requested:
    "Keep timeline planning provider-free until audit storage, database and export providers are approved.",
  external_api_requested:
    "Do not call external APIs from the provider-free audit incident timeline contract.",
  whatsapp_send_requested:
    "Do not send WhatsApp messages from incident timeline planning.",
  billing_mutation_requested:
    "Do not mutate billing or subscription state from incident timeline planning.",
  trial_mutation_requested:
    "Do not mutate trial usage, message counters or access gates from incident timeline planning.",
  clinical_processing_requested:
    "Do not restart clinical, file, triage, diagnostic, medication, compliance or image processing from incident timeline planning.",
  ai_or_rag_requested:
    "Do not call AI, RAG, embeddings, vector DB or medication tools from incident timeline planning.",
  ticket_creation_requested:
    "Do not create support tickets from the provider-free audit incident timeline contract.",
  incident_record_write_requested:
    "Do not write incident records from the provider-free audit incident timeline contract.",
  timeline_export_requested:
    "Do not export timelines from the provider-free audit incident timeline contract.",
  customer_notification_requires_approval:
    "Ask the user before notifying customers, DPO, legal, providers or any external party.",
  remediation_execution_requested:
    "Do not execute remediation from the provider-free audit incident timeline contract.",
  legal_or_clinical_approval_required:
    "Ask the user before any legal, DPO, clinical safety or professional approval step.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, audit or incident data.",
  production_requested:
    "Ask the user before enabling production timeline review or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, ticketing, alerting, export or notification integrations.",
};

export function evaluateAuditIncidentTimelineContract(
  input: AuditIncidentTimelineContractInput,
): AuditIncidentTimelineContractResult {
  const incidentPlan = input.auditIncidentReviewContractResult.planCandidate;
  const blockers = buildAuditIncidentTimelineBlockers(input, incidentPlan);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested" ||
    item.code === "customer_notification_requires_approval" ||
    item.code === "legal_or_clinical_approval_required",
  );
  const decision = resolveAuditIncidentTimelineDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const timelineContractReady = decision === "incident_timeline_contract_ready";
  const timelineDisposition = isAuditIncidentTimelineAction(input.timelineAction)
    ? resolveAuditIncidentTimelineDisposition(input.timelineAction)
    : undefined;
  const planCandidate =
    timelineContractReady && incidentPlan && timelineDisposition
      ? buildAuditIncidentTimelinePlanCandidate(input, incidentPlan, timelineDisposition)
      : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_incident_timeline_contract_ready",
    outcome: decision,
    targetFamily: incidentPlan?.targetType ?? "system_job",
    appendOnly: true,
    correlationId: input.auditIncidentReviewContractResult.metadataRedacted.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    timelineContractReady,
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
    canUseRealData: false,
    productionAllowed: false,
    incidentReviewContractReady: input.auditIncidentReviewContractResult.incidentReviewContractReady,
    planCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      incidentReviewContractReady: input.auditIncidentReviewContractResult.incidentReviewContractReady,
      timelineContractReady,
      timelineAction: input.timelineAction,
      timelineDisposition: planCandidate?.timelineDisposition,
      timelineInterfaceDeclared: input.timelineInterfaceDeclared,
      timelinePolicyDeclared: input.timelinePolicyDeclared,
      reviewerPermissionValidated: input.reviewerPermissionValidated,
      reviewerTenantScopeConfirmed: input.reviewerTenantScopeConfirmed,
      supportGrantTimeScoped: input.supportGrantTimeScoped,
      justificationCodeProvided: input.justificationCodeProvided,
      incidentCorrelationPreserved: input.incidentCorrelationPreserved,
      timelineCorrelationPrepared: input.timelineCorrelationPrepared,
      idempotencyHashPreserved: input.idempotencyHashPreserved,
      sameTenantResourceConfirmed: input.sameTenantResourceConfirmed,
      currentStateSnapshotRedacted: input.currentStateSnapshotRedacted,
      redactedTimelineEntriesPrepared: input.redactedTimelineEntriesPrepared,
      timelineEntryCount: input.timelineEntryCount,
      timelineOrderGuaranteed: input.timelineOrderGuaranteed,
      timelineEntrySourceTrusted: input.timelineEntrySourceTrusted,
      correlationContinuityConfirmed: input.correlationContinuityConfirmed,
      tenantScopeContinuityConfirmed: input.tenantScopeContinuityConfirmed,
      sourceMetadataMinimized: input.sourceMetadataMinimized,
      crossTenantAssessmentPrepared: input.crossTenantAssessmentPrepared,
      clinicalSafetyAssessmentPrepared: input.clinicalSafetyAssessmentPrepared,
      lgpdAssessmentPrepared: input.lgpdAssessmentPrepared,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      redisRequired: false,
      bullmqRequired: false,
      queueRequired: false,
      networkRequired: false,
      storageRequired: false,
      credentialsRequired: false,
      timelineExecuted: false,
      auditStoreQueried: false,
      databaseReadPerformed: false,
      databaseWritePerformed: false,
      timelineExportCreated: false,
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

export function buildDefaultAuditIncidentTimelineContractInput(
  auditIncidentReviewContractResult: AuditIncidentReviewContractResult,
  timelineAction: AuditIncidentTimelineAction = "assemble_redacted_timeline",
): AuditIncidentTimelineContractInput {
  return {
    auditIncidentReviewContractResult,
    timelineAction,
    timelineInterfaceDeclared: true,
    timelinePolicyDeclared: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    incidentCorrelationPreserved: true,
    timelineCorrelationPrepared: true,
    idempotencyHashPreserved: true,
    sameTenantResourceConfirmed: true,
    timelineWindowMs: DEFAULT_TIMELINE_WINDOW_MS,
    currentStateSnapshotRedacted: true,
    redactedTimelineEntriesPrepared: true,
    timelineEntryCount: DEFAULT_TIMELINE_ENTRY_COUNT,
    timelineOrderGuaranteed: true,
    timelineEntrySourceTrusted: true,
    correlationContinuityConfirmed: true,
    tenantScopeContinuityConfirmed: true,
    eventFamilyScopeBounded: true,
    gapPolicyDeclared: true,
    clockSkewPolicyDeclared: true,
    sequencePolicyDeclared: true,
    sourceMetadataMinimized: true,
    crossTenantAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    lgpdAssessmentPrepared: true,
    timelineExportDisabled: true,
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
    timelineExportRequested: false,
    customerNotificationRequested: false,
    remediationExecutionRequested: false,
    legalApprovalRequired: false,
    clinicalApprovalRequired: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit incident review contract",
      "redacted timeline policy",
      "metadata-only chronology",
    ],
  };
}

function buildAuditIncidentTimelineBlockers(
  input: AuditIncidentTimelineContractInput,
  incidentPlan: AuditIncidentReviewPlanCandidate | undefined,
): readonly AuditIncidentTimelineBlocker[] {
  const blockers: AuditIncidentTimelineBlocker[] = [];

  if (!input.auditIncidentReviewContractResult.incidentReviewContractReady) {
    blockers.push(blocker("incident_review_contract_not_ready"));
  }

  if (!incidentPlan) {
    blockers.push(blocker("incident_review_plan_missing"));
  }

  if (incidentPlan?.incidentDisposition !== "timeline_review_ready") {
    blockers.push(blocker("timeline_review_not_requested"));
  }

  if (!input.timelineInterfaceDeclared) {
    blockers.push(blocker("timeline_interface_missing"));
  }

  if (!input.timelinePolicyDeclared) {
    blockers.push(blocker("timeline_policy_missing"));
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

  if (!input.incidentCorrelationPreserved || incidentPlan?.hasCorrelationId !== true) {
    blockers.push(blocker("incident_correlation_missing"));
  }

  if (!input.timelineCorrelationPrepared) {
    blockers.push(blocker("timeline_correlation_missing"));
  }

  if (!input.idempotencyHashPreserved || incidentPlan?.hasIdempotencyHash !== true) {
    blockers.push(blocker("idempotency_hash_missing"));
  }

  if (!input.sameTenantResourceConfirmed) {
    blockers.push(blocker("same_tenant_resource_missing"));
  }

  if (!input.currentStateSnapshotRedacted) {
    blockers.push(blocker("current_state_snapshot_missing"));
  }

  if (!isAuditIncidentTimelineAction(input.timelineAction)) {
    blockers.push(blocker("timeline_action_invalid"));
  }

  if (!isValidTimelineWindow(input.timelineWindowMs)) {
    blockers.push(blocker("timeline_window_invalid"));
  }

  blockers.push(...buildTimelineEvidenceBlockers(input));
  blockers.push(...buildUnsafeSurfaceBlockers(input));
  blockers.push(...buildRuntimeBlockers(input));

  return blockers;
}

function buildTimelineEvidenceBlockers(
  input: AuditIncidentTimelineContractInput,
): readonly AuditIncidentTimelineBlocker[] {
  const blockers: AuditIncidentTimelineBlocker[] = [];

  if (!input.redactedTimelineEntriesPrepared) {
    blockers.push(blocker("timeline_entries_missing"));
  }

  if (!isValidTimelineEntryCount(input.timelineEntryCount)) {
    blockers.push(blocker("entry_count_invalid"));
  }

  if (!input.timelineOrderGuaranteed) {
    blockers.push(blocker("timeline_entry_order_invalid"));
  }

  if (!input.timelineEntrySourceTrusted) {
    blockers.push(blocker("timeline_entry_source_untrusted"));
  }

  if (!input.correlationContinuityConfirmed) {
    blockers.push(blocker("correlation_continuity_missing"));
  }

  if (!input.tenantScopeContinuityConfirmed) {
    blockers.push(blocker("tenant_scope_continuity_missing"));
  }

  if (!input.eventFamilyScopeBounded) {
    blockers.push(blocker("event_family_scope_unbounded"));
  }

  if (!input.gapPolicyDeclared) {
    blockers.push(blocker("timeline_gap_policy_missing"));
  }

  if (!input.clockSkewPolicyDeclared) {
    blockers.push(blocker("clock_skew_policy_missing"));
  }

  if (!input.sequencePolicyDeclared) {
    blockers.push(blocker("sequence_policy_missing"));
  }

  if (!input.sourceMetadataMinimized) {
    blockers.push(blocker("redaction_missing"));
  }

  if (!input.crossTenantAssessmentPrepared) {
    blockers.push(blocker("cross_tenant_assessment_missing"));
  }

  if (!input.clinicalSafetyAssessmentPrepared) {
    blockers.push(blocker("clinical_safety_assessment_missing"));
  }

  if (!input.lgpdAssessmentPrepared) {
    blockers.push(blocker("lgpd_assessment_missing"));
  }

  if (!input.timelineExportDisabled) {
    blockers.push(blocker("timeline_export_disabled_missing"));
  }

  return blockers;
}

function buildUnsafeSurfaceBlockers(
  input: AuditIncidentTimelineContractInput,
): readonly AuditIncidentTimelineBlocker[] {
  const blockers: AuditIncidentTimelineBlocker[] = [];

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
  input: AuditIncidentTimelineContractInput,
): readonly AuditIncidentTimelineBlocker[] {
  const blockers: AuditIncidentTimelineBlocker[] = [];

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

  if (input.timelineExportRequested) {
    blockers.push(blocker("timeline_export_requested"));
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

function buildAuditIncidentTimelinePlanCandidate(
  input: AuditIncidentTimelineContractInput,
  incidentPlan: AuditIncidentReviewPlanCandidate,
  timelineDisposition: AuditIncidentTimelineDisposition,
): AuditIncidentTimelinePlanCandidate {
  return {
    sourceAction: incidentPlan.sourceAction,
    sourceCategory: incidentPlan.sourceCategory,
    sourceSeverity: incidentPlan.sourceSeverity,
    sourceOutcome: incidentPlan.sourceOutcome,
    targetType: incidentPlan.targetType,
    incidentKind: incidentPlan.incidentKind,
    incidentSeverity: incidentPlan.incidentSeverity,
    incidentDisposition: incidentPlan.incidentDisposition,
    timelineAction: input.timelineAction,
    timelineDisposition,
    hasOrganizationScope: incidentPlan.hasOrganizationScope,
    hasCorrelationId: incidentPlan.hasCorrelationId,
    hasIdempotencyHash: true,
    reviewerPermissionValidated: true,
    reviewerTenantScopeConfirmed: true,
    supportGrantTimeScoped: true,
    justificationCodeProvided: true,
    incidentCorrelationPreserved: true,
    timelineCorrelationPrepared: true,
    sameTenantResourceConfirmed: true,
    timelineWindowMs: input.timelineWindowMs ?? DEFAULT_TIMELINE_WINDOW_MS,
    currentStateSnapshotRedacted: true,
    redactedTimelineEntriesPrepared: true,
    timelineEntryCount: input.timelineEntryCount ?? DEFAULT_TIMELINE_ENTRY_COUNT,
    timelineOrderGuaranteed: true,
    timelineEntrySourceTrusted: true,
    correlationContinuityConfirmed: true,
    tenantScopeContinuityConfirmed: true,
    eventFamilyScopeBounded: true,
    gapPolicyDeclared: true,
    clockSkewPolicyDeclared: true,
    sequencePolicyDeclared: true,
    sourceMetadataMinimized: true,
    crossTenantAssessmentPrepared: true,
    clinicalSafetyAssessmentPrepared: true,
    lgpdAssessmentPrepared: true,
    timelineExportDisabled: true,
    timelineExecuted: false,
    auditStoreQueried: false,
    databaseReadPerformed: false,
    databaseWritePerformed: false,
    timelineExportCreated: false,
    incidentRecordCreated: false,
    ticketCreated: false,
    customerNotificationSent: false,
    remediationExecuted: false,
    sideEffectsStarted: false,
    queueJobCreated: false,
    externalApiCalled: false,
    metadataRedacted: incidentPlan.metadataRedacted,
    payloadIncluded: false,
  };
}

function resolveAuditIncidentTimelineDisposition(
  action: AuditIncidentTimelineAction,
): AuditIncidentTimelineDisposition {
  if (action === "classify_timeline_gaps") {
    return "timeline_gaps_classified";
  }

  if (action === "plan_sequence_review") {
    return "sequence_review_ready";
  }

  if (action === "plan_correlation_review") {
    return "correlation_review_ready";
  }

  if (action === "plan_actor_scope_review") {
    return "actor_scope_review_ready";
  }

  if (action === "plan_containment_checkpoint_review") {
    return "containment_checkpoint_review_ready";
  }

  if (action === "plan_follow_up_event_review") {
    return "follow_up_event_review_ready";
  }

  if (action === "close_timeline_noop") {
    return "timeline_noop_closed";
  }

  return "redacted_timeline_ready";
}

function isAuditIncidentTimelineAction(value: unknown): value is AuditIncidentTimelineAction {
  return typeof value === "string" && TIMELINE_ACTIONS.includes(value as AuditIncidentTimelineAction);
}

function isValidTimelineWindow(value: number | undefined): boolean {
  return typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2_592_000_000;
}

function isValidTimelineEntryCount(value: number | undefined): boolean {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= MAX_TIMELINE_ENTRY_COUNT
  );
}

function resolveAuditIncidentTimelineDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditIncidentTimelineDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "incident_timeline_blocked";
  }

  return "incident_timeline_contract_ready";
}

function blocker(code: AuditIncidentTimelineBlockerCode): AuditIncidentTimelineBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksTimeline: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
