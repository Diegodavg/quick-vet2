import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedPath = "tests/static/netlify-public-release-expected.json";
const failures = [];
let assertions = 0;

const secretPatterns = [
  /sk-[A-Za-z0-9_-]{20,}/,
  /sk-proj-[A-Za-z0-9_-]{20,}/,
  /EAA[A-Za-z0-9_-]{40,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /postgres:\/\/[^ \n\r"']+/,
  /access_token["'=:\s]+[A-Za-z0-9._-]{20,}/i,
];

const expected = readJson(expectedPath);

if (expected) {
  requireString(expected, "publishDirectory", expectedPath);
  requireArray(expected, "requiredFiles", expectedPath);
  requireArray(expected, "requiredDocuments", expectedPath);
  requireArray(expected, "requiredStaticRoutes", expectedPath);
  requireArray(expected, "requiredAssetDirectories", expectedPath);
  requireArray(expected, "forbiddenFilenames", expectedPath);
  requireArray(expected, "forbiddenMarkers", expectedPath);

  const publishDir = expected.publishDirectory;
  requireDirectory(publishDir);

  for (const file of expected.requiredFiles) {
    validateRequiredHtml(file, { requireNextAssets: false });
  }

  for (const doc of expected.requiredDocuments) {
    validateRequiredDocument(doc);
  }

  for (const route of expected.requiredStaticRoutes) {
    validateRequiredHtml(route, { requireNextAssets: true });
    validateNextAssetReferences(route.path);
  }

  for (const dir of expected.requiredAssetDirectories) {
    requireDirectory(dir);
    assert(listFiles(dir).length > 0, `${dir}: must contain static assets`);
  }

  validateForbiddenFilenames(publishDir, expected.forbiddenFilenames);
  validateNoForbiddenMarkers(publishDir, expected.forbiddenMarkers);
  validateNoHighConfidenceSecrets(publishDir);
}

if (failures.length > 0) {
  console.error("Netlify public release check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Netlify public release check passed (${assertions} assertions).`);

function validateRequiredHtml(entry, options) {
  requireString(entry, "path", expectedPath);
  requireArray(entry, "markers", `${expectedPath}:${entry.path ?? "unknown"}`);

  const content = readRequired(entry.path);
  assert(
    content.includes("<!DOCTYPE html>") || content.includes("<!doctype html>"),
    `${entry.path}: must be an HTML document`,
  );

  if (options.requireNextAssets) {
    assert(content.includes("/_next/static/"), `${entry.path}: missing Next static asset references`);
  }

  for (const marker of entry.markers ?? []) {
    assert(content.includes(marker), `${entry.path}: missing marker "${marker}"`);
  }
}

function validateRequiredDocument(entry) {
  requireString(entry, "path", expectedPath);
  requireArray(entry, "markers", `${expectedPath}:${entry.path ?? "unknown"}`);

  const content = readRequired(entry.path);
  for (const marker of entry.markers ?? []) {
    assert(content.includes(marker), `${entry.path}: missing marker "${marker}"`);
  }
}

function validateNextAssetReferences(routePath) {
  const content = readRequired(routePath);
  const references = [...content.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map(
    (match) => match[1],
  );

  assert(references.length > 0, `${routePath}: must reference at least one Next static asset`);

  for (const reference of references) {
    const assetPath = join(expected.publishDirectory, reference.slice(1));
    requireFile(assetPath);
  }
}

function validateForbiddenFilenames(dir, forbiddenNames) {
  const files = listFiles(dir);
  for (const file of files) {
    const lowerPath = file.toLowerCase();
    for (const forbiddenName of forbiddenNames) {
      assertions += 1;
      if (lowerPath.endsWith(`${sep}${forbiddenName.toLowerCase()}`) || lowerPath === forbiddenName.toLowerCase()) {
        fail(`${file}: forbidden release filename`);
      }
    }
  }
}

function validateNoForbiddenMarkers(dir, forbiddenMarkers) {
  for (const file of listFiles(dir)) {
    const content = readRequired(file);
    for (const marker of forbiddenMarkers) {
      const forbiddenMarker = normalizeForbiddenMarker(marker);
      assertions += 1;
      if (content.includes(forbiddenMarker)) {
        fail(`${file}: forbidden marker "${formatForbiddenMarker(marker)}"`);
      }
    }
  }
}

function validateNoHighConfidenceSecrets(dir) {
  for (const file of listFiles(dir)) {
    const content = readRequired(file);
    for (const pattern of secretPatterns) {
      assertions += 1;
      if (pattern.test(content)) {
        fail(`${file}: high-confidence secret-like pattern found`);
      }
    }
  }
}

function listFiles(dir) {
  const root = resolveInside(dir);
  if (!existsSync(root)) {
    return [];
  }

  const entries = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const entryPath = join(root, entry.name);
    if (entry.isDirectory()) {
      entries.push(...listFiles(relative(rootDir, entryPath)));
    } else if (entry.isFile()) {
      entries.push(relative(rootDir, entryPath));
    }
  }
  return entries;
}

function requireDirectory(path) {
  const fullPath = resolveInside(path);
  assertions += 1;
  if (!existsSync(fullPath) || !statSync(fullPath).isDirectory()) {
    fail(`${path}: missing required directory`);
  }
}

function requireFile(path) {
  const fullPath = resolveInside(path);
  assertions += 1;
  if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
    fail(`${path}: missing required file`);
  }
}

function readRequired(path) {
  requireFile(path);
  const fullPath = resolveInside(path);
  if (!existsSync(fullPath)) {
    return "";
  }
  return readFileSync(fullPath, "utf8");
}

function readJson(path) {
  const content = readRequired(path);
  if (!content) {
    return undefined;
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    fail(`${path}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function resolveInside(path) {
  assertions += 1;
  if (typeof path !== "string" || path.trim() === "") {
    fail("empty path");
    return rootDir;
  }

  const target = resolve(rootDir, path);
  const rel = relative(rootDir, target);
  assertions += 1;
  if (rel.startsWith("..") || rel.includes(`..${sep}`) || rel === "") {
    fail(`${path}: path must stay inside repo`);
    return rootDir;
  }
  return target;
}

function requireString(object, key, context) {
  assertions += 1;
  if (typeof object?.[key] !== "string" || object[key].trim() === "") {
    fail(`${context}: missing non-empty string ${key}`);
  }
}

function requireArray(object, key, context) {
  assertions += 1;
  if (!Array.isArray(object?.[key]) || object[key].length === 0) {
    fail(`${context}: missing non-empty array ${key}`);
  }
}

function assert(condition, message) {
  assertions += 1;
  if (!condition) {
    fail(message);
  }
}

function fail(message) {
  failures.push(message);
}

function normalizeForbiddenMarker(marker) {
  assertions += 1;
  if (typeof marker === "string") {
    return marker;
  }

  if (Array.isArray(marker) && marker.every((part) => typeof part === "string")) {
    return marker.join("");
  }

  fail(`${expectedPath}: forbiddenMarkers entries must be strings or string arrays`);
  return "";
}

function formatForbiddenMarker(marker) {
  if (Array.isArray(marker)) {
    return marker.join("");
  }
  return String(marker);
}
