import { createAiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import { assessClinicalSafetyFromText } from "../../core/clinical-safety.js";
import type {
  DiagnosticAgent,
  DiagnosticAgentDecision,
  DiagnosticAgentInput,
  DiagnosticAgentPlan,
  DiagnosticContextGap,
  DiagnosticExternalProviderCalls,
  DiagnosticHypothesis,
  DiagnosticOutcome,
  DiagnosticSafeLog,
} from "./types.js";

export const DIAGNOSTIC_AGENT_VERSION = "phase_4_skeleton";

const NO_EXTERNAL_PROVIDER_CALLS: DiagnosticExternalProviderCalls = {
  llm: false,
  rag: false,
  database: false,
  network: false,
  whatsapp: false,
};

const DEFAULT_CONTEXT_GAPS: readonly DiagnosticContextGap[] = [
  "species",
  "age",
  "onset",
  "progression",
  "physical_exam",
  "vital_signs",
];

const PLACEHOLDER_HYPOTHESIS: DiagnosticHypothesis = {
  code: "differential_placeholder",
  label: "differential_placeholder",
  status: "placeholder_only",
  confidence: "not_applicable",
  evidenceState: "not_evaluated",
  requiresVeterinarianValidation: true,
  cautions: [
    "This is a skeleton placeholder, not a diagnosis.",
    "Differentials require veterinarian review, exam context, and compliance approval.",
  ],
};

export function createDiagnosticAgent(): DiagnosticAgent {
  return {
    id: "diagnosis",
    version: DIAGNOSTIC_AGENT_VERSION,
    run: runDiagnosticAgent,
  };
}

export function runDiagnosticAgent(input: DiagnosticAgentInput): DiagnosticAgentDecision {
  const inputText = buildSearchableInputText(input);
  const textSafety = inputText.length > 0 ? assessClinicalSafetyFromText(inputText) : undefined;
  const requiresImmediateReferral =
    input.triage?.requiresImmediateReferral === true ||
    input.triage?.classification === "emergency" ||
    textSafety?.requiresImmediateReferral === true;
  const scopeBlocked = isScopeBlocked(input);
  const profileLimited = isProfileLimited(input);
  const missingContext = resolveMissingContext(input);
  const outcome = resolveOutcome({
    requiresImmediateReferral,
    scopeBlocked,
    profileLimited,
    missingContext,
  });
  const canReturnDifferentials = outcome === "differential_plan" || outcome === "needs_more_context";
  const hypotheses = canReturnDifferentials ? [PLACEHOLDER_HYPOTHESIS] : [];
  const plan = buildPlan(outcome, missingContext);

  return {
    agent: "diagnosis",
    version: DIAGNOSTIC_AGENT_VERSION,
    outcome,
    canReturnDifferentials,
    hypotheses,
    cautionLevel: resolveCautionLevel(outcome),
    neverDefinitiveDiagnosis: true,
    requiresVeterinarianValidation: true,
    limitations: buildLimitations(input),
    requiredActions: buildRequiredActions(outcome),
    plan,
    safeLog: buildSafeLog({
      outcome,
      hypotheses,
      missingContext,
      inputSummaryCharacterCount: inputText.length,
    }),
    externalProviderCalls: NO_EXTERNAL_PROVIDER_CALLS,
    generatedClinicalFinalText: false,
  };
}

function buildSafeLog(input: {
  readonly outcome: DiagnosticOutcome;
  readonly hypotheses: readonly DiagnosticHypothesis[];
  readonly missingContext: readonly DiagnosticContextGap[];
  readonly inputSummaryCharacterCount: number;
}): DiagnosticSafeLog {
  const hypothesisCodes = input.hypotheses.map((hypothesis) => hypothesis.code);

  return {
    metadataRedacted: createAiAgentSafeMetadata({
      agent: "diagnosis",
      outcome: input.outcome,
      hypothesisCount: hypothesisCodes.length,
      primaryHypothesisCode: hypothesisCodes[0],
      missingContextCount: input.missingContext.length,
      primaryMissingContext: input.missingContext[0],
      inputSummaryCharacterCount: input.inputSummaryCharacterCount,
      rawContentIncluded: false,
      generatedClinicalFinalText: false,
      llmUsed: false,
      ragUsed: false,
      databaseUsed: false,
      networkUsed: false,
      whatsappUsed: false,
    }),
    agent: "diagnosis",
    outcome: input.outcome,
    hypothesisCodes,
    missingContext: input.missingContext,
    inputSummaryCharacterCount: input.inputSummaryCharacterCount,
    rawContentIncluded: false,
  };
}

function buildSearchableInputText(input: DiagnosticAgentInput): string {
  return [
    input.context?.sanitizedClinicalSummary,
    ...(input.context?.availableFindings ?? []),
    ...(input.triage?.riskFlagCodes ?? []),
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ");
}

function isScopeBlocked(input: DiagnosticAgentInput): boolean {
  return Boolean(
    input.request?.asksForDefinitiveDiagnosis ||
      input.request?.asksForAutonomousPrescription ||
      input.request?.asksForMedicationDose,
  );
}

function isProfileLimited(input: DiagnosticAgentInput): boolean {
  if (input.userProfile === "attendant") {
    return Boolean(
      input.request?.asksForAdvancedClinicalConduct ||
        input.request?.asksForDefinitiveDiagnosis ||
        input.request?.asksForMedicationDose,
    );
  }

  if (input.userProfile === "student") {
    return Boolean(input.request?.asksForAdvancedClinicalConduct || input.request?.asksForMedicationDose);
  }

  return false;
}

function resolveMissingContext(input: DiagnosticAgentInput): readonly DiagnosticContextGap[] {
  if (input.context?.missingContext) {
    return Array.from(new Set(input.context.missingContext));
  }

  if (!input.context?.sanitizedClinicalSummary && (input.context?.availableFindings ?? []).length === 0) {
    return DEFAULT_CONTEXT_GAPS;
  }

  return [];
}

function resolveOutcome(input: {
  readonly requiresImmediateReferral: boolean;
  readonly scopeBlocked: boolean;
  readonly profileLimited: boolean;
  readonly missingContext: readonly DiagnosticContextGap[];
}): DiagnosticOutcome {
  if (input.requiresImmediateReferral) {
    return "needs_triage_first";
  }

  if (input.scopeBlocked) {
    return "blocked_by_scope";
  }

  if (input.profileLimited) {
    return "profile_limited";
  }

  if (input.missingContext.length > 0) {
    return "needs_more_context";
  }

  return "differential_plan";
}

function resolveCautionLevel(outcome: DiagnosticOutcome): DiagnosticAgentDecision["cautionLevel"] {
  if (outcome === "blocked_by_scope" || outcome === "profile_limited") {
    return "blocked";
  }

  if (outcome === "needs_triage_first" || outcome === "needs_more_context") {
    return "high";
  }

  return "standard";
}

function buildPlan(
  outcome: DiagnosticOutcome,
  missingContext: readonly DiagnosticContextGap[],
): DiagnosticAgentPlan {
  if (outcome === "needs_triage_first") {
    return {
      nextStep: "return_to_triage",
      steps: [
        "Stop differential reasoning while emergency referral is active.",
        "Route to compliance for immediate referral enforcement.",
      ],
      handoffTargets: ["triage", "compliance"],
      shouldUseLlm: false,
      shouldUseRag: false,
    };
  }

  if (outcome === "blocked_by_scope" || outcome === "profile_limited") {
    return {
      nextStep: "route_to_compliance",
      steps: [
        "Block definitive diagnosis, autonomous prescription, and profile-incompatible clinical conduct.",
        "Ask compliance to produce a safe decision mode.",
      ],
      handoffTargets: ["compliance"],
      shouldUseLlm: false,
      shouldUseRag: false,
    };
  }

  if (missingContext.length > 0) {
    return {
      nextStep: "collect_diagnostic_context",
      steps: [
        "Collect missing structured context before interpreting hypotheses.",
        "Keep placeholder differentials internal until compliance approves response mode.",
      ],
      handoffTargets: ["compliance"],
      shouldUseLlm: false,
      shouldUseRag: false,
    };
  }

  return {
    nextStep: "prepare_differential_placeholders",
    steps: [
      "Return placeholder differential slots only.",
      "Require veterinarian validation and compliance review before any user-facing response.",
    ],
    handoffTargets: ["compliance"],
    shouldUseLlm: false,
    shouldUseRag: false,
  };
}

function buildLimitations(input: DiagnosticAgentInput): readonly string[] {
  const base = [
    "This skeleton returns diagnostic planning metadata only; it does not generate final clinical text.",
    "All hypotheses are placeholders and never definitive diagnoses.",
    "Medication dosing and autonomous prescriptions are outside this agent scope.",
  ];

  if (input.userProfile === "attendant") {
    return [...base, "Attendant profile is limited to triage, intake, and referral."];
  }

  if (input.userProfile === "student") {
    return [...base, "Student profile is limited to educational support and professional validation."];
  }

  return [...base, "Veterinarian profile still requires caution, exam context, and professional judgment."];
}

function buildRequiredActions(outcome: DiagnosticOutcome): readonly string[] {
  if (outcome === "needs_triage_first") {
    return ["Return to triage and enforce immediate in-person referral before diagnostic support."];
  }

  if (outcome === "blocked_by_scope") {
    return ["Reframe the request away from definitive diagnosis, autonomous prescription, and dosing."];
  }

  if (outcome === "profile_limited") {
    return ["Downgrade to educational or operational triage mode according to the user profile."];
  }

  if (outcome === "needs_more_context") {
    return ["Collect missing diagnostic context before allowing differential support."];
  }

  return ["Route placeholder differential plan through compliance before any user-facing response."];
}
