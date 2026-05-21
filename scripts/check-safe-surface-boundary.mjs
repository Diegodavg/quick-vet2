import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedPath = "tests/static/safe-surface-boundary-expected.json";
const failures = [];
let assertions = 0;

const expected = readJson(expectedPath);

if (expected) {
  validateExpectedRoot(expected);
  for (const fileSpec of expected.files) {
    validateSafeSurfaceFile(fileSpec, expected);
  }
}

if (failures.length > 0) {
  console.error("Safe surface boundary check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Safe surface boundary check passed (${assertions} assertions).`);

function validateExpectedRoot(expectedConfig) {
  assert(Boolean(expectedConfig.version), `${expectedPath}: version is required`);
  assert(
    Array.isArray(expectedConfig.files) && expectedConfig.files.length > 0,
    `${expectedPath}: files must be a non-empty array`,
  );
  assert(
    Array.isArray(expectedConfig.forbiddenImportFragments),
    `${expectedPath}: forbiddenImportFragments must be an array`,
  );
  assert(
    Array.isArray(expectedConfig.forbiddenRuntimeMarkers),
    `${expectedPath}: forbiddenRuntimeMarkers must be an array`,
  );
  assert(
    Array.isArray(expectedConfig.mustStayFalseKeys),
    `${expectedPath}: mustStayFalseKeys must be an array`,
  );
}

function validateSafeSurfaceFile(fileSpec, expectedConfig) {
  const content = readRequired(fileSpec.path);
  if (!content) {
    return;
  }

  for (const marker of fileSpec.requiredMarkers ?? []) {
    assert(
      content.includes(marker),
      `${fileSpec.path}: missing required marker "${marker}"`,
    );
  }

  validateImports(fileSpec, content, expectedConfig.forbiddenImportFragments);
  validateForbiddenRuntimeMarkers(fileSpec.path, content, expectedConfig.forbiddenRuntimeMarkers);
  validateFalseKeys(fileSpec.path, content, [
    ...expectedConfig.mustStayFalseKeys,
    ...(expectedConfig.additionalFalseKeys ?? []),
  ]);
}

function validateImports(fileSpec, content, forbiddenImportFragments) {
  const importSpecifiers = extractImportSpecifiers(content);
  const allowedRelativeImports = new Set(fileSpec.allowedRelativeImports ?? []);

  for (const specifier of importSpecifiers) {
    for (const fragment of forbiddenImportFragments) {
      assert(
        !specifier.toLowerCase().includes(fragment.toLowerCase()),
        `${fileSpec.path}: forbidden import fragment "${fragment}" in "${specifier}"`,
      );
    }

    if (specifier.startsWith("..")) {
      fail(`${fileSpec.path}: parent-directory import is not allowed in safe-surface boundary: ${specifier}`);
      continue;
    }

    if (specifier.startsWith(".")) {
      assert(
        allowedRelativeImports.has(specifier),
        `${fileSpec.path}: relative import "${specifier}" is not in the allow-list`,
      );
    }
  }
}

function validateForbiddenRuntimeMarkers(file, content, forbiddenRuntimeMarkers) {
  for (const marker of forbiddenRuntimeMarkers) {
    assert(!content.includes(marker), `${file}: forbidden runtime marker "${marker}"`);
  }
}

function validateFalseKeys(file, content, falseKeys) {
  for (const key of falseKeys) {
    const truePattern = new RegExp(`\\b${escapeRegExp(key)}\\s*:\\s*true\\b`);
    assert(!truePattern.test(content), `${file}: ${key} must not be set to true`);
  }
}

function extractImportSpecifiers(content) {
  const specifiers = [];
  const importExportPattern = /^\s*(?:import|export)\b[\s\S]*?\bfrom\s+["']([^"']+)["']/gm;
  const sideEffectImportPattern = /^\s*import\s+["']([^"']+)["']/gm;

  for (const match of content.matchAll(importExportPattern)) {
    specifiers.push(match[1]);
  }

  for (const match of content.matchAll(sideEffectImportPattern)) {
    specifiers.push(match[1]);
  }

  return specifiers;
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

function readRequired(file) {
  assertions += 1;
  const absolutePath = join(rootDir, file);
  if (!existsSync(absolutePath)) {
    fail(`${file}: missing required file`);
    return "";
  }

  return readFileSync(absolutePath, "utf8");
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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
