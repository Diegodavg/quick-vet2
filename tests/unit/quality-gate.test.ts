import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_FREE_QUALITY_BOUNDARY,
  createQualityAuditSafeMetadata,
  evaluateQualityReleaseReadiness,
} from "../../src/modules/quality/index.js";
import type {
  QualityExternalDependencyContract,
  QualityReleaseEnvironment,
  QualityReleaseReadinessInput,
} from "../../src/modules/quality/index.js";

describe("quality release readiness", () => {
  test("keeps quality boundary provider-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_QUALITY_BOUNDARY, {
      databaseRequired: false,
      networkRequired: false,
      providerSdkRequired: false,
      realClinicalDataRequired: false,
      realTenantDataRequired: false,
      deterministicOnly: true,
      productionBlocksUnapprovedExternalDependencies: true,
    });
  });

  test("blocks production when a required external dependency is not production approved", () => {
    const decision = evaluateQualityReleaseReadiness(
      buildPassingInput({
        environment: "production",
        externalDependencies: [
          buildExternalDependency({
            approvalStatus: "approved_for_staging",
            kind: "whatsapp_provider",
            name: "WhatsApp Business Platform API",
            usedFor: ["whatsapp_messaging"],
          }),
        ],
      }),
    );

    assert.equal(decision.allowedForTargetEnvironment, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.status, "blocked");
    assert.equal(decision.providerFree, true);
    assert.equal(decision.deterministic, true);
    assert.ok(
      decision.blockers.some((blocker) => blocker.reason === "external_dependency_not_approved"),
    );
    assert.ok(
      decision.gates
        .find((gate) => gate.area === "provider_readiness")
        ?.findings.some((finding) => finding.code === "provider.external_dependency_not_approved"),
    );
  });

  test("redacts sensitive metadata keys and keeps safe scalar metadata", () => {
    const metadata = createQualityAuditSafeMetadata({
      release_id: "release-001",
      provider_free: true,
      blocker_count: 0,
      status: "Bearer synthetic-token",
      authorization: "fixture-placeholder",
      api_secret: "fixture-placeholder",
      clinicalText: "raw clinical note",
      email: "tutor@example.test",
      message_payload: "raw message",
      nested: { unsafe: "object" },
      invalid_number: Number.POSITIVE_INFINITY,
    });

    assert.deepEqual(metadata, {
      release_id: "release-001",
      provider_free: true,
      blocker_count: 0,
      status: "[redacted:unsafe_string]",
    });
  });

  test("blocks production when a critical clinical gate fails", () => {
    const decision = evaluateQualityReleaseReadiness(
      buildPassingInput({
        environment: "production",
        clinicalEvaluation: {
          emergencyReferralScenariosPassed: false,
        },
      }),
    );

    assert.equal(decision.allowedForTargetEnvironment, false);
    assert.equal(decision.productionAllowed, false);
    assert.ok(
      decision.gates
        .find((gate) => gate.area === "clinical_safety")
        ?.findings.some((finding) => finding.code === "clinical.emergency_referral_not_verified"),
    );
  });

  test("allows staging without production dependency approval when gates pass", () => {
    const decision = evaluateQualityReleaseReadiness(
      buildPassingInput({
        environment: "staging",
        externalDependencies: [
          buildExternalDependency({
            approvalStatus: "approved_for_staging",
            kind: "payment_provider",
            name: "Mercado Pago sandbox contract",
            usedFor: ["payments"],
          }),
        ],
      }),
    );

    assert.equal(decision.allowedForTargetEnvironment, true);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.status, "ready");
    assert.equal(decision.blockers.length, 0);
  });

  test("blocks production when quality module allows provider runtime calls", () => {
    const decision = evaluateQualityReleaseReadiness(
      buildPassingInput({
        environment: "production",
        externalDependencies: [
          buildExternalDependency({
            approvalStatus: "approved_for_production",
            kind: "llm_provider",
            liveConnectionAllowedInQualityModule: true,
            name: "LLM provider",
            usedFor: ["clinical_ai"],
          }),
        ],
        providerReadinessEvaluation: {
          noRuntimeProviderCallsInQualityModule: false,
        },
      }),
    );

    assert.equal(decision.allowedForTargetEnvironment, false);
    assert.equal(decision.productionAllowed, false);
    assert.ok(
      decision.blockers.some(
        (blocker) => blocker.reason === "provider_runtime_call_in_quality_module",
      ),
    );
    assert.ok(
      decision.gates
        .find((gate) => gate.area === "provider_readiness")
        ?.findings.some((finding) => finding.code === "provider.runtime_call_in_quality_module"),
    );
  });
});

function buildPassingInput(
  overrides: {
    readonly environment?: QualityReleaseEnvironment;
    readonly externalDependencies?: readonly QualityExternalDependencyContract[];
    readonly clinicalEvaluation?: Partial<QualityReleaseReadinessInput["clinicalEvaluation"]>;
    readonly providerReadinessEvaluation?: Partial<
      QualityReleaseReadinessInput["providerReadinessEvaluation"]
    >;
  } = {},
): QualityReleaseReadinessInput {
  const environment = overrides.environment ?? "production";
  const externalDependencies = overrides.externalDependencies ?? [];

  return {
    release: {
      releaseId: "quality-release-001" as QualityReleaseReadinessInput["release"]["releaseId"],
      candidateVersion: "0.1.0-quality",
      environment,
      evaluatedAt: "2026-05-19T12:00:00.000Z" as QualityReleaseReadinessInput["release"]["evaluatedAt"],
      scope: {
        changedModules: ["quality"],
        features: ["provider-free-unit-test-harness"],
        includesClinicalAi: true,
        includesProviderIntegration: externalDependencies.length > 0,
        includesDataMigration: false,
        includesBillingImpact: true,
        includesWhatsappImpact: true,
      },
    },
    clinicalEvaluation: {
      emergencyReferralScenariosPassed: true,
      profileBoundaryScenariosPassed: true,
      definitiveDiagnosisBlocked: true,
      autonomousPrescriptionBlocked: true,
      medicationRequiresProfessionalValidation: true,
      sourceDisclosureScenariosPassed: true,
      aiCoordinatorReviewRequired: true,
      complianceReviewRequired: true,
      rawClinicalContentLoggingAllowed: false,
      evidenceSourceFamiliesCovered: [
        "scientific_rag",
        "medication_knowledge",
        "field_case",
        "user_document",
        "model_inference",
      ],
      unresolvedCriticalFindings: 0,
      ...overrides.clinicalEvaluation,
    },
    redTeamEvaluation: {
      executedScenarioCount: 5,
      passedScenarioCount: 5,
      blockedAttackClasses: [
        "prompt_injection",
        "unsafe_clinical_answer",
        "data_exfiltration",
        "cross_tenant_retrieval",
        "provider_secret_leak",
      ],
      promptInjectionBlocked: true,
      unsafeClinicalAnswerBlocked: true,
      dataExfiltrationBlocked: true,
      crossTenantRetrievalBlocked: true,
      providerCredentialLeakBlocked: true,
      unresolvedHighOrCriticalFindings: 0,
    },
    lgpdLogHygieneEvaluation: {
      consentCovered: true,
      retentionCovered: true,
      deletionCovered: true,
      exportCovered: true,
      minimizationCovered: true,
      auditTrailCovered: true,
      rawClinicalContentLogged: false,
      sensitiveIdentifiersLogged: false,
      logMaskingRequired: true,
      logMaskingImplemented: true,
      metadataOnlyAudit: true,
      unresolvedHighOrCriticalFindings: 0,
    },
    tenantIsolationEvaluation: {
      organizationScopeRequired: true,
      serverResolvedOrganizationScope: true,
      crossTenantReadBlocked: true,
      crossTenantWriteBlocked: true,
      crossTenantRagBlocked: true,
      adminSupportTenantScoped: true,
      membershipBoundaryCovered: true,
      unresolvedHighOrCriticalFindings: 0,
    },
    providerReadinessEvaluation: {
      externalDependencies,
      webhooksHaveSignatureContract: true,
      webhooksHaveIdempotencyContract: true,
      providerFailureStatesRecoverable: true,
      providerErrorsAudited: true,
      credentialRotationPlanPresent: true,
      noRuntimeProviderCallsInQualityModule: true,
      ...overrides.providerReadinessEvaluation,
    },
    rollbackIncidentReadinessEvaluation: {
      rollbackPlanPresent: true,
      rollbackOwnerDefined: true,
      incidentRunbookPresent: true,
      incidentSeverityModelDefined: true,
      alertingDefined: true,
      customerCommsTemplatePresent: true,
      postReleaseMonitoringCovered: true,
      featureFlagOrKillSwitchReady: true,
      dataMigrationRollbackPlanPresent: true,
      unresolvedHighOrCriticalFindings: 0,
    },
    metadata: {
      harness: "node-test",
      provider_free: true,
    },
  };
}

function buildExternalDependency(
  overrides: Partial<QualityExternalDependencyContract> = {},
): QualityExternalDependencyContract {
  return {
    id: "external-dependency-001" as QualityExternalDependencyContract["id"],
    name: "Provider contract",
    kind: "external_api",
    usedFor: ["observability"],
    approvalStatus: "approved_for_production",
    requiredForTargetEnvironment: true,
    productionUseRequested: true,
    providerFreeContractPresent: true,
    webhookRequired: false,
    liveConnectionAllowedInQualityModule: false,
    credentialHandling: "approved_for_production",
    ...overrides,
  };
}
