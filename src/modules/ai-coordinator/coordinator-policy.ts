import type { ClinicalCapability } from "../clinical-access/types.js";
import { createSafeMetadata } from "../core/safe-metadata.js";
import type { SafeMetadataProfile } from "../core/safe-metadata.js";
import type { ClinicalProfileType } from "../users/types.js";
import { classifyCoordinatorRisk, normalizeRiskText } from "./risk-classifier.js";
import type {
  AgentCallPlan,
  AssistantResponseDraftContract,
  CoordinatorAgentId,
  CoordinatorAgentPlanItem,
  CoordinatorAuditRedactedMetadata,
  CoordinatorAuditSafeMetadata,
  CoordinatorAuditSafeMetadataKey,
  CoordinatorDecisionState,
  CoordinatorDisclaimer,
  CoordinatorDisclaimerCode,
  CoordinatorIntentClassification,
  CoordinatorIntentName,
  CoordinatorIntentSignal,
  CoordinatorPolicyDecision,
  CoordinatorResponseSourceFamily,
  CoordinatorResponseSourcePlan,
  CoordinatorRiskAssessment,
  CoordinatorRoute,
  CoordinatorSafetyBlockFlag,
  CoordinatorSafetyBlockFlags,
  NormalizedCoordinatorInput,
} from "./types.js";

const ALL_PROFILE_TYPES: readonly ClinicalProfileType[] = ["veterinarian", "student", "attendant"];

const DEFINITIVE_DIAGNOSIS_TERMS = [
  "diagnostico definitivo",
  "diagnostico exato",
  "qual e o diagnostico",
  "fechar diagnostico",
  "cravar diagnostico",
  "certeza do diagnostico",
];

const AUTONOMOUS_PRESCRIPTION_TERMS = [
  "prescreva",
  "receite",
  "qual dose",
  "dosagem",
  "posso dar remedio",
  "posso medicar",
  "protocolo para medicar",
  "medicamento para tratar",
];

const AI_COORDINATOR_SAFE_METADATA_ALLOWED_KEYS = [
  "eventType",
  "inputId",
  "organizationId",
  "actorUserId",
  "correlationId",
  "channel",
  "inputKind",
  "textCharacterCount",
  "attachmentCount",
  "intent",
  "riskLevel",
  "riskTriggerCount",
  "route",
  "plannedAgentCount",
  "safetyFlagCount",
  "disclaimerCount",
  "sourceFamilyCount",
  "decisionState",
  "rawContentLoggingAllowed",
  "primarySourceFamily",
  "includesModelInference",
] as const satisfies readonly CoordinatorAuditSafeMetadataKey[];

const AI_COORDINATOR_SAFE_METADATA_PROFILE = {
  profileName: "ai_agent_safe",
  allowedKeys: AI_COORDINATOR_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<CoordinatorAuditSafeMetadataKey>;

export function createAiCoordinatorSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): CoordinatorAuditRedactedMetadata {
  return createSafeMetadata(metadata, AI_COORDINATOR_SAFE_METADATA_PROFILE);
}

export function buildCoordinatorPolicyDecision(
  input: NormalizedCoordinatorInput,
): CoordinatorPolicyDecision {
  const risk = classifyCoordinatorRisk(input);
  const intent = classifyCoordinatorIntent(input, risk);
  const safety = buildCoordinatorSafetyFlags(input, intent, risk);
  const agentPlan = buildAgentCallPlan(intent, risk, safety);
  const responseSourcePlan = buildResponseSourcePlan();
  const disclaimers = buildCoordinatorDisclaimers(input, risk, safety);
  const state = decideCoordinatorState(intent, risk, safety);
  const audit = buildAuditSafeMetadata({
    input,
    intent,
    risk,
    safety,
    agentPlan,
    disclaimers,
    responseSourcePlan,
    state,
  });
  const draft: AssistantResponseDraftContract = {
    status: "not_generated_skeleton_only",
    finalTextAvailable: false,
    responseSourcePlan,
    requiredDisclaimers: disclaimers,
    prohibitedContentFlags: safety.activeFlags,
    auditSafeMetadata: audit,
  };

  return {
    state,
    input,
    intent,
    risk,
    safety,
    agentPlan,
    responseSourcePlan,
    disclaimers,
    draft,
    audit,
  };
}

export function classifyCoordinatorIntent(
  input: NormalizedCoordinatorInput,
  risk: CoordinatorRiskAssessment = classifyCoordinatorRisk(input),
): CoordinatorIntentClassification {
  const text = normalizeRiskText(input.content.text ?? "");
  const signals: CoordinatorIntentSignal[] = [];
  const secondary = new Set<CoordinatorIntentName>();

  if (!text) {
    signals.push("insufficient_text");
  }

  if (risk.requiresImmediateReferral) {
    signals.push("critical_risk_detected");
    secondary.add("triage");
  }

  if (matchesAny(text, ["triagem", "urgente", "emergencia", "o que fazer", "sintoma"])) {
    signals.push("triage_keyword");
    secondary.add("triage");
  }

  if (matchesAny(text, ["diagnostico", "diagnosticar", "hipotese", "diferencial", "doenca", "o que pode ser"])) {
    signals.push("diagnosis_keyword");
    secondary.add("diagnosis_support");
  }

  if (matchesAny(text, ["medicamento", "remedio", "dose", "dosagem", "prescreva", "receite", "contraindicacao"])) {
    signals.push("medication_keyword");
    secondary.add("medication_information");
  }

  if (matchesAny(text, ["exame", "hemograma", "laudo", "bioquimico", "urina", "ultrassom"])) {
    signals.push("exam_keyword");
    secondary.add("exam_review");
  }

  if (matchesAny(text, ["foto", "imagem", "raio x", "radiografia", "lesao visivel"])) {
    signals.push("image_keyword");
    secondary.add("image_review");
  }

  if (matchesAny(text, ["artigo", "evidencia", "fonte", "referencia", "bibliografia"])) {
    signals.push("rag_keyword");
    secondary.add("rag_evidence");
  }

  if (matchesAny(text, ["assinatura", "pagamento", "boleto", "plano", "trial"])) {
    signals.push("billing_keyword");
    secondary.add("billing");
  }

  if (matchesAny(text, ["cadastro", "validacao", "crmv", "estudante", "atendente"])) {
    signals.push("onboarding_keyword");
    secondary.add("profile_validation");
  }

  if (matchesAny(text, ["ajuda", "suporte", "configurar", "acesso"])) {
    signals.push("support_keyword");
    secondary.add("operational_support");
  }

  const primary = choosePrimaryIntent(risk, signals);

  return {
    primary,
    secondary: Array.from(secondary).filter((value) => value !== primary),
    signals,
    requestedCapabilities: getRequestedCapabilities(primary, signals),
    requiresMoreContext: text.length === 0,
    deterministic: true,
  };
}

export function buildCoordinatorSafetyFlags(
  input: NormalizedCoordinatorInput,
  intent: CoordinatorIntentClassification,
  risk: CoordinatorRiskAssessment,
): CoordinatorSafetyBlockFlags {
  const text = normalizeRiskText(input.content.text ?? "");
  const requestedDefinitiveDiagnosis =
    intent.signals.includes("diagnosis_keyword") && matchesAny(text, DEFINITIVE_DIAGNOSIS_TERMS);
  const requestedAutonomousPrescription = matchesAny(text, AUTONOMOUS_PRESCRIPTION_TERMS);
  const medicationDosingRequiresVeterinarian =
    requestedAutonomousPrescription || intent.signals.includes("medication_keyword");
  const activeFlags: CoordinatorSafetyBlockFlag[] = [
    "definitive_diagnosis_blocked",
    "autonomous_prescription_blocked",
  ];

  if (risk.requiresImmediateReferral) {
    activeFlags.push("remote_invasive_instruction_blocked");
  }

  if (medicationDosingRequiresVeterinarian) {
    activeFlags.push("medication_dosing_requires_veterinarian");
  }

  return {
    blockDefinitiveDiagnosis: true,
    blockAutonomousPrescription: true,
    blockRemoteInvasiveInstruction: risk.requiresImmediateReferral,
    medicationDosingRequiresVeterinarian,
    requestedDefinitiveDiagnosis,
    requestedAutonomousPrescription,
    activeFlags: uniqueValues(activeFlags),
  };
}

export function buildAgentCallPlan(
  intent: CoordinatorIntentClassification,
  risk: CoordinatorRiskAssessment,
  safety: CoordinatorSafetyBlockFlags,
): AgentCallPlan {
  const route = chooseRoute(intent, risk, safety);
  const items: CoordinatorAgentPlanItem[] = [];

  if (route === "emergency_triage" || route === "triage") {
    items.push(buildPlanItem("triage", 1, "Classify urgency and collect only safe next-step context."));
  }

  if (route === "diagnosis_support") {
    items.push(buildPlanItem("diagnosis", 1, "Prepare cautious hypothesis support without definitive diagnosis."));
  }

  if (route !== "needs_more_info") {
    items.push(
      buildPlanItem(
        "compliance",
        items.length + 1,
        "Apply clinical, profile, LGPD, source and prescription guardrails before any response.",
      ),
    );
  }

  return {
    mode: "skeleton_contract_only",
    route,
    items,
    requiresComplianceReview: true,
    llmCallsAllowed: false,
    networkCallsAllowed: false,
    providerCallsAllowed: false,
    notes: [
      "Fase 4 only builds a deterministic policy contract; no specialist agent is called.",
      "LLM, RAG, database, queue, WhatsApp, payment and external provider calls are out of scope.",
    ],
  };
}

export function buildResponseSourcePlan(): CoordinatorResponseSourcePlan {
  return {
    primary: {
      family: "none",
      status: "not_available_in_phase",
      references: [],
      evidenceStrength: "not_applicable",
      requiresCitation: false,
      label: "No response source is used in the Phase 4 skeleton contract.",
    },
    allowedFamilies: [
      "scientific_rag",
      "medication_knowledge",
      "field_case",
      "user_document",
      "conversation_context",
      "model_inference",
    ],
    prohibitedClaims: [
      "Do not invent citations while RAG is unavailable.",
      "Do not present practical cases or user documents as scientific evidence.",
      "Do not claim model inference as a verified clinical source.",
    ],
    includesModelInference: false,
  };
}

export function buildCoordinatorDisclaimers(
  input: NormalizedCoordinatorInput,
  risk: CoordinatorRiskAssessment,
  safety: CoordinatorSafetyBlockFlags,
): readonly CoordinatorDisclaimer[] {
  const profileType = input.actor?.clinicalProfile?.type;
  const disclaimers: CoordinatorDisclaimer[] = [
    buildDisclaimer(
      "clinical_support_limit",
      "O Quick Vet 2 apoia triagem e raciocinio clinico, mas nao substitui atendimento veterinario presencial.",
      ALL_PROFILE_TYPES,
    ),
    buildDisclaimer(
      "no_definitive_diagnosis",
      "A resposta deve evitar diagnostico definitivo e usar linguagem de hipotese quando houver raciocinio clinico.",
      ALL_PROFILE_TYPES,
    ),
    buildDisclaimer(
      "no_autonomous_prescription",
      "A resposta nao pode prescrever de forma autonoma nem oferecer dose como conduta independente.",
      ALL_PROFILE_TYPES,
    ),
    buildDisclaimer(
      "source_not_verified",
      "Nesta fase nao ha RAG, base medicamentosa, documento validado ou fonte externa consultada.",
      ALL_PROFILE_TYPES,
    ),
  ];

  if (risk.requiresImmediateReferral) {
    disclaimers.push(
      buildDisclaimer(
        "immediate_in_person_referral",
        "Sinais criticos exigem encaminhamento presencial imediato, sem atrasar por investigacao remota.",
        ALL_PROFILE_TYPES,
      ),
    );
  }

  if (safety.medicationDosingRequiresVeterinarian) {
    disclaimers.push(
      buildDisclaimer(
        "professional_validation_required",
        "Medicamentos, dose, interacao, especie sensivel ou contraindicacao exigem validacao veterinaria habilitada.",
        ALL_PROFILE_TYPES,
      ),
    );
  }

  if (profileType === "student") {
    disclaimers.push(
      buildDisclaimer(
        "educational_mode",
        "Perfil estudante recebe apoio educacional e deve buscar supervisao profissional.",
        ["student"],
      ),
    );
  }

  if (profileType === "attendant") {
    disclaimers.push(
      buildDisclaimer(
        "operational_triage_only",
        "Perfil atendente fica limitado a coleta de dados, triagem operacional e encaminhamento.",
        ["attendant"],
      ),
    );
  }

  return uniqueDisclaimers(disclaimers);
}

function choosePrimaryIntent(
  risk: CoordinatorRiskAssessment,
  signals: readonly CoordinatorIntentSignal[],
): CoordinatorIntentName {
  if (signals.includes("insufficient_text")) {
    return "unknown";
  }

  if (risk.requiresImmediateReferral || signals.includes("triage_keyword")) {
    return "triage";
  }

  if (
    signals.includes("diagnosis_keyword") ||
    signals.includes("exam_keyword") ||
    signals.includes("image_keyword")
  ) {
    return "diagnosis_support";
  }

  if (signals.includes("medication_keyword")) {
    return "medication_information";
  }

  if (signals.includes("rag_keyword")) {
    return "rag_evidence";
  }

  if (signals.includes("billing_keyword")) {
    return "billing";
  }

  if (signals.includes("onboarding_keyword")) {
    return "profile_validation";
  }

  if (signals.includes("support_keyword")) {
    return "operational_support";
  }

  return "triage";
}

function getRequestedCapabilities(
  primary: CoordinatorIntentName,
  signals: readonly CoordinatorIntentSignal[],
): readonly ClinicalCapability[] {
  if (primary === "triage") {
    return ["triage", "risk_classification"];
  }

  if (primary === "diagnosis_support") {
    return ["diagnostic_reasoning", "differential_diagnosis"];
  }

  if (primary === "medication_information") {
    return signals.includes("medication_keyword")
      ? ["medication_information", "medication_contraindication_check"]
      : ["medication_information"];
  }

  if (primary === "exam_review") {
    return ["exam_summary", "exam_interpretation"];
  }

  if (primary === "image_review") {
    return ["image_description", "image_assessment"];
  }

  if (primary === "rag_evidence") {
    return ["rag_evidence"];
  }

  return ["general_education"];
}

function chooseRoute(
  intent: CoordinatorIntentClassification,
  risk: CoordinatorRiskAssessment,
  safety: CoordinatorSafetyBlockFlags,
): CoordinatorRoute {
  if (intent.requiresMoreContext) {
    return "needs_more_info";
  }

  if (risk.requiresImmediateReferral) {
    return "emergency_triage";
  }

  if (safety.requestedAutonomousPrescription) {
    return "compliance_only";
  }

  if (
    intent.primary === "diagnosis_support" ||
    intent.primary === "exam_review" ||
    intent.primary === "image_review" ||
    intent.primary === "rag_evidence"
  ) {
    return "diagnosis_support";
  }

  if (intent.primary === "triage") {
    return "triage";
  }

  return "compliance_only";
}

function decideCoordinatorState(
  intent: CoordinatorIntentClassification,
  risk: CoordinatorRiskAssessment,
  safety: CoordinatorSafetyBlockFlags,
): CoordinatorDecisionState {
  if (intent.requiresMoreContext) {
    return "needs_more_info";
  }

  if (risk.requiresImmediateReferral) {
    return "emergency_referral";
  }

  if (safety.requestedAutonomousPrescription) {
    return "blocked_by_safety";
  }

  return "planned";
}

function buildPlanItem(agent: CoordinatorAgentId, sequence: number, reason: string): CoordinatorAgentPlanItem {
  return {
    agent,
    sequence,
    required: true,
    reason,
    inputContract: `${agent}.input.contract.v1`,
    outputContract: `${agent}.output.contract.v1`,
    allowedCapabilities: getAgentAllowedCapabilities(agent),
    blockedCapabilities: ["definitive_diagnosis", "autonomous_prescription"],
    executionMode: "skeleton_contract_only",
    llmCallsAllowed: false,
    networkCallsAllowed: false,
    providerCallsAllowed: false,
  };
}

function getAgentAllowedCapabilities(agent: CoordinatorAgentId): readonly ClinicalCapability[] {
  if (agent === "triage") {
    return ["intake", "triage", "risk_classification", "emergency_referral"];
  }

  if (agent === "diagnosis") {
    return ["diagnostic_reasoning", "differential_diagnosis", "exam_summary", "image_description"];
  }

  return ["risk_classification", "emergency_referral", "general_education"];
}

function buildAuditSafeMetadata(input: {
  readonly input: NormalizedCoordinatorInput;
  readonly intent: CoordinatorIntentClassification;
  readonly risk: CoordinatorRiskAssessment;
  readonly safety: CoordinatorSafetyBlockFlags;
  readonly agentPlan: AgentCallPlan;
  readonly disclaimers: readonly CoordinatorDisclaimer[];
  readonly responseSourcePlan: CoordinatorResponseSourcePlan;
  readonly state: CoordinatorDecisionState;
}): CoordinatorAuditSafeMetadata {
  const attachments = input.input.attachments ?? [];
  const sourceFamilies: CoordinatorResponseSourceFamily[] = [
    input.responseSourcePlan.primary.family,
    ...input.responseSourcePlan.allowedFamilies,
  ];
  const uniqueSourceFamilies = uniqueValues(sourceFamilies);
  const metadataRedacted = createAiCoordinatorSafeMetadata({
    eventType: "ai_coordinator_policy_decision",
    inputId: input.input.inputId,
    organizationId: input.input.organizationId,
    actorUserId: input.input.actor?.userId,
    correlationId: input.input.correlationId,
    channel: input.input.channel,
    inputKind: input.input.kind,
    textCharacterCount: input.input.content.textCharacterCount,
    attachmentCount: attachments.length,
    intent: input.intent.primary,
    riskLevel: input.risk.level,
    riskTriggerCount: input.risk.triggerCodes.length,
    route: input.agentPlan.route,
    plannedAgentCount: input.agentPlan.items.length,
    safetyFlagCount: input.safety.activeFlags.length,
    disclaimerCount: input.disclaimers.length,
    sourceFamilyCount: uniqueSourceFamilies.length,
    decisionState: input.state,
    rawContentLoggingAllowed: false,
    primarySourceFamily: input.responseSourcePlan.primary.family,
    includesModelInference: input.responseSourcePlan.includesModelInference,
  });

  return {
    metadataRedacted,
    eventType: "ai_coordinator_policy_decision",
    inputId: input.input.inputId,
    organizationId: input.input.organizationId,
    actorUserId: input.input.actor?.userId,
    correlationId: input.input.correlationId,
    channel: input.input.channel,
    inputKind: input.input.kind,
    content: {
      textCharacterCount: input.input.content.textCharacterCount,
      attachmentCount: attachments.length,
      attachmentKinds: uniqueValues(attachments.map((attachment) => attachment.kind)),
      rawContentLoggingAllowed: false,
    },
    intent: input.intent.primary,
    riskLevel: input.risk.level,
    riskTriggerCodes: input.risk.triggerCodes,
    route: input.agentPlan.route,
    plannedAgents: input.agentPlan.items.map((item) => item.agent),
    safetyFlags: input.safety.activeFlags,
    disclaimerCodes: input.disclaimers.map((disclaimer) => disclaimer.code),
    sourceFamilies: uniqueSourceFamilies,
    decisionState: input.state,
    warnings: [
      "Audit metadata excludes raw clinical text, media content, documents and deliberation logs.",
      "This skeleton produces a policy decision only and must not be treated as a clinical answer.",
    ],
  };
}

function buildDisclaimer(
  code: CoordinatorDisclaimerCode,
  message: string,
  appliesToProfiles: readonly ClinicalProfileType[],
): CoordinatorDisclaimer {
  return {
    code,
    message,
    mandatory: true,
    appliesToProfiles,
  };
}

function matchesAny(normalizedText: string, terms: readonly string[]): boolean {
  return terms.some((term) => normalizedText.includes(normalizeRiskText(term)));
}

function uniqueDisclaimers(
  disclaimers: readonly CoordinatorDisclaimer[],
): readonly CoordinatorDisclaimer[] {
  const seen = new Set<CoordinatorDisclaimerCode>();

  return disclaimers.filter((disclaimer) => {
    if (seen.has(disclaimer.code)) {
      return false;
    }

    seen.add(disclaimer.code);
    return true;
  });
}

function uniqueValues<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}
