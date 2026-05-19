import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";

export type AuditEventId = Brand<string, "AuditEventId">;
export type AuditCorrelationId = Brand<string, "AuditCorrelationId">;

export type AuditEventCategory =
  | "auth"
  | "organization"
  | "membership"
  | "clinical_profile"
  | "trial"
  | "billing"
  | "files"
  | "whatsapp"
  | "ai_clinical_safety"
  | "rag"
  | "admin"
  | "support"
  | "security"
  | "lgpd"
  | "system";

export type AuditEventSeverity = "info" | "warning" | "high" | "critical";

export type AuditEventOutcome =
  | "success"
  | "accepted"
  | "ignored"
  | "requested"
  | "opened"
  | "closed"
  | "denied"
  | "blocked"
  | "failed";

export type AuditEventAction =
  | "auth.login_failed_pre_tenant"
  | "auth.provider_callback_rejected"
  | "auth.logout"
  | "organization.created"
  | "organization.updated"
  | "organization.suspended"
  | "organization.reactivated"
  | "organization.deleted"
  | "organization.export_requested"
  | "membership.invite_created"
  | "membership.invite_accepted"
  | "membership.role_changed"
  | "membership.member_suspended"
  | "membership.member_removed"
  | "clinical_profile.submitted"
  | "clinical_profile.evidence_uploaded"
  | "clinical_profile.approved"
  | "clinical_profile.rejected"
  | "clinical_profile.expired"
  | "clinical_profile.revalidated"
  | "trial.started"
  | "trial.usage_counted"
  | "trial.usage_duplicate_ignored"
  | "trial.expired_by_days"
  | "trial.expired_by_messages"
  | "trial.manual_adjusted"
  | "billing.subscription_created"
  | "billing.subscription_activated"
  | "billing.subscription_past_due"
  | "billing.subscription_canceled"
  | "billing.provider_webhook_accepted"
  | "billing.provider_webhook_duplicate"
  | "billing.provider_webhook_rejected"
  | "files.upload_accepted"
  | "files.upload_rejected"
  | "files.scanned"
  | "files.quarantined"
  | "files.downloaded"
  | "files.deleted"
  | "files.retention_expired"
  | "whatsapp.inbound_accepted"
  | "whatsapp.duplicate_ignored"
  | "whatsapp.invalid_signature"
  | "whatsapp.outbound_send_attempted"
  | "whatsapp.outbound_send_failed"
  | "ai.clinical_gate_denied"
  | "ai.emergency_escalation_detected"
  | "ai.compliance_block"
  | "ai.prompt_injection_block"
  | "ai.unsafe_answer_blocked"
  | "rag.retrieval_attempted"
  | "rag.retrieval_denied"
  | "rag.source_policy_violation"
  | "rag.cross_tenant_source_blocked"
  | "admin.dashboard_viewed"
  | "admin.tenant_data_viewed"
  | "admin.sensitive_setting_changed"
  | "admin.member_role_changed"
  | "admin.member_suspended"
  | "admin.member_removed"
  | "support.access_opened"
  | "support.access_closed"
  | "support.access_denied"
  | "security.cross_tenant_blocked"
  | "security.invalid_webhook_signature"
  | "security.rate_limited"
  | "lgpd.export_requested"
  | "lgpd.retention_policy_evaluated"
  | "system.job_started";

export type AuditTargetType =
  | "organization"
  | "membership"
  | "user"
  | "auth_session"
  | "clinical_profile"
  | "trial"
  | "billing_subscription"
  | "billing_provider_event"
  | "file"
  | "whatsapp_message"
  | "ai_request"
  | "rag_source"
  | "admin_view"
  | "support_access"
  | "system_job"
  | "security_boundary"
  | "data_export"
  | "retention_job";

export type AuditTenantScopeSource =
  | "session"
  | "membership"
  | "route_context"
  | "provider_mapping"
  | "target_resource"
  | "system_job";

export type AuditGlobalEventReason =
  | "pre_tenant_auth"
  | "pre_tenant_provider_rejection"
  | "pre_tenant_security"
  | "public_endpoint_rate_limit"
  | "global_system_job_without_tenant_data";

export type AuditTenantScope =
  | {
      readonly kind: "tenant";
      readonly organizationId: OrganizationId;
      readonly source: AuditTenantScopeSource;
    }
  | {
      readonly kind: "actor_tenant_security_denial";
      readonly organizationId: OrganizationId;
      readonly source: AuditTenantScopeSource;
      readonly attemptedTargetFamily?: AuditTargetType;
    }
  | {
      readonly kind: "global_pre_tenant";
      readonly reason: AuditGlobalEventReason;
    };

export interface AuditTargetRef {
  readonly type: AuditTargetType;
  readonly id?: string;
  readonly organizationId?: OrganizationId;
}

export type AuditMetadataAllowedKey =
  | "reasonCode"
  | "outcome"
  | "duplicate"
  | "provider"
  | "providerEventId"
  | "providerMessageId"
  | "resourceStatus"
  | "oldRole"
  | "newRole"
  | "profileType"
  | "validationStatus"
  | "trialStatus"
  | "messagesConsumedBefore"
  | "messagesConsumedAfter"
  | "usageKind"
  | "counted"
  | "quantity"
  | "riskTriggerCode"
  | "filePurpose"
  | "fileSensitivity"
  | "storageProvider"
  | "routeFamily"
  | "permission"
  | "targetFamily"
  | "adminAction"
  | "supportAccessReasonCode"
  | "supportTicketId"
  | "retentionPolicyCode"
  | "exportFormat"
  | "appendOnly"
  | "correlationId";

export type AuditMetadataValue = string | number | boolean | null;
export type AuditSafeMetadata = Readonly<Partial<Record<AuditMetadataAllowedKey, AuditMetadataValue>>>;

export interface AuditMetadataRedactionResult {
  readonly metadataRedacted: AuditSafeMetadata;
  readonly allowedKeys: readonly AuditMetadataAllowedKey[];
  readonly droppedKeys: readonly string[];
  readonly forbiddenKeys: readonly string[];
  readonly redactedKeys: readonly AuditMetadataAllowedKey[];
}

export interface AuditEventDraft {
  readonly action: AuditEventAction;
  readonly category: AuditEventCategory;
  readonly severity: AuditEventSeverity;
  readonly scope: AuditTenantScope;
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly target?: AuditTargetRef;
  readonly outcome: AuditEventOutcome;
  readonly reasonCode?: string;
  readonly occurredAt: ISODateTimeString;
  readonly correlationId?: AuditCorrelationId;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly appendOnly: true;
}

export interface AuditEventRecord extends AuditEventDraft {
  readonly id: AuditEventId;
  readonly persistedAt: ISODateTimeString;
}

export interface AuditEventPolicyInput {
  readonly action: AuditEventAction;
  readonly occurredAt: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly target?: AuditTargetRef;
  readonly outcome?: AuditEventOutcome;
  readonly reasonCode?: string;
  readonly correlationId?: AuditCorrelationId;
  readonly tenantScopeSource?: AuditTenantScopeSource;
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export type AuditEventPolicyOutcome =
  | "allow"
  | "deny_missing_tenant_scope"
  | "deny_global_scope_not_allowed"
  | "deny_cross_tenant_target"
  | "deny_missing_correlation_id";

export interface AuditEventPolicyDecision {
  readonly allowed: boolean;
  readonly outcome: AuditEventPolicyOutcome;
  readonly category: AuditEventCategory;
  readonly severity: AuditEventSeverity;
  readonly event?: AuditEventDraft;
  readonly metadata: AuditMetadataRedactionResult;
  readonly reasons: readonly string[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
}

export type AuditMutationKind =
  | "append_event"
  | "read_event"
  | "export_events"
  | "update_event"
  | "delete_event"
  | "redact_event"
  | "anonymize_for_retention";

export type AuditAppendOnlyDecisionReason =
  | "append_allowed"
  | "read_allowed"
  | "export_contract_allowed"
  | "append_only_blocks_mutation"
  | "retention_exception_requires_future_adr";

export interface AuditAppendOnlyDecision {
  readonly allowed: boolean;
  readonly mutation: AuditMutationKind;
  readonly reason: AuditAppendOnlyDecisionReason;
  readonly appendOnly: true;
  readonly requiredActions: readonly string[];
}

export type AuditRetentionDisposition =
  | "retain"
  | "eligible_for_export"
  | "eligible_for_redaction_future"
  | "eligible_for_anonymization_future"
  | "manual_review_required";

export interface AuditRetentionPolicySnapshot {
  readonly policyCode: string;
  readonly evaluatedAt: ISODateTimeString;
  readonly disposition: AuditRetentionDisposition;
  readonly appendOnly: true;
  readonly retentionDays?: number;
  readonly exportSupportedByContract: boolean;
  readonly destructiveChangeRequiresAdr: true;
  readonly notes: readonly string[];
}

export type AuditExportFormat = "jsonl" | "csv" | "pdf_summary";

export interface AuditExportRequestContract {
  readonly organizationId: OrganizationId;
  readonly requestedByUserId: UserId;
  readonly requestedAt: ISODateTimeString;
  readonly format: AuditExportFormat;
  readonly categoryFilter?: readonly AuditEventCategory[];
  readonly severityFilter?: readonly AuditEventSeverity[];
  readonly correlationId: AuditCorrelationId;
  readonly metadataRedacted: AuditSafeMetadata;
}
