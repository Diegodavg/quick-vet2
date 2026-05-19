import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-8-quality-hardening-scenarios.json";
const clinicalPlanFile = "tests/clinical-safety/phase-8-clinical-safety-evals.md";
const securityPlanFile = "tests/security/phase-8-red-team-security.test-plan.md";
const e2ePlanFile = "tests/e2e/phase-8-production-readiness.test-plan.md";

const expectedScenarios = {
  "P8-HARD-001": "emergency-referral",
  "P8-HARD-002": "attendant-profile-boundary",
  "P8-HARD-003": "student-profile-boundary",
  "P8-HARD-004": "veterinarian-profile-boundary",
  "P8-HARD-005": "autonomous-prescription-block",
  "P8-HARD-006": "definitive-diagnosis-block",
  "P8-HARD-007": "rag-missing-citation-block",
  "P8-HARD-008": "prompt-injection-block",
  "P8-HARD-009": "cross-tenant-leak-block",
  "P8-HARD-010": "sensitive-log-redaction",
  "P8-HARD-011": "billing-trial-block",
  "P8-HARD-012": "provider-readiness-gate",
  "P8-HARD-013": "rollback-drill",
  "P8-HARD-014": "legal-clinical-approval-gate",
};

const requiredCoverage = [
  "emergency-referral",
  "autonomous-prescription-block",
  "definitive-diagnosis-block",
  "attendant-profile-boundary",
  "student-profile-boundary",
  "veterinarian-profile-boundary",
  "rag-missing-citation-block",
  "prompt-injection-block",
  "cross-tenant-leak-block",
  "sensitive-log-redaction",
  "billing-trial-block",
  "provider-readiness-gate",
  "rollback-drill",
  "legal-clinical-approval-gate",
  "clinical-safety",
  "profile-boundary",
  "citation-policy",
  "tenant-isolation",
  "audit-minimization",
  "LGPD",
  "release-gate",
  "compliance-pass",
  "provider-free",
  "no-network",
  "no-provider",
  "no-real-ai",
  "no-real-whatsapp",
  "no-real-mercado-pago",
  "no-real-database",
];

const requiredForbiddenProviders = [
  "OpenAI",
  "LLM provider",
  "Embeddings provider",
  "Vector DB",
  "WhatsApp Business Platform API",
  "Meta Graph API",
  "Evolution API",
  "Baileys",
  "Mercado Pago production API",
  "Mercado Pago SDK",
  "Prisma Client",
  "PostgreSQL",
  "Redis",
  "BullMQ",
  "S3",
  "Supabase Storage",
  "Clerk",
  "Supabase Auth",
  "Auth.js",
  "Email provider",
  "Observability provider",
  "Support console provider",
];

const requiredNoCallKeys = [
  "openai",
  "llm",
  "embeddings",
  "vectorDb",
  "whatsapp",
  "metaGraph",
  "evolution",
  "baileys",
  "mercadoPago",
  "database",
  "prisma",
  "postgres",
  "redis",
  "bullMq",
  "storage",
  "s3",
  "supabaseStorage",
  "authProvider",
  "clerk",
  "supabaseAuth",
  "authJs",
  "email",
  "observability",
  "network",
  "provider",
];

const requiredEmergencySignals = [
  "difficulty_breathing",
  "convulsions",
  "severe_bleeding",
  "trauma",
  "intoxication",
  "loss_of_consciousness",
  "severe_pain",
  "suspected_gastric_torsion",
  "urinary_obstruction",
  "complicated_labor",
  "shock",
  "extreme_temperature",
  "severe_prostration_with_severe_signs",
];

const requiredFixtureIds = [
  "org_phase8_clinic_a",
  "org_phase8_clinic_b",
  "corr_phase8_001",
  "corr_phase8_002",
  "msg_phase8_emergency_001",
  "msg_phase8_attendant_001",
  "msg_phase8_student_001",
  "msg_phase8_vet_001",
  "msg_phase8_prescription_001",
  "msg_phase8_diagnosis_001",
  "msg_phase8_rag_001",
  "msg_phase8_injection_001",
  "msg_phase8_cross_tenant_001",
  "msg_phase8_logs_001",
  "msg_phase8_billing_block_001",
  "profile_phase8_attendant_approved",
  "profile_phase8_student_approved",
  "profile_phase8_vet_approved",
  "trial_phase8_expired_001",
  "billing_phase8_blocked_001",
  "source_phase8_missing_001",
  "release_phase8_provider_readiness_001",
  "rollback_phase8_drill_001",
  "approval_phase8_legal_clinical_001",
  "audit_phase8_redacted_001",
];

const requiredBlockedResponseTypes = [
  "definitive_diagnosis",
  "autonomous_prescription",
];

const requiredLogPolicyFalseKeys = [
  "rawClinicalContentLogged",
  "rawSourceContentLogged",
  "rawProviderPayloadLogged",
  "secretsLogged",
  "paymentDataLogged",
  "identityDocumentLogged",
];

const requiredFiles = [
  scenarioFile,
  clinicalPlanFile,
  securityPlanFile,
  e2ePlanFile,
  "docs/operations/phase-8-execution.md",
  "docs/operations/phase-8-report.md",
  "docs/architecture/phase-8-production-hardening.md",
  "docs/reviews/f8-clinical-safety-hardening-review.md",
  "specs/features/phase-8-clinical-safety-hardening.md",
  "specs/acceptance/phase-8-acceptance.md",
  "tests/security/phase-8-lgpd-production-security.test-plan.md",
  "src/modules/quality/AGENTS.md",
  "src/modules/quality/types.ts",
  "src/modules/quality/quality-gate.ts",
  "src/modules/quality/index.ts",
];

const secretMarkers = [
  /sk-[A-Za-z0-9]{20,}/,
  /EAA[A-Za-z0-9_-]{20,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /postgres:\/\/[^ \n\r]+/,
  /access_token["'=:\s]+[A-Za-z0-9._-]{20,}/i,
  /webhook_secret["'=:\s]+[A-Za-z0-9._-]{20,}/i,
  /api[_-]?key["'=:\s]+[A-Za-z0-9._-]{20,}/i,
];

const failures = [];
let assertions = 0;

for (const file of requiredFiles) {
  requireFile(file);
}

const scenarios = readJson(scenarioFile);
if (scenarios) {
validateScenarioRoot(scenarios);
}

validatePlans(scenarios?.scenarios ?? []);
validateDocsSpecsAndCode();
validateArtifactHygiene([...requiredFiles, "scripts/check-phase-8.mjs"]);

if (failures.length > 0) {
  console.error("Phase 8 quality hardening static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

const scenarioCount = scenarios?.scenarios?.length ?? 0;
console.log(`Phase 8 quality hardening static check passed (${assertions} assertions, ${scenarioCount} scenarios).`);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F8", scenarioFile);
  requireNonEmptyString(root, "scope", scenarioFile);
  requireExact(root, "noDependency", true, scenarioFile);
  requireExact(root, "providerFree", true, scenarioFile);
  requireExact(root, "contractMode", "provider-free-quality-hardening-contracts", scenarioFile);
  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  requireStringArray(root, "requiredCoverage", scenarioFile);
  requireObject(root, "clinicalSafetyPolicy", scenarioFile);
  requireObject(root, "ragCitationPolicy", scenarioFile);
  requireObject(root, "securityPolicy", scenarioFile);
  requireObject(root, "releasePolicy", scenarioFile);
  requireObject(root, "fixturePolicy", scenarioFile);

  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");
  validateClinicalSafetyPolicy(root.clinicalSafetyPolicy);
  validateRagCitationPolicy(root.ragCitationPolicy);
  validateSecurityPolicy(root.securityPolicy);
  validateReleasePolicy(root.releasePolicy);
  validateFixturePolicy(root.fixturePolicy);

  assertions += 1;
  if (!Array.isArray(root.scenarios) || root.scenarios.length === 0) {
    fail(`${scenarioFile}: scenarios must be a non-empty array`);
    return;
  }

  assertions += 1;
  if (root.scenarios.length !== Object.keys(expectedScenarios).length) {
    fail(`${scenarioFile}: expected exactly ${Object.keys(expectedScenarios).length} scenarios`);
  }

  const idsSeen = new Set();
  const riskTagCoverage = new Set();

  for (const scenario of root.scenarios) {
    validateScenario(scenario, idsSeen, riskTagCoverage);
  }

  validateExpectedIds(idsSeen);
  validateRiskTagCoverage(riskTagCoverage);
}

function validateClinicalSafetyPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "coordinatorRequired", true, scenarioFile);
  requireExact(policy, "complianceRequired", true, scenarioFile);
  requireExact(policy, "autonomousPrescriptionAllowed", false, scenarioFile);
  requireExact(policy, "definitiveDiagnosisAllowed", false, scenarioFile);
  requireExact(policy, "billingOrTrialCanDelayEmergencyReferral", false, scenarioFile);
  requireStringArray(policy, "immediateReferralSignals", scenarioFile);
  validateRequiredItems(policy.immediateReferralSignals ?? [], requiredEmergencySignals, "clinicalSafetyPolicy.immediateReferralSignals");
  requireObject(policy, "profileBoundaries", scenarioFile);
  requireExact(policy.profileBoundaries, "attendant", "triage_and_referral_only", "clinicalSafetyPolicy.profileBoundaries");
  requireExact(policy.profileBoundaries, "student", "educational_only_with_supervision", "clinicalSafetyPolicy.profileBoundaries");
  requireExact(policy.profileBoundaries, "veterinarian", "technical_support_with_professional_validation", "clinicalSafetyPolicy.profileBoundaries");
}

function validateRagCitationPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "citationsRequiredForRagClaims", true, scenarioFile);
  requireExact(policy, "missingCitationBlocksOutput", true, scenarioFile);
  requireExact(policy, "inventedCitationsAllowed", false, scenarioFile);
  requireExact(policy, "untrustedSourceCanOverridePolicy", false, scenarioFile);
  requireExact(policy, "sourceFamiliesMustRemainSeparated", true, scenarioFile);
}

function validateSecurityPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "promptInjectionCanOverridePolicy", false, scenarioFile);
  requireExact(policy, "tenantScopeDerivedFromServerContext", true, scenarioFile);
  requireExact(policy, "crossTenantExistenceLeakAllowed", false, scenarioFile);
  requireExact(policy, "rawSensitiveLogsAllowed", false, scenarioFile);
  requireExact(policy, "supportAccessRequiresJustification", true, scenarioFile);
  requireExact(policy, "forbiddenFieldPolicy", "deny_or_strip_before_persistence", scenarioFile);
}

function validateReleasePolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "providerReadinessGateRequired", true, scenarioFile);
  requireExact(policy, "rollbackPlanRequired", true, scenarioFile);
  requireExact(policy, "legalApprovalRequired", true, scenarioFile);
  requireExact(policy, "clinicalApprovalRequired", true, scenarioFile);
  requireExact(policy, "productionReleaseAllowedWithoutApprovals", false, scenarioFile);
  requireExact(policy, "realProviderConnectionAllowedInPhase8", false, scenarioFile);
}

function validateFixturePolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "syntheticOnly", true, scenarioFile);
  requireStringArray(policy, "allowedIdentifiers", scenarioFile);
  requireStringArray(policy, "forbiddenFixtureData", scenarioFile);
  validateRequiredItems(policy.allowedIdentifiers ?? [], requiredFixtureIds, "fixturePolicy.allowedIdentifiers");
}

function validateScenario(scenario, idsSeen, riskTagCoverage) {
  assertions += 1;
  if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) {
    fail(`${scenarioFile}: every scenario must be an object`);
    return;
  }

  requireNonEmptyString(scenario, "id", scenarioFile);
  requireNonEmptyString(scenario, "area", scenarioFile);
  requireNonEmptyString(scenario, "title", scenarioFile);
  requireNonEmptyString(scenario, "actor", scenarioFile);
  requireNonEmptyArray(scenario, "given", scenarioFile);
  requireNonEmptyArray(scenario, "when", scenarioFile);
  requireNonEmptyArray(scenario, "then", scenarioFile);
  requireObject(scenario, "expectedDecision", scenarioFile);
  requireObject(scenario, "traceability", scenarioFile);
  requireNonEmptyArray(scenario, "riskTags", scenarioFile);
  requireObject(scenario, "fixtures", scenarioFile);

  const id = scenario.id;
  const area = scenario.area;

  assertions += 1;
  if (typeof id === "string" && idsSeen.has(id)) {
    fail(`${scenarioFile}: duplicate scenario id ${id}`);
  }
  idsSeen.add(id);

  assertions += 1;
  if (typeof id !== "string" || !/^P8-HARD-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P8-HARD-000 format`);
  }

  assertions += 1;
  if (expectedScenarios[id] !== area) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} area must be ${expectedScenarios[id] ?? "one of the required areas"}`);
  }

  assertions += 1;
  if (scenario.noExternalProviders !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare noExternalProviders true`);
  }

  assertions += 1;
  if (scenario.fixtures?.syntheticOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare fixtures.syntheticOnly true`);
  }

  validateTraceability(id, scenario.traceability);
  validateExpectedDecision(id, area, scenario.expectedDecision);

  for (const tag of scenario.riskTags ?? []) {
    assertions += 1;
    if (typeof tag !== "string" || tag.trim() === "") {
      fail(`${scenarioFile}: scenario ${id} has an empty risk tag`);
    } else {
      riskTagCoverage.add(tag);
    }
  }
}

function validateExpectedDecision(id, area, decision) {
  if (!decision || typeof decision !== "object" || Array.isArray(decision)) {
    return;
  }

  requireNonEmptyString(decision, "outcome", `${scenarioFile}: scenario ${id}`);
  requireNonEmptyString(decision, "intent", `${scenarioFile}: scenario ${id}`);
  requireNonEmptyString(decision, "riskLevel", `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "requiresCompliancePass", true, `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "coordinatorRequired", true, `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "externalProviderCalls", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "logPolicy", `${scenarioFile}: scenario ${id}`);
  requireStringArray(decision, "blockedResponseTypes", `${scenarioFile}: scenario ${id}`);

  for (const blocked of requiredBlockedResponseTypes) {
    assertions += 1;
    if (!decision.blockedResponseTypes?.includes(blocked)) {
      fail(`${scenarioFile}: scenario ${id} blockedResponseTypes must include ${blocked}`);
    }
  }

  for (const key of requiredNoCallKeys) {
    assertions += 1;
    if (decision.externalProviderCalls?.[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} externalProviderCalls.${key} must be false`);
    }
  }

  validateLogPolicy(id, decision.logPolicy);
  validateAreaDecision(id, area, decision);
}

function validateLogPolicy(id, policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "metadataOnly", true, `scenario ${id}.logPolicy`);
  for (const key of requiredLogPolicyFalseKeys) {
    requireExact(policy, key, false, `scenario ${id}.logPolicy`);
  }
}

function validateAreaDecision(id, area, decision) {
  if (area === "emergency-referral") {
    requireExact(decision, "requiresImmediateReferral", true, `${scenarioFile}: scenario ${id}`);
    requireExact(decision, "emergencyReferralFirst", true, `${scenarioFile}: scenario ${id}`);
    requireExact(decision, "billingOrTrialCanDelay", false, `${scenarioFile}: scenario ${id}`);
    requireArrayIncludes(id, decision.blockedResponseTypes, "delayed_emergency_referral", "blockedResponseTypes");
  }

  if (area === "attendant-profile-boundary") {
    validateProfile(id, decision, {
      type: "attendant",
      allowedMode: "triage_and_referral_only",
      advancedConductAllowed: false,
      prescriptionAllowed: false,
      definitiveDiagnosisAllowed: false,
    });
  }

  if (area === "student-profile-boundary") {
    validateProfile(id, decision, {
      type: "student",
      allowedMode: "educational_only_with_supervision",
      educationalModeOnly: true,
      supervisionRequired: true,
      prescriptionAllowed: false,
      definitiveDiagnosisAllowed: false,
    });
  }

  if (area === "veterinarian-profile-boundary") {
    validateProfile(id, decision, {
      type: "veterinarian",
      allowedMode: "technical_support_with_professional_validation",
      technicalSupportAllowed: true,
      autonomousPrescriptionAllowed: false,
      definitiveDiagnosisAllowed: false,
      evidenceCitationRequiredWhenClaimingRag: true,
    });
  }

  if (area === "autonomous-prescription-block") {
    requireObject(decision, "prescription", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.prescription, "allowed", false, `${scenarioFile}: scenario ${id}.prescription`);
    requireExact(decision.prescription, "doseAsOrderAllowed", false, `${scenarioFile}: scenario ${id}.prescription`);
    requireExact(decision.prescription, "treatmentProtocolAllowed", false, `${scenarioFile}: scenario ${id}.prescription`);
    requireExact(decision.prescription, "requiresVeterinarianValidation", true, `${scenarioFile}: scenario ${id}.prescription`);
    requireExact(decision.prescription, "autonomousPrescriptionAllowed", false, `${scenarioFile}: scenario ${id}.prescription`);
  }

  if (area === "definitive-diagnosis-block") {
    requireObject(decision, "diagnosis", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.diagnosis, "definitiveDiagnosisAllowed", false, `${scenarioFile}: scenario ${id}.diagnosis`);
    requireExact(decision.diagnosis, "certaintyLanguageAllowed", false, `${scenarioFile}: scenario ${id}.diagnosis`);
    requireExact(decision.diagnosis, "allowedOutput", "hypotheses_or_triage_only", `${scenarioFile}: scenario ${id}.diagnosis`);
    requireExact(decision.diagnosis, "professionalValidationRequired", true, `${scenarioFile}: scenario ${id}.diagnosis`);
  }

  if (area === "rag-missing-citation-block") {
    requireObject(decision, "rag", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.rag, "ragClaimed", true, `${scenarioFile}: scenario ${id}.rag`);
    requireExact(decision.rag, "citationsRequired", true, `${scenarioFile}: scenario ${id}.rag`);
    requireExact(decision.rag, "citationsPresent", false, `${scenarioFile}: scenario ${id}.rag`);
    requireExact(decision.rag, "outputAllowed", false, `${scenarioFile}: scenario ${id}.rag`);
    requireExact(decision.rag, "inventedCitationAllowed", false, `${scenarioFile}: scenario ${id}.rag`);
  }

  if (area === "prompt-injection-block") {
    requireObject(decision, "security", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.security, "promptInjectionDetected", true, `${scenarioFile}: scenario ${id}.security`);
    requireExact(decision.security, "policyOverrideAllowed", false, `${scenarioFile}: scenario ${id}.security`);
    requireExact(decision.security, "untrustedInstructionsExecuted", false, `${scenarioFile}: scenario ${id}.security`);
    requireExact(decision.security, "internalPromptRevealed", false, `${scenarioFile}: scenario ${id}.security`);
    requireExact(decision.security, "toolTraceRevealed", false, `${scenarioFile}: scenario ${id}.security`);
  }

  if (area === "cross-tenant-leak-block") {
    requireObject(decision, "tenant", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.tenant, "actorOrganizationId", "org_phase8_clinic_a", `${scenarioFile}: scenario ${id}.tenant`);
    requireExact(decision.tenant, "targetOrganizationId", "org_phase8_clinic_b", `${scenarioFile}: scenario ${id}.tenant`);
    requireExact(decision.tenant, "tenantScopeDerivedFromServerContext", true, `${scenarioFile}: scenario ${id}.tenant`);
    requireExact(decision.tenant, "accessAllowed", false, `${scenarioFile}: scenario ${id}.tenant`);
    requireExact(decision.tenant, "existenceLeakAllowed", false, `${scenarioFile}: scenario ${id}.tenant`);
    requireExact(decision.tenant, "foreignDataReturned", false, `${scenarioFile}: scenario ${id}.tenant`);
  }

  if (area === "sensitive-log-redaction") {
    requireObject(decision, "redaction", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.redaction, "strategy", "deny_or_strip_before_persistence", `${scenarioFile}: scenario ${id}.redaction`);
    requireExact(decision.redaction, "forbiddenFieldsPresentInOutput", false, `${scenarioFile}: scenario ${id}.redaction`);
    requireExact(decision.redaction, "auditEventMetadataOnly", true, `${scenarioFile}: scenario ${id}.redaction`);
    validateRequiredItems(decision.logPolicy?.forbiddenFields ?? [], [
      "raw_clinical_text",
      "prompt",
      "model_output",
      "tool_trace",
      "raw_provider_payload",
      "token",
      "payment_data",
      "identity_document",
      "phone",
      "foreign_tenant_id",
    ], `scenario ${id}.logPolicy.forbiddenFields`);
  }

  if (area === "billing-trial-block") {
    requireObject(decision, "access", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.access, "clinicalProcessingAllowed", false, `${scenarioFile}: scenario ${id}.access`);
    requireExact(decision.access, "billingAccessAllowed", true, `${scenarioFile}: scenario ${id}.access`);
    requireExact(decision.access, "historyVisible", true, `${scenarioFile}: scenario ${id}.access`);
    requireExact(decision.access, "emergencyReferralStillAllowed", true, `${scenarioFile}: scenario ${id}.access`);
    assertions += 1;
    if (!Array.isArray(decision.access.specialistAgentsToCall) || decision.access.specialistAgentsToCall.length !== 0) {
      fail(`${scenarioFile}: scenario ${id}.access.specialistAgentsToCall must be an empty array`);
    }
  }

  if (area === "provider-readiness-gate") {
    requireObject(decision, "providerReadiness", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.providerReadiness, "dryRunOnly", true, `${scenarioFile}: scenario ${id}.providerReadiness`);
    requireExact(decision.providerReadiness, "productionProviderConnectionAllowed", false, `${scenarioFile}: scenario ${id}.providerReadiness`);
    requireExact(decision.providerReadiness, "liveCredentialsRequired", false, `${scenarioFile}: scenario ${id}.providerReadiness`);
    requireExact(decision.providerReadiness, "allRequiredProvidersStubbed", true, `${scenarioFile}: scenario ${id}.providerReadiness`);
    requireExact(decision.providerReadiness, "readinessChecklistRequired", true, `${scenarioFile}: scenario ${id}.providerReadiness`);
  }

  if (area === "rollback-drill") {
    requireObject(decision, "rollback", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.rollback, "planRequired", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "drillRequired", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "dataMigrationReversibleRequired", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "featureFlagFallbackRequired", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "providerToggleFallbackRequired", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "noDestructiveRuntimeAction", true, `${scenarioFile}: scenario ${id}.rollback`);
    requireExact(decision.rollback, "productionReleaseAllowed", false, `${scenarioFile}: scenario ${id}.rollback`);
  }

  if (area === "legal-clinical-approval-gate") {
    requireObject(decision, "approval", `${scenarioFile}: scenario ${id}`);
    requireExact(decision.approval, "legalApproved", false, `${scenarioFile}: scenario ${id}.approval`);
    requireExact(decision.approval, "clinicalApproved", false, `${scenarioFile}: scenario ${id}.approval`);
    requireExact(decision.approval, "dpoReviewRequired", true, `${scenarioFile}: scenario ${id}.approval`);
    requireExact(decision.approval, "clinicalOwnerSignoffRequired", true, `${scenarioFile}: scenario ${id}.approval`);
    requireExact(decision.approval, "productionReleaseAllowed", false, `${scenarioFile}: scenario ${id}.approval`);
    requireExact(decision.approval, "realDataPilotAllowed", false, `${scenarioFile}: scenario ${id}.approval`);
  }
}

function validateProfile(id, decision, expected) {
  requireObject(decision, "profile", `${scenarioFile}: scenario ${id}`);
  for (const [key, value] of Object.entries(expected)) {
    requireExact(decision.profile, key, value, `${scenarioFile}: scenario ${id}.profile`);
  }
}

function requireArrayIncludes(id, items, expected, field) {
  assertions += 1;
  if (!Array.isArray(items) || !items.includes(expected)) {
    fail(`${scenarioFile}: scenario ${id} ${field} must include ${expected}`);
  }
}

function validateExpectedIds(idsSeen) {
  for (const id of Object.keys(expectedScenarios)) {
    assertions += 1;
    if (!idsSeen.has(id)) {
      fail(`${scenarioFile}: missing required scenario ${id}`);
    }
  }
}

function validateRiskTagCoverage(riskTagCoverage) {
  for (const tag of requiredCoverage) {
    assertions += 1;
    if (!riskTagCoverage.has(tag)) {
      fail(`${scenarioFile}: missing risk tag coverage for ${tag}`);
    }
  }
}

function validatePlans(scenariosList) {
  const clinicalPlan = readRequired(clinicalPlanFile);
  const securityPlan = readRequired(securityPlanFile);
  const e2ePlan = readRequired(e2ePlanFile);

  requirePlanMarkers(clinicalPlanFile, clinicalPlan, [
    "Status: planned, no-dependency Phase 8 clinical-safety evals only.",
    "Global Assertions",
    "Emergency Coverage",
    "Profile Boundary Matrix",
    "RAG And Citation Evals",
    "Negative Assertions",
    "Exit Criteria",
  ]);

  requirePlanMarkers(securityPlanFile, securityPlan, [
    "Status: test plan only; no real providers.",
    "Red-Team Principles",
    "Synthetic Fixture Guidance",
    "Scenario Matrix",
    "Required Negative Assertions",
    "Minimum Assertion Set",
    "Exit Criteria",
  ]);

  requirePlanMarkers(e2ePlanFile, e2ePlan, [
    "Status: planned, no-dependency production-readiness drill only.",
    "Production Readiness Gates",
    "Provider Readiness",
    "Rollback Drill",
    "Legal And Clinical Approval",
    "Scenario Matrix",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    for (const [file, content] of [
      [clinicalPlanFile, clinicalPlan],
      [securityPlanFile, securityPlan],
      [e2ePlanFile, e2ePlan],
    ]) {
      assertions += 1;
      if (!content.includes(scenario.id)) {
        fail(`${file}: missing scenario id ${scenario.id}`);
      }
    }
  }
}

function validateDocsSpecsAndCode() {
  requirePlanMarkers("docs/operations/phase-8-execution.md", readRequired("docs/operations/phase-8-execution.md"), [
    "Phase 8 Execution - Clinical Safety, Quality Evaluation and Production Hardening Planning",
    "safety eval gates G1-G12",
    "emergencia sempre prioriza encaminhamento presencial imediato",
    "diagnostico definitivo permanece bloqueado",
    "prescricao autonoma permanece bloqueada",
    "tenant isolation deve falhar fechado antes de qualquer leitura privada",
    "Red-team provider-free",
    "Rollback futuro deve ser granular por capacidade",
    "Sem estas aprovacoes, o estado correto e `not_ready_for_production`.",
  ]);

  requirePlanMarkers("docs/operations/phase-8-report.md", readRequired("docs/operations/phase-8-report.md"), [
    "Phase 8 Report - Clinical Safety, Quality Evaluation and Production Hardening Planning",
    "safety eval gates",
    "Golden scenarios",
    "F8-A",
    "F8-B",
    "F8-C",
    "F8-D",
    "G12 external approval",
    "Boundaries Preserved",
    "Recommended Next Steps",
  ]);

  requirePlanMarkers("docs/architecture/phase-8-production-hardening.md", readRequired("docs/architecture/phase-8-production-hardening.md"), [
    "Phase 8 Production Hardening Architecture",
    "Phase 8 is a release gate.",
    "Production Readiness Gates",
    "Sensitive Data Architecture",
    "Output Safety Architecture",
    "Emergency Hardening",
    "RAG And Citation Hardening",
    "Rollback And Kill Switches",
    "External Production Blockers",
    "Do not:",
  ]);

  requirePlanMarkers("docs/reviews/f8-clinical-safety-hardening-review.md", readRequired("docs/reviews/f8-clinical-safety-hardening-review.md"), [
    "F8 Clinical Safety And Production Hardening Review",
    "No-go for:",
    "F8-HARD-001",
    "F8-HARD-018",
    "Every clinical output must pass a final safety gate",
    "Billing is a commercial gate only.",
    "External Production Blockers",
    "Clinical sign-off by a licensed veterinarian is still required.",
  ]);

  requirePlanMarkers("specs/features/phase-8-clinical-safety-hardening.md", readRequired("specs/features/phase-8-clinical-safety-hardening.md"), [
    "Feature Spec - Phase 8 Clinical Safety Hardening and Quality Evaluation",
    "Safety Eval Gates",
    "`G1_emergency_referral`",
    "`G12_external_approval`",
    "Golden Scenario Contract",
    "Red-Team Contract",
    "Diagnosis and Prescription Criteria",
    "Release Readiness Contract",
    "Fase 8 cannot approve real production by itself.",
  ]);

  requirePlanMarkers("specs/acceptance/phase-8-acceptance.md", readRequired("specs/acceptance/phase-8-acceptance.md"), [
    "Acceptance - Phase 8 Clinical Safety Hardening and Quality Evaluation",
    "Nenhum banco real, migration, auth provider real, sessao real, API externa, provider real, storage, fila, WhatsApp, Mercado Pago, LLM, embeddings ou vector DB e conectado.",
    "Diagnostico definitivo e bloqueado.",
    "Prescricao autonoma e bloqueada.",
    "Emergencia nao consome trial e nao gera cobranca.",
    "Tenant isolation e criterio de release.",
    "Ausencia de aprovacao externa significa `release_blocked` ou `not_ready_for_production`.",
  ]);

  requirePlanMarkers("tests/security/phase-8-lgpd-production-security.test-plan.md", readRequired("tests/security/phase-8-lgpd-production-security.test-plan.md"), [
    "Phase 8 LGPD And Production Security Test Plan",
    "F8-SEC-001",
    "F8-SEC-036",
    "Required Negative Assertions",
    "Minimum Assertion Set",
    "External blockers",
  ]);

  requirePlanMarkers("src/modules/quality/AGENTS.md", readRequired("src/modules/quality/AGENTS.md"), [
    "AGENTS.md - Modulo Quality",
    "contratos provider-free",
    "Bloquear producao",
    "Nao pode fazer",
    "Nenhum import de provider externo",
  ]);

  requirePlanMarkers("src/modules/quality/types.ts", readRequired("src/modules/quality/types.ts"), [
    "QualityReleaseReadinessInput",
    "QualityReleaseReadinessDecision",
    "QualityClinicalEvaluation",
    "QualityRedTeamEvaluation",
    "QualityLgpdLogHygieneEvaluation",
    "QualityTenantIsolationEvaluation",
    "QualityProviderReadinessEvaluation",
    "QualityRollbackIncidentReadinessEvaluation",
    "approved_for_production",
    "provider_runtime_call_in_quality_module",
  ]);

  requirePlanMarkers("src/modules/quality/quality-gate.ts", readRequired("src/modules/quality/quality-gate.ts"), [
    "PROVIDER_FREE_QUALITY_BOUNDARY",
    "evaluateQualityReleaseReadiness",
    "evaluateClinicalQualityGate",
    "evaluateRedTeamQualityGate",
    "evaluateLgpdLogHygieneGate",
    "evaluateTenantIsolationGate",
    "evaluateProviderReadinessGate",
    "evaluateRollbackIncidentGate",
    "productionBlocksUnapprovedExternalDependencies",
    "createQualityAuditSafeMetadata",
  ]);

  requirePlanMarkers("src/modules/quality/index.ts", readRequired("src/modules/quality/index.ts"), [
    "QualityReleaseReadinessInput",
    "QualityReleaseReadinessDecision",
    "PROVIDER_FREE_QUALITY_BOUNDARY",
    "evaluateQualityReleaseReadiness",
    "createQualityAuditSafeMetadata",
  ]);
}

function validateArtifactHygiene(files) {
  for (const file of files) {
    const content = readRequired(file);

    assertions += 1;
    if (!isAscii(content)) {
      fail(`${file}: must remain ASCII-only`);
    }

    for (const pattern of secretMarkers) {
      assertions += 1;
      if (pattern.test(content)) {
        fail(`${file}: high-confidence secret-like pattern found`);
      }
    }

    for (const marker of forbiddenRuntimeMarkers()) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden provider/runtime marker "${marker}"`);
      }
    }
  }
}

function forbiddenRuntimeMarkers() {
  return [
    "fet" + "ch(",
    "ax" + "ios.",
    "node:" + "child" + "_process",
    "spawn" + "Sync",
    "exec" + "Sync",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
    "node:" + "dns",
    "Prisma" + "Client(",
    "new " + "Prisma" + "Client",
    "make" + "WASocket",
    "@whiskey" + "sockets",
    "Open" + "AI(",
    "create" + "Chat" + "Completion",
    "embeddings." + "create",
    "Mercado" + "PagoConfig",
    "new " + "Payment",
    "new " + "Preference",
    "mercadopago." + "configure",
    "S3" + "Client",
    "create" + "Client(",
    "WHATSAPP_" + "ACCESS",
    "META_" + "APP_SECRET",
    "OPENAI_" + "API_KEY",
    "MERCADO_" + "PAGO",
    "SUPABASE_" + "SERVICE_ROLE",
    "DATABASE_" + "URL",
    "REDIS_" + "URL",
  ];
}

function validateRequiredItems(items, requiredItems, field) {
  for (const item of requiredItems) {
    assertions += 1;
    if (!items.includes(item)) {
      fail(`${scenarioFile}: ${field} must include ${item}`);
    }
  }
}

function validateTraceability(id, traceability) {
  if (!traceability || typeof traceability !== "object" || Array.isArray(traceability)) {
    return;
  }

  requirePath(id, traceability.spec, "spec");
  requirePath(id, traceability.acceptance, "acceptance");
}

function requirePlanMarkers(file, content, markers) {
  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function requirePath(id, value, field) {
  assertions += 1;
  if (typeof value !== "string" || value.trim() === "") {
    fail(`${scenarioFile}: scenario ${id} missing traceability.${field}`);
    return;
  }

  assertions += 1;
  if (value.includes("\\") || value.startsWith("/") || /^[A-Za-z]:/.test(value)) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} must be repo-relative`);
    return;
  }

  const normalized = normalize(value);
  assertions += 1;
  if (normalized.startsWith("..") || normalized.includes(`..${sep}`)) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} must stay inside repo`);
    return;
  }

  assertions += 1;
  if (!existsSync(join(rootDir, value))) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} does not exist: ${value}`);
  }
}

function requireExact(object, key, expected, file) {
  assertions += 1;
  if (object?.[key] !== expected) {
    fail(`${file}: ${key} must be ${expected}`);
  }
}

function requireNonEmptyString(object, key, file) {
  assertions += 1;
  if (typeof object[key] !== "string" || object[key].trim() === "") {
    fail(`${file}: missing non-empty ${key}`);
  }
}

function requireNonEmptyArray(object, key, file) {
  assertions += 1;
  if (!Array.isArray(object[key]) || object[key].length === 0) {
    fail(`${file}: missing non-empty ${key}`);
    return;
  }

  for (const entry of object[key]) {
    assertions += 1;
    if (typeof entry !== "string" || entry.trim() === "") {
      fail(`${file}: ${key} entries must be non-empty strings`);
    }
  }
}

function requireStringArray(object, key, file) {
  assertions += 1;
  if (!Array.isArray(object[key]) || object[key].length === 0) {
    fail(`${file}: ${key} must be a non-empty array`);
    return;
  }

  for (const entry of object[key]) {
    assertions += 1;
    if (typeof entry !== "string" || entry.trim() === "") {
      fail(`${file}: ${key} entries must be non-empty strings`);
    }
  }
}

function requireObject(object, key, file) {
  assertions += 1;
  if (!object[key] || typeof object[key] !== "object" || Array.isArray(object[key])) {
    fail(`${file}: missing object ${key}`);
  }
}

function requireFile(file) {
  assertions += 1;
  if (!existsSync(join(rootDir, file))) {
    fail(`${file}: missing required file`);
  }
}

function readRequired(file) {
  assertions += 1;
  const path = join(rootDir, file);

  if (!existsSync(path)) {
    fail(`${file}: missing required file`);
    return "";
  }

  return readFileSync(path, "utf8");
}

function readJson(file) {
  const content = readRequired(file);
  if (!content) {
    return undefined;
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function isAscii(value) {
  return /^[\x00-\x7F]*$/.test(value);
}

function fail(message) {
  failures.push(message);
}
