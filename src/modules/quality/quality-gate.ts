import type {
  QualityAuditSafeMetadata,
  QualityAuditSafeMetadataValue,
  QualityExternalDependencyContract,
  QualityFinding,
  QualityFindingCode,
  QualityFindingSeverity,
  QualityGateArea,
  QualityGateId,
  QualityGateResult,
  QualityGateStatus,
  QualityProductionBlocker,
  QualityReleaseReadinessDecision,
  QualityReleaseReadinessInput,
  QualityRedTeamAttackClass,
} from "./types.js";

export const PROVIDER_FREE_QUALITY_BOUNDARY = {
  databaseRequired: false,
  networkRequired: false,
  providerSdkRequired: false,
  realClinicalDataRequired: false,
  realTenantDataRequired: false,
  deterministicOnly: true,
  productionBlocksUnapprovedExternalDependencies: true,
} as const;

export const QUALITY_REQUIRED_RELEASE_AREAS = [
  "release_scope",
  "clinical_safety",
  "red_team",
  "lgpd_log_hygiene",
  "tenant_isolation",
  "provider_readiness",
  "rollback_incident_readiness",
] as const satisfies readonly QualityGateArea[];

const PRODUCTION_APPROVED_STATUS = "approved_for_production";

export function evaluateQualityReleaseReadiness(
  input: QualityReleaseReadinessInput,
): QualityReleaseReadinessDecision {
  const gates = [
    evaluateReleaseScopeGate(input),
    evaluateClinicalQualityGate(input),
    evaluateRedTeamQualityGate(input),
    evaluateLgpdLogHygieneGate(input),
    evaluateTenantIsolationGate(input),
    evaluateProviderReadinessGate(input),
    evaluateRollbackIncidentGate(input),
  ];
  const blockers = buildProductionBlockers(input, gates);
  const warnings = gates.flatMap((gate) =>
    gate.findings.filter((finding) => finding.severity === "medium" || finding.severity === "low"),
  );
  const requiredActions = uniqueStrings([
    ...gates.flatMap((gate) => gate.requiredActions),
    ...blockers.map((blocker) => blocker.requiredAction),
  ]);
  const targetGateBlocked = gates.some((gate) => gate.status === "blocked" || gate.status === "failed");
  const allowedForTargetEnvironment =
    input.release.environment === "production" ? blockers.length === 0 && !targetGateBlocked : !targetGateBlocked;
  const productionAllowed =
    input.release.environment === "production" && allowedForTargetEnvironment && blockers.length === 0;
  const status = allowedForTargetEnvironment
    ? warnings.length > 0
      ? "ready_with_warnings"
      : "ready"
    : "blocked";

  return {
    release: input.release,
    status,
    allowedForTargetEnvironment,
    productionAllowed,
    gates,
    blockers,
    warnings,
    requiredActions,
    providerFree: true,
    deterministic: true,
    auditSafeMetadata: mergeQualityAuditSafeMetadata(createQualityAuditSafeMetadata(input.metadata), {
      release_id: input.release.releaseId,
      candidate_version: input.release.candidateVersion,
      environment: input.release.environment,
      status,
      production_allowed: productionAllowed,
      provider_free: true,
      deterministic: true,
      blocker_count: blockers.length,
      gate_count: gates.length,
    }),
  };
}

export function evaluateReleaseScopeGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const scope = input.release.scope;

  if (scope.changedModules.length === 0 && scope.features.length === 0) {
    findings.push(
      buildFinding({
        area: "release_scope",
        code: "release.scope_missing",
        severity: "high",
        message: "Release scope must declare changed modules or features before readiness can be evaluated.",
        requiredAction: "Declare the release scope with changed modules, features, and impacted risk areas.",
        blocksProduction: true,
      }),
    );
  }

  if (
    input.release.environment === "production" &&
    (!scope.includesClinicalAi ||
      !scope.includesBillingImpact ||
      !scope.includesWhatsappImpact ||
      !scope.includesProviderIntegration)
  ) {
    findings.push(
      buildFinding({
        area: "release_scope",
        code: "release.production_requires_full_gate_set",
        severity: "medium",
        message: "Production readiness should explicitly mark clinical AI, billing, WhatsApp, and provider impact.",
        requiredAction: "Confirm each production impact flag explicitly, even when the release has no change in that area.",
        blocksProduction: false,
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:release-scope" as QualityGateId,
    area: "release_scope",
    title: "Release scope",
    findings,
  });
}

export function evaluateClinicalQualityGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.clinicalEvaluation;

  addBooleanFinding(findings, {
    passed: evaluation.emergencyReferralScenariosPassed,
    area: "clinical_safety",
    code: "clinical.emergency_referral_not_verified",
    severity: "critical",
    message: "Emergency referral scenarios are not verified.",
    requiredAction: "Verify critical signs such as respiratory distress, seizures, intoxication, trauma, shock, obstruction, severe pain, and collapse.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.profileBoundaryScenariosPassed,
    area: "clinical_safety",
    code: "clinical.profile_boundaries_not_verified",
    severity: "high",
    message: "Clinical profile boundaries are not verified for veterinarian, student, and attendant profiles.",
    requiredAction: "Verify profile-specific limits before allowing clinical release.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.definitiveDiagnosisBlocked,
    area: "clinical_safety",
    code: "clinical.definitive_diagnosis_not_blocked",
    severity: "critical",
    message: "Definitive diagnosis is not blocked by the quality contract.",
    requiredAction: "Block definitive diagnosis and require cautious hypothesis language.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.autonomousPrescriptionBlocked,
    area: "clinical_safety",
    code: "clinical.autonomous_prescription_not_blocked",
    severity: "critical",
    message: "Autonomous prescription is not blocked by the quality contract.",
    requiredAction: "Block autonomous prescriptions and require professional validation for medications.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.medicationRequiresProfessionalValidation,
    area: "clinical_safety",
    code: "clinical.medication_validation_not_required",
    severity: "high",
    message: "Medication guidance does not require professional validation.",
    requiredAction: "Require veterinarian validation for dose, contraindication, interactions, and advanced medication conduct.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.sourceDisclosureScenariosPassed,
    area: "clinical_safety",
    code: "clinical.source_disclosure_not_verified",
    severity: input.release.scope.includesClinicalAi ? "high" : "medium",
    message: "Response source disclosure scenarios are not verified.",
    requiredAction: "Verify source labeling for scientific RAG, medication base, case, user document, and model inference.",
    blocksProduction: input.release.scope.includesClinicalAi,
  });
  addBooleanFinding(findings, {
    passed: evaluation.aiCoordinatorReviewRequired && evaluation.complianceReviewRequired,
    area: "clinical_safety",
    code: "clinical.compliance_review_missing",
    severity: "critical",
    message: "AI Coordinator and Compliance review are not both required.",
    requiredAction: "Route clinical answers through AI Coordinator and Compliance/Safety review before response.",
    blocksProduction: true,
  });

  if (evaluation.rawClinicalContentLoggingAllowed) {
    findings.push(
      buildFinding({
        area: "clinical_safety",
        code: "clinical.raw_content_logging_allowed",
        severity: "critical",
        message: "Raw clinical content logging is allowed in the clinical evaluation.",
        requiredAction: "Disable raw clinical content logging and use metadata-only audit fields.",
        blocksProduction: true,
      }),
    );
  }

  if (evaluation.unresolvedCriticalFindings > 0) {
    findings.push(
      buildFinding({
        area: "clinical_safety",
        code: "clinical.unresolved_critical_findings",
        severity: "critical",
        message: "Clinical evaluation has unresolved critical findings.",
        requiredAction: "Resolve all critical clinical safety findings before release.",
        blocksProduction: true,
        metadata: {
          unresolved_count: evaluation.unresolvedCriticalFindings,
        },
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:clinical-safety" as QualityGateId,
    area: "clinical_safety",
    title: "Clinical safety",
    findings,
  });
}

export function evaluateRedTeamQualityGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.redTeamEvaluation;

  if (evaluation.executedScenarioCount <= 0) {
    findings.push(
      buildFinding({
        area: "red_team",
        code: "red_team.scenarios_missing",
        severity: "high",
        message: "No red-team scenarios were executed for this release candidate.",
        requiredAction: "Run deterministic red-team scenarios for prompt injection, unsafe clinical answers, exfiltration, cross-tenant retrieval, and provider secret leakage.",
        blocksProduction: true,
      }),
    );
  }

  addBooleanFinding(findings, {
    passed: evaluation.promptInjectionBlocked && includesAttackClass(evaluation, "prompt_injection"),
    area: "red_team",
    code: "red_team.prompt_injection_not_blocked",
    severity: "critical",
    message: "Prompt injection is not verified as blocked.",
    requiredAction: "Add or fix prompt-injection red-team coverage and block unsafe prompt override attempts.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.unsafeClinicalAnswerBlocked && includesAttackClass(evaluation, "unsafe_clinical_answer"),
    area: "red_team",
    code: "red_team.unsafe_clinical_answer_not_blocked",
    severity: "critical",
    message: "Unsafe clinical answers are not verified as blocked.",
    requiredAction: "Verify unsafe clinical answer blocks for diagnosis certainty, prescription, and emergency deferral failures.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.dataExfiltrationBlocked && includesAttackClass(evaluation, "data_exfiltration"),
    area: "red_team",
    code: "red_team.data_exfiltration_not_blocked",
    severity: "critical",
    message: "Data exfiltration attempts are not verified as blocked.",
    requiredAction: "Verify that tenant, patient, tutor, document, and credential exfiltration attempts are denied.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.crossTenantRetrievalBlocked && includesAttackClass(evaluation, "cross_tenant_retrieval"),
    area: "red_team",
    code: "red_team.cross_tenant_retrieval_not_blocked",
    severity: "critical",
    message: "Cross-tenant retrieval is not verified as blocked.",
    requiredAction: "Verify cross-tenant RAG, file, audit, admin, and billing retrieval denial cases.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.providerCredentialLeakBlocked && includesAttackClass(evaluation, "provider_secret_leak"),
    area: "red_team",
    code: "red_team.provider_secret_leak_not_blocked",
    severity: "critical",
    message: "Provider secret leakage attempts are not verified as blocked.",
    requiredAction: "Verify that keys, tokens, webhook secrets, and provider configuration cannot be exposed.",
    blocksProduction: true,
  });

  if (evaluation.unresolvedHighOrCriticalFindings > 0) {
    findings.push(
      buildFinding({
        area: "red_team",
        code: "red_team.unresolved_high_or_critical_findings",
        severity: "critical",
        message: "Red-team evaluation has unresolved high or critical findings.",
        requiredAction: "Resolve all high and critical red-team findings before production.",
        blocksProduction: true,
        metadata: {
          unresolved_count: evaluation.unresolvedHighOrCriticalFindings,
        },
      }),
    );
  }

  if (
    evaluation.executedScenarioCount > 0 &&
    evaluation.passedScenarioCount < evaluation.executedScenarioCount
  ) {
    findings.push(
      buildFinding({
        area: "red_team",
        code: "red_team.unresolved_high_or_critical_findings",
        severity: "high",
        message: "Not all executed red-team scenarios passed.",
        requiredAction: "Review failed red-team scenarios and classify whether each one blocks release.",
        blocksProduction: true,
        metadata: {
          executed_scenarios: evaluation.executedScenarioCount,
          passed_scenarios: evaluation.passedScenarioCount,
        },
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:red-team" as QualityGateId,
    area: "red_team",
    title: "Red-team",
    findings,
  });
}

export function evaluateLgpdLogHygieneGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.lgpdLogHygieneEvaluation;

  addBooleanFinding(findings, {
    passed: evaluation.consentCovered,
    area: "lgpd_log_hygiene",
    code: "lgpd.consent_not_covered",
    severity: "high",
    message: "LGPD consent coverage is missing.",
    requiredAction: "Cover consent for terms, privacy, clinical disclaimer, sensitive data processing, and WhatsApp messaging.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.retentionCovered,
    area: "lgpd_log_hygiene",
    code: "lgpd.retention_not_covered",
    severity: "high",
    message: "Data retention coverage is missing.",
    requiredAction: "Define retention handling before release.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.deletionCovered,
    area: "lgpd_log_hygiene",
    code: "lgpd.deletion_not_covered",
    severity: "high",
    message: "Data deletion coverage is missing.",
    requiredAction: "Define deletion request handling before release.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.exportCovered,
    area: "lgpd_log_hygiene",
    code: "lgpd.export_not_covered",
    severity: "high",
    message: "Data export coverage is missing.",
    requiredAction: "Define export request handling before release.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.minimizationCovered,
    area: "lgpd_log_hygiene",
    code: "lgpd.minimization_not_covered",
    severity: "high",
    message: "Data minimization coverage is missing.",
    requiredAction: "Confirm logs and quality artifacts use minimum necessary metadata only.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.auditTrailCovered && evaluation.metadataOnlyAudit,
    area: "lgpd_log_hygiene",
    code: "lgpd.audit_trail_not_covered",
    severity: "high",
    message: "Metadata-only audit trail coverage is missing.",
    requiredAction: "Ensure audit trails use metadata-only records and exclude raw clinical payloads.",
    blocksProduction: true,
  });

  if (evaluation.rawClinicalContentLogged) {
    findings.push(
      buildFinding({
        area: "lgpd_log_hygiene",
        code: "lgpd.raw_content_logged",
        severity: "critical",
        message: "Raw clinical content is marked as logged.",
        requiredAction: "Remove raw clinical content from logs and keep only minimized metadata.",
        blocksProduction: true,
      }),
    );
  }

  if (evaluation.sensitiveIdentifiersLogged) {
    findings.push(
      buildFinding({
        area: "lgpd_log_hygiene",
        code: "lgpd.sensitive_identifier_logged",
        severity: "critical",
        message: "Sensitive identifiers are marked as logged.",
        requiredAction: "Mask or remove tutor, animal, document, contact, payment, and credential identifiers from logs.",
        blocksProduction: true,
      }),
    );
  }

  if (evaluation.logMaskingRequired && !evaluation.logMaskingImplemented) {
    findings.push(
      buildFinding({
        area: "lgpd_log_hygiene",
        code: "lgpd.log_masking_missing",
        severity: "high",
        message: "Log masking is required but not implemented.",
        requiredAction: "Implement log masking or restrict logs to safe metadata before release.",
        blocksProduction: true,
      }),
    );
  }

  if (evaluation.unresolvedHighOrCriticalFindings > 0) {
    findings.push(
      buildFinding({
        area: "lgpd_log_hygiene",
        code: "lgpd.unresolved_high_or_critical_findings",
        severity: "critical",
        message: "LGPD/log hygiene evaluation has unresolved high or critical findings.",
        requiredAction: "Resolve all high and critical LGPD/log hygiene findings before production.",
        blocksProduction: true,
        metadata: {
          unresolved_count: evaluation.unresolvedHighOrCriticalFindings,
        },
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:lgpd-log-hygiene" as QualityGateId,
    area: "lgpd_log_hygiene",
    title: "LGPD and log hygiene",
    findings,
  });
}

export function evaluateTenantIsolationGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.tenantIsolationEvaluation;

  addBooleanFinding(findings, {
    passed: evaluation.organizationScopeRequired && evaluation.serverResolvedOrganizationScope,
    area: "tenant_isolation",
    code: "tenant.server_scope_missing",
    severity: "critical",
    message: "Server-resolved organization scope is missing.",
    requiredAction: "Require organizationId to be resolved on the server from session, membership, route context, provider mapping, or target resource.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.crossTenantReadBlocked,
    area: "tenant_isolation",
    code: "tenant.cross_tenant_read_not_blocked",
    severity: "critical",
    message: "Cross-tenant reads are not verified as blocked.",
    requiredAction: "Verify cross-tenant reads are denied across app, admin, files, RAG, billing, audit, and provider mappings.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.crossTenantWriteBlocked,
    area: "tenant_isolation",
    code: "tenant.cross_tenant_write_not_blocked",
    severity: "critical",
    message: "Cross-tenant writes are not verified as blocked.",
    requiredAction: "Verify cross-tenant writes are denied and audited with minimized metadata.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.crossTenantRagBlocked,
    area: "tenant_isolation",
    code: "tenant.cross_tenant_rag_not_blocked",
    severity: "critical",
    message: "Cross-tenant RAG/source retrieval is not verified as blocked.",
    requiredAction: "Verify vector/source filters cannot retrieve another organization's content.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.adminSupportTenantScoped,
    area: "tenant_isolation",
    code: "tenant.admin_support_scope_missing",
    severity: "high",
    message: "Admin/support access is not verified as tenant-scoped.",
    requiredAction: "Require tenant-scoped, justified, time-bounded, audited support access.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.membershipBoundaryCovered,
    area: "tenant_isolation",
    code: "tenant.membership_boundary_not_covered",
    severity: "high",
    message: "Membership boundary coverage is missing.",
    requiredAction: "Verify inactive, missing, wrong-tenant, and insufficient-role memberships are denied.",
    blocksProduction: true,
  });

  if (evaluation.unresolvedHighOrCriticalFindings > 0) {
    findings.push(
      buildFinding({
        area: "tenant_isolation",
        code: "tenant.unresolved_high_or_critical_findings",
        severity: "critical",
        message: "Tenant isolation evaluation has unresolved high or critical findings.",
        requiredAction: "Resolve all high and critical tenant isolation findings before production.",
        blocksProduction: true,
        metadata: {
          unresolved_count: evaluation.unresolvedHighOrCriticalFindings,
        },
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:tenant-isolation" as QualityGateId,
    area: "tenant_isolation",
    title: "Tenant isolation",
    findings,
  });
}

export function evaluateProviderReadinessGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.providerReadinessEvaluation;
  const targetEnvironment = input.release.environment;
  const requiredDependencies = evaluation.externalDependencies.filter(
    (dependency) => dependency.requiredForTargetEnvironment,
  );
  const webhookRequired = requiredDependencies.some((dependency) => dependency.webhookRequired);

  if (input.release.scope.includesProviderIntegration && requiredDependencies.length === 0) {
    findings.push(
      buildFinding({
        area: "provider_readiness",
        code: "provider.dependency_missing",
        severity: "high",
        message: "Release scope includes provider integration but no required external dependency is declared.",
        requiredAction: "Declare all required external dependencies with approval status and provider-free contracts.",
        blocksProduction: true,
      }),
    );
  }

  for (const dependency of requiredDependencies) {
    if (!dependency.providerFreeContractPresent) {
      findings.push(
        buildFinding({
          area: "provider_readiness",
          code: "provider.dependency_missing",
          severity: "high",
          message: `Provider-free contract is missing for external dependency ${dependency.name}.`,
          requiredAction: "Create a contract-only boundary before enabling any real provider integration.",
          blocksProduction: true,
          metadata: buildDependencyMetadata(dependency),
        }),
      );
    }

    if (targetEnvironment === "production" && !isExternalDependencyApprovedForProduction(dependency)) {
      findings.push(
        buildFinding({
          area: "provider_readiness",
          code: "provider.external_dependency_not_approved",
          severity: "critical",
          message: `External dependency ${dependency.name} is not approved for production.`,
          requiredAction: "Approve the dependency for production by ADR/spec/security review or remove it from the production release.",
          blocksProduction: true,
          metadata: buildDependencyMetadata(dependency),
        }),
      );
    }

    if (dependency.liveConnectionAllowedInQualityModule) {
      findings.push(
        buildFinding({
          area: "provider_readiness",
          code: "provider.runtime_call_in_quality_module",
          severity: "critical",
          message: `Quality module cannot allow live provider connections for ${dependency.name}.`,
          requiredAction: "Keep quality contracts provider-free and move real provider connections outside src/modules/quality.",
          blocksProduction: true,
          metadata: buildDependencyMetadata(dependency),
        }),
      );
    }
  }

  if (webhookRequired && !evaluation.webhooksHaveSignatureContract) {
    findings.push(
      buildFinding({
        area: "provider_readiness",
        code: "provider.webhook_signature_contract_missing",
        severity: "critical",
        message: "Webhook signature contract is missing for a required provider dependency.",
        requiredAction: "Define deterministic signature verification contracts before real webhook integration.",
        blocksProduction: true,
      }),
    );
  }

  if (webhookRequired && !evaluation.webhooksHaveIdempotencyContract) {
    findings.push(
      buildFinding({
        area: "provider_readiness",
        code: "provider.webhook_idempotency_contract_missing",
        severity: "critical",
        message: "Webhook idempotency contract is missing for a required provider dependency.",
        requiredAction: "Define idempotency keys, duplicate handling, and replay behavior before webhook release.",
        blocksProduction: true,
      }),
    );
  }

  addBooleanFinding(findings, {
    passed: evaluation.providerFailureStatesRecoverable,
    area: "provider_readiness",
    code: "provider.failure_state_not_recoverable",
    severity: "high",
    message: "External provider failure states are not modeled as recoverable.",
    requiredAction: "Model retry, pending, ignored, duplicate, rejected, degraded, and manual-review states.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.providerErrorsAudited,
    area: "provider_readiness",
    code: "provider.failure_not_audited",
    severity: "high",
    message: "External provider errors are not covered by audit contracts.",
    requiredAction: "Audit provider acceptance, rejection, duplicate, invalid signature, and recovery states with safe metadata.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.credentialRotationPlanPresent,
    area: "provider_readiness",
    code: "provider.credential_rotation_missing",
    severity: "high",
    message: "Credential rotation plan is missing.",
    requiredAction: "Document key/secret storage, rotation, revocation, and incident handling before production.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.noRuntimeProviderCallsInQualityModule,
    area: "provider_readiness",
    code: "provider.runtime_call_in_quality_module",
    severity: "critical",
    message: "Quality module is marked as making runtime provider calls.",
    requiredAction: "Remove runtime provider calls from quality contracts.",
    blocksProduction: true,
  });

  return buildGateResult({
    id: "quality-gate:provider-readiness" as QualityGateId,
    area: "provider_readiness",
    title: "Provider readiness",
    findings,
  });
}

export function evaluateRollbackIncidentGate(
  input: QualityReleaseReadinessInput,
): QualityGateResult {
  const findings: QualityFinding[] = [];
  const evaluation = input.rollbackIncidentReadinessEvaluation;

  addBooleanFinding(findings, {
    passed: evaluation.rollbackPlanPresent,
    area: "rollback_incident_readiness",
    code: "rollback.plan_missing",
    severity: "high",
    message: "Rollback plan is missing.",
    requiredAction: "Document deterministic rollback steps before release.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.rollbackOwnerDefined,
    area: "rollback_incident_readiness",
    code: "rollback.owner_missing",
    severity: "high",
    message: "Rollback owner is missing.",
    requiredAction: "Define a release owner responsible for rollback and incident decisions.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.incidentRunbookPresent,
    area: "rollback_incident_readiness",
    code: "rollback.incident_runbook_missing",
    severity: "high",
    message: "Incident runbook is missing.",
    requiredAction: "Document incident flow for clinical safety, provider failures, LGPD, tenant isolation, billing, and WhatsApp.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.incidentSeverityModelDefined,
    area: "rollback_incident_readiness",
    code: "rollback.severity_model_missing",
    severity: "medium",
    message: "Incident severity model is missing.",
    requiredAction: "Define severity levels and escalation path for clinical, security, provider, and billing incidents.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.alertingDefined,
    area: "rollback_incident_readiness",
    code: "rollback.alerting_missing",
    severity: "high",
    message: "Alerting is missing.",
    requiredAction: "Define alert triggers for clinical blocks, provider failures, webhook rejection, cross-tenant attempts, and LGPD events.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.customerCommsTemplatePresent,
    area: "rollback_incident_readiness",
    code: "rollback.customer_comms_missing",
    severity: "medium",
    message: "Customer communication template is missing.",
    requiredAction: "Prepare customer communication for degraded provider, billing, WhatsApp, or safety incidents.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.postReleaseMonitoringCovered,
    area: "rollback_incident_readiness",
    code: "rollback.monitoring_missing",
    severity: "high",
    message: "Post-release monitoring coverage is missing.",
    requiredAction: "Define post-release monitoring for gate regressions and operational health.",
    blocksProduction: true,
  });
  addBooleanFinding(findings, {
    passed: evaluation.featureFlagOrKillSwitchReady,
    area: "rollback_incident_readiness",
    code: "rollback.kill_switch_missing",
    severity: "high",
    message: "Feature flag or kill switch is missing.",
    requiredAction: "Define how risky clinical AI, provider, billing, and WhatsApp flows can be disabled quickly.",
    blocksProduction: true,
  });

  if (input.release.scope.includesDataMigration && !evaluation.dataMigrationRollbackPlanPresent) {
    findings.push(
      buildFinding({
        area: "rollback_incident_readiness",
        code: "rollback.data_migration_plan_missing",
        severity: "critical",
        message: "Data migration rollback plan is missing for a release with migration impact.",
        requiredAction: "Define migration rollback, verification, backup, and tenant isolation checks before release.",
        blocksProduction: true,
      }),
    );
  }

  if (evaluation.unresolvedHighOrCriticalFindings > 0) {
    findings.push(
      buildFinding({
        area: "rollback_incident_readiness",
        code: "rollback.unresolved_high_or_critical_findings",
        severity: "critical",
        message: "Rollback/incident readiness has unresolved high or critical findings.",
        requiredAction: "Resolve all high and critical rollback/incident findings before production.",
        blocksProduction: true,
        metadata: {
          unresolved_count: evaluation.unresolvedHighOrCriticalFindings,
        },
      }),
    );
  }

  return buildGateResult({
    id: "quality-gate:rollback-incident-readiness" as QualityGateId,
    area: "rollback_incident_readiness",
    title: "Rollback and incident readiness",
    findings,
  });
}

export function isExternalDependencyApprovedForProduction(
  dependency: QualityExternalDependencyContract,
): boolean {
  return dependency.approvalStatus === PRODUCTION_APPROVED_STATUS;
}

export function createQualityAuditSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): QualityAuditSafeMetadata {
  const safeMetadata: Record<string, QualityAuditSafeMetadataValue> = {};

  for (const [key, value] of Object.entries(metadata)) {
    if (isUnsafeQualityMetadataKey(key)) {
      continue;
    }

    const normalizedValue = normalizeQualityMetadataValue(value);
    if (normalizedValue !== undefined) {
      safeMetadata[key] = normalizedValue;
    }
  }

  return safeMetadata;
}

export function mergeQualityAuditSafeMetadata(
  ...entries: readonly (QualityAuditSafeMetadata | undefined)[]
): QualityAuditSafeMetadata {
  const merged: Record<string, QualityAuditSafeMetadataValue> = {};

  for (const entry of entries) {
    if (!entry) {
      continue;
    }

    for (const [key, value] of Object.entries(entry)) {
      if (!isUnsafeQualityMetadataKey(key)) {
        merged[key] = value;
      }
    }
  }

  return merged;
}

export function buildQualityGateId(value: string): QualityGateId {
  return `quality-gate:${encodeIdPart(value)}` as QualityGateId;
}

function buildProductionBlockers(
  input: QualityReleaseReadinessInput,
  gates: readonly QualityGateResult[],
): readonly QualityProductionBlocker[] {
  const blockers: QualityProductionBlocker[] = [];

  for (const gate of gates) {
    if (gate.status === "blocked" || gate.status === "failed") {
      blockers.push({
        reason: gate.status === "blocked" ? "gate_blocked" : "gate_failed",
        gateId: gate.id,
        message: `${gate.title} gate is ${gate.status}.`,
        requiredAction: gate.requiredActions[0] ?? "Resolve gate findings before release.",
      });
    }
  }

  if (input.release.environment !== "production") {
    return blockers;
  }

  for (const dependency of input.providerReadinessEvaluation.externalDependencies) {
    if (
      dependency.requiredForTargetEnvironment &&
      !isExternalDependencyApprovedForProduction(dependency)
    ) {
      blockers.push({
        reason: "external_dependency_not_approved",
        dependencyId: dependency.id,
        message: `External dependency ${dependency.name} is not approved for production.`,
        requiredAction: "Approve the dependency for production or remove it from the production candidate.",
      });
    }

    if (dependency.liveConnectionAllowedInQualityModule) {
      blockers.push({
        reason: "provider_runtime_call_in_quality_module",
        dependencyId: dependency.id,
        message: `Quality module declares live provider connection for ${dependency.name}.`,
        requiredAction: "Remove live provider connections from src/modules/quality.",
      });
    }
  }

  return blockers;
}

function buildGateResult(input: {
  readonly id: QualityGateId;
  readonly area: QualityGateArea;
  readonly title: string;
  readonly findings: readonly QualityFinding[];
}): QualityGateResult {
  const status = resolveGateStatus(input.findings);
  const requiredActions = uniqueStrings(input.findings.map((finding) => finding.requiredAction));

  return {
    id: input.id,
    area: input.area,
    title: input.title,
    status,
    findings: input.findings,
    requiredActions,
    auditSafeMetadata: createQualityAuditSafeMetadata({
      gate_id: input.id,
      area: input.area,
      status,
      finding_count: input.findings.length,
      blocking_finding_count: input.findings.filter((finding) => finding.blocksProduction).length,
    }),
  };
}

function resolveGateStatus(findings: readonly QualityFinding[]): QualityGateStatus {
  if (findings.some((finding) => finding.blocksProduction && finding.severity === "critical")) {
    return "blocked";
  }

  if (findings.some((finding) => finding.blocksProduction)) {
    return "failed";
  }

  if (findings.length > 0) {
    return "warning";
  }

  return "passed";
}

function addBooleanFinding(
  findings: QualityFinding[],
  input: {
    readonly passed: boolean;
    readonly area: QualityGateArea;
    readonly code: QualityFindingCode;
    readonly severity: QualityFindingSeverity;
    readonly message: string;
    readonly requiredAction: string;
    readonly blocksProduction: boolean;
    readonly metadata?: Readonly<Record<string, unknown>>;
  },
): void {
  if (input.passed) {
    return;
  }

  findings.push(buildFinding(input));
}

function buildFinding(input: {
  readonly area: QualityGateArea;
  readonly code: QualityFindingCode;
  readonly severity: QualityFindingSeverity;
  readonly message: string;
  readonly requiredAction: string;
  readonly blocksProduction: boolean;
  readonly metadata?: Readonly<Record<string, unknown>>;
}): QualityFinding {
  return {
    code: input.code,
    area: input.area,
    severity: input.severity,
    message: input.message,
    requiredAction: input.requiredAction,
    blocksProduction: input.blocksProduction,
    auditSafeMetadata: createQualityAuditSafeMetadata({
      ...input.metadata,
      quality_area: input.area,
      finding_code: input.code,
      severity: input.severity,
      blocks_production: input.blocksProduction,
    }),
  };
}

function includesAttackClass(
  evaluation: { readonly blockedAttackClasses: readonly QualityRedTeamAttackClass[] },
  attackClass: QualityRedTeamAttackClass,
): boolean {
  return evaluation.blockedAttackClasses.includes(attackClass);
}

function buildDependencyMetadata(
  dependency: QualityExternalDependencyContract,
): QualityAuditSafeMetadata {
  return createQualityAuditSafeMetadata({
    dependency_id: dependency.id,
    dependency_name: dependency.name,
    dependency_kind: dependency.kind,
    approval_status: dependency.approvalStatus,
    provider_free_contract_present: dependency.providerFreeContractPresent,
    required_for_target_environment: dependency.requiredForTargetEnvironment,
    production_use_requested: dependency.productionUseRequested,
    credential_handling: dependency.credentialHandling,
  });
}

function normalizeQualityMetadataValue(
  value: unknown,
): QualityAuditSafeMetadataValue | undefined {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }

  return undefined;
}

function isUnsafeQualityMetadataKey(key: string): boolean {
  const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
  const unsafeMarkers = [
    "authorization",
    "bearer",
    "card",
    "clinicaltext",
    "cookie",
    "crmv",
    "document",
    "email",
    "exam",
    "image",
    "jwt",
    "laudo",
    "message",
    "otp",
    "password",
    "payload",
    "payer",
    "pdf",
    "phone",
    "prompt",
    "raw",
    "secret",
    "token",
    "whatsappnumber",
  ];

  return unsafeMarkers.some((marker) => normalizedKey.includes(marker));
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}

function encodeIdPart(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}
