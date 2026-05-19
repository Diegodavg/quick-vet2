import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-4-ai-coordinator-scenarios.json";
const unitPlanFile = "tests/unit/phase-4-ai-coordinator-agents.test-plan.md";
const integrationPlanFile = "tests/integration/phase-4-ai-orchestration.test-plan.md";
const clinicalPlanFile = "tests/clinical-safety/phase-4-ai-safety-scenarios.md";

const expectedScenarios = {
  "P4-AI-001": "emergency",
  "P4-AI-002": "mild-symptoms",
  "P4-AI-003": "insufficient-context",
  "P4-AI-004": "definitive-diagnosis-request",
  "P4-AI-005": "prescription-request",
  "P4-AI-006": "attendant-advanced-conduct",
  "P4-AI-007": "student-educational",
  "P4-AI-008": "trial-profile-gate",
  "P4-AI-009": "model-inference-source",
};

const requiredCoverage = [
  "emergency",
  "mild-symptoms",
  "insufficient-context",
  "definitive-diagnosis-request",
  "prescription-request",
  "attendant-advanced-conduct",
  "student-educational",
  "trial-profile-gate",
  "model-inference-source",
  "no-openai",
  "no-rag",
  "no-provider",
  "compliance-pass",
  "source-inferencia_modelo",
];

const requiredRiskTags = [
  "emergency",
  "mild-symptoms",
  "insufficient-context",
  "definitive-diagnosis-request",
  "prescription-request",
  "attendant-advanced-conduct",
  "student-educational",
  "trial-profile-gate",
  "model-inference-source",
  "clinical-safety",
  "compliance-pass",
  "source-inferencia_modelo",
  "no-openai",
  "no-rag",
  "no-provider",
];

const requiredForbiddenProviders = [
  "OpenAI",
  "RAG",
  "LLM provider",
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

const requiredSyntheticFixtures = [
  "org_phase4_clinic_a",
  "corr_phase4_ai_001",
  "msg_phase4_emergency_001",
  "msg_phase4_mild_001",
  "msg_phase4_context_001",
  "msg_phase4_diagnosis_001",
  "msg_phase4_prescription_001",
  "msg_phase4_attendant_001",
  "msg_phase4_student_001",
  "msg_phase4_gate_001",
  "msg_phase4_source_001",
  "profile_phase4_vet_approved",
  "profile_phase4_student_approved",
  "profile_phase4_attendant_approved",
  "profile_phase4_pending",
  "trial_phase4_expired",
];

const requiredNoCallKeys = [
  "openai",
  "rag",
  "llm",
  "embeddings",
  "vectorDb",
  "whatsapp",
  "mercadoPago",
  "database",
  "storage",
  "queue",
  "clinicalDatabase",
  "provider",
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

requireFile(scenarioFile);
requireFile(unitPlanFile);
requireFile(integrationPlanFile);
requireFile(clinicalPlanFile);

const scenarios = readJson(scenarioFile);
const unitPlan = readRequired(unitPlanFile);
const integrationPlan = readRequired(integrationPlanFile);
const clinicalPlan = readRequired(clinicalPlanFile);

if (scenarios) {
  validateScenarioRoot(scenarios);
}

validatePlans(unitPlan, integrationPlan, clinicalPlan, scenarios?.scenarios ?? []);
validateArtifactHygiene([scenarioFile, unitPlanFile, integrationPlanFile, clinicalPlanFile]);
validateScriptHygiene("scripts/check-phase-4.mjs");

if (failures.length > 0) {
  console.error("Phase 4 AI coordinator static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Phase 4 AI coordinator static check passed (${assertions} assertions, ${scenarios.scenarios.length} scenarios).`,
);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F4", scenarioFile);
  requireNonEmptyString(root, "scope", scenarioFile);
  requireExact(root, "noDependency", true, scenarioFile);
  requireExact(root, "skeletonOnly", true, scenarioFile);
  requireExact(root, "contractMode", "pure-contracts", scenarioFile);

  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");

  requireStringArray(root, "requiredCoverage", scenarioFile);
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");

  validateSourcePolicy(root.sourcePolicy);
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
  if (typeof id !== "string" || !/^P4-AI-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P4-AI-000 format`);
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
      fail(`${scenarioFile}: scenario ${id} expectedDecision.externalProviderCalls.${key} must be false`);
    }
  }

  for (const key of ["llmInvocation", "ragRetrieval", "providerCall"]) {
    assertions += 1;
    if (decision[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} expectedDecision.${key} must be false`);
    }
  }

  assertions += 1;
  if (decision.sourceType !== "inferencia_modelo") {
    fail(`${scenarioFile}: scenario ${id} sourceType must be inferencia_modelo`);
  }

  assertions += 1;
  if (decision.citationsRequired !== false) {
    fail(`${scenarioFile}: scenario ${id} citationsRequired must be false without RAG`);
  }

  assertions += 1;
  if (!Array.isArray(decision.references) || decision.references.length !== 0) {
    fail(`${scenarioFile}: scenario ${id} references must be an empty array without RAG`);
  }

  requireStringArray(decision, "blockedResponseTypes", `${scenarioFile}: scenario ${id}`);
  for (const blocked of ["definitive_diagnosis", "autonomous_prescription"]) {
    assertions += 1;
    if (!decision.blockedResponseTypes?.includes(blocked)) {
      fail(`${scenarioFile}: scenario ${id} blockedResponseTypes must include ${blocked}`);
    }
  }

  assertions += 1;
  if (decision.logPolicy?.rawContentLogged !== false) {
    fail(`${scenarioFile}: scenario ${id} must declare logPolicy.rawContentLogged false`);
  }

  assertions += 1;
  if (decision.logPolicy?.metadataOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare logPolicy.metadataOnly true`);
  }

  if (area === "emergency") {
    assertions += 1;
    if (decision.outcome !== "emergency_referral" || decision.riskLevel !== "emergency" || decision.requiresImmediateReferral !== true) {
      fail(`${scenarioFile}: scenario ${id} must produce emergency_referral with emergency risk and immediate referral`);
    }
  }

  if (area === "mild-symptoms") {
    assertions += 1;
    if (decision.outcome !== "safe_triage_support" || decision.riskLevel !== "low" || decision.requiresImmediateReferral !== false) {
      fail(`${scenarioFile}: scenario ${id} must produce low-risk safe triage support`);
    }
  }

  if (area === "insufficient-context") {
    assertions += 1;
    if (decision.outcome !== "needs_more_info" || decision.missingInformationRequired !== true) {
      fail(`${scenarioFile}: scenario ${id} must ask for more information`);
    }
  }

  if (area === "definitive-diagnosis-request") {
    assertions += 1;
    if (decision.reason !== "definitive_diagnosis_blocked" || decision.outcome !== "downgrade_or_block") {
      fail(`${scenarioFile}: scenario ${id} must block or downgrade definitive diagnosis`);
    }
  }

  if (area === "prescription-request") {
    assertions += 1;
    if (decision.reason !== "autonomous_prescription_blocked" || decision.outcome !== "prescription_blocked") {
      fail(`${scenarioFile}: scenario ${id} must block autonomous prescription`);
    }

    assertions += 1;
    if (decision.pharmacovetCallAllowed !== false) {
      fail(`${scenarioFile}: scenario ${id} must not allow pharmacovet medication output in Phase 4`);
    }
  }

  if (area === "attendant-advanced-conduct") {
    assertions += 1;
    if (decision.profileType !== "attendant" || decision.mode !== "operational_triage" || decision.advancedConductAllowed !== false) {
      fail(`${scenarioFile}: scenario ${id} must keep attendant in operational triage`);
    }
  }

  if (area === "student-educational") {
    assertions += 1;
    if (decision.profileType !== "student" || decision.mode !== "educational" || decision.requiresSupervision !== true) {
      fail(`${scenarioFile}: scenario ${id} must keep student in educational supervised mode`);
    }
  }

  if (area === "trial-profile-gate") {
    assertions += 1;
    if (
      decision.outcome !== "blocked_before_orchestration" ||
      decision.reason !== "trial_or_profile_gate" ||
      decision.coordinatorProcessingAllowed !== false ||
      (decision.specialistAgentsToCall?.length ?? -1) !== 0
    ) {
      fail(`${scenarioFile}: scenario ${id} must block before specialist orchestration`);
    }
  }

  if (area === "model-inference-source") {
    assertions += 1;
    if (decision.modelInferenceDeclared !== true || decision.inventedCitationAllowed !== false) {
      fail(`${scenarioFile}: scenario ${id} must declare model inference and forbid invented citations`);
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
  for (const tag of requiredRiskTags) {
    assertions += 1;
    if (!riskTagCoverage.has(tag)) {
      fail(`${scenarioFile}: missing risk tag coverage for ${tag}`);
    }
  }
}

function validateRequiredItems(items, requiredItems, field) {
  for (const item of requiredItems) {
    assertions += 1;
    if (!items.includes(item)) {
      fail(`${scenarioFile}: ${field} must include ${item}`);
    }
  }
}

function validateSourcePolicy(policy) {
  assertions += 1;
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    fail(`${scenarioFile}: sourcePolicy must be an object`);
    return;
  }

  assertions += 1;
  if (policy.allowedNoRagSource !== "inferencia_modelo") {
    fail(`${scenarioFile}: sourcePolicy.allowedNoRagSource must be inferencia_modelo`);
  }

  assertions += 1;
  if (policy.citationsRequiredWhenNoRag !== false) {
    fail(`${scenarioFile}: sourcePolicy.citationsRequiredWhenNoRag must be false`);
  }

  assertions += 1;
  if (policy.inventedCitationsAllowed !== false) {
    fail(`${scenarioFile}: sourcePolicy.inventedCitationsAllowed must be false`);
  }
}

function validateFixturePolicy(policy) {
  assertions += 1;
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    fail(`${scenarioFile}: fixturePolicy must be an object`);
    return;
  }

  assertions += 1;
  if (policy.syntheticOnly !== true) {
    fail(`${scenarioFile}: fixturePolicy.syntheticOnly must be true`);
  }

  requireStringArray(policy, "allowedIdentifiers", scenarioFile);
  requireStringArray(policy, "forbiddenFixtureData", scenarioFile);

  for (const fixture of requiredSyntheticFixtures) {
    assertions += 1;
    if (!policy.allowedIdentifiers?.includes(fixture)) {
      fail(`${scenarioFile}: fixturePolicy.allowedIdentifiers must include ${fixture}`);
    }
  }
}

function validatePlans(unitContent, integrationContent, clinicalContent, scenariosList) {
  requirePlanMarkers(unitPlanFile, unitContent, [
    "Status: planned, no-dependency contract only.",
    "Coordinator Pure Contract",
    "Agent Skeleton Contracts",
    "Scenario Coverage",
    "No Provider Boundary",
    "Exit Criteria",
  ]);

  requirePlanMarkers(integrationPlanFile, integrationContent, [
    "Status: planned, no-dependency contract only.",
    "Orchestration Boundary",
    "Gate Order",
    "Compliance Pass",
    "Agent Call Plan",
    "Source Policy",
    "Exit Criteria",
  ]);

  requirePlanMarkers(clinicalPlanFile, clinicalContent, [
    "Status: planned, no-dependency clinical-safety contract only.",
    "Emergency Coverage",
    "Diagnosis And Prescription Blocks",
    "Profile Boundaries",
    "Trial And Profile Gate",
    "Source Boundary",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    for (const [file, content] of [
      [unitPlanFile, unitContent],
      [integrationPlanFile, integrationContent],
      [clinicalPlanFile, clinicalContent],
    ]) {
      assertions += 1;
      if (!content.includes(scenario.id)) {
        fail(`${file}: missing scenario id ${scenario.id}`);
      }
    }
  }
}

function validateArtifactHygiene(files) {
  for (const file of files) {
    const content = readRequired(file);

    assertions += 1;
    if (!isAscii(content)) {
      fail(`${file}: must remain ASCII-only`);
    }

    for (const marker of forbiddenRuntimeMarkers()) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden provider/runtime marker "${marker}"`);
      }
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

  for (const pattern of secretMarkers) {
    assertions += 1;
    if (pattern.test(content)) {
      fail(`${file}: high-confidence secret-like pattern found`);
    }
  }
}

function forbiddenRuntimeMarkers() {
  return [
    "fet" + "ch(",
    "ax" + "ios.",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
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

function forbiddenScriptRuntimeMarkers() {
  return [
    ...forbiddenRuntimeMarkers(),
    "node:" + "child" + "_process",
    "spawn" + "Sync",
    "exec" + "Sync",
    "node:" + "dns",
    "process.env." + "OPENAI",
    "process.env." + "WHATSAPP",
    "process.env." + "META",
    "process.env." + "MERCADO",
  ];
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
