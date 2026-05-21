import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedPath = "tests/static/first-attendance-positioning-expected.json";
const failures = [];
let assertions = 0;

const expected = readJson(expectedPath);

if (expected) {
  validateExpectedRoot(expected);
  const combinedContent = [];

  for (const corpus of expected.corpora) {
    combinedContent.push(validateCorpus(corpus));
  }

  validateForbiddenClaims(combinedContent.join("\n"), expected.forbiddenClaims);
}

if (failures.length > 0) {
  console.error("First-attendance positioning check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`First-attendance positioning check passed (${assertions} assertions).`);

function validateExpectedRoot(expectedConfig) {
  assert(Boolean(expectedConfig.version), `${expectedPath}: version is required`);
  assert(Boolean(expectedConfig.purpose), `${expectedPath}: purpose is required`);
  assert(
    Array.isArray(expectedConfig.corpora) && expectedConfig.corpora.length > 0,
    `${expectedPath}: corpora must be a non-empty array`,
  );
  assert(
    Array.isArray(expectedConfig.forbiddenClaims),
    `${expectedPath}: forbiddenClaims must be an array`,
  );
}

function validateCorpus(corpus) {
  assert(isNonEmptyString(corpus?.id), `${expectedPath}: corpus id is required`);
  assert(
    Array.isArray(corpus?.paths) && corpus.paths.length > 0,
    `${expectedPath}: corpus ${corpus?.id ?? "unknown"} paths must be a non-empty array`,
  );
  assert(
    Array.isArray(corpus?.concepts) && corpus.concepts.length > 0,
    `${expectedPath}: corpus ${corpus?.id ?? "unknown"} concepts must be a non-empty array`,
  );

  const content = [];
  for (const path of corpus?.paths ?? []) {
    validateRepoRelativePath(path, `corpus ${corpus?.id ?? "unknown"} path`);
    content.push(readRequired(path));
  }

  const normalizedCorpus = normalizeText(content.join("\n"));
  for (const concept of corpus?.concepts ?? []) {
    validateConcept(corpus.id, concept, normalizedCorpus);
  }

  return content.join("\n");
}

function validateConcept(corpusId, concept, normalizedCorpus) {
  assert(
    isNonEmptyString(concept?.id),
    `${expectedPath}: corpus ${corpusId} has concept without id`,
  );

  const allOf = concept?.allOf ?? [];
  const anyOf = concept?.anyOf ?? [];
  assert(
    Array.isArray(allOf) && Array.isArray(anyOf) && allOf.length + anyOf.length > 0,
    `${expectedPath}: concept ${concept?.id ?? "unknown"} must include allOf or anyOf markers`,
  );

  for (const marker of allOf) {
    assertIncludes(
      normalizedCorpus,
      marker,
      `corpus ${corpusId}: concept ${concept.id} missing required marker "${marker}"`,
    );
  }

  if (anyOf.length > 0) {
    assertions += 1;
    const matched = anyOf.some((marker) => normalizedCorpus.includes(normalizeText(marker)));
    if (!matched) {
      fail(
        `corpus ${corpusId}: concept ${concept.id} missing one of markers: ${anyOf
          .map((marker) => `"${marker}"`)
          .join(", ")}`,
      );
    }
  }
}

function validateForbiddenClaims(content, forbiddenClaims) {
  const normalizedContent = normalizeText(content);
  for (const marker of forbiddenClaims ?? []) {
    assert(
      !normalizedContent.includes(normalizeText(marker)),
      `positioning corpus: forbidden direct-to-tutor claim "${marker}"`,
    );
  }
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

function validateRepoRelativePath(path, label) {
  assertions += 1;
  if (!isNonEmptyString(path)) {
    fail(`${expectedPath}: ${label} must be a non-empty string`);
    return;
  }

  assertions += 1;
  if (path.includes("\\") || path.startsWith("/") || /^[A-Za-z]:/.test(path)) {
    fail(`${expectedPath}: ${label} must be repo-relative with forward slashes: ${path}`);
    return;
  }

  const normalizedPath = normalize(path);
  assertions += 1;
  if (normalizedPath.startsWith("..") || normalizedPath.includes(`..${sep}`)) {
    fail(`${expectedPath}: ${label} must stay inside repo: ${path}`);
  }
}

function assertIncludes(normalizedCorpus, marker, message) {
  assert(normalizedCorpus.includes(normalizeText(marker)), message);
}

function normalizeText(value) {
  return String(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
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
