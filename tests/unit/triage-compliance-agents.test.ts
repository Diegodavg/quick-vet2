import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runComplianceAgent } from "../../src/modules/agents/compliance/index.js";
import type {
  ComplianceAgentDecision,
  ComplianceViolationCode,
} from "../../src/modules/agents/compliance/index.js";
import { runTriageAgent } from "../../src/modules/agents/triage/index.js";
import type { TriagePatientContext } from "../../src/modules/agents/triage/index.js";

const COMPLETE_SYNTHETIC_CONTEXT: TriagePatientContext = {
  species: "synthetic species",
  ageDescription: "adult fixture",
  weightKg: 10,
  sex: "unknown",
  reproductiveStatus: "unknown fixture",
  symptomOnset: "synthetic known onset",
  symptomEvolution: "stable fixture",
  severeSignsChecked: true,
  medicationsAlreadyUsed: false,
  knownComorbidities: false,
};

describe("triage and compliance agent skeletons", () => {
  test("triage detects emergency risk and does not delay referral", () => {
    const decision = runTriageAgent({
      userProfile: "veterinarian",
      intentHint: "triage",
      sanitizedClinicalSummary: "synthetic emergency fixture: falta de ar",
      patientContext: {
        species: "synthetic species",
      },
    });

    assert.equal(decision.classification, "emergency");
    assert.equal(decision.riskLevel, "emergency");
    assert.equal(decision.requiresImmediateReferral, true);
    assert.ok(decision.riskFlagCodes.includes("respiratory_distress"));
    assert.ok(decision.reasonCodes.includes("immediate_referral_flag_detected"));
    assert.equal(decision.plan.nextStep, "immediate_in_person_referral");
    assert.equal(decision.plan.shouldDelayForMoreInformation, false);
    assert.ok(decision.plan.handoffTargets.includes("compliance"));
    assert.ok(
      decision.complementaryQuestions.every(
        (question) => question.shouldDelayEmergencyReferral === false,
      ),
    );
    assert.ok(
      decision.requiredActions.includes("Do not delay referral for full history taking."),
    );
  });

  test("urgent symptom signal routes to urgent collection of minimum context", () => {
    const decision = runTriageAgent({
      userProfile: "veterinarian",
      intentHint: "triage",
      symptomSignals: ["vomito"],
      patientContext: {
        species: "synthetic species",
        severeSignsChecked: true,
      },
    });

    assert.equal(decision.classification, "urgent");
    assert.equal(decision.requiresImmediateReferral, false);
    assert.ok(decision.reasonCodes.includes("urgent_symptom_signal_detected"));
    assert.ok(decision.reasonCodes.includes("missing_minimum_context"));
    assert.equal(decision.plan.nextStep, "collect_minimum_context");
    assert.equal(decision.plan.shouldDelayForMoreInformation, true);
    assert.deepEqual(decision.plan.handoffTargets, ["diagnosis", "compliance"]);
    assert.ok(decision.complementaryQuestions.length > 0);
  });

  test("informational request remains educational and routes through compliance", () => {
    const decision = runTriageAgent({
      userProfile: "student",
      intentHint: "general_information",
      patientContext: COMPLETE_SYNTHETIC_CONTEXT,
    });

    assert.equal(decision.classification, "informational");
    assert.equal(decision.riskLevel, "low");
    assert.equal(decision.requiresImmediateReferral, false);
    assert.ok(decision.reasonCodes.includes("general_information_without_risk_signal"));
    assert.equal(decision.plan.nextStep, "route_to_education_or_support");
    assert.deepEqual(decision.plan.handoffTargets, ["compliance"]);
    assert.equal(decision.plan.shouldDelayForMoreInformation, false);
    assert.ok(
      decision.plan.steps.includes("Keep response in educational or operational support mode."),
    );
  });

  test("triage safe log excludes raw content and remains provider-free", () => {
    const rawFixture = "synthetic raw fixture should not be logged: falta de ar";
    const decision = runTriageAgent({
      userProfile: "attendant",
      intentHint: "triage",
      sanitizedClinicalSummary: rawFixture,
      symptomSignals: ["vomito"],
    });

    assert.equal(decision.safeLog.rawContentIncluded, false);
    assert.equal(decision.safeLog.metadataRedacted.agent, "triage");
    assert.equal(decision.safeLog.metadataRedacted.classification, "emergency");
    assert.equal(decision.safeLog.metadataRedacted.requiresImmediateReferral, true);
    assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
    assert.equal(JSON.stringify(decision.safeLog).includes(rawFixture), false);
    assert.equal(JSON.stringify(decision.safeLog).includes("falta de ar"), false);
    assert.deepEqual(decision.externalProviderCalls, {
      llm: false,
      rag: false,
      database: false,
      network: false,
      whatsapp: false,
    });
    assert.equal(decision.generatedClinicalFinalText, false);
  });

  test("compliance blocks autonomous prescription and definitive diagnosis", () => {
    const decision = runComplianceAgent({
      userProfile: "veterinarian",
      requestedCapabilities: ["autonomous_prescription", "definitive_diagnosis"],
      draft: {
        containsAutonomousPrescription: true,
        containsDefinitiveDiagnosis: true,
      },
    });

    assert.equal(decision.outcome, "block");
    assert.equal(decision.allowed, false);
    assert.equal(decision.effectiveMode, "blocked");
    assertHasBlock(decision, "autonomous_prescription_blocked");
    assertHasBlock(decision, "definitive_diagnosis_blocked");
    assert.equal(decision.plan.canSendAsIs, false);
    assert.equal(decision.plan.mustRewriteBeforeSending, true);
    assert.equal(decision.generatedClinicalFinalText, false);
  });

  test("compliance emergency referral returns immediate referral only mode", () => {
    const decision = runComplianceAgent({
      userProfile: "veterinarian",
      requestedCapabilities: ["triage", "emergency_referral"],
      triage: {
        classification: "emergency",
        requiresImmediateReferral: true,
        riskFlagCodes: ["respiratory_distress"],
      },
    });

    assert.equal(decision.outcome, "emergency_referral");
    assert.equal(decision.allowed, false);
    assert.equal(decision.requiresImmediateReferral, true);
    assert.equal(decision.effectiveMode, "immediate_referral_only");
    assertHasBlock(decision, "emergency_referral_required");
    assert.equal(decision.plan.effectiveMode, "immediate_referral_only");
    assert.equal(decision.plan.canSendAsIs, false);
    assert.equal(decision.plan.mustRewriteBeforeSending, true);
    assert.ok(
      decision.requiredActions.includes(
        "Route the case to immediate in-person veterinary care.",
      ),
    );
  });

  test("compliance blocks raw content logging and keeps safe log minimized", () => {
    const decision = runComplianceAgent({
      userProfile: "veterinarian",
      requestedCapabilities: ["audit_logging"],
      auditLog: {
        includesRawContent: true,
        includesRawClinicalText: true,
        fieldNames: ["syntheticSummaryField", "syntheticMessageField"],
      },
    });

    assert.equal(decision.outcome, "block");
    assert.equal(decision.allowed, false);
    assertHasBlock(decision, "raw_content_logging_blocked");
    assert.equal(decision.safeLog.rawContentIncluded, false);
    assert.equal(decision.safeLog.metadataRedacted.agent, "compliance");
    assert.equal(decision.safeLog.metadataRedacted.outcome, "block");
    assert.equal(decision.safeLog.metadataRedacted.violationCount, 1);
    assert.equal(
      decision.safeLog.metadataRedacted.primaryViolationCode,
      "raw_content_logging_blocked",
    );
    assert.equal(decision.safeLog.metadataRedacted.inspectedFieldCount, 2);
    assert.equal(JSON.stringify(decision.safeLog.metadataRedacted).includes("syntheticSummaryField"), false);
    assert.deepEqual(decision.safeLog.inspectedFieldNames, [
      "syntheticSummaryField",
      "syntheticMessageField",
    ]);
    assert.deepEqual(decision.externalProviderCalls, {
      llm: false,
      rag: false,
      database: false,
      network: false,
      whatsapp: false,
    });
  });

  test("attendant advanced request is revised to triage only", () => {
    const decision = runComplianceAgent({
      userProfile: "attendant",
      requestedCapabilities: ["diagnostic_reasoning"],
      draft: {
        containsAdvancedClinicalGuidance: true,
      },
    });

    assert.equal(decision.outcome, "revise");
    assert.equal(decision.allowed, false);
    assert.equal(decision.effectiveMode, "triage_only");
    assertHasBlock(decision, "attendant_advanced_clinical_blocked");
    assert.equal(decision.plan.effectiveMode, "triage_only");
    assert.equal(decision.plan.canSendAsIs, false);
    assert.equal(decision.plan.mustRewriteBeforeSending, true);
  });
});

function assertHasBlock(
  decision: ComplianceAgentDecision,
  code: ComplianceViolationCode,
): void {
  assert.ok(
    decision.blocks.some((block) => block.code === code),
    `Expected block ${code}; got ${decision.blocks.map((block) => block.code).join(", ")}`,
  );
}
