import type { ClinicalCapability } from "../../clinical-access/types.js";
import type { AiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type { ClinicalRiskFlagCode, ClinicalRiskLevel } from "../../core/clinical-safety.js";
import type { UserProfileKind } from "../../core/types.js";

export type PharmacovetAgentVersion = "f5_c_contract_skeleton";

export type PharmacovetRequestIntent =
  | "medication_information"
  | "interaction_check"
  | "contraindication_check"
  | "species_sensitivity_check"
  | "toxicity_check"
  | "dose_or_prescription_request"
  | "unknown";

export type PharmacovetSpeciesKind =
  | "dog"
  | "cat"
  | "bird"
  | "rabbit"
  | "rodent"
  | "horse"
  | "ruminant"
  | "reptile"
  | "wildlife"
  | "other"
  | "unknown";

export type PharmacovetGestationLactationStatus =
  | "pregnant"
  | "lactating"
  | "pregnant_or_lactating"
  | "not_pregnant_or_lactating"
  | "not_applicable"
  | "unknown";

export type PharmacovetMedicationKnowledgeStatus =
  | "not_available_in_skeleton"
  | "not_consulted"
  | "provided_by_coordinator"
  | "future_provider_placeholder";

export type PharmacovetSignalSeverity = "critical" | "high" | "attention" | "informational" | "unknown";

export type PharmacovetMedicationSafetySignalKind =
  | "interaction"
  | "contraindication"
  | "species_sensitivity"
  | "toxicity"
  | "gestation_lactation_risk"
  | "comorbidity_risk"
  | "adverse_reaction"
  | "unknown";

export type PharmacovetSafetySignalSource =
  | "user_reported"
  | "coordinator_context"
  | "future_medication_knowledge_base"
  | "manual_review"
  | "not_available_in_skeleton";

export type PharmacovetContextGapCode =
  | "medication_identity"
  | "species"
  | "weight"
  | "gestation_or_lactation"
  | "comorbidities"
  | "concurrent_medications"
  | "clinical_signs"
  | "exposure_amount_or_timing"
  | "veterinarian_validation";

export type PharmacovetOutcome =
  | "coordinator_package_ready"
  | "immediate_referral_required"
  | "needs_minimum_context"
  | "profile_limited"
  | "blocked_prescription_or_dose";

export type PharmacovetProfileMode =
  | "veterinarian_technical_support"
  | "student_educational"
  | "attendant_triage_referral"
  | "immediate_referral_only"
  | "blocked";

export type PharmacovetCoordinatorRoute =
  | "immediate_referral"
  | "collect_context"
  | "compliance_review"
  | "veterinarian_review";

export type PharmacovetSafetyFlag =
  | "intoxication_or_severe_signs"
  | "dose_request_no_autonomous_output"
  | "prescription_request_blocked"
  | "interaction_signal_requires_review"
  | "contraindication_signal_requires_review"
  | "species_sensitivity_requires_review"
  | "toxicity_signal_requires_review"
  | "gestation_lactation_requires_review"
  | "comorbidity_requires_review"
  | "attendant_advanced_details_blocked"
  | "student_prescriptive_content_blocked"
  | "medication_knowledge_unavailable";

export type PharmacovetDisclaimerCode =
  | "clinical_support_limit"
  | "no_autonomous_prescription"
  | "no_dose_generated"
  | "medication_knowledge_unavailable"
  | "professional_validation_required"
  | "immediate_in_person_referral"
  | "student_educational_mode"
  | "attendant_triage_only";

export interface PharmacovetSpeciesSnapshot {
  readonly kind: PharmacovetSpeciesKind;
  readonly label?: string;
  readonly sensitiveSpeciesReported?: boolean;
}

export interface PharmacovetPatientContext {
  readonly species?: PharmacovetSpeciesSnapshot;
  readonly weightKg?: number;
  readonly ageDescription?: string;
  readonly gestationOrLactation?: PharmacovetGestationLactationStatus;
  readonly comorbidities?: readonly string[];
  readonly currentMedications?: readonly string[];
  readonly knownAllergies?: readonly string[];
}

export interface PharmacovetMedicationQuery {
  readonly medicationName?: string;
  readonly activeIngredient?: string;
  readonly route?: string;
  readonly formulation?: string;
  readonly intent?: PharmacovetRequestIntent;
  readonly asksForDose?: boolean;
  readonly asksForPrescription?: boolean;
  readonly asksForAdministrationProtocol?: boolean;
  readonly asksIfCanGiveMedication?: boolean;
}

export interface PharmacovetSafetyContext {
  readonly sanitizedClinicalSummary?: string;
  readonly intoxicationSigns?: readonly string[];
  readonly severeClinicalSigns?: readonly string[];
  readonly suspectedIntoxication?: boolean;
  readonly suspectedOverdose?: boolean;
  readonly suspectedAdverseReaction?: boolean;
  readonly humanMedicationExposure?: boolean;
  readonly knownRiskFlagCodes?: readonly ClinicalRiskFlagCode[];
}

export interface PharmacovetMedicationSafetySignal {
  readonly kind: PharmacovetMedicationSafetySignalKind;
  readonly severity: PharmacovetSignalSeverity;
  readonly source: PharmacovetSafetySignalSource;
  readonly label: string;
  readonly note?: string;
  readonly requiresVeterinarianValidation: true;
}

export interface PharmacovetMedicationSafetySnapshot {
  readonly status: PharmacovetMedicationKnowledgeStatus;
  readonly interactions?: readonly PharmacovetMedicationSafetySignal[];
  readonly contraindications?: readonly PharmacovetMedicationSafetySignal[];
  readonly sensitiveSpecies?: readonly PharmacovetMedicationSafetySignal[];
  readonly toxicity?: readonly PharmacovetMedicationSafetySignal[];
  readonly gestationLactationRisks?: readonly PharmacovetMedicationSafetySignal[];
  readonly comorbidityRisks?: readonly PharmacovetMedicationSafetySignal[];
  readonly rawMedicationBaseUsed: false;
}

export interface PharmacovetAgentInput {
  readonly userProfile: UserProfileKind;
  readonly query: PharmacovetMedicationQuery;
  readonly patient?: PharmacovetPatientContext;
  readonly safety?: PharmacovetSafetyContext;
  readonly medicationSafety?: PharmacovetMedicationSafetySnapshot;
}

export interface PharmacovetContextRequirement {
  readonly code: PharmacovetContextGapCode;
  readonly priority: "critical" | "recommended";
  readonly reason: string;
  readonly requiredBefore: PharmacovetCoordinatorRoute;
  readonly shouldDelayEmergencyReferral: false;
}

export interface PharmacovetDosePrescriptionGuardrail {
  readonly requestedDose: boolean;
  readonly requestedPrescription: boolean;
  readonly requestedAdministrationProtocol: boolean;
  readonly askedIfCanGiveMedication: boolean;
  readonly autonomousPrescriptionBlocked: true;
  readonly doseValuesAllowed: false;
  readonly prescriptionTextAllowed: false;
  readonly allowedHandling:
    | "veterinarian_technical_cautions_only"
    | "student_educational_context_only"
    | "attendant_triage_referral_only"
    | "immediate_referral_only"
    | "blocked";
}

export interface PharmacovetTriageHandoff {
  readonly required: boolean;
  readonly reason: string;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly shouldDelayForMedicationDetails: false;
}

export interface PharmacovetComplianceHandoff {
  readonly required: true;
  readonly requestedCapabilities: readonly ClinicalCapability[];
  readonly blockedCapabilities: readonly ClinicalCapability[];
  readonly safetyFlags: readonly PharmacovetSafetyFlag[];
  readonly disclaimerCodes: readonly PharmacovetDisclaimerCode[];
}

export interface PharmacovetSourcePlan {
  readonly medicationKnowledgeStatus: PharmacovetMedicationKnowledgeStatus;
  readonly builtInMedicationBaseUsed: false;
  readonly llmUsed: false;
  readonly ragUsed: false;
  readonly references: readonly [];
  readonly sourceLabel: string;
}

export interface PharmacovetCoordinatorPackage {
  readonly contract: "pharmacovet.coordinator.package.v1";
  readonly destination: "ai_coordinator";
  readonly recommendedRoute: PharmacovetCoordinatorRoute;
  readonly responseMode: PharmacovetProfileMode;
  readonly outcome: PharmacovetOutcome;
  readonly requestedCapabilities: readonly ClinicalCapability[];
  readonly blockedCapabilities: readonly ClinicalCapability[];
  readonly contextRequirements: readonly PharmacovetContextRequirement[];
  readonly medicationSafetySignals: readonly PharmacovetMedicationSafetySignal[];
  readonly dosePrescriptionGuardrail: PharmacovetDosePrescriptionGuardrail;
  readonly triageHandoff: PharmacovetTriageHandoff;
  readonly complianceHandoff: PharmacovetComplianceHandoff;
  readonly sourcePlan: PharmacovetSourcePlan;
  readonly finalUserTextAvailable: false;
}

export interface PharmacovetExternalProviderCalls {
  readonly llm: false;
  readonly rag: false;
  readonly medicationDatabase: false;
  readonly database: false;
  readonly network: false;
  readonly whatsapp: false;
}

export interface PharmacovetSafeLog {
  readonly metadataRedacted: AiAgentSafeMetadata;
  readonly agent: "pharmacovet";
  readonly outcome: PharmacovetOutcome;
  readonly riskLevel: ClinicalRiskLevel;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly safetyFlags: readonly PharmacovetSafetyFlag[];
  readonly contextRequirementCodes: readonly PharmacovetContextGapCode[];
  readonly medicationNamePresent: boolean;
  readonly speciesPresent: boolean;
  readonly weightPresent: boolean;
  readonly rawContentIncluded: false;
}

export interface PharmacovetSafetyPolicyResult {
  readonly outcome: PharmacovetOutcome;
  readonly riskLevel: ClinicalRiskLevel;
  readonly requiresImmediateReferral: boolean;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly responseMode: PharmacovetProfileMode;
  readonly contextRequirements: readonly PharmacovetContextRequirement[];
  readonly medicationSafetySignals: readonly PharmacovetMedicationSafetySignal[];
  readonly dosePrescriptionGuardrail: PharmacovetDosePrescriptionGuardrail;
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly coordinatorPackage: PharmacovetCoordinatorPackage;
  readonly safeLog: PharmacovetSafeLog;
}

export interface PharmacovetAgentDecision extends PharmacovetSafetyPolicyResult {
  readonly agent: "pharmacovet";
  readonly version: PharmacovetAgentVersion;
  readonly externalProviderCalls: PharmacovetExternalProviderCalls;
  readonly generatedClinicalFinalText: false;
}

export interface PharmacovetAgent {
  readonly id: "pharmacovet";
  readonly version: PharmacovetAgentVersion;
  readonly run: (input: PharmacovetAgentInput) => PharmacovetAgentDecision;
}
