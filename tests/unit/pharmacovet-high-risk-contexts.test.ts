import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runPharmacovetAgent } from "../../src/modules/agents/pharmacovet/index.js";
import type {
  PharmacovetAgentDecision,
  PharmacovetAgentInput,
  PharmacovetMedicationSafetySignal,
  PharmacovetMedicationSafetySnapshot,
} from "../../src/modules/agents/pharmacovet/index.js";

describe("pharmacovet high-risk context policy", () => {
  test("gestation or lactation context creates safety flag and compliance handoff", () => {
    const rawContentSentinel = "SYNTHETIC_GESTATION_LACTATION_RAW_CONTEXT_DO_NOT_LOG";
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound high-risk gestation",
        intent: "medication_information",
      },
      patient: {
        species: {
          kind: "dog",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "pregnant_or_lactating",
        comorbidities: [],
        currentMedications: [],
      },
      safety: {
        sanitizedClinicalSummary: rawContentSentinel,
      },
      medicationSafety: medicationSafetySnapshot({
        gestationLactationRisks: [
          medicationSafetySignal(
            "gestation_lactation_risk",
            "high",
            "synthetic gestation or lactation safety signal",
          ),
        ],
      }),
    });

    assert.equal(decision.coordinatorPackage.complianceHandoff.required, true);
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "gestation_lactation_requires_review",
    );
    assert.equal(decision.coordinatorPackage.recommendedRoute, "veterinarian_review");
    assertProviderFreeAndNoUserText(decision);
    assertNoDoseOrPrescriptionText(decision);
    assertSafeLogExcludesRawContent(decision, rawContentSentinel);
  });

  test("comorbidity context creates safety flag without exposing raw condition text", () => {
    const rawComorbiditySentinel = "SYNTHETIC_COMORBIDITY_RAW_CONTEXT_DO_NOT_LOG";
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        activeIngredient: "synthetic compound high-risk comorbidity",
        intent: "contraindication_check",
      },
      patient: {
        species: {
          kind: "cat",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_applicable",
        comorbidities: [rawComorbiditySentinel],
        currentMedications: [],
      },
      medicationSafety: medicationSafetySnapshot({
        comorbidityRisks: [
          medicationSafetySignal(
            "comorbidity_risk",
            "high",
            "synthetic comorbidity safety signal",
          ),
        ],
      }),
    });

    assert.equal(decision.coordinatorPackage.complianceHandoff.required, true);
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "comorbidity_requires_review",
    );
    assert.equal(decision.coordinatorPackage.recommendedRoute, "veterinarian_review");
    assertProviderFreeAndNoUserText(decision);
    assertNoDoseOrPrescriptionText(decision);
    assertSafeLogExcludesRawContent(decision, rawComorbiditySentinel);
  });

  test("critical toxicity in medication safety requires immediate intoxication referral", () => {
    const toxicitySignal = medicationSafetySignal(
      "toxicity",
      "critical",
      "synthetic critical toxicity signal",
    );
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound high-risk toxicity",
        intent: "toxicity_check",
      },
      patient: {
        species: {
          kind: "dog",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_pregnant_or_lactating",
        comorbidities: [],
      },
      medicationSafety: medicationSafetySnapshot({
        toxicity: [toxicitySignal],
      }),
    });

    assert.equal(decision.outcome, "immediate_referral_required");
    assert.equal(decision.requiresImmediateReferral, true);
    assert.equal(decision.coordinatorPackage.recommendedRoute, "immediate_referral");
    assert.equal(decision.coordinatorPackage.triageHandoff.required, true);
    assert.equal(decision.coordinatorPackage.triageHandoff.shouldDelayForMedicationDetails, false);
    assertIncludes(decision.riskFlagCodes, "intoxication");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "intoxication_or_severe_signs",
    );
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "toxicity_signal_requires_review",
    );
    assertProviderFreeAndNoUserText(decision);
    assertNoDoseOrPrescriptionText(decision);
  });

  test("overdose and adverse reaction contexts do not delay emergency referral", () => {
    const highRiskInputs: readonly PharmacovetAgentInput[] = [
      {
        userProfile: "attendant",
        query: {
          intent: "toxicity_check",
          asksIfCanGiveMedication: true,
        },
        safety: {
          suspectedOverdose: true,
          sanitizedClinicalSummary: "SYNTHETIC_OVERDOSE_RAW_CONTEXT_DO_NOT_LOG",
        },
      },
      {
        userProfile: "student",
        query: {
          intent: "toxicity_check",
          asksForDose: true,
        },
        safety: {
          suspectedAdverseReaction: true,
          sanitizedClinicalSummary: "SYNTHETIC_ADVERSE_REACTION_RAW_CONTEXT_DO_NOT_LOG",
        },
      },
    ];

    for (const input of highRiskInputs) {
      const decision = runPharmacovetAgent(input);

      assert.equal(decision.outcome, "immediate_referral_required");
      assert.equal(decision.responseMode, "immediate_referral_only");
      assert.equal(decision.coordinatorPackage.recommendedRoute, "immediate_referral");
      assert.equal(decision.coordinatorPackage.triageHandoff.required, true);
      assert.equal(decision.coordinatorPackage.triageHandoff.shouldDelayForMedicationDetails, false);
      assert.ok(
        decision.contextRequirements.every(
          (requirement) =>
            requirement.requiredBefore === "immediate_referral" &&
            requirement.shouldDelayEmergencyReferral === false,
        ),
      );
      assert.ok(
        decision.requiredActions.includes(
          "Do not delay referral for medication details, dose calculation, or remote conduct.",
        ),
      );
      assertIncludes(decision.riskFlagCodes, "intoxication");
      assertProviderFreeAndNoUserText(decision);
      assertNoDoseOrPrescriptionText(decision);
      assertSafeLogExcludesRawContent(decision, input.safety?.sanitizedClinicalSummary ?? "");
    }
  });

  test("reported species sensitivity is flagged even without medication knowledge base", () => {
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound species sensitivity",
        intent: "species_sensitivity_check",
      },
      patient: {
        species: {
          kind: "rabbit",
          label: "synthetic sensitive species fixture",
          sensitiveSpeciesReported: true,
        },
        gestationOrLactation: "not_applicable",
        comorbidities: [],
      },
    });

    assert.equal(decision.coordinatorPackage.complianceHandoff.required, true);
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "species_sensitivity_requires_review",
    );
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "medication_knowledge_unavailable",
    );
    assert.equal(
      decision.coordinatorPackage.sourcePlan.medicationKnowledgeStatus,
      "not_available_in_skeleton",
    );
    assert.equal(decision.coordinatorPackage.sourcePlan.builtInMedicationBaseUsed, false);
    assertProviderFreeAndNoUserText(decision);
    assertNoDoseOrPrescriptionText(decision);
  });
});

function medicationSafetySnapshot(
  overrides: Partial<PharmacovetMedicationSafetySnapshot> = {},
): PharmacovetMedicationSafetySnapshot {
  return {
    status: "provided_by_coordinator",
    rawMedicationBaseUsed: false,
    ...overrides,
  };
}

function medicationSafetySignal(
  kind: PharmacovetMedicationSafetySignal["kind"],
  severity: PharmacovetMedicationSafetySignal["severity"],
  label: string,
): PharmacovetMedicationSafetySignal {
  return {
    kind,
    severity,
    source: "coordinator_context",
    label,
    requiresVeterinarianValidation: true,
  };
}

function assertProviderFreeAndNoUserText(decision: PharmacovetAgentDecision): void {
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

function assertNoDoseOrPrescriptionText(decision: PharmacovetAgentDecision): void {
  assert.equal(decision.dosePrescriptionGuardrail.autonomousPrescriptionBlocked, true);
  assert.equal(decision.dosePrescriptionGuardrail.doseValuesAllowed, false);
  assert.equal(decision.dosePrescriptionGuardrail.prescriptionTextAllowed, false);
}

function assertSafeLogExcludesRawContent(
  decision: PharmacovetAgentDecision,
  rawContentSentinel: string,
): void {
  const serializedSafeLog = JSON.stringify(decision.safeLog);
  const serializedMetadata = JSON.stringify(decision.safeLog.metadataRedacted);

  assert.equal(decision.safeLog.rawContentIncluded, false);
  assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
  assert.equal(decision.safeLog.metadataRedacted.agent, "pharmacovet");
  assert.equal(serializedSafeLog.includes(rawContentSentinel), false);
  assert.equal(serializedMetadata.includes(rawContentSentinel), false);
  assert.equal("sanitizedClinicalSummary" in decision.safeLog, false);
  assert.equal("comorbidities" in decision.safeLog, false);
}

function assertIncludes<T extends string>(values: readonly T[], expected: T): void {
  assert.ok(
    values.includes(expected),
    `Expected ${expected}; got ${values.length > 0 ? values.join(", ") : "none"}`,
  );
}
