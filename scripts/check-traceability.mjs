import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const matrixFile = "tests/traceability/feature-traceability.json";
const failures = [];
let assertions = 0;

const matrix = readJson(matrixFile);
if (matrix) {
  validateMatrix(matrix);
}

if (failures.length > 0) {
  console.error("Traceability check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Traceability check passed (${assertions} assertions).`);

function validateMatrix(matrix) {
  assertions += 1;
  if (!matrix || typeof matrix !== "object" || Array.isArray(matrix)) {
    fail(`${matrixFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(matrixFile, matrix, "version");
  requireNonEmptyString(matrixFile, matrix, "phase");
  requireNonEmptyString(matrixFile, matrix, "purpose");

  assertions += 1;
  if (!Array.isArray(matrix.allowedReadiness) || matrix.allowedReadiness.length === 0) {
    fail(`${matrixFile}: allowedReadiness must be a non-empty array`);
  }

  assertions += 1;
  if (!Array.isArray(matrix.allowedRiskCategories) || matrix.allowedRiskCategories.length === 0) {
    fail(`${matrixFile}: allowedRiskCategories must be a non-empty array`);
  }

  assertions += 1;
  if (!Array.isArray(matrix.items) || matrix.items.length === 0) {
    fail(`${matrixFile}: items must be a non-empty array`);
    return;
  }

  const allowedReadiness = new Set(matrix.allowedReadiness ?? []);
  const allowedRiskCategories = new Set(matrix.allowedRiskCategories ?? []);
  const idsSeen = new Set();
  const criticalItems = matrix.items.filter((item) => item?.critical === true);

  assertions += 1;
  if (criticalItems.length < 10) {
    fail(`${matrixFile}: expected at least 10 critical traceability items`);
  }

  for (const item of matrix.items) {
    validateItem(item, idsSeen, allowedReadiness, allowedRiskCategories);
  }
}

function validateItem(item, idsSeen, allowedReadiness, allowedRiskCategories) {
  assertions += 1;
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    fail(`${matrixFile}: every item must be an object`);
    return;
  }

  requireNonEmptyString(matrixFile, item, "id");
  requireNonEmptyString(matrixFile, item, "title");

  assertions += 1;
  if (typeof item.id === "string" && !/^TRACE-[A-Z0-9-]+-\d{3}$/.test(item.id)) {
    fail(`${matrixFile}: item ${item.id} must match TRACE-...-000 id format`);
  }

  if (typeof item.id === "string") {
    assertions += 1;
    if (idsSeen.has(item.id)) {
      fail(`${matrixFile}: duplicate item id ${item.id}`);
    }
    idsSeen.add(item.id);
  }

  assertions += 1;
  if (typeof item.critical !== "boolean") {
    fail(`${matrixFile}: item ${item.id ?? "unknown"} must declare critical boolean`);
  }

  if (item.critical === true) {
    validateCriticalItem(item, allowedReadiness, allowedRiskCategories);
  }
}

function validateCriticalItem(item, allowedReadiness, allowedRiskCategories) {
  const id = item.id ?? "unknown";

  requirePathField(id, item, "spec");
  requirePathCollection(id, item, "acceptance");

  assertions += 1;
  if (!hasNonEmptyPathCollection(item.scenarios) && !hasNonEmptyPathCollection(item.testPlan)) {
    fail(`${matrixFile}: critical item ${id} must include scenarios or testPlan`);
  }
  validatePathCollection(id, item, "scenarios");
  validatePathCollection(id, item, "testPlan");

  requireOwnerModule(id, item);
  requireEnumValue(id, item, "riskCategory", allowedRiskCategories);
  requireEnumValue(id, item, "readiness", allowedReadiness);

  assertions += 1;
  if (!Array.isArray(item.riskControls) || item.riskControls.length === 0) {
    fail(`${matrixFile}: critical item ${id} must include riskControls`);
  }

  if (Array.isArray(item.riskControls)) {
    for (const control of item.riskControls) {
      assertions += 1;
      if (typeof control !== "string" || control.trim() === "") {
        fail(`${matrixFile}: critical item ${id} has an empty riskControls entry`);
      }
    }
  }
}

function requireOwnerModule(id, item) {
  assertions += 1;
  if (typeof item.ownerModule !== "string" || item.ownerModule.trim() === "") {
    fail(`${matrixFile}: critical item ${id} must include ownerModule`);
  }
}

function requireEnumValue(id, item, key, allowedValues) {
  assertions += 1;
  if (typeof item[key] !== "string" || item[key].trim() === "") {
    fail(`${matrixFile}: critical item ${id} must include ${key}`);
    return;
  }

  assertions += 1;
  if (!allowedValues.has(item[key])) {
    fail(`${matrixFile}: critical item ${id} uses unsupported ${key} "${item[key]}"`);
  }
}

function requirePathField(id, item, key) {
  assertions += 1;
  if (typeof item[key] !== "string" || item[key].trim() === "") {
    fail(`${matrixFile}: critical item ${id} must include ${key}`);
    return;
  }
  validatePath(id, key, item[key]);
}

function requirePathCollection(id, item, key) {
  assertions += 1;
  if (!hasNonEmptyPathCollection(item[key])) {
    fail(`${matrixFile}: critical item ${id} must include non-empty ${key}`);
    return;
  }
  validatePathCollection(id, item, key);
}

function validatePathCollection(id, item, key) {
  if (item[key] === undefined) {
    return;
  }

  const values = asPathArray(item[key]);
  assertions += 1;
  if (values.length === 0) {
    fail(`${matrixFile}: item ${id} has empty ${key}`);
    return;
  }

  for (const value of values) {
    validatePath(id, key, value);
  }
}

function validatePath(id, key, value) {
  assertions += 1;
  if (typeof value !== "string" || value.trim() === "") {
    fail(`${matrixFile}: item ${id} has invalid ${key} path`);
    return;
  }

  assertions += 1;
  if (value.includes("\\") || value.startsWith("/") || /^[A-Za-z]:/.test(value)) {
    fail(`${matrixFile}: item ${id} ${key} path must be repo-relative with forward slashes`);
    return;
  }

  const normalized = normalize(value);
  assertions += 1;
  if (normalized.startsWith("..") || normalized.includes(`..${sep}`)) {
    fail(`${matrixFile}: item ${id} ${key} path must stay inside repo`);
    return;
  }

  assertions += 1;
  if (!existsSync(join(rootDir, value))) {
    fail(`${matrixFile}: item ${id} ${key} path does not exist: ${value}`);
  }
}

function hasNonEmptyPathCollection(value) {
  if (typeof value === "string") {
    return value.trim() !== "";
  }
  return Array.isArray(value) && value.some((entry) => typeof entry === "string" && entry.trim() !== "");
}

function asPathArray(value) {
  if (value === undefined) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function requireNonEmptyString(file, object, key) {
  assertions += 1;
  if (typeof object[key] !== "string" || object[key].trim() === "") {
    fail(`${file}: missing non-empty ${key}`);
  }
}

function readJson(file) {
  assertions += 1;
  const path = join(rootDir, file);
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

function fail(message) {
  failures.push(message);
}
