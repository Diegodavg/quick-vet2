import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let assertions = 0;

requireMarkers("src/modules/auth/local-auth-guard.ts", [
  "evaluateLocalAuthRuntimeGuard",
  "assertLocalAuthRuntimeAllowed",
  "LocalAuthProductionGuardError",
  "local_auth_environment_required",
  "local_auth_explicit_enable_required",
  "local_auth_blocked_in_production_like_environment",
  "local_auth_environment_unknown",
  "production_like",
  "preview",
  "staging",
  "allowLocalAuth !== true",
]);

requireMarkers("src/modules/auth/local-auth-adapter.ts", [
  "runtimeGuard?: LocalAuthRuntimeGuardInput",
  "assertLocalAuthRuntimeAllowed(options.runtimeGuard)",
  "runtimeGuardDecision",
  "DEV_AUTH_SESSIONS",
]);

requireMarkers("src/modules/auth/index.ts", [
  "evaluateLocalAuthRuntimeGuard",
  "assertLocalAuthRuntimeAllowed",
  "LocalAuthProductionGuardError",
  "LocalAuthRuntimeGuardInput",
]);

requireMarkers("specs/acceptance/local-auth-production-guard-acceptance.md", [
  "Missing runtime environment fails closed.",
  "Unknown runtime environment fails closed.",
  "Production-like runtimes fail closed",
  "A request-supplied fixture id cannot bypass the guard.",
]);

checkScenarioFile("tests/static/auth-guard-scenarios.json");
forbidRuntimeMarkers([
  "src/modules/auth/local-auth-guard.ts",
  "src/modules/auth/local-auth-adapter.ts",
], [
  "process.env",
  "ClerkProvider",
  "createClient(",
  "fetch(",
  "MercadoPago",
  "OPENAI_API_KEY",
  "WHATSAPP_ACCESS",
  "sk-proj-",
]);

if (failures.length > 0) {
  console.error("Auth guard check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Auth guard check passed (${assertions} assertions).`);

function requireMarkers(file, markers) {
  const content = readRequired(file);
  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function checkScenarioFile(file) {
  const content = readRequired(file);
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return;
  }

  const scenarios = parsed.scenarios;
  assertions += 1;
  if (!Array.isArray(scenarios)) {
    fail(`${file}: scenarios must be an array`);
    return;
  }

  const requiredIds = [
    "LAG-001",
    "LAG-002",
    "LAG-003",
    "LAG-004",
    "LAG-005",
    "LAG-006",
  ];
  const ids = new Set();

  for (const scenario of scenarios) {
    assertions += 1;
    if (
      typeof scenario.id !== "string" ||
      !Object.hasOwn(scenario, "runtimeEnvironment") ||
      typeof scenario.expectedCode !== "string"
    ) {
      fail(`${file}: every scenario needs id, runtimeEnvironment, and expectedCode`);
    }
    ids.add(scenario.id);
  }

  for (const id of requiredIds) {
    assertions += 1;
    if (!ids.has(id)) {
      fail(`${file}: missing scenario ${id}`);
    }
  }
}

function forbidRuntimeMarkers(files, markers) {
  for (const file of files) {
    if (!existsRel(file)) {
      continue;
    }
    const content = readFileSync(abs(file), "utf8");
    for (const marker of markers) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden runtime marker "${marker}"`);
      }
    }
  }
}

function readRequired(file) {
  assertions += 1;
  if (!existsRel(file)) {
    fail(`${file}: missing required file`);
    return "";
  }
  return readFileSync(abs(file), "utf8");
}

function existsRel(file) {
  return existsSync(abs(file));
}

function abs(file) {
  return join(rootDir, file);
}

function fail(message) {
  failures.push(message);
}
