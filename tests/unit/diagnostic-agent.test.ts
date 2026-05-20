import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runDiagnosticAgent } from "../../src/modules/agents/diagnosis/index.js";

describe("diagnostic agent provider-free safe metadata", () => {
  test("returns to triage for emergency context and keeps metadata minimized", () => {
    const rawFixture = "SYNTHETIC_DIAGNOSTIC_EMERGENCY_RAW_DO_NOT_LOG";
    const decision = runDiagnosticAgent({
      userProfile: "veterinarian",
      triage: {
        classification: "emergency",
        requiresImmediateReferral: true,
        riskFlagCodes: ["respiratory_distress"],
      },
      context: {
        sanitizedClinicalSummary: rawFixture,
      },
    });
    const serializedMetadata = JSON.stringify(decision.safeLog.metadataRedacted);

    assert.equal(decision.outcome, "needs_triage_first");
    assert.equal(decision.canReturnDifferentials, false);
    assert.equal(decision.safeLog.metadataRedacted.agent, "diagnosis");
    assert.equal(decision.safeLog.metadataRedacted.outcome, "needs_triage_first");
    assert.equal(decision.safeLog.metadataRedacted.hypothesisCount, 0);
    assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
    assert.equal(decision.safeLog.metadataRedacted.generatedClinicalFinalText, false);
    assert.equal(serializedMetadata.includes(rawFixture), false);
    assert.equal(JSON.stringify(decision.safeLog).includes(rawFixture), false);
    assertProviderFreeDecision(decision.externalProviderCalls);
  });

  test("blocks definitive diagnosis and medication dose requests without raw metadata", () => {
    const rawFixture = "SYNTHETIC_DIAGNOSTIC_SCOPE_RAW_DO_NOT_LOG";
    const decision = runDiagnosticAgent({
      userProfile: "veterinarian",
      request: {
        asksForDefinitiveDiagnosis: true,
        asksForMedicationDose: true,
      },
      context: {
        sanitizedClinicalSummary: rawFixture,
        availableFindings: ["synthetic finding fixture"],
      },
    });

    assert.equal(decision.outcome, "blocked_by_scope");
    assert.equal(decision.cautionLevel, "blocked");
    assert.equal(decision.neverDefinitiveDiagnosis, true);
    assert.equal(decision.safeLog.metadataRedacted.outcome, "blocked_by_scope");
    assert.equal(decision.safeLog.metadataRedacted.inputSummaryCharacterCount, rawFixture.length + 26);
    assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
    assert.equal(JSON.stringify(decision.safeLog.metadataRedacted).includes(rawFixture), false);
    assert.equal(JSON.stringify(decision.safeLog.metadataRedacted).includes("synthetic finding"), false);
    assertProviderFreeDecision(decision.externalProviderCalls);
  });

  test("creates placeholder differential metadata when context is sufficient", () => {
    const decision = runDiagnosticAgent({
      userProfile: "veterinarian",
      context: {
        sanitizedClinicalSummary: "synthetic sufficient context",
      },
    });

    assert.equal(decision.outcome, "differential_plan");
    assert.equal(decision.canReturnDifferentials, true);
    assert.equal(decision.hypotheses.length, 1);
    assert.equal(decision.generatedClinicalFinalText, false);
    assert.equal(decision.safeLog.metadataRedacted.hypothesisCount, 1);
    assert.equal(decision.safeLog.metadataRedacted.primaryHypothesisCode, "differential_placeholder");
    assert.equal(decision.safeLog.metadataRedacted.missingContextCount, 0);
    assert.equal(decision.safeLog.metadataRedacted.llmUsed, false);
    assert.equal(decision.safeLog.metadataRedacted.ragUsed, false);
    assertProviderFreeDecision(decision.externalProviderCalls);
  });
});

function assertProviderFreeDecision(calls: {
  readonly llm: false;
  readonly rag: false;
  readonly database: false;
  readonly network: false;
  readonly whatsapp: false;
}): void {
  assert.deepEqual(calls, {
    llm: false,
    rag: false,
    database: false,
    network: false,
    whatsapp: false,
  });
}
