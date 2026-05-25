import { existsSync, readFileSync } from "node:fs";

const expectedPath = "tests/static/beta-launch-readiness-expected.json";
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
    Array.isArray(expected.requiredLaunchTopics) && expected.requiredLaunchTopics.length > 0,
    `${expectedPath}: requiredLaunchTopics must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.requiredAgents) && expected.requiredAgents.length > 0,
    `${expectedPath}: requiredAgents must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.requiredStatuses) && expected.requiredStatuses.length > 0,
    `${expectedPath}: requiredStatuses must be a non-empty array`,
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

  for (const topic of expected.requiredLaunchTopics) {
    assert(
      corpusLower.includes(topic.toLowerCase()),
      `launch readiness corpus: missing topic "${topic}"`,
    );
  }

  for (const agent of expected.requiredAgents) {
    assert(
      corpusLower.includes(agent.toLowerCase()),
      `launch readiness corpus: missing agent "${agent}"`,
    );
  }

  for (const status of expected.requiredStatuses) {
    assert(
      corpus.includes(status),
      `launch readiness corpus: missing status "${status}"`,
    );
  }
}

if (failures.length > 0) {
  console.error("Beta launch readiness check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Beta launch readiness check passed (${assertions} assertions).`);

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
