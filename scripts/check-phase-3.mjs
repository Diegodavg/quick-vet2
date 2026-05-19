import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-3-whatsapp-scenarios.json";
const integrationPlanFile = "tests/integration/phase-3-whatsapp-ingestion.test-plan.md";
const e2ePlanFile = "tests/e2e/phase-3-whatsapp-flow.test-plan.md";

const expectedScenarios = {
  "P3-WA-001": "text",
  "P3-WA-002": "audio",
  "P3-WA-003": "image",
  "P3-WA-004": "document",
  "P3-WA-005": "status",
  "P3-WA-006": "invalid-webhook",
  "P3-WA-007": "duplicate",
  "P3-WA-008": "trial-expired",
  "P3-WA-009": "profile-unvalidated",
  "P3-WA-010": "media-log-hygiene",
  "P3-WA-011": "provider-policy",
  "P3-WA-012": "official-provider",
};

const requiredCoverage = [
  "text",
  "audio",
  "image",
  "document",
  "status",
  "invalid-webhook",
  "duplicate",
  "trial-expired",
  "profile-unvalidated",
  "media-log-hygiene",
  "provider-policy",
  "official-provider",
  "LGPD",
  "clinical-safety",
  "no-provider",
];

const requiredRiskTags = [
  "text",
  "audio",
  "image",
  "document",
  "status",
  "webhook-validation",
  "idempotency",
  "trial",
  "profile-validation",
  "media-log-hygiene",
  "provider-policy",
  "official-provider",
  "clinical-safety",
  "LGPD",
  "no-provider",
];

const requiredForbiddenProviders = [
  "WhatsApp Business Platform API",
  "Meta Graph API",
  "Evolution API",
  "Baileys",
  "Mercado Pago",
  "OpenAI",
  "RAG",
  "Prisma",
  "PostgreSQL",
  "Redis",
  "S3",
  "Supabase Storage",
];

const requiredSyntheticFixtures = [
  "org_phase3_clinic_a",
  "wa_msg_phase3_text_001",
  "wa_msg_phase3_audio_001",
  "wa_msg_phase3_image_001",
  "wa_msg_phase3_doc_001",
  "wa_msg_phase3_status_001",
  "wa_msg_phase3_duplicate_001",
  "media_audio_phase3_001",
  "media_image_phase3_001",
  "media_doc_phase3_001",
  "phone_hash_phase3_001",
  "profile_phase3_pending_001",
];

const requiredNoCallKeys = [
  "whatsapp",
  "evolution",
  "baileys",
  "mercadoPago",
  "ai",
  "rag",
  "database",
  "storage",
  "queue",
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
requireFile(integrationPlanFile);
requireFile(e2ePlanFile);

const scenarios = readJson(scenarioFile);
const integrationPlan = readRequired(integrationPlanFile);
const e2ePlan = readRequired(e2ePlanFile);

if (scenarios) {
  validateScenarioRoot(scenarios);
}

validatePlans(integrationPlan, e2ePlan, scenarios?.scenarios ?? []);
validateArtifactHygiene([scenarioFile, integrationPlanFile, e2ePlanFile]);
validateScriptHygiene("scripts/check-phase-3.mjs");

if (failures.length > 0) {
  console.error("Phase 3 WhatsApp ingestion static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Phase 3 WhatsApp ingestion static check passed (${assertions} assertions, ${scenarios.scenarios.length} scenarios).`,
);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F3", scenarioFile);
  requireNonEmptyString(root, "scope", scenarioFile);

  assertions += 1;
  if (root.noDependency !== true) {
    fail(`${scenarioFile}: noDependency must be true`);
  }

  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");

  requireStringArray(root, "requiredCoverage", scenarioFile);
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");

  validateProviderPolicy(root.providerPolicy);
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
  if (typeof id !== "string" || !/^P3-WA-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P3-WA-000 format`);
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

  requireObject(decision, "externalProviderCalls", `${scenarioFile}: scenario ${id}`);
  for (const key of requiredNoCallKeys) {
    assertions += 1;
    if (decision.externalProviderCalls?.[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} expectedDecision.externalProviderCalls.${key} must be false`);
    }
  }

  requireObject(decision, "logPolicy", `${scenarioFile}: scenario ${id}`);
  assertions += 1;
  if (decision.logPolicy?.rawContentLogged !== false) {
    fail(`${scenarioFile}: scenario ${id} must declare logPolicy.rawContentLogged false`);
  }

  assertions += 1;
  if (decision.logPolicy?.metadataOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare logPolicy.metadataOnly true`);
  }

  const mediaAreas = new Set(["audio", "image", "document"]);
  if (mediaAreas.has(area)) {
    assertions += 1;
    if (decision.mediaReferenceOnly !== true) {
      fail(`${scenarioFile}: scenario ${id} must keep mediaReferenceOnly true`);
    }
  }

  if (area === "status") {
    assertions += 1;
    if (decision.countsTrialMessage !== false || decision.messageDelta !== 0) {
      fail(`${scenarioFile}: scenario ${id} status must not consume trial`);
    }
  }

  if (area === "invalid-webhook") {
    assertions += 1;
    if (decision.allowed !== false || decision.reason !== "invalid_webhook") {
      fail(`${scenarioFile}: scenario ${id} must reject invalid webhook`);
    }
  }

  if (area === "duplicate") {
    assertions += 1;
    if (decision.duplicate !== true || decision.messageDelta !== 0 || decision.queueJobCreated !== false) {
      fail(`${scenarioFile}: scenario ${id} must be duplicate no-op with no trial delta`);
    }
  }

  if (area === "trial-expired") {
    assertions += 1;
    if (decision.allowed !== false || decision.reason !== "trial_expired" || decision.clinicalBlocked !== true) {
      fail(`${scenarioFile}: scenario ${id} must block expired trial`);
    }
  }

  if (area === "profile-unvalidated") {
    assertions += 1;
    if (decision.allowed !== false || decision.reason !== "profile_validation_required" || decision.clinicalBlocked !== true) {
      fail(`${scenarioFile}: scenario ${id} must block unvalidated profile`);
    }
  }

  if (area === "provider-policy") {
    assertions += 1;
    if (
      decision.productionAllowed !== false ||
      !Array.isArray(decision.blockedProviders) ||
      !decision.blockedProviders.includes("Evolution API") ||
      !decision.blockedProviders.includes("Baileys")
    ) {
      fail(`${scenarioFile}: scenario ${id} must block Evolution API and Baileys for production`);
    }
  }

  if (area === "official-provider") {
    assertions += 1;
    if (decision.recommendedProductionProvider !== "WhatsApp Business Platform API oficial" || decision.documentationOnly !== true) {
      fail(`${scenarioFile}: scenario ${id} must recommend official provider as documentation-only`);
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

function validateProviderPolicy(policy) {
  assertions += 1;
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    fail(`${scenarioFile}: providerPolicy must be an object`);
    return;
  }

  assertions += 1;
  if (policy.phase3ProviderCallsAllowed !== false) {
    fail(`${scenarioFile}: providerPolicy.phase3ProviderCallsAllowed must be false`);
  }

  assertions += 1;
  if (policy.recommendedProductionProvider !== "WhatsApp Business Platform API oficial") {
    fail(`${scenarioFile}: providerPolicy must recommend WhatsApp Business Platform API oficial`);
  }

  requireStringArray(policy, "productionBlocked", scenarioFile);
  assertions += 1;
  if (!policy.productionBlocked?.includes("Evolution API") || !policy.productionBlocked?.includes("Baileys")) {
    fail(`${scenarioFile}: providerPolicy.productionBlocked must include Evolution API and Baileys`);
  }

  assertions += 1;
  if (policy.requiresADRBeforeRealProvider !== true) {
    fail(`${scenarioFile}: providerPolicy.requiresADRBeforeRealProvider must be true`);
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

function validatePlans(integrationContent, e2eContent, scenariosList) {
  requirePlanMarkers(integrationPlanFile, integrationContent, [
    "Status: planned, no-dependency contract only.",
    "Provider Boundary",
    "Webhook Validation",
    "Normalization Matrix",
    "Gate Assertions",
    "Log Hygiene",
    "Provider Policy",
    "Exit Criteria",
  ]);

  requirePlanMarkers(e2ePlanFile, e2eContent, [
    "Status: planned, no-dependency contract only.",
    "Provider Boundary",
    "WhatsApp Flow",
    "Blocked States",
    "Provider Policy",
    "Cross-Cutting Assertions",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    assertions += 1;
    if (!integrationContent.includes(scenario.id)) {
      fail(`${integrationPlanFile}: missing scenario id ${scenario.id}`);
    }

    assertions += 1;
    if (!e2eContent.includes(scenario.id)) {
      fail(`${e2ePlanFile}: missing scenario id ${scenario.id}`);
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
