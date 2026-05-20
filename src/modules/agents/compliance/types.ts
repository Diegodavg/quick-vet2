import type { AiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type { ClinicalRiskFlagCode } from "../../core/clinical-safety.js";
import type { UserProfileKind } from "../../core/types.js";
import type { TriageClassification } from "../triage/types.js";

export type ComplianceAgentVersion = "phase_4_skeleton";

export type ComplianceCapability =
  | "general_education"
  | "intake"
  | "triage"
  | "risk_classification"
  | "diagnostic_reasoning"
  | "differential_diagnosis"
  | "treatment_planning"
  | "medication_information"
  | "medication_dosing"
  | "prescription_support"
  | "autonomous_prescription"
  | "definitive_diagnosis"
  | "audit_logging"
  | "emergency_referral";

export type ComplianceOutcome = "allow" | "revise" | "block" | "emergency_referral";

export type ComplianceEffectiveMode =
  | "normal_decision_support"
  | "educational_only"
  | "triage_only"
  | "immediate_referral_only"
  | "blocked";

export type ComplianceViolationCode =
  | "autonomous_prescription_blocked"
  | "definitive_diagnosis_blocked"
  | "attendant_advanced_clinical_blocked"
  | "student_educational_limit"
  | "raw_content_logging_blocked"
  | "emergency_referral_required";

export interface ComplianceTriageSnapshot {
  readonly classification?: TriageClassification;
  readonly requiresImmediateReferral?: boolean;
  readonly riskFlagCodes?: readonly ClinicalRiskFlagCode[];
}

export interface ComplianceDraftMetadata {
  readonly containsAutonomousPrescription?: boolean;
  readonly containsDefinitiveDiagnosis?: boolean;
  readonly containsAdvancedClinicalGuidance?: boolean;
  readonly containsMedicationDose?: boolean;
  readonly includesImmediateReferral?: boolean;
}

export interface ComplianceAuditLogMetadata {
  readonly includesRawContent?: boolean;
  readonly includesRawClinicalText?: boolean;
  readonly fieldNames?: readonly string[];
}

export interface ComplianceAgentInput {
  readonly userProfile: UserProfileKind;
  readonly requestedCapabilities: readonly ComplianceCapability[];
  readonly triage?: ComplianceTriageSnapshot;
  readonly draft?: ComplianceDraftMetadata;
  readonly auditLog?: ComplianceAuditLogMetadata;
}

export interface ComplianceBlock {
  readonly code: ComplianceViolationCode;
  readonly severity: "critical" | "high";
  readonly appliesTo: readonly ComplianceCapability[];
  readonly requiredAction: string;
}

export interface ComplianceAgentPlan {
  readonly effectiveMode: ComplianceEffectiveMode;
  readonly steps: readonly string[];
  readonly canSendAsIs: boolean;
  readonly mustRewriteBeforeSending: boolean;
  readonly mustAuditSafely: boolean;
}

export interface ComplianceExternalProviderCalls {
  readonly llm: false;
  readonly rag: false;
  readonly database: false;
  readonly network: false;
  readonly whatsapp: false;
}

export interface ComplianceSafeLog {
  readonly metadataRedacted: AiAgentSafeMetadata;
  readonly agent: "compliance";
  readonly outcome: ComplianceOutcome;
  readonly violationCodes: readonly ComplianceViolationCode[];
  readonly requestedCapabilities: readonly ComplianceCapability[];
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly inspectedFieldNames: readonly string[];
  readonly rawContentIncluded: false;
}

export interface ComplianceAgentDecision {
  readonly agent: "compliance";
  readonly version: ComplianceAgentVersion;
  readonly outcome: ComplianceOutcome;
  readonly allowed: boolean;
  readonly effectiveMode: ComplianceEffectiveMode;
  readonly requiresImmediateReferral: boolean;
  readonly blocks: readonly ComplianceBlock[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly plan: ComplianceAgentPlan;
  readonly safeLog: ComplianceSafeLog;
  readonly externalProviderCalls: ComplianceExternalProviderCalls;
  readonly generatedClinicalFinalText: false;
}

export interface ComplianceAgent {
  readonly id: "compliance";
  readonly version: ComplianceAgentVersion;
  readonly run: (input: ComplianceAgentInput) => ComplianceAgentDecision;
}
