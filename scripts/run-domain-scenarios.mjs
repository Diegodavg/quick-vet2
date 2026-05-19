import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const suites = [
  {
    id: "clinical-access-static",
    file: "tests/static/clinical-access-scenarios.json",
    requiredIds: ids("CAP", 14),
    idPattern: /^CAP-\d{3}$/,
    requiredMarkers: [
      "role_not_clinical_authority",
      "student_educational_only",
      "attendant_triage_only",
      "prescription_blocked",
      "emergency_referral_required",
      "no_external_provider_calls",
    ],
  },
  {
    id: "auth-org-profile",
    file: "tests/domain-scenarios/auth-org-profile-scenarios.json",
    requiredIds: ids("AOP", 12),
    idPattern: /^AOP-\d{3}$/,
    requireNoProviderNotes: true,
    requiredMarkers: [
      "missing_session",
      "expired_session",
      "membership_missing",
      "profile",
      "requiresImmediateReferral",
    ],
  },
  {
    id: "clinical-access-executable",
    file: "tests/domain-scenarios/clinical-access-executable-scenarios.json",
    requiredIds: ids("CLIN-ACCESS", 12),
    idPattern: /^CLIN-ACCESS-\d{3}$/,
    requireNoProviderNotes: true,
    requiredMarkers: [
      "profile_not_approved",
      "student_limited_to_educational_support",
      "attendant_limited_to_operational_triage",
      "medication_dosing_restricted",
      "definitive_diagnosis_blocked",
      "autonomous_prescription_blocked",
      "emergency_requires_immediate_referral",
      "billing_or_trial_blocked",
    ],
  },
  {
    id: "auth-guard-executable",
    file: "tests/domain-scenarios/auth-guard-executable-scenarios.json",
    requiredIds: ids("AGE", 20),
    idPattern: /^AGE-\d{3}$/,
    requireNoProviderNotes: true,
    requiredMarkers: [
      "local_auth_environment_required",
      "local_auth_explicit_enable_required",
      "local_auth_blocked_in_production_like_environment",
      "local_auth_environment_unknown",
      "expired_session",
      "revoked_session",
      "membership_missing",
    ],
  },
  {
    id: "tenant-isolation-executable",
    file: "tests/domain-scenarios/tenant-isolation-executable-scenarios.json",
    requiredIds: ids("TIE", 16),
    idPattern: /^TIE-\d{3}$/,
    requireNoProviderNotes: true,
    requiredMarkers: [
      "permission_denied",
      "active_organization_mismatch",
      "membership_missing",
      "organization_missing",
      "organization_not_active",
      "membership_not_active",
      "cross-tenant",
    ],
  },
];

const failures = [];
let assertions = 0;
let scenarioCount = 0;

const selectedSuites = selectSuites(process.argv.slice(2));

for (const suite of selectedSuites) {
  validateSuite(suite);
}

if (failures.length > 0) {
  console.error("Domain scenario contract check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

const suiteLabels = selectedSuites.map((suite) => suite.id).join(", ");
console.log(
  `Domain scenario contract check passed (${assertions} assertions, ${scenarioCount} scenarios, suites: ${suiteLabels}).`,
);

function selectSuites(args) {
  const suiteFlagIndex = args.indexOf("--suite");
  if (suiteFlagIndex === -1) {
    return suites;
  }

  const requested = args[suiteFlagIndex + 1];
  assertions += 1;
  if (!requested) {
    fail("CLI: --suite requires a suite id");
    return [];
  }

  const suite = suites.find((candidate) => candidate.id === requested);
  assertions += 1;
  if (!suite) {
    fail(`CLI: unknown suite "${requested}"`);
    return [];
  }

  return [suite];
}

function validateSuite(suite) {
  const parsed = readJson(suite.file);
  if (!parsed) {
    return;
  }

  assertions += 1;
  if (typeof parsed.version !== "string" || parsed.version.trim() === "") {
    fail(`${suite.file}: version must be a non-empty string`);
  }

  assertions += 1;
  if (!Array.isArray(parsed.scenarios)) {
    fail(`${suite.file}: scenarios must be an array`);
    return;
  }

  if (suite.requireNoProviderNotes) {
    assertNoProviderNotes(suite.file, parsed);
  }

  const idsSeen = new Set();
  for (const scenario of parsed.scenarios) {
    scenarioCount += 1;
    validateScenario(suite, scenario, idsSeen);
  }

  for (const requiredId of suite.requiredIds) {
    assertions += 1;
    if (!idsSeen.has(requiredId)) {
      fail(`${suite.file}: missing required scenario ${requiredId}`);
    }
  }

  const serialized = JSON.stringify(parsed);
  for (const marker of suite.requiredMarkers) {
    assertions += 1;
    if (!serialized.includes(marker)) {
      fail(`${suite.file}: missing required marker "${marker}"`);
    }
  }
}

function validateScenario(suite, scenario, idsSeen) {
  assertions += 1;
  if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) {
    fail(`${suite.file}: every scenario must be an object`);
    return;
  }

  requireNonEmptyString(suite.file, scenario, "id");
  requireNonEmptyString(suite.file, scenario, "title");

  assertions += 1;
  if (typeof scenario.id === "string" && !suite.idPattern.test(scenario.id)) {
    fail(`${suite.file}: scenario ${scenario.id} does not match id pattern ${suite.idPattern}`);
  }

  if (typeof scenario.id === "string") {
    assertions += 1;
    if (idsSeen.has(scenario.id)) {
      fail(`${suite.file}: duplicate scenario id ${scenario.id}`);
    }
    idsSeen.add(scenario.id);
  }

  assertions += 1;
  if (!Array.isArray(scenario.riskTags) || scenario.riskTags.length === 0) {
    fail(`${suite.file}: ${scenario.id ?? "unknown"} must include non-empty riskTags`);
  }

  const expected = scenario.expected ?? scenario.expectedDecision;
  assertions += 1;
  if (!expected || typeof expected !== "object" || Array.isArray(expected)) {
    fail(`${suite.file}: ${scenario.id ?? "unknown"} must include expected or expectedDecision object`);
    return;
  }

  validateExpected(suite.file, scenario, expected);
}

function validateExpected(file, scenario, expected) {
  assertions += 1;
  if (Object.keys(expected).length === 0) {
    fail(`${file}: ${scenario.id ?? "unknown"} expected must not be empty`);
  }

  const noExternalProviders =
    expected.noExternalProviders === true ||
    scenario.expectedDecision?.noExternalProviders === true ||
    JSON.stringify(scenario).includes("no_external_provider") ||
    JSON.stringify(scenario).includes("noExternalProviders");

  assertions += 1;
  if (!noExternalProviders && requiresScenarioNoProviderMarker(scenario)) {
    fail(`${file}: ${scenario.id ?? "unknown"} must include no-external-provider marker`);
  }
}

function requiresScenarioNoProviderMarker(scenario) {
  const id = String(scenario.id ?? "");
  return id.startsWith("CAP-");
}

function assertNoProviderNotes(file, parsed) {
  const notes = Array.isArray(parsed.notes) ? parsed.notes.join(" ") : "";
  assertions += 1;
  if (
    !notes.includes("must not require") &&
    !notes.includes("no real") &&
    !notes.includes("no Prisma client")
  ) {
    fail(`${file}: notes must state that scenarios require no external providers`);
  }
}

function requireNonEmptyString(file, scenario, key) {
  assertions += 1;
  if (typeof scenario[key] !== "string" || scenario[key].trim() === "") {
    fail(`${file}: scenario missing non-empty ${key}`);
  }
}

function readJson(file) {
  assertions += 1;
  const path = abs(file);
  if (!existsSync(path)) {
    fail(`${file}: missing required file`);
    return undefined;
  }

  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function ids(prefix, count) {
  return Array.from({ length: count }, (_, index) => `${prefix}-${String(index + 1).padStart(3, "0")}`);
}

function abs(file) {
  return join(rootDir, file);
}

function fail(message) {
  failures.push(message);
}
