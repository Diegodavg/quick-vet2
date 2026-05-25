import { existsSync, readFileSync } from "node:fs";

const expectedPath = "tests/static/a-to-z-launch-readiness-expected.json";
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
    Array.isArray(expected.requiredLaunchTracks) && expected.requiredLaunchTracks.length > 0,
    `${expectedPath}: requiredLaunchTracks must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.requiredStopGates) && expected.requiredStopGates.length > 0,
    `${expectedPath}: requiredStopGates must be a non-empty array`,
  );
  assert(
    Array.isArray(expected.requiredPublicAppRoutes) && expected.requiredPublicAppRoutes.length > 0,
    `${expectedPath}: requiredPublicAppRoutes must be a non-empty array`,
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

    for (const marker of expected.forbiddenMarkers ?? []) {
      const forbiddenMarker = normalizeForbiddenMarker(marker);
      assert(
        !content.includes(forbiddenMarker),
        `${doc.path}: forbidden secret marker "${formatForbiddenMarker(marker)}"`,
      );
    }
  }

  const corpus = combinedContent.join("\n");

  for (const track of expected.requiredLaunchTracks) {
    assert(corpus.includes(`| ${track} |`), `launch corpus: missing launch track "${track}"`);
  }

  for (const gate of expected.requiredStopGates) {
    assert(
      corpus.toLowerCase().includes(gate.toLowerCase()),
      `launch corpus: missing stop gate "${gate}"`,
    );
  }

  for (const routePath of expected.requiredPublicAppRoutes) {
    const content = readRequired(routePath);
    assert(content.includes("<!DOCTYPE html>") || content.includes("<!doctype html>"), `${routePath}: must be an HTML document`);
    assert(content.includes("/_next/static/"), `${routePath}: missing Next static asset references`);
  }
}

if (failures.length > 0) {
  console.error("A-Z launch readiness check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`A-Z launch readiness check passed (${assertions} assertions).`);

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
