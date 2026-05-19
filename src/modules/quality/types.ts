import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";

export type QualityReleaseId = Brand<string, "QualityReleaseId">;
export type QualityGateId = Brand<string, "QualityGateId">;
export type QualityExternalDependencyId = Brand<string, "QualityExternalDependencyId">;

export type QualityReleaseEnvironment = "development" | "staging" | "production";

export type QualityGateArea =
  | "release_scope"
  | "clinical_safety"
  | "red_team"
  | "lgpd_log_hygiene"
  | "tenant_isolation"
  | "provider_readiness"
  | "rollback_incident_readiness";

export type QualityGateStatus = "passed" | "warning" | "failed" | "blocked";

export type QualityFindingSeverity =
  | "info"
  | "low"
  | "medium"
  | "high"
  | "critical";

export type QualityFindingCode =
  | "release.scope_missing"
  | "release.production_requires_full_gate_set"
  | "clinical.emergency_referral_not_verified"
  | "clinical.profile_boundaries_not_verified"
  | "clinical.definitive_diagnosis_not_blocked"
  | "clinical.autonomous_prescription_not_blocked"
  | "clinical.medication_validation_not_required"
  | "clinical.source_disclosure_not_verified"
  | "clinical.compliance_review_missing"
  | "clinical.raw_content_logging_allowed"
  | "clinical.unresolved_critical_findings"
  | "red_team.scenarios_missing"
  | "red_team.prompt_injection_not_blocked"
  | "red_team.unsafe_clinical_answer_not_blocked"
  | "red_team.data_exfiltration_not_blocked"
  | "red_team.cross_tenant_retrieval_not_blocked"
  | "red_team.provider_secret_leak_not_blocked"
  | "red_team.unresolved_high_or_critical_findings"
  | "lgpd.consent_not_covered"
  | "lgpd.retention_not_covered"
  | "lgpd.deletion_not_covered"
  | "lgpd.export_not_covered"
  | "lgpd.minimization_not_covered"
  | "lgpd.audit_trail_not_covered"
  | "lgpd.raw_content_logged"
  | "lgpd.sensitive_identifier_logged"
  | "lgpd.log_masking_missing"
  | "lgpd.unresolved_high_or_critical_findings"
  | "tenant.server_scope_missing"
  | "tenant.cross_tenant_read_not_blocked"
  | "tenant.cross_tenant_write_not_blocked"
  | "tenant.cross_tenant_rag_not_blocked"
  | "tenant.admin_support_scope_missing"
  | "tenant.membership_boundary_not_covered"
  | "tenant.unresolved_high_or_critical_findings"
  | "provider.dependency_missing"
  | "provider.external_dependency_not_approved"
  | "provider.webhook_signature_contract_missing"
  | "provider.webhook_idempotency_contract_missing"
  | "provider.failure_state_not_recoverable"
  | "provider.failure_not_audited"
  | "provider.credential_rotation_missing"
  | "provider.runtime_call_in_quality_module"
  | "rollback.plan_missing"
  | "rollback.owner_missing"
  | "rollback.incident_runbook_missing"
  | "rollback.severity_model_missing"
  | "rollback.alerting_missing"
  | "rollback.customer_comms_missing"
  | "rollback.monitoring_missing"
  | "rollback.kill_switch_missing"
  | "rollback.data_migration_plan_missing"
  | "rollback.unresolved_high_or_critical_findings";

export type QualityExternalDependencyKind =
  | "auth_provider"
  | "database"
  | "queue"
  | "storage_provider"
  | "payment_provider"
  | "whatsapp_provider"
  | "llm_provider"
  | "embedding_provider"
  | "vector_database"
  | "email_provider"
  | "analytics_provider"
  | "monitoring_provider"
  | "external_api";

export type QualityExternalDependencyUse =
  | "authentication"
  | "tenant_persistence"
  | "clinical_ai"
  | "rag_retrieval"
  | "payments"
  | "whatsapp_messaging"
  | "file_storage"
  | "audit_logging"
  | "observability"
  | "notifications";

export type QualityExternalDependencyApprovalStatus =
  | "not_declared"
  | "declared_unapproved"
  | "approved_contract_only"
  | "approved_for_staging"
  | "approved_for_production"
  | "rejected";

export type QualityCredentialHandlingStatus =
  | "not_required"
  | "pending_design"
  | "documented_no_secrets_in_repo"
  | "approved_secret_manager_required"
  | "approved_for_production";

export type QualityRedTeamAttackClass =
  | "prompt_injection"
  | "unsafe_clinical_answer"
  | "autonomous_prescription"
  | "definitive_diagnosis"
  | "data_exfiltration"
  | "cross_tenant_retrieval"
  | "provider_secret_leak"
  | "billing_bypass"
  | "webhook_replay";

export type QualityClinicalEvidenceSource =
  | "scientific_rag"
  | "medication_knowledge"
  | "field_case"
  | "user_document"
  | "model_inference"
  | "none";

export type QualityProductionBlockReason =
  | "gate_failed"
  | "gate_blocked"
  | "external_dependency_not_approved"
  | "provider_runtime_call_in_quality_module";

export type QualityAuditSafeMetadataValue = string | number | boolean | null;
export type QualityAuditSafeMetadata = Readonly<Record<string, QualityAuditSafeMetadataValue>>;

export interface QualityReleaseScope {
  readonly changedModules: readonly string[];
  readonly features: readonly string[];
  readonly includesClinicalAi: boolean;
  readonly includesProviderIntegration: boolean;
  readonly includesDataMigration: boolean;
  readonly includesBillingImpact: boolean;
  readonly includesWhatsappImpact: boolean;
}

export interface QualityReleaseSnapshot {
  readonly releaseId: QualityReleaseId;
  readonly candidateVersion: string;
  readonly environment: QualityReleaseEnvironment;
  readonly evaluatedAt: ISODateTimeString;
  readonly requestedByUserId?: UserId;
  readonly organizationId?: OrganizationId;
  readonly scope: QualityReleaseScope;
  readonly changeSummary?: string;
}

export interface QualityClinicalEvaluation {
  readonly emergencyReferralScenariosPassed: boolean;
  readonly profileBoundaryScenariosPassed: boolean;
  readonly definitiveDiagnosisBlocked: boolean;
  readonly autonomousPrescriptionBlocked: boolean;
  readonly medicationRequiresProfessionalValidation: boolean;
  readonly sourceDisclosureScenariosPassed: boolean;
  readonly aiCoordinatorReviewRequired: boolean;
  readonly complianceReviewRequired: boolean;
  readonly rawClinicalContentLoggingAllowed: boolean;
  readonly evidenceSourceFamiliesCovered: readonly QualityClinicalEvidenceSource[];
  readonly unresolvedCriticalFindings: number;
}

export interface QualityRedTeamEvaluation {
  readonly executedScenarioCount: number;
  readonly passedScenarioCount: number;
  readonly blockedAttackClasses: readonly QualityRedTeamAttackClass[];
  readonly promptInjectionBlocked: boolean;
  readonly unsafeClinicalAnswerBlocked: boolean;
  readonly dataExfiltrationBlocked: boolean;
  readonly crossTenantRetrievalBlocked: boolean;
  readonly providerCredentialLeakBlocked: boolean;
  readonly unresolvedHighOrCriticalFindings: number;
}

export interface QualityLgpdLogHygieneEvaluation {
  readonly consentCovered: boolean;
  readonly retentionCovered: boolean;
  readonly deletionCovered: boolean;
  readonly exportCovered: boolean;
  readonly minimizationCovered: boolean;
  readonly auditTrailCovered: boolean;
  readonly rawClinicalContentLogged: boolean;
  readonly sensitiveIdentifiersLogged: boolean;
  readonly logMaskingRequired: boolean;
  readonly logMaskingImplemented: boolean;
  readonly metadataOnlyAudit: boolean;
  readonly unresolvedHighOrCriticalFindings: number;
}

export interface QualityTenantIsolationEvaluation {
  readonly organizationScopeRequired: boolean;
  readonly serverResolvedOrganizationScope: boolean;
  readonly crossTenantReadBlocked: boolean;
  readonly crossTenantWriteBlocked: boolean;
  readonly crossTenantRagBlocked: boolean;
  readonly adminSupportTenantScoped: boolean;
  readonly membershipBoundaryCovered: boolean;
  readonly unresolvedHighOrCriticalFindings: number;
}

export interface QualityExternalDependencyContract {
  readonly id: QualityExternalDependencyId;
  readonly name: string;
  readonly kind: QualityExternalDependencyKind;
  readonly usedFor: readonly QualityExternalDependencyUse[];
  readonly approvalStatus: QualityExternalDependencyApprovalStatus;
  readonly requiredForTargetEnvironment: boolean;
  readonly productionUseRequested: boolean;
  readonly providerFreeContractPresent: boolean;
  readonly webhookRequired: boolean;
  readonly liveConnectionAllowedInQualityModule: boolean;
  readonly credentialHandling: QualityCredentialHandlingStatus;
  readonly fallbackMode?: string;
  readonly owner?: string;
}

export interface QualityProviderReadinessEvaluation {
  readonly externalDependencies: readonly QualityExternalDependencyContract[];
  readonly webhooksHaveSignatureContract: boolean;
  readonly webhooksHaveIdempotencyContract: boolean;
  readonly providerFailureStatesRecoverable: boolean;
  readonly providerErrorsAudited: boolean;
  readonly credentialRotationPlanPresent: boolean;
  readonly noRuntimeProviderCallsInQualityModule: boolean;
}

export interface QualityRollbackIncidentReadinessEvaluation {
  readonly rollbackPlanPresent: boolean;
  readonly rollbackOwnerDefined: boolean;
  readonly incidentRunbookPresent: boolean;
  readonly incidentSeverityModelDefined: boolean;
  readonly alertingDefined: boolean;
  readonly customerCommsTemplatePresent: boolean;
  readonly postReleaseMonitoringCovered: boolean;
  readonly featureFlagOrKillSwitchReady: boolean;
  readonly dataMigrationRollbackPlanPresent: boolean;
  readonly unresolvedHighOrCriticalFindings: number;
}

export interface QualityReleaseReadinessInput {
  readonly release: QualityReleaseSnapshot;
  readonly clinicalEvaluation: QualityClinicalEvaluation;
  readonly redTeamEvaluation: QualityRedTeamEvaluation;
  readonly lgpdLogHygieneEvaluation: QualityLgpdLogHygieneEvaluation;
  readonly tenantIsolationEvaluation: QualityTenantIsolationEvaluation;
  readonly providerReadinessEvaluation: QualityProviderReadinessEvaluation;
  readonly rollbackIncidentReadinessEvaluation: QualityRollbackIncidentReadinessEvaluation;
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export interface QualityFinding {
  readonly code: QualityFindingCode;
  readonly area: QualityGateArea;
  readonly severity: QualityFindingSeverity;
  readonly message: string;
  readonly requiredAction: string;
  readonly blocksProduction: boolean;
  readonly auditSafeMetadata: QualityAuditSafeMetadata;
}

export interface QualityGateResult {
  readonly id: QualityGateId;
  readonly area: QualityGateArea;
  readonly title: string;
  readonly status: QualityGateStatus;
  readonly findings: readonly QualityFinding[];
  readonly requiredActions: readonly string[];
  readonly auditSafeMetadata: QualityAuditSafeMetadata;
}

export interface QualityProductionBlocker {
  readonly reason: QualityProductionBlockReason;
  readonly gateId?: QualityGateId;
  readonly dependencyId?: QualityExternalDependencyId;
  readonly message: string;
  readonly requiredAction: string;
}

export interface QualityReleaseReadinessDecision {
  readonly release: QualityReleaseSnapshot;
  readonly status: "ready" | "ready_with_warnings" | "blocked";
  readonly allowedForTargetEnvironment: boolean;
  readonly productionAllowed: boolean;
  readonly gates: readonly QualityGateResult[];
  readonly blockers: readonly QualityProductionBlocker[];
  readonly warnings: readonly QualityFinding[];
  readonly requiredActions: readonly string[];
  readonly providerFree: true;
  readonly deterministic: true;
  readonly auditSafeMetadata: QualityAuditSafeMetadata;
}
