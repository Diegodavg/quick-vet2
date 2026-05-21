import { existsSync, readFileSync } from "node:fs";

const expectedPath = "tests/static/provider-integration-handoff-expected.json";
const failures = [];
let assertions = 0;

const expected = readJson(expectedPath);

if (expected) {
  assert(Boolean(expected.version), `${expectedPath}: version is required`);
  assert(
    Array.isArray(expected.requiredDocuments) && expected.requiredDocuments.length > 0,
    `${expectedPath}: requiredDocuments must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.providers) && expected.providers.length > 0,
    `${expectedPath}: providers must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.mustIncludeStatuses) && expected.mustIncludeStatuses.length > 0,
    `${expectedPath}: mustIncludeStatuses must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.forbiddenMarkers),
    `${expectedPath}: forbiddenMarkers must be an array`,
  );

  const combinedContent = [];
  for (const doc of expected.requiredDocuments) {
    const content = readRequired(doc.path);
    if (!content) {
      continue;
    }

    combinedContent.push(content);

    for (const marker of doc.markers ?? []) {
      assert(content.includes(marker), `${doc.path}: missing marker "${marker}"`);
    }

    for (const forbiddenMarker of expected.forbiddenMarkers) {
      assert(
        !content.includes(forbiddenMarker),
        `${doc.path}: forbidden secret marker "${forbiddenMarker}"`,
      );
    }
  }

  const corpus = combinedContent.join("\n");
  const corpusLower = corpus.toLowerCase();
  for (const provider of expected.providers) {
    assert(
      corpusLower.includes(provider.toLowerCase()) ||
        corpusLower.includes(provider.replaceAll("_", " ").toLowerCase()),
      `provider handoff corpus: missing provider marker "${provider}"`,
    );
  }

  for (const status of expected.mustIncludeStatuses) {
    assert(
      corpusLower.includes(status.toLowerCase()),
      `provider handoff corpus: missing status marker "${status}"`,
    );
  }
}

if (failures.length > 0) {
  console.error("Provider integration handoff check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Provider integration handoff check passed (${assertions} assertions).`);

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
  if (!existsSync(file)) {
    fail(`${file}: missing required file`);
    return "";
  }

  return readFileSync(file, "utf8");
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
