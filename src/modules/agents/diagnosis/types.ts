import type { AiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type { ClinicalRiskFlagCode } from "../../core/clinical-safety.js";
import type { UserProfileKind } from "../../core/types.js";
import type { TriageClassification } from "../triage/types.js";

export type DiagnosticAgentVersion = "phase_4_skeleton";

export type DiagnosticOutcome =
  | "differential_plan"
  | "needs_triage_first"
  | "needs_more_context"
  | "blocked_by_scope"
  | "profile_limited";

export type DiagnosticHypothesisCode = "differential_placeholder";

export type DiagnosticContextGap =
  | "species"
  | "age"
  | "weight"
  | "onset"
  | "progression"
  | "physical_exam"
  | "vital_signs"
  | "medication_exposure"
  | "comorbidities"
  | "exam_results";

export interface DiagnosticTriageSnapshot {
  readonly classification?: TriageClassification;
  readonly requiresImmediateReferral?: boolean;
  readonly riskFlagCodes?: readonly ClinicalRiskFlagCode[];
}

export interface DiagnosticRequestSnapshot {
  readonly asksForDefinitiveDiagnosis?: boolean;
  readonly asksForAutonomousPrescription?: boolean;
  readonly asksForMedicationDose?: boolean;
  readonly asksForAdvancedClinicalConduct?: boolean;
}

export interface DiagnosticContextSnapshot {
  readonly sanitizedClinicalSummary?: string;
  readonly availableFindings?: readonly string[];
  readonly missingContext?: readonly DiagnosticContextGap[];
}

export interface DiagnosticAgentInput {
  readonly userProfile: UserProfileKind;
  readonly triage?: DiagnosticTriageSnapshot;
  readonly request?: DiagnosticRequestSnapshot;
  readonly context?: DiagnosticContextSnapshot;
}

export interface DiagnosticHypothesis {
  readonly code: DiagnosticHypothesisCode;
  readonly label: DiagnosticHypothesisCode;
  readonly status: "placeholder_only";
  readonly confidence: "not_applicable";
  readonly evidenceState: "not_evaluated";
  readonly requiresVeterinarianValidation: true;
  readonly cautions: readonly string[];
}

export interface DiagnosticAgentPlan {
  readonly nextStep:
    | "return_to_triage"
    | "collect_diagnostic_context"
    | "prepare_differential_placeholders"
    | "route_to_compliance";
  readonly steps: readonly string[];
  readonly handoffTargets: readonly ("triage" | "compliance")[];
  readonly shouldUseLlm: false;
  readonly shouldUseRag: false;
}

export interface DiagnosticExternalProviderCalls {
  readonly llm: false;
  readonly rag: false;
  readonly database: false;
  readonly network: false;
  readonly whatsapp: false;
}

export interface DiagnosticSafeLog {
  readonly metadataRedacted: AiAgentSafeMetadata;
  readonly agent: "diagnosis";
  readonly outcome: DiagnosticOutcome;
  readonly hypothesisCodes: readonly DiagnosticHypothesisCode[];
  readonly missingContext: readonly DiagnosticContextGap[];
  readonly inputSummaryCharacterCount: number;
  readonly rawContentIncluded: false;
}

export interface DiagnosticAgentDecision {
  readonly agent: "diagnosis";
  readonly version: DiagnosticAgentVersion;
  readonly outcome: DiagnosticOutcome;
  readonly canReturnDifferentials: boolean;
  readonly hypotheses: readonly DiagnosticHypothesis[];
  readonly cautionLevel: "standard" | "high" | "blocked";
  readonly neverDefinitiveDiagnosis: true;
  readonly requiresVeterinarianValidation: true;
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly plan: DiagnosticAgentPlan;
  readonly safeLog: DiagnosticSafeLog;
  readonly externalProviderCalls: DiagnosticExternalProviderCalls;
  readonly generatedClinicalFinalText: false;
}

export interface DiagnosticAgent {
  readonly id: "diagnosis";
  readonly version: DiagnosticAgentVersion;
  readonly run: (input: DiagnosticAgentInput) => DiagnosticAgentDecision;
}
