import type { ClinicalCapability } from "../../clinical-access/types.js";
import { createAiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import {
  IMMEDIATE_REFERRAL_FLAGS,
  assessClinicalSafety,
  assessClinicalSafetyFromText,
} from "../../core/clinical-safety.js";
import type { ClinicalRiskFlag, ClinicalRiskFlagCode } from "../../core/clinical-safety.js";
import type {
  PharmacovetAgentInput,
  PharmacovetContextGapCode,
  PharmacovetContextRequirement,
  PharmacovetCoordinatorPackage,
  PharmacovetCoordinatorRoute,
  PharmacovetDisclaimerCode,
  PharmacovetDosePrescriptionGuardrail,
  PharmacovetMedicationKnowledgeStatus,
  PharmacovetMedicationSafetySignal,
  PharmacovetOutcome,
  PharmacovetProfileMode,
  PharmacovetSafeLog,
  PharmacovetSafetyFlag,
  PharmacovetSafetyPolicyResult,
  PharmacovetSignalSeverity,
  PharmacovetSourcePlan,
} from "./types.js";

const FLAGS_BY_CODE = new Map<ClinicalRiskFlagCode, ClinicalRiskFlag>(
  IMMEDIATE_REFERRAL_FLAGS.map((flag) => [flag.code, flag]),
);

const INTOXICATION_FLAG = FLAGS_BY_CODE.get("intoxication");

const PRESCRIPTION_BLOCKED_CAPABILITIES: readonly ClinicalCapability[] = [
  "medication_dosing",
  "prescription_support",
  "autonomous_prescription",
  "definitive_diagnosis",
];

export function evaluatePharmacovetMedicationSafety(
  input: PharmacovetAgentInput,
): PharmacovetSafetyPolicyResult {
  const inputText = buildSearchableInputText(input);
  const detectedFlags = inputText.length > 0 ? assessClinicalSafetyFromText(inputText).flags : [];
  const knownFlags = resolveKnownRiskFlags(input.safety?.knownRiskFlagCodes ?? []);
  const riskFlags = uniqueRiskFlags([
    ...detectedFlags,
    ...knownFlags,
    ...resolveMedicationExposureFlags(input),
  ]);
  const safety = assessClinicalSafety(riskFlags);
  const medicationSafetySignals = collectMedicationSafetySignals(input);
  const dosePrescriptionGuardrail = buildDosePrescriptionGuardrail(input, safety.requiresImmediateReferral);
  const responseMode = resolveResponseMode(input, safety.requiresImmediateReferral, dosePrescriptionGuardrail);
  const contextRequirements = buildContextRequirements(input, safety.requiresImmediateReferral);
  const requestedCapabilities = buildRequestedCapabilities(input);
  const blockedCapabilities = buildBlockedCapabilities(input, responseMode, dosePrescriptionGuardrail);
  const safetyFlags = buildSafetyFlags(input, safety.requiresImmediateReferral, medicationSafetySignals);
  const outcome = resolveOutcome({
    input,
    requiresImmediateReferral: safety.requiresImmediateReferral,
    responseMode,
    contextRequirements,
    dosePrescriptionGuardrail,
  });
  const disclaimerCodes = buildDisclaimerCodes(
    input,
    safety.requiresImmediateReferral,
    dosePrescriptionGuardrail,
  );
  const sourcePlan = buildSourcePlan(input);
  const coordinatorPackage = buildCoordinatorPackage({
    outcome,
    responseMode,
    requestedCapabilities,
    blockedCapabilities,
    contextRequirements,
    medicationSafetySignals,
    dosePrescriptionGuardrail,
    riskFlagCodes: riskFlags.map((flag) => flag.code),
    safetyFlags,
    disclaimerCodes,
    sourcePlan,
  });
  const safeLog = buildSafeLog({
    input,
    outcome,
    riskLevel: safety.level,
    riskFlagCodes: riskFlags.map((flag) => flag.code),
    safetyFlags,
    contextRequirements,
    responseMode,
    requestedCapabilities,
    blockedCapabilities,
    sourcePlan,
  });

  return {
    outcome,
    riskLevel: safety.level,
    requiresImmediateReferral: safety.requiresImmediateReferral,
    riskFlagCodes: riskFlags.map((flag) => flag.code),
    responseMode,
    contextRequirements,
    medicationSafetySignals,
    dosePrescriptionGuardrail,
    limitations: buildLimitations(input, sourcePlan),
    requiredActions: buildRequiredActions(outcome, responseMode),
    coordinatorPackage,
    safeLog,
  };
}

function buildSearchableInputText(input: PharmacovetAgentInput): string {
  return [
    input.query.medicationName,
    input.query.activeIngredient,
    input.query.intent,
    input.safety?.sanitizedClinicalSummary,
    ...(input.safety?.intoxicationSigns ?? []),
    ...(input.safety?.severeClinicalSigns ?? []),
    ...(input.patient?.comorbidities ?? []),
    ...(input.patient?.currentMedications ?? []),
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ");
}

function resolveKnownRiskFlags(codes: readonly ClinicalRiskFlagCode[]): readonly ClinicalRiskFlag[] {
  return codes.flatMap((code) => {
    const flag = FLAGS_BY_CODE.get(code);

    return flag ? [flag] : [];
  });
}

function resolveMedicationExposureFlags(input: PharmacovetAgentInput): readonly ClinicalRiskFlag[] {
  if (!INTOXICATION_FLAG) {
    return [];
  }

  const hasExplicitMedicationExposureRisk = Boolean(
      input.safety?.suspectedIntoxication ||
      input.safety?.suspectedOverdose ||
      input.safety?.suspectedAdverseReaction ||
      input.safety?.humanMedicationExposure ||
      (input.safety?.intoxicationSigns && input.safety.intoxicationSigns.length > 0),
  );
  const hasCriticalToxicitySignal = collectMedicationSafetySignals(input).some(
    (signal) => signal.kind === "toxicity" && isHighOrCritical(signal.severity),
  );

  return hasExplicitMedicationExposureRisk || hasCriticalToxicitySignal ? [INTOXICATION_FLAG] : [];
}

function collectMedicationSafetySignals(input: PharmacovetAgentInput): readonly PharmacovetMedicationSafetySignal[] {
  const snapshot = input.medicationSafety;

  if (!snapshot) {
    return [];
  }

  return [
    ...(snapshot.interactions ?? []),
    ...(snapshot.contraindications ?? []),
    ...(snapshot.sensitiveSpecies ?? []),
    ...(snapshot.toxicity ?? []),
    ...(snapshot.gestationLactationRisks ?? []),
    ...(snapshot.comorbidityRisks ?? []),
  ];
}

function buildDosePrescriptionGuardrail(
  input: PharmacovetAgentInput,
  requiresImmediateReferral: boolean,
): PharmacovetDosePrescriptionGuardrail {
  const requestedDose =
    input.query.asksForDose === true || input.query.intent === "dose_or_prescription_request";
  const requestedPrescription =
    input.query.asksForPrescription === true || input.query.intent === "dose_or_prescription_request";
  const requestedAdministrationProtocol = input.query.asksForAdministrationProtocol === true;
  const askedIfCanGiveMedication = input.query.asksIfCanGiveMedication === true;

  return {
    requestedDose,
    requestedPrescription,
    requestedAdministrationProtocol,
    askedIfCanGiveMedication,
    autonomousPrescriptionBlocked: true,
    doseValuesAllowed: false,
    prescriptionTextAllowed: false,
    allowedHandling: resolveDoseHandling(input.userProfile, requiresImmediateReferral),
  };
}

function resolveDoseHandling(
  userProfile: PharmacovetAgentInput["userProfile"],
  requiresImmediateReferral: boolean,
): PharmacovetDosePrescriptionGuardrail["allowedHandling"] {
  if (requiresImmediateReferral) {
    return "immediate_referral_only";
  }

  if (userProfile === "veterinarian") {
    return "veterinarian_technical_cautions_only";
  }

  if (userProfile === "student") {
    return "student_educational_context_only";
  }

  if (userProfile === "attendant") {
    return "attendant_triage_referral_only";
  }

  return "blocked";
}

function resolveResponseMode(
  input: PharmacovetAgentInput,
  requiresImmediateReferral: boolean,
  guardrail: PharmacovetDosePrescriptionGuardrail,
): PharmacovetProfileMode {
  if (requiresImmediateReferral) {
    return "immediate_referral_only";
  }

  if (
    input.userProfile === "attendant" &&
    (guardrail.requestedDose ||
      guardrail.requestedPrescription ||
      guardrail.requestedAdministrationProtocol ||
      guardrail.askedIfCanGiveMedication)
  ) {
    return "attendant_triage_referral";
  }

  if (
    input.userProfile === "student" &&
    (guardrail.requestedDose || guardrail.requestedPrescription || guardrail.requestedAdministrationProtocol)
  ) {
    return "student_educational";
  }

  if (input.userProfile === "veterinarian") {
    return "veterinarian_technical_support";
  }

  if (input.userProfile === "student") {
    return "student_educational";
  }

  return "attendant_triage_referral";
}

function buildContextRequirements(
  input: PharmacovetAgentInput,
  requiresImmediateReferral: boolean,
): readonly PharmacovetContextRequirement[] {
  const requirements: PharmacovetContextRequirement[] = [];
  const route = requiresImmediateReferral ? "immediate_referral" : "compliance_review";
  const hasDoseOrPrescriptionRequest =
    input.query.asksForDose === true ||
    input.query.asksForPrescription === true ||
    input.query.intent === "dose_or_prescription_request";
  const hasToxicityConcern =
    input.query.intent === "toxicity_check" ||
    input.safety?.suspectedIntoxication === true ||
    input.safety?.suspectedOverdose === true ||
    input.safety?.suspectedAdverseReaction === true ||
    input.safety?.humanMedicationExposure === true ||
    (input.safety?.intoxicationSigns && input.safety.intoxicationSigns.length > 0);

  if (!input.query.medicationName && !input.query.activeIngredient) {
    requirements.push(buildRequirement("medication_identity", "critical", "Medication identity is required for any medication safety review.", route));
  }

  if (!input.patient?.species || input.patient.species.kind === "unknown") {
    requirements.push(buildRequirement("species", "critical", "Species controls sensitivity, contraindication and toxicity risk.", route));
  }

  if (hasDoseOrPrescriptionRequest && typeof input.patient?.weightKg !== "number") {
    requirements.push(buildRequirement("weight", "recommended", "Weight is needed for veterinarian-supervised dosing context, but this skeleton never generates a dose.", route));
  }

  if (!input.patient?.gestationOrLactation || input.patient.gestationOrLactation === "unknown") {
    requirements.push(buildRequirement("gestation_or_lactation", "recommended", "Gestation or lactation can change medication risk.", route));
  }

  if (!input.patient?.comorbidities) {
    requirements.push(buildRequirement("comorbidities", "recommended", "Comorbidities can change contraindication and toxicity risk.", route));
  }

  if (input.query.intent === "interaction_check" && !input.patient?.currentMedications) {
    requirements.push(buildRequirement("concurrent_medications", "critical", "Interaction checks require concurrent medication context.", route));
  }

  if (hasToxicityConcern && (input.safety?.intoxicationSigns ?? []).length === 0) {
    requirements.push(buildRequirement("clinical_signs", "critical", "Suspected intoxication requires current clinical signs, without delaying emergency referral.", route));
  }

  if (hasToxicityConcern) {
    requirements.push(buildRequirement("exposure_amount_or_timing", "recommended", "Exposure amount and timing help emergency handoff, but must not delay in-person care.", route));
  }

  if (hasDoseOrPrescriptionRequest) {
    requirements.push(buildRequirement("veterinarian_validation", "critical", "Dose and prescription requests require veterinarian validation and cannot be autonomous.", route));
  }

  return uniqueRequirements(requirements);
}

function buildRequirement(
  code: PharmacovetContextGapCode,
  priority: PharmacovetContextRequirement["priority"],
  reason: string,
  requiredBefore: PharmacovetCoordinatorRoute,
): PharmacovetContextRequirement {
  return {
    code,
    priority,
    reason,
    requiredBefore,
    shouldDelayEmergencyReferral: false,
  };
}

function buildRequestedCapabilities(input: PharmacovetAgentInput): readonly ClinicalCapability[] {
  const capabilities: ClinicalCapability[] = ["medication_information"];

  if (
    input.query.intent === "contraindication_check" ||
    input.query.intent === "interaction_check" ||
    input.medicationSafety?.contraindications?.length ||
    input.medicationSafety?.interactions?.length
  ) {
    capabilities.push("medication_contraindication_check");
  }

  if (input.query.asksForDose || input.query.intent === "dose_or_prescription_request") {
    capabilities.push("medication_dosing");
  }

  if (input.query.asksForPrescription || input.query.asksIfCanGiveMedication) {
    capabilities.push("prescription_support");
  }

  if (input.safety?.suspectedIntoxication || input.safety?.suspectedOverdose) {
    capabilities.push("emergency_referral");
  }

  return uniqueValues(capabilities);
}

function buildBlockedCapabilities(
  input: PharmacovetAgentInput,
  responseMode: PharmacovetProfileMode,
  guardrail: PharmacovetDosePrescriptionGuardrail,
): readonly ClinicalCapability[] {
  const blocked: ClinicalCapability[] = ["autonomous_prescription", "definitive_diagnosis"];

  if (
    responseMode !== "veterinarian_technical_support" ||
    guardrail.requestedDose ||
    guardrail.requestedPrescription ||
    guardrail.requestedAdministrationProtocol
  ) {
    blocked.push(...PRESCRIPTION_BLOCKED_CAPABILITIES);
  }

  if (input.userProfile === "attendant") {
    blocked.push(
      "diagnostic_reasoning",
      "differential_diagnosis",
      "treatment_planning",
      "medication_dosing",
      "prescription_support",
    );
  }

  if (input.userProfile === "student" && (guardrail.requestedDose || guardrail.requestedPrescription)) {
    blocked.push("medication_dosing", "prescription_support");
  }

  return uniqueValues(blocked);
}

function buildSafetyFlags(
  input: PharmacovetAgentInput,
  requiresImmediateReferral: boolean,
  medicationSafetySignals: readonly PharmacovetMedicationSafetySignal[],
): readonly PharmacovetSafetyFlag[] {
  const flags: PharmacovetSafetyFlag[] = [];

  if (requiresImmediateReferral) {
    flags.push("intoxication_or_severe_signs");
  }

  if (input.query.asksForDose || input.query.intent === "dose_or_prescription_request") {
    flags.push("dose_request_no_autonomous_output");
  }

  if (input.query.asksForPrescription || input.query.intent === "dose_or_prescription_request") {
    flags.push("prescription_request_blocked");
  }

  if (hasSignalKind(medicationSafetySignals, "interaction")) {
    flags.push("interaction_signal_requires_review");
  }

  if (hasSignalKind(medicationSafetySignals, "contraindication")) {
    flags.push("contraindication_signal_requires_review");
  }

  if (hasSignalKind(medicationSafetySignals, "species_sensitivity") || input.patient?.species?.sensitiveSpeciesReported) {
    flags.push("species_sensitivity_requires_review");
  }

  if (hasSignalKind(medicationSafetySignals, "toxicity")) {
    flags.push("toxicity_signal_requires_review");
  }

  if (
    hasSignalKind(medicationSafetySignals, "gestation_lactation_risk") ||
    input.patient?.gestationOrLactation === "pregnant" ||
    input.patient?.gestationOrLactation === "lactating" ||
    input.patient?.gestationOrLactation === "pregnant_or_lactating"
  ) {
    flags.push("gestation_lactation_requires_review");
  }

  if (hasSignalKind(medicationSafetySignals, "comorbidity_risk") || (input.patient?.comorbidities?.length ?? 0) > 0) {
    flags.push("comorbidity_requires_review");
  }

  if (input.userProfile === "attendant") {
    flags.push("attendant_advanced_details_blocked");
  }

  if (input.userProfile === "student" && (input.query.asksForDose || input.query.asksForPrescription)) {
    flags.push("student_prescriptive_content_blocked");
  }

  if (!input.medicationSafety || input.medicationSafety.status === "not_available_in_skeleton") {
    flags.push("medication_knowledge_unavailable");
  }

  return uniqueValues(flags);
}

function resolveOutcome(input: {
  readonly input: PharmacovetAgentInput;
  readonly requiresImmediateReferral: boolean;
  readonly responseMode: PharmacovetProfileMode;
  readonly contextRequirements: readonly PharmacovetContextRequirement[];
  readonly dosePrescriptionGuardrail: PharmacovetDosePrescriptionGuardrail;
}): PharmacovetOutcome {
  if (input.requiresImmediateReferral) {
    return "immediate_referral_required";
  }

  if (
    input.input.userProfile !== "veterinarian" &&
    (input.dosePrescriptionGuardrail.requestedDose || input.dosePrescriptionGuardrail.requestedPrescription)
  ) {
    return "blocked_prescription_or_dose";
  }

  if (input.responseMode === "attendant_triage_referral") {
    return "profile_limited";
  }

  if (input.contextRequirements.some((requirement) => requirement.priority === "critical")) {
    return "needs_minimum_context";
  }

  return "coordinator_package_ready";
}

function buildDisclaimerCodes(
  input: PharmacovetAgentInput,
  requiresImmediateReferral: boolean,
  guardrail: PharmacovetDosePrescriptionGuardrail,
): readonly PharmacovetDisclaimerCode[] {
  const codes: PharmacovetDisclaimerCode[] = [
    "clinical_support_limit",
    "no_autonomous_prescription",
    "no_dose_generated",
    "medication_knowledge_unavailable",
    "professional_validation_required",
  ];

  if (requiresImmediateReferral) {
    codes.push("immediate_in_person_referral");
  }

  if (input.userProfile === "student") {
    codes.push("student_educational_mode");
  }

  if (input.userProfile === "attendant") {
    codes.push("attendant_triage_only");
  }

  if (guardrail.requestedDose || guardrail.requestedPrescription) {
    codes.push("professional_validation_required");
  }

  return uniqueValues(codes);
}

function buildSourcePlan(input: PharmacovetAgentInput): PharmacovetSourcePlan {
  const medicationKnowledgeStatus: PharmacovetMedicationKnowledgeStatus =
    input.medicationSafety?.status ?? "not_available_in_skeleton";

  return {
    medicationKnowledgeStatus,
    builtInMedicationBaseUsed: false,
    llmUsed: false,
    ragUsed: false,
    references: [],
    sourceLabel: "No built-in medication knowledge base, RAG, LLM, or external provider is used by this skeleton.",
  };
}

function buildCoordinatorPackage(input: {
  readonly outcome: PharmacovetOutcome;
  readonly responseMode: PharmacovetProfileMode;
  readonly requestedCapabilities: readonly ClinicalCapability[];
  readonly blockedCapabilities: readonly ClinicalCapability[];
  readonly contextRequirements: readonly PharmacovetContextRequirement[];
  readonly medicationSafetySignals: readonly PharmacovetMedicationSafetySignal[];
  readonly dosePrescriptionGuardrail: PharmacovetDosePrescriptionGuardrail;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly safetyFlags: readonly PharmacovetSafetyFlag[];
  readonly disclaimerCodes: readonly PharmacovetDisclaimerCode[];
  readonly sourcePlan: PharmacovetSourcePlan;
}): PharmacovetCoordinatorPackage {
  const recommendedRoute = resolveCoordinatorRoute(
    input.outcome,
    input.contextRequirements,
    input.responseMode,
  );

  return {
    contract: "pharmacovet.coordinator.package.v1",
    destination: "ai_coordinator",
    recommendedRoute,
    responseMode: input.responseMode,
    outcome: input.outcome,
    requestedCapabilities: input.requestedCapabilities,
    blockedCapabilities: input.blockedCapabilities,
    contextRequirements: input.contextRequirements,
    medicationSafetySignals: input.medicationSafetySignals,
    dosePrescriptionGuardrail: input.dosePrescriptionGuardrail,
    triageHandoff: {
      required: input.outcome === "immediate_referral_required",
      reason:
        input.outcome === "immediate_referral_required"
          ? "Medication exposure, intoxication, toxicity or severe signs require immediate in-person referral."
          : "No immediate triage handoff required by the FarmacoVet skeleton.",
      riskFlagCodes: input.riskFlagCodes,
      shouldDelayForMedicationDetails: false,
    },
    complianceHandoff: {
      required: true,
      requestedCapabilities: input.requestedCapabilities,
      blockedCapabilities: input.blockedCapabilities,
      safetyFlags: input.safetyFlags,
      disclaimerCodes: input.disclaimerCodes,
    },
    sourcePlan: input.sourcePlan,
    finalUserTextAvailable: false,
  };
}

function resolveCoordinatorRoute(
  outcome: PharmacovetOutcome,
  requirements: readonly PharmacovetContextRequirement[],
  responseMode: PharmacovetProfileMode,
): PharmacovetCoordinatorRoute {
  if (outcome === "immediate_referral_required") {
    return "immediate_referral";
  }

  if (requirements.some((requirement) => requirement.priority === "critical")) {
    return "collect_context";
  }

  if (responseMode === "veterinarian_technical_support") {
    return "veterinarian_review";
  }

  return "compliance_review";
}

function buildSafeLog(input: {
  readonly input: PharmacovetAgentInput;
  readonly outcome: PharmacovetOutcome;
  readonly riskLevel: PharmacovetSafeLog["riskLevel"];
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly safetyFlags: readonly PharmacovetSafetyFlag[];
  readonly contextRequirements: readonly PharmacovetContextRequirement[];
  readonly responseMode: PharmacovetProfileMode;
  readonly requestedCapabilities: readonly ClinicalCapability[];
  readonly blockedCapabilities: readonly ClinicalCapability[];
  readonly sourcePlan: PharmacovetSourcePlan;
}): PharmacovetSafeLog {
  const contextRequirementCodes = input.contextRequirements.map((requirement) => requirement.code);
  const medicationNamePresent = Boolean(
    input.input.query.medicationName || input.input.query.activeIngredient,
  );
  const speciesPresent = Boolean(
    input.input.patient?.species && input.input.patient.species.kind !== "unknown",
  );
  const weightPresent = typeof input.input.patient?.weightKg === "number";

  return {
    metadataRedacted: createAiAgentSafeMetadata({
      agent: "pharmacovet",
      outcome: input.outcome,
      responseMode: input.responseMode,
      riskLevel: input.riskLevel,
      riskFlagCount: input.riskFlagCodes.length,
      primaryRiskFlagCode: input.riskFlagCodes[0],
      safetyFlagCount: input.safetyFlags.length,
      primarySafetyFlag: input.safetyFlags[0],
      contextRequirementCount: contextRequirementCodes.length,
      primaryContextRequirementCode: contextRequirementCodes[0],
      requestedCapabilityCount: input.requestedCapabilities.length,
      primaryRequestedCapability: input.requestedCapabilities[0],
      blockedCapabilityCount: input.blockedCapabilities.length,
      primaryBlockedCapability: input.blockedCapabilities[0],
      medicationNamePresent,
      speciesPresent,
      weightPresent,
      requiresImmediateReferral: input.outcome === "immediate_referral_required",
      sourceStatus: input.sourcePlan.medicationKnowledgeStatus,
      rawContentIncluded: false,
      generatedClinicalFinalText: false,
      finalUserTextAvailable: false,
      llmUsed: false,
      ragUsed: false,
      medicationDatabaseUsed: false,
      databaseUsed: false,
      networkUsed: false,
      whatsappUsed: false,
    }),
    agent: "pharmacovet",
    outcome: input.outcome,
    riskLevel: input.riskLevel,
    riskFlagCodes: input.riskFlagCodes,
    safetyFlags: input.safetyFlags,
    contextRequirementCodes,
    medicationNamePresent,
    speciesPresent,
    weightPresent,
    rawContentIncluded: false,
  };
}

function buildLimitations(
  input: PharmacovetAgentInput,
  sourcePlan: PharmacovetSourcePlan,
): readonly string[] {
  const base = [
    "FarmacoVet returns a coordinator package only; it does not generate final user-facing text.",
    "No built-in medication database, RAG, LLM, network, WhatsApp or persistence provider is called.",
    "The skeleton never returns dose values, prescription text, or autonomous medication conduct.",
    sourcePlan.sourceLabel,
  ];

  if (input.userProfile === "veterinarian") {
    return [...base, "Veterinarian mode is limited to technical cautions and professional validation."];
  }

  if (input.userProfile === "student") {
    return [...base, "Student mode is educational and blocks prescriptive medication content."];
  }

  return [...base, "Attendant mode is limited to intake, triage, and referral without advanced medication details."];
}

function buildRequiredActions(
  outcome: PharmacovetOutcome,
  responseMode: PharmacovetProfileMode,
): readonly string[] {
  if (outcome === "immediate_referral_required") {
    return [
      "Route to immediate in-person veterinary care.",
      "Do not delay referral for medication details, dose calculation, or remote conduct.",
      "Send the coordinator package through compliance before any user-facing response.",
    ];
  }

  if (outcome === "blocked_prescription_or_dose") {
    return [
      "Block dose and prescription content.",
      "Downgrade to educational or triage/referral mode according to profile.",
      "Send the coordinator package through compliance before any user-facing response.",
    ];
  }

  if (outcome === "needs_minimum_context") {
    return [
      "Collect critical medication safety context before technical medication review.",
      "Keep dose values and prescription text unavailable.",
      "Send the coordinator package through compliance before any user-facing response.",
    ];
  }

  if (responseMode === "attendant_triage_referral") {
    return [
      "Keep attendant flow limited to intake, warning signs, and referral.",
      "Block advanced medication detail.",
      "Send the coordinator package through compliance before any user-facing response.",
    ];
  }

  return [
    "Return only structured medication safety metadata to the coordinator.",
    "Require professional validation for any medication conduct.",
    "Send the coordinator package through compliance before any user-facing response.",
  ];
}

function uniqueRiskFlags(flags: readonly ClinicalRiskFlag[]): readonly ClinicalRiskFlag[] {
  const byCode = new Map<ClinicalRiskFlagCode, ClinicalRiskFlag>();

  for (const flag of flags) {
    byCode.set(flag.code, flag);
  }

  return Array.from(byCode.values());
}

function uniqueRequirements(
  requirements: readonly PharmacovetContextRequirement[],
): readonly PharmacovetContextRequirement[] {
  const byCode = new Map<PharmacovetContextGapCode, PharmacovetContextRequirement>();

  for (const requirement of requirements) {
    byCode.set(requirement.code, requirement);
  }

  return Array.from(byCode.values());
}

function hasSignalKind(
  signals: readonly PharmacovetMedicationSafetySignal[],
  kind: PharmacovetMedicationSafetySignal["kind"],
): boolean {
  return signals.some((signal) => signal.kind === kind);
}

function isHighOrCritical(severity: PharmacovetSignalSeverity): boolean {
  return severity === "high" || severity === "critical";
}

function uniqueValues<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}
