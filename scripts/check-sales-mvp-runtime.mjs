import { existsSync, readFileSync } from "node:fs";

const expectedPath = "tests/static/sales-mvp-runtime-expected.json";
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
    Array.isArray(expected.commercialStates) && expected.commercialStates.length >= 10,
    `${expectedPath}: commercialStates must list the provider-free runtime states`,
  );
  assert(
    Array.isArray(expected.accessOutcomes) && expected.accessOutcomes.length >= 7,
    `${expectedPath}: accessOutcomes must list the required gates`,
  );
  assert(
    expected.trialRules?.daysLimit === 7,
    `${expectedPath}: trialRules.daysLimit must be 7`,
  );
  assert(
    expected.trialRules?.messageLimit === 30,
    `${expectedPath}: trialRules.messageLimit must be 30`,
  );
  assert(
    expected.trialRules?.assistantResponsesCount === false,
    `${expectedPath}: assistant responses must not consume trial`,
  );
  assert(
    expected.trialRules?.firstLimitWins === true,
    `${expectedPath}: first trial limit must win`,
  );
  assert(
    Array.isArray(expected.providerFreeAssertions) &&
      expected.providerFreeAssertions.includes("no_real_mercado_pago") &&
      expected.providerFreeAssertions.includes("no_paid_provider_call"),
    `${expectedPath}: providerFreeAssertions must block paid providers`,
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
        `${doc.path}: forbidden marker "${forbiddenMarker}"`,
      );
    }
  }

  const corpus = combinedContent.join("\n").toLowerCase();

  for (const state of expected.commercialStates) {
    assert(corpus.includes(state.toLowerCase()), `sales MVP corpus: missing state "${state}"`);
  }

  for (const outcome of expected.accessOutcomes) {
    const words = outcome
      .replace(/^allow_/, "")
      .replace(/^deny_/, "")
      .replaceAll("_", " ")
      .split(" ")
      .filter(Boolean);

    for (const word of words) {
      assert(corpus.includes(word.toLowerCase()), `sales MVP corpus: missing gate word "${word}"`);
    }
  }

  const requiredPhrases = [
    "7 dias",
    "30 mensagens",
    "billing-only",
    "historico read-only",
    "mercado pago",
    "not_connected",
    "checkout_url = null",
    "provider_subscription_id = null",
    "sem ia",
    "sem provider",
  ];

  for (const phrase of requiredPhrases) {
    assert(corpus.includes(phrase), `sales MVP corpus: missing phrase "${phrase}"`);
  }
}

if (failures.length > 0) {
  console.error("Sales MVP runtime check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Sales MVP runtime check passed (${assertions} assertions).`);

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
