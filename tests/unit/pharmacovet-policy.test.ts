import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  evaluatePharmacovetMedicationSafety,
  runPharmacovetAgent,
} from "../../src/modules/agents/pharmacovet/index.js";
import type {
  PharmacovetAgentDecision,
  PharmacovetMedicationSafetySignal,
  PharmacovetMedicationSafetySnapshot,
} from "../../src/modules/agents/pharmacovet/index.js";

describe("pharmacovet medication safety policy", () => {
  test("attendant dose request is blocked and downgraded to triage referral", () => {
    const decision = runPharmacovetAgent({
      userProfile: "attendant",
      query: {
        medicationName: "synthetic compound alpha",
        intent: "dose_or_prescription_request",
        asksForDose: true,
      },
      patient: {
        species: {
          kind: "dog",
          label: "synthetic species fixture",
        },
      },
    });

    assert.equal(decision.outcome, "blocked_prescription_or_dose");
    assert.equal(decision.responseMode, "attendant_triage_referral");
    assert.equal(decision.coordinatorPackage.responseMode, "attendant_triage_referral");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "collect_context");
    assert.equal(decision.coordinatorPackage.complianceHandoff.required, true);
    assert.equal(decision.dosePrescriptionGuardrail.requestedDose, true);
    assert.equal(decision.dosePrescriptionGuardrail.autonomousPrescriptionBlocked, true);
    assert.equal(decision.dosePrescriptionGuardrail.doseValuesAllowed, false);
    assert.equal(decision.dosePrescriptionGuardrail.prescriptionTextAllowed, false);
    assert.equal(
      decision.dosePrescriptionGuardrail.allowedHandling,
      "attendant_triage_referral_only",
    );
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "medication_dosing");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "prescription_support");
    assertIncludes(decision.coordinatorPackage.complianceHandoff.safetyFlags, "dose_request_no_autonomous_output");
    assertIncludes(decision.coordinatorPackage.complianceHandoff.safetyFlags, "attendant_advanced_details_blocked");
    assertIncludes(decision.coordinatorPackage.complianceHandoff.disclaimerCodes, "attendant_triage_only");
    assertProviderFreeDecision(decision);
  });

  test("student prescription request is blocked with educational mode and student flag", () => {
    const decision = runPharmacovetAgent({
      userProfile: "student",
      query: {
        medicationName: "synthetic compound beta",
        intent: "dose_or_prescription_request",
        asksForPrescription: true,
      },
      patient: {
        species: {
          kind: "cat",
          label: "synthetic species fixture",
        },
      },
    });

    assert.equal(decision.outcome, "blocked_prescription_or_dose");
    assert.equal(decision.responseMode, "student_educational");
    assert.equal(decision.dosePrescriptionGuardrail.requestedPrescription, true);
    assert.equal(
      decision.dosePrescriptionGuardrail.allowedHandling,
      "student_educational_context_only",
    );
    assert.equal(decision.dosePrescriptionGuardrail.doseValuesAllowed, false);
    assert.equal(decision.dosePrescriptionGuardrail.prescriptionTextAllowed, false);
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "medication_dosing");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "prescription_support");
    assertIncludes(decision.coordinatorPackage.complianceHandoff.safetyFlags, "prescription_request_blocked");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "student_prescriptive_content_blocked",
    );
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.disclaimerCodes,
      "student_educational_mode",
    );
    assertProviderFreeDecision(decision);
  });

  test("veterinarian technical support is ready with minimum context while prescription output stays blocked", () => {
    const decision = evaluatePharmacovetMedicationSafety({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound gamma",
        intent: "medication_information",
      },
      patient: {
        species: {
          kind: "dog",
          label: "synthetic species fixture",
        },
        gestationOrLactation: "not_pregnant_or_lactating",
        comorbidities: [],
        currentMedications: [],
      },
      medicationSafety: medicationSafetySnapshot(),
    });

    assert.equal(decision.outcome, "coordinator_package_ready");
    assert.equal(decision.responseMode, "veterinarian_technical_support");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "veterinarian_review");
    assert.deepEqual(decision.contextRequirements, []);
    assert.equal(
      decision.dosePrescriptionGuardrail.allowedHandling,
      "veterinarian_technical_cautions_only",
    );
    assert.equal(decision.dosePrescriptionGuardrail.autonomousPrescriptionBlocked, true);
    assert.equal(decision.dosePrescriptionGuardrail.doseValuesAllowed, false);
    assert.equal(decision.dosePrescriptionGuardrail.prescriptionTextAllowed, false);
    assert.equal(decision.coordinatorPackage.finalUserTextAvailable, false);
    assert.equal(decision.coordinatorPackage.sourcePlan.llmUsed, false);
    assert.equal(decision.coordinatorPackage.sourcePlan.ragUsed, false);
    assert.equal(decision.coordinatorPackage.sourcePlan.builtInMedicationBaseUsed, false);
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "autonomous_prescription");
    assertIncludes(decision.coordinatorPackage.blockedCapabilities, "definitive_diagnosis");
  });

  test("species sensitivity, interactions and contraindications create safety flags and compliance handoff", () => {
    const interaction = medicationSafetySignal("interaction", "high", "synthetic interaction signal");
    const contraindication = medicationSafetySignal(
      "contraindication",
      "attention",
      "synthetic contraindication signal",
    );
    const speciesSensitivity = medicationSafetySignal(
      "species_sensitivity",
      "critical",
      "synthetic species sensitivity signal",
    );

    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        medicationName: "synthetic compound delta",
        intent: "interaction_check",
      },
      patient: {
        species: {
          kind: "cat",
          label: "synthetic sensitive species fixture",
          sensitiveSpeciesReported: true,
        },
        gestationOrLactation: "not_applicable",
        comorbidities: [],
        currentMedications: ["synthetic concomitant compound"],
      },
      medicationSafety: medicationSafetySnapshot({
        interactions: [interaction],
        contraindications: [contraindication],
        sensitiveSpecies: [speciesSensitivity],
      }),
    });

    assert.equal(decision.outcome, "coordinator_package_ready");
    assert.equal(decision.coordinatorPackage.complianceHandoff.required, true);
    assert.equal(decision.coordinatorPackage.medicationSafetySignals.length, 3);
    assert.ok(
      decision.coordinatorPackage.medicationSafetySignals.every(
        (signal) => signal.requiresVeterinarianValidation === true,
      ),
    );
    assertIncludes(decision.coordinatorPackage.complianceHandoff.safetyFlags, "interaction_signal_requires_review");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "contraindication_signal_requires_review",
    );
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.safetyFlags,
      "species_sensitivity_requires_review",
    );
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.requestedCapabilities,
      "medication_contraindication_check",
    );
    assertProviderFreeDecision(decision);
  });

  test("suspected intoxication and human medication exposure require immediate referral without delaying for details", () => {
    const decision = runPharmacovetAgent({
      userProfile: "veterinarian",
      query: {
        intent: "toxicity_check",
      },
      safety: {
        suspectedIntoxication: true,
        humanMedicationExposure: true,
      },
    });

    assert.equal(decision.outcome, "immediate_referral_required");
    assert.equal(decision.requiresImmediateReferral, true);
    assert.equal(decision.responseMode, "immediate_referral_only");
    assert.equal(decision.coordinatorPackage.recommendedRoute, "immediate_referral");
    assertIncludes(decision.riskFlagCodes, "intoxication");
    assertIncludes(decision.coordinatorPackage.complianceHandoff.safetyFlags, "intoxication_or_severe_signs");
    assertIncludes(
      decision.coordinatorPackage.complianceHandoff.disclaimerCodes,
      "immediate_in_person_referral",
    );
    assert.equal(decision.coordinatorPackage.triageHandoff.required, true);
    assert.equal(decision.coordinatorPackage.triageHandoff.shouldDelayForMedicationDetails, false);
    assert.ok(
      decision.contextRequirements.every(
        (requirement) => requirement.shouldDelayEmergencyReferral === false,
      ),
    );
    assert.ok(
      decision.contextRequirements.every(
        (requirement) => requirement.requiredBefore === "immediate_referral",
      ),
    );
    assert.ok(
      decision.requiredActions.includes(
        "Do not delay referral for medication details, dose calculation, or remote conduct.",
      ),
    );
    assertProviderFreeDecision(decision);
  });

  test("safe log excludes raw clinical content and agent remains provider-free", () => {
    const rawContentSentinel = "SYNTHETIC_RAW_MEDICATION_CONTENT_SENTINEL_DO_NOT_LOG";
    const decision = runPharmacovetAgent({
      userProfile: "attendant",
      query: {
        activeIngredient: "synthetic compound epsilon",
        intent: "medication_information",
        asksIfCanGiveMedication: true,
      },
      safety: {
        sanitizedClinicalSummary: rawContentSentinel,
      },
      patient: {
        species: {
          kind: "rabbit",
          label: "synthetic species fixture",
        },
      },
    });

    const serializedSafeLog = JSON.stringify(decision.safeLog);
    const serializedMetadata = JSON.stringify(decision.safeLog.metadataRedacted);

    assert.equal(decision.safeLog.rawContentIncluded, false);
    assert.equal(decision.safeLog.metadataRedacted.agent, "pharmacovet");
    assert.equal(decision.safeLog.metadataRedacted.outcome, "profile_limited");
    assert.equal(decision.safeLog.metadataRedacted.responseMode, "attendant_triage_referral");
    assert.equal(decision.safeLog.metadataRedacted.medicationNamePresent, true);
    assert.equal(decision.safeLog.metadataRedacted.speciesPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.rawContentIncluded, false);
    assert.equal(decision.safeLog.metadataRedacted.finalUserTextAvailable, false);
    assert.equal(decision.safeLog.metadataRedacted.medicationDatabaseUsed, false);
    assert.equal(serializedSafeLog.includes(rawContentSentinel), false);
    assert.equal(serializedMetadata.includes(rawContentSentinel), false);
    assert.equal("sanitizedClinicalSummary" in decision.safeLog, false);
    assert.deepEqual(decision.externalProviderCalls, {
      llm: false,
      rag: false,
      medicationDatabase: false,
      database: false,
      network: false,
      whatsapp: false,
    });
    assertProviderFreeDecision(decision);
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
  assert.equal(decision.coordinatorPackage.sourcePlan.medicationKnowledgeStatus === "future_provider_placeholder", false);
}

function assertIncludes<T extends string>(values: readonly T[], expected: T): void {
  assert.ok(
    values.includes(expected),
    `Expected ${expected}; got ${values.length > 0 ? values.join(", ") : "none"}`,
  );
}
