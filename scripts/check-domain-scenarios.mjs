import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let assertions = 0;

const runner = "scripts/run-domain-scenarios.mjs";

requireFile(runner);
requireFile("tests/static/clinical-access-scenarios.json");
requireFile("tests/domain-scenarios/auth-org-profile-scenarios.json");
requireFile("tests/domain-scenarios/clinical-access-executable-scenarios.json");
requireFile("tests/domain-scenarios/auth-guard-executable-scenarios.json");
requireFile("tests/domain-scenarios/tenant-isolation-executable-scenarios.json");
requireFile("tests/domain-scenarios/README.md");

requireRunnerMarkers();
forbidRunnerMarkers();
runScenarioContracts();

if (failures.length > 0) {
  console.error("Domain scenario static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Domain scenario static check passed (${assertions} assertions).`);

function requireRunnerMarkers() {
  const content = readRequired(runner);
  const markers = [
    "tests/static/clinical-access-scenarios.json",
    "tests/domain-scenarios/auth-org-profile-scenarios.json",
    "tests/domain-scenarios/clinical-access-executable-scenarios.json",
    "tests/domain-scenarios/auth-guard-executable-scenarios.json",
    "tests/domain-scenarios/tenant-isolation-executable-scenarios.json",
    "ids(\"CAP\", 14)",
    "ids(\"AOP\", 12)",
    "ids(\"CLIN-ACCESS\", 12)",
    "ids(\"AGE\", 20)",
    "ids(\"TIE\", 16)",
    "no-external-provider marker",
    "Domain scenario contract check passed",
    "validateScenario",
  ];

  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${runner}: missing marker "${marker}"`);
    }
  }
}

function forbidRunnerMarkers() {
  const content = readRequired(runner);
  const forbidden = [
    "src/modules/",
    ".ts\"",
    ".tsx\"",
    "typescript",
    "ts-node",
    "tsx",
    "vitest",
    "jest",
    "fetch(",
    "@clerk",
    "SupabaseClient",
    "MercadoPago",
    "OPENAI_API_KEY",
    "WHATSAPP_ACCESS",
    "PrismaClient",
  ];

  for (const marker of forbidden) {
    assertions += 1;
    if (content.includes(marker)) {
      fail(`${runner}: forbidden marker "${marker}"`);
    }
  }
}

function runScenarioContracts() {
  const result = spawnSync(process.execPath, [runner], {
    cwd: rootDir,
    encoding: "utf8",
  });

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  assertions += 1;
  if (result.status !== 0) {
    fail(`${runner}: scenario contract runner exited with status ${result.status ?? "unknown"}`);
  }
}

function requireFile(file) {
  assertions += 1;
  if (!existsSync(abs(file))) {
    fail(`${file}: missing required file`);
  }
}

function readRequired(file) {
  assertions += 1;
  if (!existsSync(abs(file))) {
    fail(`${file}: missing required file`);
    return "";
  }
  return readFileSync(abs(file), "utf8");
}

function abs(file) {
  return join(rootDir, file);
}

function fail(message) {
  failures.push(message);
}
