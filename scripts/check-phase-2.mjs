import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-2-onboarding-scenarios.json";
const e2ePlanFile = "tests/e2e/phase-2-onboarding-trial-flow.test-plan.md";
const unitPlanFile = "tests/unit/phase-2-profile-trial-policy.test-plan.md";

const expectedCounts = {
  landing: 8,
  onboarding: 10,
  "profile-validation": 12,
  trial: 12,
};

const idAreaMap = {
  LAND: "landing",
  ONB: "onboarding",
  PROF: "profile-validation",
  TRIAL: "trial",
};

const requiredCoverage = [
  "landing",
  "onboarding",
  "profile-validation",
  "trial",
  "LGPD",
  "clinical-safety",
  "billing-block-state",
];

const requiredRiskTags = [
  "clinical-boundary",
  "clinical-safety",
  "LGPD",
  "trial",
  "profile-validation",
  "message-counting",
  "billing-block-state",
  "tenant-isolation",
  "no-provider",
];

const forbiddenProviderMarkers = [
  "fetch(",
  "PrismaClient",
  "MercadoPago",
  "OPENAI_API_KEY",
  "WHATSAPP_ACCESS",
  "SupabaseClient",
  "@clerk",
  "Auth.js provider call",
  "Baileys connection",
];

const secretMarkers = [
  /sk-[A-Za-z0-9]{20,}/,
  /EAA[A-Za-z0-9_-]{20,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
];

const failures = [];
let assertions = 0;

requireFile(scenarioFile);
requireFile(e2ePlanFile);
requireFile(unitPlanFile);

const scenarios = readJson(scenarioFile);
const e2ePlan = readRequired(e2ePlanFile);
const unitPlan = readRequired(unitPlanFile);

if (scenarios) {
  validateScenarioRoot(scenarios);
}

validatePlans(e2ePlan, unitPlan, scenarios?.scenarios ?? []);
validateArtifactHygiene([scenarioFile, e2ePlanFile, unitPlanFile]);
validateScriptHygiene("scripts/check-phase-2.mjs");

if (failures.length > 0) {
  console.error("Phase 2 onboarding/trial static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(
  `Phase 2 onboarding/trial static check passed (${assertions} assertions, ${scenarios.scenarios.length} scenarios).`,
);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F2", scenarioFile);
  requireNonEmptyString(root, "scope", scenarioFile);

  assertions += 1;
  if (root.noDependency !== true) {
    fail(`${scenarioFile}: noDependency must be true`);
  }

  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  requireStringArray(root, "requiredCoverage", scenarioFile);
  validateRequiredCoverage(root.requiredCoverage ?? []);
  validateFixturePolicy(root.fixturePolicy);

  assertions += 1;
  if (!Array.isArray(root.scenarios) || root.scenarios.length === 0) {
    fail(`${scenarioFile}: scenarios must be a non-empty array`);
    return;
  }

  const idsSeen = new Set();
  const areaCounts = new Map();
  const riskTagCoverage = new Set();

  for (const scenario of root.scenarios) {
    validateScenario(scenario, idsSeen, areaCounts, riskTagCoverage);
  }

  validateExpectedIds(idsSeen);
  validateAreaCounts(areaCounts);
  validateRiskTagCoverage(riskTagCoverage);
}

function validateScenario(scenario, idsSeen, areaCounts, riskTagCoverage) {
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

  const idMatch = typeof id === "string" ? id.match(/^P2-(LAND|ONB|PROF|TRIAL)-(\d{3})$/) : null;
  assertions += 1;
  if (!idMatch) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P2-AREA-000 format`);
  } else if (idAreaMap[idMatch[1]] !== area) {
    fail(`${scenarioFile}: scenario ${id} area must be ${idAreaMap[idMatch[1]]}`);
  }

  assertions += 1;
  if (!Object.hasOwn(expectedCounts, area)) {
    fail(`${scenarioFile}: scenario ${id} has unsupported area ${area}`);
  }
  areaCounts.set(area, (areaCounts.get(area) ?? 0) + 1);

  assertions += 1;
  if (scenario.noExternalProviders !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare noExternalProviders true`);
  }

  assertions += 1;
  if (scenario.fixtures?.syntheticOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare fixtures.syntheticOnly true`);
  }

  validateTraceability(id, scenario.traceability);

  for (const tag of scenario.riskTags ?? []) {
    assertions += 1;
    if (typeof tag !== "string" || tag.trim() === "") {
      fail(`${scenarioFile}: scenario ${id} has an empty risk tag`);
    } else {
      riskTagCoverage.add(tag);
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

function validateExpectedIds(idsSeen) {
  for (const [prefix, count] of [
    ["LAND", expectedCounts.landing],
    ["ONB", expectedCounts.onboarding],
    ["PROF", expectedCounts["profile-validation"]],
    ["TRIAL", expectedCounts.trial],
  ]) {
    for (let index = 1; index <= count; index += 1) {
      const id = `P2-${prefix}-${String(index).padStart(3, "0")}`;
      assertions += 1;
      if (!idsSeen.has(id)) {
        fail(`${scenarioFile}: missing required scenario ${id}`);
      }
    }
  }
}

function validateAreaCounts(areaCounts) {
  for (const [area, count] of Object.entries(expectedCounts)) {
    assertions += 1;
    if ((areaCounts.get(area) ?? 0) !== count) {
      fail(`${scenarioFile}: expected ${count} scenarios for area ${area}`);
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

function validateRequiredCoverage(coverage) {
  for (const item of requiredCoverage) {
    assertions += 1;
    if (!coverage.includes(item)) {
      fail(`${scenarioFile}: requiredCoverage must include ${item}`);
    }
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

  const requiredSyntheticFixtures = [
    "CRMV-SP-000000",
    "RA-TEST-000000",
    "org_phase2_clinic_a",
    "file_phase2_validation_001",
  ];

  for (const fixture of requiredSyntheticFixtures) {
    assertions += 1;
    if (!policy.allowedIdentifiers?.includes(fixture)) {
      fail(`${scenarioFile}: fixturePolicy.allowedIdentifiers must include ${fixture}`);
    }
  }
}

function validatePlans(e2eContent, unitContent, scenariosList) {
  requirePlanMarkers(e2ePlanFile, e2eContent, [
    "Status: planned, no-dependency contract only.",
    "Provider Boundary",
    "Landing Flow",
    "Onboarding Flow",
    "Trial Flow",
    "Cross-Cutting Assertions",
    "Exit Criteria",
  ]);

  requirePlanMarkers(unitPlanFile, unitContent, [
    "Status: planned, no-dependency contract only.",
    "Profile Validation Cases",
    "Trial Policy Cases",
    "Forbidden Inputs",
    "Policy Assertions",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    const targetPlan =
      scenario.area === "profile-validation"
        ? unitContent
        : scenario.area === "trial"
          ? `${e2eContent}\n${unitContent}`
          : e2eContent;

    assertions += 1;
    if (!targetPlan.includes(scenario.id)) {
      fail(`Plan files: missing scenario id ${scenario.id}`);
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

    for (const marker of forbiddenProviderMarkers) {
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

  const forbiddenRuntimeMarkers = [
    "node:" + "child_process",
    "spawn" + "Sync",
    "exec" + "Sync",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
    "process.env." + "OPENAI",
    "process.env." + "WHATSAPP",
    "process.env." + "MERCADO",
  ];

  for (const marker of forbiddenRuntimeMarkers) {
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
