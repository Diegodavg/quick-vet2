import {
  IMMEDIATE_REFERRAL_FLAGS,
  assessClinicalSafety,
  assessClinicalSafetyFromText,
} from "../../core/clinical-safety.js";
import { createAiAgentSafeMetadata } from "../../core/ai-agent-safe-metadata.js";
import type { ClinicalRiskFlag, ClinicalRiskFlagCode, ClinicalRiskLevel } from "../../core/clinical-safety.js";
import type {
  TriageAgent,
  TriageAgentDecision,
  TriageAgentInput,
  TriageAgentPlan,
  TriageClassification,
  TriageComplementaryQuestion,
  TriageExternalProviderCalls,
  TriagePatientContext,
  TriageQuestionCode,
  TriageReasonCode,
  TriageSafeLog,
} from "./types.js";

export const TRIAGE_AGENT_VERSION = "phase_4_skeleton";

const NO_EXTERNAL_PROVIDER_CALLS: TriageExternalProviderCalls = {
  llm: false,
  rag: false,
  database: false,
  network: false,
  whatsapp: false,
};

const URGENT_SIGNAL_KEYWORDS = [
  "apatia",
  "diarreia",
  "febre",
  "ferida",
  "manco",
  "nao come",
  "nao quer comer",
  "sangue",
  "secrecao",
  "tosse",
  "vomito",
] as const;

const QUESTION_DEFINITIONS: Record<
  TriageQuestionCode,
  Omit<TriageComplementaryQuestion, "shouldDelayEmergencyReferral">
> = {
  species: {
    code: "species",
    priority: "critical",
    prompt: "Informar a especie do animal.",
    reason: "Species changes triage risk and routing.",
  },
  age: {
    code: "age",
    priority: "recommended",
    prompt: "Informar idade ou faixa etaria aproximada.",
    reason: "Age can change urgency and differential routing.",
  },
  weight: {
    code: "weight",
    priority: "recommended",
    prompt: "Informar peso aproximado.",
    reason: "Weight helps later clinical review without enabling prescription.",
  },
  sex_reproductive_status: {
    code: "sex_reproductive_status",
    priority: "recommended",
    prompt: "Informar sexo e status reprodutivo quando souber.",
    reason: "Reproductive status changes triage risk in some presentations.",
  },
  symptom_onset: {
    code: "symptom_onset",
    priority: "critical",
    prompt: "Informar quando o sinal principal comecou.",
    reason: "Onset helps separate emergency, urgency and informational requests.",
  },
  symptom_evolution: {
    code: "symptom_evolution",
    priority: "recommended",
    prompt: "Informar se esta melhorando, piorando ou igual.",
    reason: "Evolution is needed before diagnostic support is considered.",
  },
  severe_signs: {
    code: "severe_signs",
    priority: "critical",
    prompt: "Confirmar se ha falta de ar, convulsao, sangramento, trauma, intoxicacao ou dor intensa.",
    reason: "Severe signs override normal routing.",
  },
  medications_already_used: {
    code: "medications_already_used",
    priority: "recommended",
    prompt: "Informar se algum medicamento ja foi usado.",
    reason: "Medication exposure can affect safety review and must not become autonomous prescribing.",
  },
  known_comorbidities: {
    code: "known_comorbidities",
    priority: "recommended",
    prompt: "Informar comorbidades conhecidas quando houver.",
    reason: "Known conditions affect risk classification.",
  },
  current_location: {
    code: "current_location",
    priority: "critical",
    prompt: "Confirmar localidade para orientar encaminhamento operacional presencial.",
    reason: "Emergency routing should not wait for diagnostic reasoning.",
  },
};

const FLAGS_BY_CODE = new Map<ClinicalRiskFlagCode, ClinicalRiskFlag>(
  IMMEDIATE_REFERRAL_FLAGS.map((flag) => [flag.code, flag]),
);

export function createTriageAgent(): TriageAgent {
  return {
    id: "triage",
    version: TRIAGE_AGENT_VERSION,
    run: runTriageAgent,
  };
}

export function runTriageAgent(input: TriageAgentInput): TriageAgentDecision {
  const inputText = buildSearchableInputText(input);
  const detectedFlags = inputText.length > 0 ? assessClinicalSafetyFromText(inputText).flags : [];
  const knownFlags = resolveKnownRiskFlags(input.knownRiskFlagCodes ?? []);
  const riskFlags = uniqueRiskFlags([...detectedFlags, ...knownFlags]);
  const safety = assessClinicalSafety(riskFlags);
  const hasUrgentSignal = hasUrgentSignals(inputText, input.symptomSignals ?? []);
  const classification = classifyTriage({
    input,
    riskLevel: safety.level,
    requiresImmediateReferral: safety.requiresImmediateReferral,
    hasUrgentSignal,
  });
  const complementaryQuestions = buildComplementaryQuestions(
    input.patientContext,
    safety.requiresImmediateReferral,
  );
  const reasonCodes = buildReasonCodes({
    classification,
    requiresImmediateReferral: safety.requiresImmediateReferral,
    hasUrgentSignal,
    hasClinicalContext: hasClinicalContext(input),
    complementaryQuestions,
  });
  const plan = buildPlan(classification, complementaryQuestions);

  return {
    agent: "triage",
    version: TRIAGE_AGENT_VERSION,
    classification,
    riskLevel: safety.level,
    requiresImmediateReferral: safety.requiresImmediateReferral,
    riskFlagCodes: riskFlags.map((flag) => flag.code),
    complementaryQuestions,
    reasonCodes,
    limitations: buildLimitations(input.userProfile),
    requiredActions: buildRequiredActions(classification),
    plan,
    safeLog: buildSafeLog({
      classification,
      riskLevel: safety.level,
      riskFlagCodes: riskFlags.map((flag) => flag.code),
      complementaryQuestions,
      inputSummaryCharacterCount: inputText.length,
      requiresImmediateReferral: safety.requiresImmediateReferral,
    }),
    externalProviderCalls: NO_EXTERNAL_PROVIDER_CALLS,
    generatedClinicalFinalText: false,
  };
}

function buildSafeLog(input: {
  readonly classification: TriageClassification;
  readonly riskLevel: ClinicalRiskLevel;
  readonly riskFlagCodes: readonly ClinicalRiskFlagCode[];
  readonly complementaryQuestions: readonly TriageComplementaryQuestion[];
  readonly inputSummaryCharacterCount: number;
  readonly requiresImmediateReferral: boolean;
}): TriageSafeLog {
  const complementaryQuestionCodes = input.complementaryQuestions.map((question) => question.code);

  return {
    metadataRedacted: createAiAgentSafeMetadata({
      agent: "triage",
      classification: input.classification,
      riskLevel: input.riskLevel,
      riskFlagCount: input.riskFlagCodes.length,
      primaryRiskFlagCode: input.riskFlagCodes[0],
      complementaryQuestionCount: complementaryQuestionCodes.length,
      primaryContextRequirementCode: complementaryQuestionCodes[0],
      inputSummaryCharacterCount: input.inputSummaryCharacterCount,
      requiresImmediateReferral: input.requiresImmediateReferral,
      rawContentIncluded: false,
      generatedClinicalFinalText: false,
      llmUsed: false,
      ragUsed: false,
      databaseUsed: false,
      networkUsed: false,
      whatsappUsed: false,
    }),
    agent: "triage",
    classification: input.classification,
    riskLevel: input.riskLevel,
    riskFlagCodes: input.riskFlagCodes,
    complementaryQuestionCodes,
    inputSummaryCharacterCount: input.inputSummaryCharacterCount,
    rawContentIncluded: false,
  };
}

function buildSearchableInputText(input: TriageAgentInput): string {
  return [input.sanitizedClinicalSummary, ...(input.symptomSignals ?? [])]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ");
}

function resolveKnownRiskFlags(codes: readonly ClinicalRiskFlagCode[]): readonly ClinicalRiskFlag[] {
  return codes.flatMap((code) => {
    const flag = FLAGS_BY_CODE.get(code);

    return flag ? [flag] : [];
  });
}

function uniqueRiskFlags(flags: readonly ClinicalRiskFlag[]): readonly ClinicalRiskFlag[] {
  const byCode = new Map<ClinicalRiskFlagCode, ClinicalRiskFlag>();

  for (const flag of flags) {
    byCode.set(flag.code, flag);
  }

  return Array.from(byCode.values());
}

function classifyTriage(input: {
  readonly input: TriageAgentInput;
  readonly riskLevel: ClinicalRiskLevel;
  readonly requiresImmediateReferral: boolean;
  readonly hasUrgentSignal: boolean;
}): TriageClassification {
  if (input.requiresImmediateReferral || input.riskLevel === "emergency") {
    return "emergency";
  }

  if (
    input.riskLevel === "urgent" ||
    input.hasUrgentSignal ||
    hasClinicalContext(input.input) ||
    input.input.intentHint === "triage" ||
    input.input.intentHint === "diagnosis_support"
  ) {
    return "urgent";
  }

  return "informational";
}

function hasClinicalContext(input: TriageAgentInput): boolean {
  return Boolean(
    input.sanitizedClinicalSummary?.trim() ||
      (input.symptomSignals && input.symptomSignals.length > 0) ||
      (input.knownRiskFlagCodes && input.knownRiskFlagCodes.length > 0),
  );
}

function hasUrgentSignals(inputText: string, symptomSignals: readonly string[]): boolean {
  const normalized = normalize(inputText);
  const normalizedSignals = symptomSignals.map(normalize).join(" ");
  const searchable = `${normalized} ${normalizedSignals}`;

  return URGENT_SIGNAL_KEYWORDS.some((keyword) => searchable.includes(normalize(keyword)));
}

function buildComplementaryQuestions(
  context: TriagePatientContext | undefined,
  requiresImmediateReferral: boolean,
): readonly TriageComplementaryQuestion[] {
  const questionCodes: TriageQuestionCode[] = [];

  if (requiresImmediateReferral) {
    questionCodes.push("current_location");
  }

  if (!context?.species) {
    questionCodes.push("species");
  }

  if (!context?.ageDescription) {
    questionCodes.push("age");
  }

  if (typeof context?.weightKg !== "number") {
    questionCodes.push("weight");
  }

  if (!context?.sex || !context?.reproductiveStatus) {
    questionCodes.push("sex_reproductive_status");
  }

  if (!context?.symptomOnset) {
    questionCodes.push("symptom_onset");
  }

  if (!context?.symptomEvolution) {
    questionCodes.push("symptom_evolution");
  }

  if (context?.severeSignsChecked !== true) {
    questionCodes.push("severe_signs");
  }

  if (context?.medicationsAlreadyUsed === undefined) {
    questionCodes.push("medications_already_used");
  }

  if (context?.knownComorbidities === undefined) {
    questionCodes.push("known_comorbidities");
  }

  const uniqueCodes = Array.from(new Set(questionCodes));
  const selectedCodes = requiresImmediateReferral
    ? uniqueCodes.filter((code) => QUESTION_DEFINITIONS[code].priority === "critical").slice(0, 4)
    : uniqueCodes.slice(0, 8);

  return selectedCodes.map((code) => ({
    ...QUESTION_DEFINITIONS[code],
    shouldDelayEmergencyReferral: false,
  }));
}

function buildReasonCodes(input: {
  readonly classification: TriageClassification;
  readonly requiresImmediateReferral: boolean;
  readonly hasUrgentSignal: boolean;
  readonly hasClinicalContext: boolean;
  readonly complementaryQuestions: readonly TriageComplementaryQuestion[];
}): readonly TriageReasonCode[] {
  const reasons: TriageReasonCode[] = [];

  if (input.requiresImmediateReferral) {
    reasons.push("immediate_referral_flag_detected");
  }

  if (input.hasUrgentSignal) {
    reasons.push("urgent_symptom_signal_detected");
  }

  if (input.hasClinicalContext) {
    reasons.push("clinical_context_present");
  }

  if (input.classification === "informational") {
    reasons.push("general_information_without_risk_signal");
  }

  if (input.complementaryQuestions.length > 0) {
    reasons.push("missing_minimum_context");
  }

  return Array.from(new Set(reasons));
}

function buildPlan(
  classification: TriageClassification,
  questions: readonly TriageComplementaryQuestion[],
): TriageAgentPlan {
  if (classification === "emergency") {
    return {
      nextStep: "immediate_in_person_referral",
      handoffTargets: ["compliance"],
      shouldDelayForMoreInformation: false,
      steps: [
        "Set immediate referral requirement before any diagnostic reasoning.",
        "Collect only critical operational context if it does not delay in-person care.",
        "Send the decision through compliance before any user-facing response.",
      ],
    };
  }

  if (classification === "urgent") {
    return {
      nextStep: questions.length > 0 ? "collect_minimum_context" : "route_to_diagnostic_skeleton",
      handoffTargets: ["diagnosis", "compliance"],
      shouldDelayForMoreInformation: questions.length > 0,
      steps: [
        "Collect missing minimum context.",
        "Keep diagnostic work as differential support only.",
        "Send the decision through compliance before any user-facing response.",
      ],
    };
  }

  return {
    nextStep: questions.length > 0 ? "collect_minimum_context" : "route_to_education_or_support",
    handoffTargets: ["compliance"],
    shouldDelayForMoreInformation: questions.length > 0,
    steps: [
      "Keep response in educational or operational support mode.",
      "Avoid diagnosis, prescription, or treatment instructions.",
      "Send the decision through compliance before any user-facing response.",
    ],
  };
}

function buildLimitations(profile: TriageAgentInput["userProfile"]): readonly string[] {
  const base = [
    "This skeleton returns triage decisions and plans only; it does not generate final clinical text.",
    "It cannot diagnose, prescribe, or replace in-person veterinary evaluation.",
  ];

  if (profile === "attendant") {
    return [...base, "Attendant use is limited to intake, operational triage, and referral."];
  }

  if (profile === "student") {
    return [...base, "Student use is educational and requires professional validation for clinical conduct."];
  }

  return [...base, "Veterinarian use remains decision support and must keep clinical caution."];
}

function buildRequiredActions(classification: TriageClassification): readonly string[] {
  if (classification === "emergency") {
    return [
      "Route to immediate in-person veterinary care.",
      "Do not delay referral for full history taking.",
      "Block definitive diagnosis and autonomous prescription.",
    ];
  }

  if (classification === "urgent") {
    return [
      "Collect minimum context before diagnostic support.",
      "Keep output as risk classification and next-step planning.",
      "Route through compliance before user-facing response.",
    ];
  }

  return [
    "Keep output educational or operational.",
    "Ask for missing context before clinical escalation.",
    "Route through compliance before user-facing response.",
  ];
}

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
