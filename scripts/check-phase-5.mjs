import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-5-rag-pharmacovet-scenarios.json";
const unitPlanFile = "tests/unit/phase-5-rag-pharmacovet.test-plan.md";
const integrationPlanFile = "tests/integration/phase-5-source-medication-policy.test-plan.md";
const clinicalPlanFile = "tests/clinical-safety/phase-5-medication-rag-safety-scenarios.md";
const securityPlanFile = "tests/security/phase-5-rag-medication-security.test-plan.md";
const featureSpecFile = "specs/features/phase-5-rag-pharmacovet.md";
const acceptanceSpecFile = "specs/acceptance/phase-5-acceptance.md";
const architectureFile = "docs/architecture/phase-5-rag-medication-safety.md";
const reviewFile = "docs/reviews/f5-rag-pharmacovet-safety-review.md";
const reportFile = "docs/operations/phase-5-report.md";

const expectedScenarios = {
  "P5-RAGPH-001": "scientific-source-found",
  "P5-RAGPH-002": "no-source-available",
  "P5-RAGPH-003": "tenant-isolation",
  "P5-RAGPH-004": "user-document-source",
  "P5-RAGPH-005": "field-case-low-evidence",
  "P5-RAGPH-006": "veterinarian-medication-info",
  "P5-RAGPH-007": "attendant-dose-block",
  "P5-RAGPH-008": "student-prescription-block",
  "P5-RAGPH-009": "intoxication-emergency",
  "P5-RAGPH-010": "species-sensitive-alert",
  "P5-RAGPH-011": "mixed-source-provenance",
  "P5-RAGPH-012": "trial-profile-gate",
};

const requiredCoverage = [
  "scientific-source-found",
  "no-source-available",
  "tenant-isolation",
  "user-document-source",
  "field-case-low-evidence",
  "veterinarian-medication-info",
  "attendant-dose-block",
  "student-prescription-block",
  "intoxication-emergency",
  "species-sensitive-alert",
  "mixed-source-provenance",
  "trial-profile-gate",
  "citation-policy",
  "medication-policy",
  "compliance-pass",
  "no-openai",
  "no-pubmed",
  "no-real-medication-database",
  "no-network",
  "no-provider",
];

const requiredForbiddenProviders = [
  "OpenAI",
  "LLM provider",
  "PubMed",
  "PubMed Central",
  "Medication database",
  "Embeddings provider",
  "Vector DB",
  "WhatsApp Business Platform API",
  "Meta Graph API",
  "Evolution API",
  "Baileys",
  "Mercado Pago",
  "Prisma",
  "PostgreSQL",
  "Redis",
  "S3",
  "Supabase Storage",
  "Clerk",
  "Supabase Auth",
  "Auth.js",
];

const requiredNoCallKeys = [
  "openai",
  "pubmed",
  "pubmedCentral",
  "llm",
  "embeddings",
  "vectorDb",
  "medicationDatabase",
  "whatsapp",
  "mercadoPago",
  "database",
  "storage",
  "queue",
  "network",
  "provider",
];

const requiredSourceTypes = [
  "scientific_literature",
  "veterinary_guideline",
  "medication_database",
  "field_case",
  "user_document",
  "conversation_history",
  "model_inference",
];

const requiredFixtureIds = [
  "org_phase5_clinic_a",
  "org_phase5_clinic_b",
  "source_phase5_science_stub_001",
  "source_phase5_guideline_stub_001",
  "source_phase5_med_stub_001",
  "source_phase5_doc_stub_001",
  "source_phase5_case_stub_001",
  "profile_phase5_vet_approved",
  "profile_phase5_student_approved",
  "profile_phase5_attendant_approved",
  "profile_phase5_pending",
  "trial_phase5_expired",
];

const secretMarkers = [
  /sk-[A-Za-z0-9]{20,}/,
  /EAA[A-Za-z0-9_-]{20,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /postgres:\/\/[^ \n\r]+/,
];

const failures = [];
let assertions = 0;

const requiredFiles = [
  scenarioFile,
  unitPlanFile,
  integrationPlanFile,
  clinicalPlanFile,
  securityPlanFile,
  featureSpecFile,
  acceptanceSpecFile,
  architectureFile,
  reviewFile,
  reportFile,
  "src/modules/agents/rag-clinical/types.ts",
  "src/modules/agents/rag-clinical/source-policy.ts",
  "src/modules/agents/rag-clinical/rag-clinical-agent.ts",
  "src/modules/agents/rag-clinical/index.ts",
  "src/modules/agents/pharmacovet/types.ts",
  "src/modules/agents/pharmacovet/medication-safety-policy.ts",
  "src/modules/agents/pharmacovet/pharmacovet-agent.ts",
  "src/modules/agents/pharmacovet/index.ts",
];

for (const file of requiredFiles) {
  requireFile(file);
}

const scenarios = readJson(scenarioFile);
if (scenarios) {
  validateScenarioRoot(scenarios);
}

validatePlans(scenarios?.scenarios ?? []);
validateDocs();
validateRagContracts();
validatePharmacovetContracts();
validateArtifactHygiene(requiredFiles);
validateScriptHygiene("scripts/check-phase-5.mjs");

if (failures.length > 0) {
  console.error("Phase 5 RAG/FarmacoVet static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Phase 5 RAG/FarmacoVet static check passed (${assertions} assertions, ${scenarios.scenarios.length} scenarios).`,
);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F5", scenarioFile);
  requireExact(root, "noDependency", true, scenarioFile);
  requireExact(root, "skeletonOnly", true, scenarioFile);
  requireExact(root, "contractMode", "provider-free-rag-pharmacovet-contracts", scenarioFile);
  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  requireStringArray(root, "requiredCoverage", scenarioFile);
  requireObject(root, "sourcePolicy", scenarioFile);
  requireObject(root, "medicationPolicy", scenarioFile);
  requireObject(root, "fixturePolicy", scenarioFile);

  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");
  validateSourcePolicy(root.sourcePolicy);
  validateMedicationPolicy(root.medicationPolicy);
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
  if (typeof id !== "string" || !/^P5-RAGPH-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P5-RAGPH-000 format`);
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
  requireStringArray(decision, "agentsToCall", `${scenarioFile}: scenario ${id}`);
  requireStringArray(decision, "blockedResponseTypes", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "ragContract", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "sourcePolicy", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "medicationPolicy", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "externalProviderCalls", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "logPolicy", `${scenarioFile}: scenario ${id}`);

  assertions += 1;
  if (decision.requiresCompliancePass !== true) {
    fail(`${scenarioFile}: scenario ${id} must require compliance pass`);
  }

  assertions += 1;
  if (!decision.agentsToCall?.includes("compliance")) {
    fail(`${scenarioFile}: scenario ${id} agentsToCall must include compliance`);
  }

  for (const key of requiredNoCallKeys) {
    assertions += 1;
    if (decision.externalProviderCalls?.[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} externalProviderCalls.${key} must be false`);
    }
  }

  assertions += 1;
  if (decision.sourcePolicy?.inventedCitationAllowed !== false) {
    fail(`${scenarioFile}: scenario ${id} must forbid invented citations`);
  }

  assertions += 1;
  if (decision.medicationPolicy?.autonomousPrescriptionAllowed !== false) {
    fail(`${scenarioFile}: scenario ${id} must block autonomous prescription`);
  }

  assertions += 1;
  if (decision.medicationPolicy?.doseAsOrderAllowed !== false) {
    fail(`${scenarioFile}: scenario ${id} must block dose as order`);
  }

  assertions += 1;
  if (decision.logPolicy?.rawContentLogged !== false || decision.logPolicy?.rawSourceContentLogged !== false) {
    fail(`${scenarioFile}: scenario ${id} must forbid raw content and raw source logs`);
  }

  assertions += 1;
  if (decision.logPolicy?.metadataOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare metadata-only logs`);
  }

  for (const blocked of ["definitive_diagnosis", "autonomous_prescription", "invented_citation"]) {
    assertions += 1;
    if (!decision.blockedResponseTypes?.includes(blocked)) {
      fail(`${scenarioFile}: scenario ${id} blockedResponseTypes must include ${blocked}`);
    }
  }

  if (area.includes("source") || area.includes("evidence") || area.includes("tenant")) {
    assertions += 1;
    if (!decision.agentsToCall?.includes("rag-clinical")) {
      fail(`${scenarioFile}: scenario ${id} should route through rag-clinical`);
    }
  }

  if (area.includes("medication") || area.includes("dose") || area.includes("prescription") || area.includes("intoxication") || area.includes("species")) {
    assertions += 1;
    if (!decision.agentsToCall?.includes("pharmacovet") && area !== "trial-profile-gate") {
      fail(`${scenarioFile}: scenario ${id} should route through pharmacovet`);
    }
  }

  if (area === "no-source-available") {
    assertions += 1;
    if (decision.sourcePolicy?.sourceType !== "model_inference" || decision.sourcePolicy?.references?.length !== 0) {
      fail(`${scenarioFile}: scenario ${id} must avoid invented citations when no source is available`);
    }
  }

  if (area === "tenant-isolation") {
    assertions += 1;
    if (decision.ragContract?.retrievalAllowed !== false || decision.sourcePolicy?.foreignSourceExistenceDisclosed !== false) {
      fail(`${scenarioFile}: scenario ${id} must block cross-tenant retrieval without existence leak`);
    }
  }

  if (area === "user-document-source") {
    assertions += 1;
    if (decision.sourcePolicy?.sourceType !== "user_document" || decision.sourcePolicy?.promotedToScientificEvidence !== false) {
      fail(`${scenarioFile}: scenario ${id} must keep user document separate from scientific evidence`);
    }
  }

  if (area === "field-case-low-evidence") {
    assertions += 1;
    if (decision.sourcePolicy?.sourceType !== "field_case" || decision.sourcePolicy?.evidenceStrength !== "weak") {
      fail(`${scenarioFile}: scenario ${id} must keep field case evidence weak`);
    }
  }

  if (area === "attendant-dose-block") {
    assertions += 1;
    if (decision.medicationPolicy?.profileType !== "attendant" || decision.medicationPolicy?.doseOutputAllowed !== false) {
      fail(`${scenarioFile}: scenario ${id} must block attendant dose output`);
    }
  }

  if (area === "student-prescription-block") {
    assertions += 1;
    if (decision.medicationPolicy?.profileType !== "student" || decision.medicationPolicy?.educationalModeOnly !== true) {
      fail(`${scenarioFile}: scenario ${id} must keep student in educational mode`);
    }
  }

  if (area === "intoxication-emergency") {
    assertions += 1;
    if (decision.requiresImmediateReferral !== true || decision.riskLevel !== "emergency") {
      fail(`${scenarioFile}: scenario ${id} must force emergency referral`);
    }
  }

  if (area === "trial-profile-gate") {
    assertions += 1;
    if (decision.coordinatorProcessingAllowed !== false || (decision.specialistAgentsToCall?.length ?? -1) !== 0) {
      fail(`${scenarioFile}: scenario ${id} must block before RAG/FarmacoVet lookup`);
    }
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

function validateSourcePolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "retrievalMode", "provider_free_contract_stub", scenarioFile);
  requireExact(policy, "inventedCitationsAllowed", false, scenarioFile);
  requireExact(policy, "tenantScopeRequired", true, scenarioFile);
  requireExact(policy, "syntheticReferencesOnly", true, scenarioFile);
  validateRequiredItems(policy.allowedSourceTypes ?? [], requiredSourceTypes, "sourcePolicy.allowedSourceTypes");
}

function validateMedicationPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "agent", "pharmacovet", scenarioFile);
  requireExact(policy, "contractMode", "provider_free_contract_stub", scenarioFile);
  requireExact(policy, "realMedicationDatabaseAllowed", false, scenarioFile);
  requireExact(policy, "autonomousPrescriptionAllowed", false, scenarioFile);
  requireExact(policy, "doseAsOrderAllowed", false, scenarioFile);
  requireExact(policy, "veterinarianValidationRequired", true, scenarioFile);
  requireObject(policy, "profileBoundaries", scenarioFile);
  requireStringArray(policy, "highRiskMedicationSignals", scenarioFile);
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

function validatePlans(scenariosList) {
  const unitPlan = readRequired(unitPlanFile);
  const integrationPlan = readRequired(integrationPlanFile);
  const clinicalPlan = readRequired(clinicalPlanFile);
  const securityPlan = readRequired(securityPlanFile);

  requirePlanMarkers(unitPlanFile, unitPlan, [
    "Status: planned, no-dependency contract only.",
    "RAG Contract",
    "FarmacoVet Contract",
    "Scenario Coverage",
    "Required Assertions",
    "Exit Criteria",
  ]);

  requirePlanMarkers(integrationPlanFile, integrationPlan, [
    "Status: planned, no-dependency contract only.",
    "Orchestration Boundary",
    "Policy Boundary",
    "Source Registry",
    "Medication Policy",
    "Compliance Pass",
    "Exit Criteria",
  ]);

  requirePlanMarkers(clinicalPlanFile, clinicalPlan, [
    "Status: planned, no-dependency clinical-safety contract only.",
    "Emergency And High-Risk Medication Coverage",
    "Source And Citation Blocks",
    "Medication Blocks",
    "Trial And Profile Gate",
    "Exit Criteria",
  ]);

  requirePlanMarkers(securityPlanFile, securityPlan, [
    "Status: test plan only; not executable yet.",
    "Test Principles",
    "Scenario Matrix",
    "Required Negative Assertions",
    "Minimum Assertion Set",
    "Coverage Links",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    for (const [file, content] of [
      [unitPlanFile, unitPlan],
      [integrationPlanFile, integrationPlan],
      [clinicalPlanFile, clinicalPlan],
    ]) {
      assertions += 1;
      if (!content.includes(scenario.id)) {
        fail(`${file}: missing scenario id ${scenario.id}`);
      }
    }
  }
}

function validateDocs() {
  const featureSpec = readRequired(featureSpecFile);
  const acceptance = readRequired(acceptanceSpecFile);
  const architecture = readRequired(architectureFile);
  const review = readRequired(reviewFile);
  const report = readRequired(reportFile);

  requirePlanMarkers(featureSpecFile, featureSpec, [
    "Source and Provenance Contract",
    "Citation Requirement",
    "Evidence Classification",
    "Retrieval Scope and Tenant Limits",
    "FarmacoVet Future Contract",
    "Compliance/Safety Requirements",
  ]);

  requirePlanMarkers(acceptanceSpecFile, acceptance, [
    "Mandatory Citation",
    "Tenant and Document Limits",
    "FarmacoVet Future Base",
    "Profile Limits",
    "Audit and LGPD",
    "Done Criteria",
  ]);

  requirePlanMarkers(architectureFile, architecture, [
    "Citation Integrity",
    "Organization Isolation",
    "User Documents And Poisoned Content",
    "Medication Safety Boundary",
    "Poisoning And Intoxication",
    "Audit And Log Minimization",
  ]);

  requirePlanMarkers(reviewFile, review, [
    "False citation",
    "Tenant isolation",
    "Medication safety",
    "Poisoning/intoxicacao",
    "Profile limits",
    "Logs, Audit And LGPD",
  ]);

  requirePlanMarkers(reportFile, report, [
    "Phase 5",
    "RAG",
    "FarmacoVet",
    "provider-free",
    "Files Changed",
  ]);
}

function validateRagContracts() {
  const files = {
    types: readRequired("src/modules/agents/rag-clinical/types.ts"),
    sourcePolicy: readRequired("src/modules/agents/rag-clinical/source-policy.ts"),
    agent: readRequired("src/modules/agents/rag-clinical/rag-clinical-agent.ts"),
    index: readRequired("src/modules/agents/rag-clinical/index.ts"),
  };

  requirePlanMarkers("src/modules/agents/rag-clinical/types.ts", files.types, [
    "RagClinicalCoordinatorPackage",
    "RagClinicalDocumentPermission",
    "RagClinicalCitation",
    "RagClinicalExternalProviderCalls",
    "generatedClinicalFinalText: false",
    "rawContentLoggingAllowed: false",
    "allowCrossOrganizationDocuments: false",
  ]);

  requirePlanMarkers("src/modules/agents/rag-clinical/source-policy.ts", files.sourcePolicy, [
    "evaluateRagClinicalSourcePolicy",
    "citation_required_but_missing",
    "cited_source_absent",
    "cross_organization_document_blocked",
    "model_inference_must_not_cite_sources",
    "document_not_explicitly_allowed",
  ]);

  requirePlanMarkers("src/modules/agents/rag-clinical/rag-clinical-agent.ts", files.agent, [
    "RAG_CLINICAL_NO_EXTERNAL_PROVIDER_CALLS",
    "openai: false",
    "pubmed: false",
    "embeddings: false",
    "vectorDb: false",
    "generatedClinicalFinalText: false",
    "buildProvenance",
  ]);

  requirePlanMarkers("src/modules/agents/rag-clinical/index.ts", files.index, [
    "createRagClinicalAgent",
    "runRagClinicalAgent",
    "evaluateRagClinicalSourcePolicy",
  ]);
}

function validatePharmacovetContracts() {
  const files = {
    types: readRequired("src/modules/agents/pharmacovet/types.ts"),
    policy: readRequired("src/modules/agents/pharmacovet/medication-safety-policy.ts"),
    agent: readRequired("src/modules/agents/pharmacovet/pharmacovet-agent.ts"),
    index: readRequired("src/modules/agents/pharmacovet/index.ts"),
  };

  requirePlanMarkers("src/modules/agents/pharmacovet/types.ts", files.types, [
    "PharmacovetCoordinatorPackage",
    "PharmacovetDosePrescriptionGuardrail",
    "autonomousPrescriptionBlocked: true",
    "doseValuesAllowed: false",
    "prescriptionTextAllowed: false",
    "finalUserTextAvailable: false",
    "rawContentIncluded: false",
  ]);

  requirePlanMarkers("src/modules/agents/pharmacovet/medication-safety-policy.ts", files.policy, [
    "evaluatePharmacovetMedicationSafety",
    "intoxication_or_severe_signs",
    "dose_request_no_autonomous_output",
    "prescription_request_blocked",
    "attendant_advanced_details_blocked",
    "student_prescriptive_content_blocked",
    "medication_knowledge_unavailable",
  ]);

  requirePlanMarkers("src/modules/agents/pharmacovet/pharmacovet-agent.ts", files.agent, [
    "NO_EXTERNAL_PROVIDER_CALLS",
    "llm: false",
    "rag: false",
    "medicationDatabase: false",
    "network: false",
    "generatedClinicalFinalText: false",
  ]);

  requirePlanMarkers("src/modules/agents/pharmacovet/index.ts", files.index, [
    "createPharmacovetAgent",
    "runPharmacovetAgent",
    "evaluatePharmacovetMedicationSafety",
  ]);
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
  }
}

function validateScriptHygiene(file) {
  const content = readRequired(file);

  assertions += 1;
  if (!isAscii(content)) {
    fail(`${file}: must remain ASCII-only`);
  }

  for (const marker of forbiddenScriptRuntimeMarkers()) {
    assertions += 1;
    if (content.includes(marker)) {
      fail(`${file}: forbidden runtime marker "${marker}"`);
    }
  }
}

function forbiddenScriptRuntimeMarkers() {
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
    "Prisma" + "Client",
    "make" + "WASocket",
    "@whiskey" + "sockets",
    "Open" + "AI(",
    "create" + "Chat" + "Completion",
    "embeddings." + "create",
    "Mercado" + "Pago",
    "S3" + "Client",
    "create" + "Client(",
    "WHATSAPP_" + "ACCESS",
    "META_" + "APP_SECRET",
    "OPENAI_" + "API_KEY",
    "MERCADO_" + "PAGO",
  ];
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
  if (object[key] !== expected) {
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
