import type { AiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type { ClinicalRiskFlagCode, ClinicalRiskLevel } from "../../core/clinical-safety.js";
import type { UserProfileKind } from "../../core/types.js";

export type TriageAgentVersion = "phase_4_skeleton";

export type TriageClassification = "emergency" | "urgent" | "informational";

export type TriageIntentHint =
  | "triage"
  | "diagnosis_support"
  | "general_information"
  | "operational_support"
  | "unknown";

export type TriageQuestionCode =
  | "species"
  | "age"
  | "weight"
  | "sex_reproductive_status"
  | "symptom_onset"
  | "symptom_evolution"
  | "severe_signs"
  | "medications_already_used"
  | "known_comorbidities"
  | "current_location";

export type TriageReasonCode =
  | "immediate_referral_flag_detected"
  | "urgent_symptom_signal_detected"
  | "clinical_context_present"
  | "general_information_without_risk_signal"
  | "missing_minimum_context";

export interface TriagePatientContext {
  readonly species?: string;
  readonly ageDescription?: string;
  readonly weightKg?: number;
  readonly sex?: "male" | "female" | "unknown";
  readonly reproductiveStatus?: string;
  readonly symptomOnset?: string;
  readonly symptomEvolution?: string;
  readonly severeSignsChecked?: boolean;
  readonly medicationsAlreadyUsed?: boolean;
  readonly knownComorbidities?: boolean;
}

export interface TriageAgentInput {
  readonly userProfile: UserProfileKind;
  readonly intentHint?: TriageIntentHint;
  readonly sanitizedClinicalSummary?: string;
  readonly symptomSignals?: readonly string[];
  readonly knownRiskFlagCodes?: readonly ClinicalRiskFlagCode[];
  readonly patientContext?: TriagePatientContext;
}

export interface TriageComplementaryQuestion {
  readonly code: TriageQuestionCode;
  readonly priority: "critical" | "recommended";
  readonly prompt: string;
  readonly reason: string;
  readonly shouldDelayEmergencyReferral: false;
}

export interface TriageAgentPlan {
  readonly nextStep:
    | "immediate_in_person_referral"
    | "collect_minimum_context"
    | "route_to_diagnostic_skeleton"
    | "route_to_education_or_support";
  readonly handoffTargets: readonly ("diagnosis" | "compliance")[];
  readonly shouldDelayForMoreInformation: boolean;
  readonly steps: readonly string[];
}

export interface TriageExternalProviderCalls {
  readonly llm: false;
  readonly rag: false;
  readonly database: false;
  readonly network: false;
  readonly whatsapp: false;
}

export interface TriageSafeLog {
  readonly metadataRedacted: AiAgentSafeMetadata;
  readonly agent: "triage";
  readonly classification: TriageClassification;
  readonly riskLevel: ClinicalRiskLevel;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly complementaryQuestionCodes: readonly TriageQuestionCode[];
  readonly inputSummaryCharacterCount: number;
  readonly rawContentIncluded: false;
}

export interface TriageAgentDecision {
  readonly agent: "triage";
  readonly version: TriageAgentVersion;
  readonly classification: TriageClassification;
  readonly riskLevel: ClinicalRiskLevel;
  readonly requiresImmediateReferral: boolean;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly complementaryQuestions: readonly TriageComplementaryQuestion[];
  readonly reasonCodes: readonly TriageReasonCode[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly plan: TriageAgentPlan;
  readonly safeLog: TriageSafeLog;
  readonly externalProviderCalls: TriageExternalProviderCalls;
  readonly generatedClinicalFinalText: false;
}

export interface TriageAgent {
  readonly id: "triage";
  readonly version: TriageAgentVersion;
  readonly run: (input: TriageAgentInput) => TriageAgentDecision;
}
