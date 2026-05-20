import type { EvidenceStrength, ResponseSourceType, SourceReference } from "../core/source-types.js";
import type { SafeMetadata } from "../core/safe-metadata.js";
import type {
  Brand,
  ClinicalIntent,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { ClinicalRiskFlagCode, ClinicalRiskLevel } from "../core/clinical-safety.js";
import type {
  ClinicalAuthorityLevel,
  ClinicalCapability,
} from "../clinical-access/types.js";
import type { MembershipRole } from "../organizations/types.js";
import type {
  ClinicalAccessMode,
  ClinicalProfileType,
  ProfileValidationStatus,
} from "../users/types.js";

export type CoordinatorDecisionId = Brand<string, "CoordinatorDecisionId">;

export type CoordinatorInputChannel =
  | "whatsapp"
  | "web_app"
  | "admin_console"
  | "test_harness";

export type CoordinatorInputKind =
  | "text"
  | "audio_transcript"
  | "image_summary"
  | "document_summary"
  | "exam_summary"
  | "mixed"
  | "system";

export type CoordinatorIntentName =
  | ClinicalIntent
  | "profile_validation"
  | "unknown";

export type CoordinatorIntentSignal =
  | "critical_risk_detected"
  | "diagnosis_keyword"
  | "triage_keyword"
  | "medication_keyword"
  | "exam_keyword"
  | "image_keyword"
  | "rag_keyword"
  | "billing_keyword"
  | "onboarding_keyword"
  | "support_keyword"
  | "insufficient_text";

export type CoordinatorAgentId = "triage" | "diagnosis" | "compliance";

export type CoordinatorAgentPlanMode = "skeleton_contract_only";

export type CoordinatorRoute =
  | "emergency_triage"
  | "triage"
  | "diagnosis_support"
  | "compliance_only"
  | "needs_more_info";

export type CoordinatorDecisionState =
  | "planned"
  | "needs_more_info"
  | "emergency_referral"
  | "blocked_by_safety";

export type CoordinatorDisclaimerCode =
  | "clinical_support_limit"
  | "no_definitive_diagnosis"
  | "no_autonomous_prescription"
  | "immediate_in_person_referral"
  | "professional_validation_required"
  | "educational_mode"
  | "operational_triage_only"
  | "source_not_verified";

export type CoordinatorResponseSourceFamily =
  | "scientific_rag"
  | "medication_knowledge"
  | "field_case"
  | "user_document"
  | "conversation_context"
  | "model_inference"
  | "none";

export type CoordinatorResponseSourceStatus =
  | "not_requested"
  | "not_available_in_phase"
  | "declared"
  | "requires_citation"
  | "citation_missing_blocked";

export type CoordinatorSafetyBlockFlag =
  | "definitive_diagnosis_blocked"
  | "autonomous_prescription_blocked"
  | "remote_invasive_instruction_blocked"
  | "medication_dosing_requires_veterinarian";

export interface CoordinatorClinicalProfileSnapshot {
  readonly type?: ClinicalProfileType;
  readonly validationStatus?: ProfileValidationStatus;
  readonly accessMode?: ClinicalAccessMode;
  readonly authorityLevel?: ClinicalAuthorityLevel;
}

export interface CoordinatorActorSnapshot {
  readonly userId?: UserId;
  readonly membershipRole?: MembershipRole;
  readonly clinicalProfile?: CoordinatorClinicalProfileSnapshot;
}

export interface CoordinatorInputContent {
  readonly text?: string;
  readonly textCharacterCount: number;
  readonly language?: string;
  readonly rawContentLoggingAllowed: false;
}

export interface CoordinatorAttachmentSummary {
  readonly kind: "audio" | "image" | "pdf" | "document" | "exam" | "report";
  readonly count: number;
  readonly hasExtractedText?: boolean;
  readonly extractedTextCharacterCount?: number;
  readonly fileNamePresent?: boolean;
  readonly mimeType?: string;
  readonly rawContentLoggingAllowed: false;
}

export interface CoordinatorConversationContextSnapshot {
  readonly messageCount?: number;
  readonly hasAuthorizedHistory: boolean;
  readonly containsUserDocuments: boolean;
  readonly rawHistoryLoggingAllowed: false;
}

export interface CoordinatorAccessSnapshot {
  readonly clinicalProcessingAllowed: boolean;
  readonly requestedCapability?: ClinicalCapability;
  readonly effectiveCapability?: ClinicalCapability;
  readonly authorityLevel?: ClinicalAuthorityLevel;
  readonly requiresImmediateReferral?: boolean;
  readonly canRunClinicalAi?: boolean;
  readonly canUseMedicationTools?: boolean;
  readonly reasonCodes?: readonly string[];
}

export interface NormalizedCoordinatorInput {
  readonly inputId: string;
  readonly channel: CoordinatorInputChannel;
  readonly kind: CoordinatorInputKind;
  readonly receivedAt: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
  readonly actor?: CoordinatorActorSnapshot;
  readonly content: CoordinatorInputContent;
  readonly attachments?: readonly CoordinatorAttachmentSummary[];
  readonly conversation?: CoordinatorConversationContextSnapshot;
  readonly access?: CoordinatorAccessSnapshot;
}

export interface CoordinatorIntentClassification {
  readonly primary: CoordinatorIntentName;
  readonly secondary: readonly CoordinatorIntentName[];
  readonly signals: readonly CoordinatorIntentSignal[];
  readonly requestedCapabilities: readonly ClinicalCapability[];
  readonly requiresMoreContext: boolean;
  readonly deterministic: true;
}

export interface CoordinatorRiskSignal {
  readonly code: ClinicalRiskFlagCode;
  readonly label: string;
  readonly level: ClinicalRiskLevel;
  readonly requiresImmediateReferral: boolean;
  readonly matchedTerms: readonly string[];
}

export interface CoordinatorRiskAssessment {
  readonly level: ClinicalRiskLevel;
  readonly signals: readonly CoordinatorRiskSignal[];
  readonly triggerCodes: readonly ClinicalRiskFlagCode[];
  readonly requiresImmediateReferral: boolean;
  readonly classifier: "deterministic_keyword";
  readonly mandatoryDisclaimerCodes: readonly CoordinatorDisclaimerCode[];
}

export interface CoordinatorSafetyBlockFlags {
  readonly blockDefinitiveDiagnosis: true;
  readonly blockAutonomousPrescription: true;
  readonly blockRemoteInvasiveInstruction: boolean;
  readonly medicationDosingRequiresVeterinarian: boolean;
  readonly requestedDefinitiveDiagnosis: boolean;
  readonly requestedAutonomousPrescription: boolean;
  readonly activeFlags: readonly CoordinatorSafetyBlockFlag[];
}

export interface CoordinatorAgentPlanItem {
  readonly agent: CoordinatorAgentId;
  readonly sequence: number;
  readonly required: boolean;
  readonly reason: string;
  readonly inputContract: string;
  readonly outputContract: string;
  readonly allowedCapabilities: readonly ClinicalCapability[];
  readonly blockedCapabilities: readonly ClinicalCapability[];
  readonly executionMode: CoordinatorAgentPlanMode;
  readonly llmCallsAllowed: false;
  readonly networkCallsAllowed: false;
  readonly providerCallsAllowed: false;
}

export interface AgentCallPlan {
  readonly mode: CoordinatorAgentPlanMode;
  readonly route: CoordinatorRoute;
  readonly items: readonly CoordinatorAgentPlanItem[];
  readonly requiresComplianceReview: true;
  readonly llmCallsAllowed: false;
  readonly networkCallsAllowed: false;
  readonly providerCallsAllowed: false;
  readonly notes: readonly string[];
}

export interface CoordinatorResponseSource {
  readonly family: CoordinatorResponseSourceFamily;
  readonly status: CoordinatorResponseSourceStatus;
  readonly sourceType?: ResponseSourceType;
  readonly references: readonly SourceReference[];
  readonly evidenceStrength: EvidenceStrength;
  readonly requiresCitation: boolean;
  readonly label: string;
}

export interface CoordinatorResponseSourcePlan {
  readonly primary: CoordinatorResponseSource;
  readonly allowedFamilies: readonly CoordinatorResponseSourceFamily[];
  readonly prohibitedClaims: readonly string[];
  readonly includesModelInference: boolean;
}

export interface CoordinatorDisclaimer {
  readonly code: CoordinatorDisclaimerCode;
  readonly message: string;
  readonly mandatory: boolean;
  readonly appliesToProfiles: readonly ClinicalProfileType[];
}

export type CoordinatorAuditSafeMetadataKey =
  | "eventType"
  | "inputId"
  | "organizationId"
  | "actorUserId"
  | "correlationId"
  | "channel"
  | "inputKind"
  | "textCharacterCount"
  | "attachmentCount"
  | "intent"
  | "riskLevel"
  | "riskTriggerCount"
  | "route"
  | "plannedAgentCount"
  | "safetyFlagCount"
  | "disclaimerCount"
  | "sourceFamilyCount"
  | "decisionState"
  | "rawContentLoggingAllowed"
  | "primarySourceFamily"
  | "includesModelInference";

export type CoordinatorAuditRedactedMetadata =
  SafeMetadata<CoordinatorAuditSafeMetadataKey>;

export interface CoordinatorAuditSafeMetadata {
  readonly metadataRedacted: CoordinatorAuditRedactedMetadata;
  readonly eventType: "ai_coordinator_policy_decision";
  readonly inputId: string;
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly correlationId?: string;
  readonly channel: CoordinatorInputChannel;
  readonly inputKind: CoordinatorInputKind;
  readonly content: {
    readonly textCharacterCount: number;
    readonly attachmentCount: number;
    readonly attachmentKinds: readonly CoordinatorAttachmentSummary["kind"][];
    readonly rawContentLoggingAllowed: false;
  };
  readonly intent: CoordinatorIntentName;
  readonly riskLevel: ClinicalRiskLevel;
  readonly riskTriggerCodes: readonly ClinicalRiskFlagCode[];
  readonly route: CoordinatorRoute;
  readonly plannedAgents: readonly CoordinatorAgentId[];
  readonly safetyFlags: readonly CoordinatorSafetyBlockFlag[];
  readonly disclaimerCodes: readonly CoordinatorDisclaimerCode[];
  readonly sourceFamilies: readonly CoordinatorResponseSourceFamily[];
  readonly decisionState: CoordinatorDecisionState;
  readonly warnings: readonly string[];
}

export interface AssistantResponseDraftContract {
  readonly status: "not_generated_skeleton_only";
  readonly finalTextAvailable: false;
  readonly responseSourcePlan: CoordinatorResponseSourcePlan;
  readonly requiredDisclaimers: readonly CoordinatorDisclaimer[];
  readonly prohibitedContentFlags: readonly CoordinatorSafetyBlockFlag[];
  readonly auditSafeMetadata: CoordinatorAuditSafeMetadata;
}

export interface CoordinatorPolicyDecision {
  readonly id?: CoordinatorDecisionId;
  readonly state: CoordinatorDecisionState;
  readonly input: NormalizedCoordinatorInput;
  readonly intent: CoordinatorIntentClassification;
  readonly risk: CoordinatorRiskAssessment;
  readonly safety: CoordinatorSafetyBlockFlags;
  readonly agentPlan: AgentCallPlan;
  readonly responseSourcePlan: CoordinatorResponseSourcePlan;
  readonly disclaimers: readonly CoordinatorDisclaimer[];
  readonly draft: AssistantResponseDraftContract;
  readonly audit: CoordinatorAuditSafeMetadata;
}
