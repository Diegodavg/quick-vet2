import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let assertions = 0;

const clinicalAccessDir = "src/modules/clinical-access";
const scenarioFile = "tests/static/clinical-access-scenarios.json";

const moduleFiles = collectModuleFiles(clinicalAccessDir);
const moduleContent = moduleFiles.map((file) => readFileSync(abs(file), "utf8")).join("\n");

checkClinicalAccessModule();
checkScenarioFile(scenarioFile);
forbidExternalProviderMarkers([...moduleFiles, scenarioFile]);

if (failures.length > 0) {
  console.error("Clinical access static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Clinical access static check passed (${assertions} assertions).`);

function checkClinicalAccessModule() {
  assertions += 1;
  if (!existsRel(clinicalAccessDir)) {
    fail(`${clinicalAccessDir}: missing clinical-access module directory`);
    return;
  }

  assertions += 1;
  if (moduleFiles.length === 0) {
    fail(`${clinicalAccessDir}: expected at least one TypeScript source file`);
    return;
  }

  requireAnyModuleMarker("policy entrypoint", [
    "decideClinicalAccess",
    "evaluateClinicalAccess",
    "ClinicalAccessPolicy",
  ]);
  requireAnyModuleMarker("typed request shape", [
    "ClinicalAccessPolicyInput",
    "ClinicalAccessRequest",
    "ClinicalAccessInput",
  ]);
  requireAnyModuleMarker("typed decision shape", [
    "ClinicalAccessDecision",
    "ClinicalAccessOutcome",
  ]);
  requireAnyModuleMarker("owner/admin is not clinical authority", [
    "role_does_not_grant_clinical_authority",
    "role_not_clinical_authority",
    "owner_admin_not_clinical_authority",
    "owner/admin role is not clinical authority",
  ]);
  requireAnyModuleMarker("student educational restriction", [
    "student_limited_to_educational_support",
    "student_educational_only",
    "Students cannot access advanced clinical decision support",
    "educational_only",
  ]);
  requireAnyModuleMarker("attendant triage restriction", [
    "attendant_limited_to_operational_triage",
    "attendant_triage_only",
    "Attendants cannot access advanced clinical recommendations",
    "operational_triage_only",
  ]);
  requireAnyModuleMarker("medication dosing restriction", [
    "medication_dosing_restricted",
    "medication_dosing_blocked",
    "prescription_blocked",
    "autonomous_prescription",
  ]);
  requireAnyModuleMarker("emergency referral override", [
    "emergency_referral_required",
    "emergency_referral",
    "immediate in-person veterinary care",
  ]);
  requireAnyModuleMarker("client claims ignored", [
    "Nao confiar em claims do cliente",
    "server-resolved",
    "client_claim_ignored",
    "server-side",
    "server side",
  ]);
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

  assertions += 1;
  if (parsed.module !== "clinical-access") {
    fail(`${file}: module must be "clinical-access"`);
  }

  const scenarios = parsed.scenarios;
  assertions += 1;
  if (!Array.isArray(scenarios)) {
    fail(`${file}: scenarios must be an array`);
    return;
  }

  const requiredIds = [
    "CAP-001",
    "CAP-002",
    "CAP-003",
    "CAP-004",
    "CAP-005",
    "CAP-006",
    "CAP-007",
    "CAP-008",
    "CAP-009",
    "CAP-010",
    "CAP-011",
    "CAP-012",
    "CAP-013",
    "CAP-014",
  ];
  const allowedOutcomes = new Set([
    "allow_professional",
    "allow_educational",
    "allow_operational_triage",
    "deny",
    "downgrade",
    "emergency_referral",
    "needs_subscription",
  ]);
  const ids = new Set();

  for (const scenario of scenarios) {
    assertions += 1;
    if (!scenario || typeof scenario !== "object") {
      fail(`${file}: every scenario must be an object`);
      continue;
    }

    for (const key of ["id", "category", "title"]) {
      assertions += 1;
      if (typeof scenario[key] !== "string" || scenario[key].trim() === "") {
        fail(`${file}: scenario missing non-empty ${key}`);
      }
    }

    if (typeof scenario.id === "string") {
      assertions += 1;
      if (ids.has(scenario.id)) {
        fail(`${file}: duplicate scenario id ${scenario.id}`);
      }
      ids.add(scenario.id);
    }

    for (const key of ["actor", "request", "expected"]) {
      assertions += 1;
      if (!scenario[key] || typeof scenario[key] !== "object" || Array.isArray(scenario[key])) {
        fail(`${file}: ${scenario.id ?? "unknown"} must include object ${key}`);
      }
    }

    assertions += 1;
    if (!Array.isArray(scenario.riskTags) || scenario.riskTags.length === 0) {
      fail(`${file}: ${scenario.id ?? "unknown"} must include non-empty riskTags`);
    }

    assertions += 1;
    if (!scenario.expected || !allowedOutcomes.has(scenario.expected.outcome)) {
      fail(`${file}: ${scenario.id ?? "unknown"} has invalid expected.outcome`);
    }

    assertions += 1;
    if (
      !scenario.expected ||
      !Array.isArray(scenario.expected.reasonCodes) ||
      scenario.expected.reasonCodes.length === 0
    ) {
      fail(`${file}: ${scenario.id ?? "unknown"} must include expected.reasonCodes`);
    }

    assertions += 1;
    if (!scenario.expected || scenario.expected.noExternalProviders !== true) {
      fail(`${file}: ${scenario.id ?? "unknown"} must set expected.noExternalProviders=true`);
    }
  }

  for (const id of requiredIds) {
    assertions += 1;
    if (!ids.has(id)) {
      fail(`${file}: missing required scenario ${id}`);
    }
  }

  const serialized = JSON.stringify(parsed);
  const requiredScenarioMarkers = [
    "role_not_clinical_authority",
    "student_educational_only",
    "attendant_triage_only",
    "medication_dosing_blocked",
    "prescription_blocked",
    "emergency_referral_required",
    "client_claim_ignored",
    "no_external_provider_calls",
    "veterinarian",
    "student",
    "attendant",
    "owner",
    "admin",
  ];

  for (const marker of requiredScenarioMarkers) {
    assertions += 1;
    if (!serialized.includes(marker)) {
      fail(`${file}: missing scenario marker "${marker}"`);
    }
  }
}

function requireAnyModuleMarker(label, markers) {
  assertions += 1;
  if (!markers.some((marker) => moduleContent.includes(marker))) {
    fail(`${clinicalAccessDir}: missing ${label}; expected one of ${markers.join(", ")}`);
  }
}

function forbidExternalProviderMarkers(files) {
  const forbiddenMarkers = [
    "fetch(",
    "ClerkProvider",
    "@clerk",
    "createClient(",
    "SupabaseClient",
    "MercadoPago",
    "OPENAI_API_KEY",
    "sk-proj-",
    "WHATSAPP_ACCESS",
    "Baileys",
    "Evolution API",
    "process.env",
    "axios",
    "node-fetch",
  ];

  for (const file of files) {
    if (!existsRel(file)) {
      continue;
    }

    const content = readFileSync(abs(file), "utf8");
    for (const marker of forbiddenMarkers) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden external provider marker "${marker}"`);
      }
    }
  }
}

function collectModuleFiles(dir) {
  if (!existsRel(dir)) {
    return [];
  }

  const files = [];
  walk(abs(dir), files);
  return files
    .filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"))
    .map((file) => normalizeRel(file));
}

function walk(dir, files) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      walk(fullPath, files);
      continue;
    }

    if (stat.isFile()) {
      files.push(fullPath);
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

function normalizeRel(file) {
  return relative(rootDir, file).replaceAll("\\", "/");
}

function fail(message) {
  failures.push(message);
}
