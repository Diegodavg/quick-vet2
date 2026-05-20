import { createSafeMetadata } from "./safe-metadata.js";
import type { SafeMetadata, SafeMetadataProfile } from "./safe-metadata.js";

export type AiAgentSafeMetadataKey =
  | "agent"
  | "eventType"
  | "inputId"
  | "organizationId"
  | "actorUserId"
  | "correlationId"
  | "channel"
  | "inputKind"
  | "textCharacterCount"
  | "inputSummaryCharacterCount"
  | "attachmentCount"
  | "intent"
  | "riskLevel"
  | "riskTriggerCount"
  | "riskFlagCount"
  | "primaryRiskFlagCode"
  | "route"
  | "plannedAgentCount"
  | "requestedCapabilityCount"
  | "primaryRequestedCapability"
  | "blockedCapabilityCount"
  | "primaryBlockedCapability"
  | "safetyFlagCount"
  | "primarySafetyFlag"
  | "violationCount"
  | "primaryViolationCode"
  | "disclaimerCount"
  | "sourceFamilyCount"
  | "primarySourceFamily"
  | "includesModelInference"
  | "sourceStatus"
  | "decisionState"
  | "outcome"
  | "classification"
  | "responseMode"
  | "effectiveMode"
  | "contextRequirementCount"
  | "primaryContextRequirementCode"
  | "complementaryQuestionCount"
  | "missingContextCount"
  | "primaryMissingContext"
  | "hypothesisCount"
  | "primaryHypothesisCode"
  | "inspectedFieldCount"
  | "medicationNamePresent"
  | "speciesPresent"
  | "weightPresent"
  | "requiresImmediateReferral"
  | "rawContentIncluded"
  | "rawContentLoggingAllowed"
  | "generatedClinicalFinalText"
  | "finalUserTextAvailable"
  | "llmUsed"
  | "ragUsed"
  | "medicationDatabaseUsed"
  | "databaseUsed"
  | "networkUsed"
  | "whatsappUsed";

export type AiAgentSafeMetadata = SafeMetadata<AiAgentSafeMetadataKey>;

export const AI_AGENT_SAFE_METADATA_ALLOWED_KEYS = [
  "agent",
  "eventType",
  "inputId",
  "organizationId",
  "actorUserId",
  "correlationId",
  "channel",
  "inputKind",
  "textCharacterCount",
  "inputSummaryCharacterCount",
  "attachmentCount",
  "intent",
  "riskLevel",
  "riskTriggerCount",
  "riskFlagCount",
  "primaryRiskFlagCode",
  "route",
  "plannedAgentCount",
  "requestedCapabilityCount",
  "primaryRequestedCapability",
  "blockedCapabilityCount",
  "primaryBlockedCapability",
  "safetyFlagCount",
  "primarySafetyFlag",
  "violationCount",
  "primaryViolationCode",
  "disclaimerCount",
  "sourceFamilyCount",
  "primarySourceFamily",
  "includesModelInference",
  "sourceStatus",
  "decisionState",
  "outcome",
  "classification",
  "responseMode",
  "effectiveMode",
  "contextRequirementCount",
  "primaryContextRequirementCode",
  "complementaryQuestionCount",
  "missingContextCount",
  "primaryMissingContext",
  "hypothesisCount",
  "primaryHypothesisCode",
  "inspectedFieldCount",
  "medicationNamePresent",
  "speciesPresent",
  "weightPresent",
  "requiresImmediateReferral",
  "rawContentIncluded",
  "rawContentLoggingAllowed",
  "generatedClinicalFinalText",
  "finalUserTextAvailable",
  "llmUsed",
  "ragUsed",
  "medicationDatabaseUsed",
  "databaseUsed",
  "networkUsed",
  "whatsappUsed",
] as const satisfies readonly AiAgentSafeMetadataKey[];

export const AI_AGENT_SAFE_METADATA_PROFILE = {
  profileName: "ai_agent_safe",
  allowedKeys: AI_AGENT_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<AiAgentSafeMetadataKey>;

export function createAiAgentSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): AiAgentSafeMetadata {
  return createSafeMetadata(metadata, AI_AGENT_SAFE_METADATA_PROFILE);
}
