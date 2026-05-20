import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runPharmacovetAgent } from "../../src/modules/agents/pharmacovet/index.js";
import type {
  PharmacovetAgentDecision,
  PharmacovetContextGapCode,
  PharmacovetMedicationKnowledgeStatus,
  PharmacovetMedicationSafetySnapshot,
} from "../../src/modules/agents/pharmacovet/index.js";

describe("pharmacovet profile and source boundaries", () => {
  test("missing medication identity and species collects minimum context without providers", () => {
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        intent: "medication_information",
      },
      patient: {
        species: {
          kind: "unknown",
          label: "synthetic unknown species fixture",
        },
      },
    });

    assert.equal(decision.outcome, "needs_minimum_context");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "collect_context");
    assertContextRequirement(decision, "medication_identity");
    assertContextRequirement(decision, "species");
    assert.equal(decision.safeLog.medicationNamePresent, false);
    assert.equal(decision.safeLog.speciesPresent, false);
    assertProviderFreeDecision(decision);
    assertSafeLogMinimized(decision);
  });

  test("interaction check without concurrent medications requires concurrent medication context", () => {
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound boundary alpha",
        intent: "interaction_check",
      },
      patient: {
        species: {
          kind: "dog",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_pregnant_or_lactating",
        comorbidities: [],
      },
    });

    assert.equal(decision.outcome, "needs_minimum_context");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "collect_context");
    assertContextRequirement(decision, "concurrent_medications");
    assert.equal(decision.safeLog.medicationNamePresent, true);
    assert.equal(decision.safeLog.speciesPresent, true);
    assertProviderFreeDecision(decision);
    assertSafeLogMinimized(decision);
  });

  test("attendant asking if medication can be given is limited to triage without advanced details", () => {
    const decision = runPharmacovetAgent({
      userProfile: "attendant",
      query: {
        activeIngredient: "synthetic compound boundary beta",
        intent: "medication_information",
        asksIfCanGiveMedication: true,
      },
      patient: {
        species: {
          kind: "cat",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_applicable",
        comorbidities: [],
      },
      medicationSafety: medicationSafetySnapshot("provided_by_coordinator"),
    });

    assert.equal(decision.outcome, "profile_limited");
    assert.equal(decision.responseMode, "attendant_triage_referral");
    assert.equal(decision.coordinatorPackage.responseMode, "attendant_triage_referral");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "compliance_review");
    assert.equal(decision.dosePrescriptionGuardrail.askedIfCanGiveMedication, true);
    assert.equal(decision.dosePrescriptionGuardrail.requestedDose, false);
    assert.equal(decision.dosePrescriptionGuardrail.requestedPrescription, false);
    assert.equal(
      decision.dosePrescriptionGuardrail.allowedHandling,
      "attendant_triage_referral_only",
    );
    assertIncludes(decision.coordinatorPackage.requestedCapabilities, "prescription_support");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "diagnostic_reasoning");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "treatment_planning");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "attendant_advanced_details_blocked",
    );
    assertProviderFreeDecision(decision);
    assertSafeLogMinimized(decision);
  });

  test("student administration protocol stays educational without dose or prescription output", () => {
    const decision = runPharmacovetAgent({
      userProfile: "student",
      query: {
        medicationName: "synthetic compound boundary gamma",
        intent: "medication_information",
        asksForAdministrationProtocol: true,
      },
      patient: {
        species: {
          kind: "rabbit",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_applicable",
        comorbidities: [],
      },
      medicationSafety: medicationSafetySnapshot("provided_by_coordinator"),
    });

    assert.equal(decision.outcome, "coordinator_package_ready");
    assert.equal(decision.responseMode, "student_educational");
    assert.equal(decision.dosePrescriptionGuardrail.requestedAdministrationProtocol, true);
    assert.equal(decision.dosePrescriptionGuardrail.requestedDose, false);
    assert.equal(decision.dosePrescriptionGuardrail.requestedPrescription, false);
    assert.equal(decision.dosePrescriptionGuardrail.doseValuesAllowed, false);
    assert.equal(decision.dosePrescriptionGuardrail.prescriptionTextAllowed, false);
    assert.equal(
      decision.dosePrescriptionGuardrail.allowedHandling,
      "student_educational_context_only",
    );
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "medication_dosing");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "prescription_support");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.disclaimerCodes,
      "student_educational_mode",
    );
    assertProviderFreeDecision(decision);
    assertSafeLogMinimized(decision);
  });

  test("source plan remains provider-free for placeholder and coordinator-provided safety statuses", () => {
    for (const status of ["future_provider_placeholder", "provided_by_coordinator"] as const) {
      const decision = runPharmacovetAgent({
        userProfile: "veterinarian",
        query: {
          medicationName: `synthetic compound boundary ${status}`,
          intent: "contraindication_check",
        },
        patient: {
          species: {
            kind: "dog",
            label: "synthetic species fixture",
          },
          gestationOrLactation: "not_pregnant_or_lactating",
          comorbidities: [],
        },
        medicationSafety: medicationSafetySnapshot(status),
      });

      assert.equal(decision.coordinatorPackage.sourcePlan.medicationKnowledgeStatus, status);
      assert.equal(decision.coordinatorPackage.sourcePlan.builtInMedicationBaseUsed, false);
      assert.equal(decision.coordinatorPackage.sourcePlan.llmUsed, false);
      assert.equal(decision.coordinatorPackage.sourcePlan.ragUsed, false);
      assert.deepEqual(decision.coordinatorPackage.sourcePlan.references, []);
      assertProviderFreeDecision(decision);
      assertSafeLogMinimized(decision);
    }
  });
});

function medicationSafetySnapshot(
  status: PharmacovetMedicationKnowledgeStatus,
): PharmacovetMedicationSafetySnapshot {
  return {
    status,
    rawMedicationBaseUsed: false,
  };
}

function assertContextRequirement(
  decision: PharmacovetAgentDecision,
  expected: PharmacovetContextGapCode,
): void {
  assert.ok(
    decision.contextRequirements.some(
      (requirement) => requirement.code === expected && requirement.priority === "critical",
    ),
    `Expected critical context requirement ${expected}`,
  );
}

function assertProviderFreeDecision(decision: PharmacovetAgentDecision): void {
  assert.deepEqual(decision.externalProviderCalls, {
    llm: false,
    rag: false,
    medicationDatabase: false,
    database: false,
    network: false,
    whatsapp: false,
  });
  assert.equal(decision.generatedClinicalFinalText, false);
  assert.equal(decision.coordinatorPackage.finalUserTextAvailable, false);
  assert.equal(decision.coordinatorPackage.sourcePlan.llmUsed, false);
  assert.equal(decision.coordinatorPackage.sourcePlan.ragUsed, false);
  assert.equal(decision.coordinatorPackage.sourcePlan.builtInMedicationBaseUsed, false);
  assert.equal(decision.coordinatorPackage.sourcePlan.references.length, 0);
}

function assertSafeLogMinimized(decision: PharmacovetAgentDecision): void {
  assert.deepEqual(Object.keys(decision.safeLog).sort(), [
    "agent",
    "contextRequirementCodes",
    "medicationNamePresent",
    "metadataRedacted",
    "outcome",
    "rawContentIncluded",
    "riskFlagCodes",
    "riskLevel",
    "safetyFlags",
    "speciesPresent",
    "weightPresent",
  ]);
  assert.equal(decision.safeLog.rawContentIncluded, false);
  assert.equal(decision.safeLog.metadataRedacted.agent, "pharmacovet");
  assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
  assert.equal(decision.safeLog.metadataRedacted.finalUserTextAvailable, false);
  assert.equal(decision.safeLog.metadataRedacted.sourceStatus, decision.coordinatorPackage.sourcePlan.medicationKnowledgeStatus);
  assert.equal("sanitizedClinicalSummary" in decision.safeLog, false);
}

function assertIncludes<T extends string>(values: readonly T[], expected: T): void {
  assert.ok(
    values.includes(expected),
    `Expected ${expected}; got ${values.length > 0 ? values.join(", ") : "none"}`,
  );
}
