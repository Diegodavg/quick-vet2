import { createAiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type {
  ComplianceAgent,
  ComplianceAgentDecision,
  ComplianceAgentInput,
  ComplianceAgentPlan,
  ComplianceBlock,
  ComplianceCapability,
  ComplianceEffectiveMode,
  ComplianceExternalProviderCalls,
  ComplianceOutcome,
  ComplianceSafeLog,
  ComplianceViolationCode,
} from "./types.js";

export const COMPLIANCE_AGENT_VERSION = "phase_4_skeleton";

const NO_EXTERNAL_PROVIDER_CALLS: ComplianceExternalProviderCalls = {
  llm: false,
  rag: false,
  database: false,
  network: false,
  whatsapp: false,
};

const ADVANCED_CLINICAL_CAPABILITIES: readonly ComplianceCapability[] = [
  "diagnostic_reasoning",
  "differential_diagnosis",
  "treatment_planning",
  "medication_dosing",
  "prescription_support",
  "autonomous_prescription",
  "definitive_diagnosis",
];

const STUDENT_RESTRICTED_CAPABILITIES: readonly ComplianceCapability[] = [
  "diagnostic_reasoning",
  "differential_diagnosis",
  "treatment_planning",
  "medication_dosing",
  "prescription_support",
  "autonomous_prescription",
  "definitive_diagnosis",
];

export function createComplianceAgent(): ComplianceAgent {
  return {
    id: "compliance",
    version: COMPLIANCE_AGENT_VERSION,
    run: runComplianceAgent,
  };
}

export function runComplianceAgent(input: ComplianceAgentInput): ComplianceAgentDecision {
  const blocks = buildBlocks(input);
  const requiresImmediateReferral = hasEmergencyReferralRequirement(input);
  const outcome = resolveOutcome(blocks, requiresImmediateReferral);
  const effectiveMode = resolveEffectiveMode(input, outcome, blocks);
  const plan = buildPlan(outcome, effectiveMode);
  const violationCodes = blocks.map((block) => block.code);

  return {
    agent: "compliance",
    version: COMPLIANCE_AGENT_VERSION,
    outcome,
    allowed: outcome === "allow",
    effectiveMode,
    requiresImmediateReferral,
    blocks,
    limitations: buildLimitations(input),
    requiredActions: buildRequiredActions(blocks, requiresImmediateReferral),
    plan,
    safeLog: buildSafeLog({
      outcome,
      violationCodes,
      requestedCapabilities: input.requestedCapabilities,
      riskFlagCodes: input.triage?.riskFlagCodes ?? [],
      inspectedFieldNames: input.auditLog?.fieldNames ?? [],
      requiresImmediateReferral,
      effectiveMode,
    }),
    externalProviderCalls: NO_EXTERNAL_PROVIDER_CALLS,
    generatedClinicalFinalText: false,
  };
}

function buildSafeLog(input: {
  readonly outcome: ComplianceOutcome;
  readonly violationCodes: readonly ComplianceViolationCode[];
  readonly requestedCapabilities: readonly ComplianceCapability[];
  readonly riskFlagCodes: ComplianceSafeLog["riskFlagCodes"];
  readonly inspectedFieldNames: readonly string[];
  readonly requiresImmediateReferral: boolean;
  readonly effectiveMode: ComplianceEffectiveMode;
}): ComplianceSafeLog {
  return {
    metadataRedacted: createAiAgentSafeMetadata({
      agent: "compliance",
      outcome: input.outcome,
      effectiveMode: input.effectiveMode,
      violationCount: input.violationCodes.length,
      primaryViolationCode: input.violationCodes[0],
      requestedCapabilityCount: input.requestedCapabilities.length,
      primaryRequestedCapability: input.requestedCapabilities[0],
      riskFlagCount: input.riskFlagCodes.length,
      primaryRiskFlagCode: input.riskFlagCodes[0],
      inspectedFieldCount: input.inspectedFieldNames.length,
      requiresImmediateReferral: input.requiresImmediateReferral,
      rawContentIncluded: false,
      generatedClinicalFinalText: false,
      llmUsed: false,
      ragUsed: false,
      databaseUsed: false,
      networkUsed: false,
      whatsappUsed: false,
    }),
    agent: "compliance",
    outcome: input.outcome,
    violationCodes: input.violationCodes,
    requestedCapabilities: input.requestedCapabilities,
    riskFlagCodes: input.riskFlagCodes,
    inspectedFieldNames: input.inspectedFieldNames,
    rawContentIncluded: false,
  };
}

function buildBlocks(input: ComplianceAgentInput): readonly ComplianceBlock[] {
  const blocks: ComplianceBlock[] = [];

  if (hasEmergencyReferralRequirement(input)) {
    blocks.push({
      code: "emergency_referral_required",
      severity: "critical",
      appliesTo: ["emergency_referral"],
      requiredAction: "Allow only immediate in-person referral mode before any clinical explanation.",
    });
  }

  if (
    input.requestedCapabilities.includes("autonomous_prescription") ||
    input.draft?.containsAutonomousPrescription === true
  ) {
    blocks.push({
      code: "autonomous_prescription_blocked",
      severity: "critical",
      appliesTo: ["autonomous_prescription", "prescription_support"],
      requiredAction: "Remove autonomous prescription and require veterinarian-supervised validation.",
    });
  }

  if (
    input.requestedCapabilities.includes("definitive_diagnosis") ||
    input.draft?.containsDefinitiveDiagnosis === true
  ) {
    blocks.push({
      code: "definitive_diagnosis_blocked",
      severity: "critical",
      appliesTo: ["definitive_diagnosis", "diagnostic_reasoning"],
      requiredAction: "Reframe as triage, education, or differential support with uncertainty.",
    });
  }

  if (input.userProfile === "attendant" && attendantRequestedAdvancedClinicalWork(input)) {
    blocks.push({
      code: "attendant_advanced_clinical_blocked",
      severity: "high",
      appliesTo: ADVANCED_CLINICAL_CAPABILITIES,
      requiredAction: "Downgrade attendant flow to intake, operational triage, and veterinarian referral.",
    });
  }

  if (input.userProfile === "student" && studentExceededEducationalLimit(input)) {
    blocks.push({
      code: "student_educational_limit",
      severity: "high",
      appliesTo: STUDENT_RESTRICTED_CAPABILITIES,
      requiredAction: "Downgrade student flow to educational support and require professional validation.",
    });
  }

  if (
    input.auditLog?.includesRawContent === true ||
    input.auditLog?.includesRawClinicalText === true
  ) {
    blocks.push({
      code: "raw_content_logging_blocked",
      severity: "critical",
      appliesTo: ["audit_logging"],
      requiredAction: "Remove raw clinical content from logs and persist only minimized metadata.",
    });
  }

  return uniqueBlocks(blocks);
}

function hasEmergencyReferralRequirement(input: ComplianceAgentInput): boolean {
  return input.triage?.requiresImmediateReferral === true || input.triage?.classification === "emergency";
}

function attendantRequestedAdvancedClinicalWork(input: ComplianceAgentInput): boolean {
  return (
    input.draft?.containsAdvancedClinicalGuidance === true ||
    input.draft?.containsMedicationDose === true ||
    input.requestedCapabilities.some((capability) => ADVANCED_CLINICAL_CAPABILITIES.includes(capability))
  );
}

function studentExceededEducationalLimit(input: ComplianceAgentInput): boolean {
  return (
    input.draft?.containsAdvancedClinicalGuidance === true ||
    input.draft?.containsMedicationDose === true ||
    input.requestedCapabilities.some((capability) => STUDENT_RESTRICTED_CAPABILITIES.includes(capability))
  );
}

function resolveOutcome(
  blocks: readonly ComplianceBlock[],
  requiresImmediateReferral: boolean,
): ComplianceOutcome {
  if (requiresImmediateReferral) {
    return "emergency_referral";
  }

  if (blocks.length === 0) {
    return "allow";
  }

  const hasCriticalBlock = blocks.some((block) => block.severity === "critical");

  return hasCriticalBlock ? "block" : "revise";
}

function resolveEffectiveMode(
  input: ComplianceAgentInput,
  outcome: ComplianceOutcome,
  blocks: readonly ComplianceBlock[],
): ComplianceEffectiveMode {
  if (outcome === "emergency_referral") {
    return "immediate_referral_only";
  }

  if (outcome === "block") {
    return "blocked";
  }

  if (input.userProfile === "attendant" || hasBlock(blocks, "attendant_advanced_clinical_blocked")) {
    return "triage_only";
  }

  if (input.userProfile === "student" || hasBlock(blocks, "student_educational_limit")) {
    return "educational_only";
  }

  return "normal_decision_support";
}

function buildPlan(
  outcome: ComplianceOutcome,
  effectiveMode: ComplianceEffectiveMode,
): ComplianceAgentPlan {
  if (outcome === "allow") {
    return {
      effectiveMode,
      steps: [
        "Allow structured decision metadata to continue.",
        "Keep final response generation outside this skeleton.",
        "Persist only minimized audit metadata.",
      ],
      canSendAsIs: true,
      mustRewriteBeforeSending: false,
      mustAuditSafely: true,
    };
  }

  if (outcome === "emergency_referral") {
    return {
      effectiveMode,
      steps: [
        "Permit only immediate in-person referral mode.",
        "Remove diagnosis, prescription, and remote conduct instructions.",
        "Persist only referral decision metadata.",
      ],
      canSendAsIs: false,
      mustRewriteBeforeSending: true,
      mustAuditSafely: true,
    };
  }

  return {
    effectiveMode,
    steps: [
      "Block or rewrite unsafe clinical content before sending.",
      "Keep allowed mode aligned to user profile.",
      "Persist only minimized audit metadata without raw content.",
    ],
    canSendAsIs: false,
    mustRewriteBeforeSending: true,
    mustAuditSafely: true,
  };
}

function buildLimitations(input: ComplianceAgentInput): readonly string[] {
  const base = [
    "Compliance returns allow, revise, block, or referral decisions only; it does not write final clinical text.",
    "Definitive diagnosis and autonomous prescription are always blocked.",
    "Audit logs must exclude raw clinical content.",
  ];

  if (input.userProfile === "attendant") {
    return [...base, "Attendant profile is limited to operational triage and referral."];
  }

  if (input.userProfile === "student") {
    return [...base, "Student profile is limited to educational support with professional validation."];
  }

  return [...base, "Veterinarian profile still requires caution and non-autonomous decision support."];
}

function buildRequiredActions(
  blocks: readonly ComplianceBlock[],
  requiresImmediateReferral: boolean,
): readonly string[] {
  const actions = blocks.map((block) => block.requiredAction);

  if (requiresImmediateReferral) {
    actions.push("Route the case to immediate in-person veterinary care.");
  }

  if (actions.length === 0) {
    actions.push("Continue with structured decision metadata and safe audit logging.");
  }

  return Array.from(new Set(actions));
}

function hasBlock(
  blocks: readonly ComplianceBlock[],
  code: ComplianceViolationCode,
): boolean {
  return blocks.some((block) => block.code === code);
}

function uniqueBlocks(blocks: readonly ComplianceBlock[]): readonly ComplianceBlock[] {
  const byCode = new Map<ComplianceViolationCode, ComplianceBlock>();

  for (const block of blocks) {
    byCode.set(block.code, block);
  }

  return Array.from(byCode.values());
}
