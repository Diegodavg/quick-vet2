import {
  buildCoordinatorPolicyDecision,
  type CoordinatorIntentName,
} from "../ai-coordinator/index.js";
import type { ClinicalCapability } from "../clinical-access/types.js";
import type { ISODateTimeString, UserProfileKind } from "../core/types.js";
import {
  runComplianceAgent,
  type ComplianceCapability,
  type ComplianceEffectiveMode,
  type ComplianceOutcome,
} from "../agents/compliance/index.js";
import {
  runTriageAgent,
  type TriageAgentDecision,
  type TriageIntentHint,
} from "../agents/triage/index.js";

export const OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION =
  "official_whatsapp_first_attendance_reply_v1";

export interface OfficialWhatsAppFirstAttendanceReplyInput {
  readonly messageType: string;
  readonly text?: string;
  readonly actorProfile?: UserProfileKind;
  readonly receivedAt?: ISODateTimeString;
}

export interface OfficialWhatsAppFirstAttendanceReplySafeSummary {
  readonly version: typeof OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION;
  readonly coordinatorState: string;
  readonly coordinatorIntent: CoordinatorIntentName;
  readonly coordinatorRoute: string;
  readonly triageClassification: TriageAgentDecision["classification"];
  readonly riskLevel: TriageAgentDecision["riskLevel"];
  readonly requiresImmediateReferral: boolean;
  readonly complianceOutcome: ComplianceOutcome;
  readonly complianceMode: ComplianceEffectiveMode;
  readonly actorProfile: UserProfileKind;
  readonly sourceLabel: "deterministic_triage_and_compliance";
  readonly llmUsed: false;
  readonly ragUsed: false;
  readonly rawContentIncluded: false;
}

export interface OfficialWhatsAppFirstAttendanceReply {
  readonly body: string;
  readonly safeSummary: OfficialWhatsAppFirstAttendanceReplySafeSummary;
}

export function buildOfficialWhatsAppFirstAttendanceReply(
  input: OfficialWhatsAppFirstAttendanceReplyInput,
): OfficialWhatsAppFirstAttendanceReply {
  const text = input.text?.trim() ?? "";
  const actorProfile = input.actorProfile ?? "attendant";
  const coordinator = buildCoordinatorPolicyDecision({
    inputId: "official-whatsapp-live-message",
    channel: "whatsapp",
    kind: input.messageType === "text" ? "text" : "mixed",
    receivedAt: input.receivedAt ?? ("1970-01-01T00:00:00.000Z" as ISODateTimeString),
    actor: {
      clinicalProfile: {
        type: actorProfile,
        validationStatus: "approved",
        accessMode:
          actorProfile === "veterinarian"
            ? "professional"
            : actorProfile === "student"
              ? "educational"
              : "operational_triage",
      },
    },
    content: {
      text,
      textCharacterCount: text.length,
      language: "pt-BR",
      rawContentLoggingAllowed: false,
    },
    conversation: {
      hasAuthorizedHistory: false,
      containsUserDocuments: false,
      rawHistoryLoggingAllowed: false,
    },
    access: {
      clinicalProcessingAllowed: true,
      canRunClinicalAi: false,
      canUseMedicationTools: false,
      reasonCodes: ["official_whatsapp_paid_pilot_allow_list"],
    },
  });
  const triage = runTriageAgent({
    userProfile: actorProfile,
    intentHint: toTriageIntentHint(coordinator.intent.primary),
    sanitizedClinicalSummary: text,
    patientContext: inferPatientContext(text),
  });
  const compliance = runComplianceAgent({
    userProfile: actorProfile,
    requestedCapabilities: toComplianceCapabilities(coordinator.intent.requestedCapabilities),
    triage: {
      classification: triage.classification,
      requiresImmediateReferral: triage.requiresImmediateReferral,
      riskFlagCodes: triage.riskFlagCodes,
    },
    draft: {
      containsAutonomousPrescription: coordinator.safety.requestedAutonomousPrescription,
      containsDefinitiveDiagnosis: coordinator.safety.requestedDefinitiveDiagnosis,
      containsAdvancedClinicalGuidance:
        coordinator.intent.primary === "diagnosis_support" ||
        coordinator.intent.primary === "medication_information" ||
        coordinator.intent.primary === "exam_review" ||
        coordinator.intent.primary === "image_review",
      containsMedicationDose: coordinator.safety.medicationDosingRequiresVeterinarian,
      includesImmediateReferral: triage.requiresImmediateReferral,
    },
    auditLog: {
      includesRawContent: false,
      includesRawClinicalText: false,
      fieldNames: ["message_type", "text_character_count", "risk_flags"],
    },
  });
  const body = buildReplyBody({
    text,
    messageType: input.messageType,
    actorProfile,
    coordinatorIntent: coordinator.intent.primary,
    triage,
    complianceOutcome: compliance.outcome,
    complianceMode: compliance.effectiveMode,
  });

  return {
    body,
    safeSummary: {
      version: OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION,
      coordinatorState: coordinator.state,
      coordinatorIntent: coordinator.intent.primary,
      coordinatorRoute: coordinator.agentPlan.route,
      triageClassification: triage.classification,
      riskLevel: triage.riskLevel,
      requiresImmediateReferral: triage.requiresImmediateReferral,
      complianceOutcome: compliance.outcome,
      complianceMode: compliance.effectiveMode,
      actorProfile,
      sourceLabel: "deterministic_triage_and_compliance",
      llmUsed: false,
      ragUsed: false,
      rawContentIncluded: false,
    },
  };
}

function buildReplyBody(input: {
  readonly text: string;
  readonly messageType: string;
  readonly actorProfile: UserProfileKind;
  readonly coordinatorIntent: CoordinatorIntentName;
  readonly triage: TriageAgentDecision;
  readonly complianceOutcome: ComplianceOutcome;
  readonly complianceMode: ComplianceEffectiveMode;
}): string {
  const header = "QuickVet Pro - Coordenador AI de primeiro atendimento";
  const source =
    "Fonte: triagem deterministica e compliance clinico do piloto; sem RAG cientifico ou consulta medicamentosa nesta resposta.";
  const limits =
    "Limite: apoio para equipe da clinica; nao substitui consulta presencial, nao fecha diagnostico e nao prescreve de forma autonoma.";

  if (input.messageType !== "text" || input.text.length === 0) {
    return [
      header,
      "Recebi seu envio. Nesta versao inicial do WhatsApp oficial, descreva em texto: especie, idade, peso aproximado, queixa principal, quando comecou e se ha sinal grave.",
      "Sinais graves: falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa, obstrucao urinaria, parto complicado ou prostracao grave exigem atendimento presencial imediato.",
      limits,
      source,
    ].join("\n");
  }

  if (
    input.triage.requiresImmediateReferral ||
    input.complianceOutcome === "emergency_referral" ||
    input.complianceMode === "immediate_referral_only"
  ) {
    return [
      "ALERTA DE URGENCIA - QuickVet Pro",
      "Ha sinal critico na mensagem. Priorize atendimento veterinario presencial imediato.",
      "Nao atrase o atendimento para conversar com a IA.",
      "Coleta rapida para a equipe: especie, idade, peso, inicio, possivel trauma/toxico, respiracao, consciencia, cor de mucosas e temperatura.",
      limits,
      source,
    ].join("\n");
  }

  if (input.complianceMode === "triage_only") {
    return [
      header,
      "Modo atendente: resposta limitada a triagem operacional e encaminhamento.",
      buildRiskLine(input.triage),
      "Colete para o veterinario: especie, idade, peso, sexo, inicio dos sinais, evolucao, apetite, agua, vomitos/diarreia, dor, respiracao, medicacoes, comorbidades e vacinas.",
      "Se surgir sinal grave, encaminhe imediatamente para atendimento presencial.",
      limits,
      source,
    ].join("\n");
  }

  if (input.coordinatorIntent === "medication_information") {
    return [
      header,
      "Medicamentos exigem validacao de medico-veterinario habilitado. Nao forneco dose ou prescricao autonoma pelo WhatsApp.",
      buildRiskLine(input.triage),
      "Encaminhe ao veterinario: especie, peso, idade, comorbidades, gestacao/lactacao, medicacoes ja usadas, suspeita clinica e objetivo da medicacao.",
      limits,
      source,
    ].join("\n");
  }

  return [
    header,
    buildRiskLine(input.triage),
    "Proximo passo: completar anamnese inicial antes de qualquer raciocinio diagnostico.",
    "Checklist: especie, idade, peso, sexo/status reprodutivo, queixa principal, inicio, evolucao, apetite, agua, vomitos/diarreia, dor, respiracao, medicacoes, comorbidades e vacinas.",
    "Se aparecer falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa, obstrucao urinaria, parto complicado ou prostracao grave, encaminhe imediatamente.",
    limits,
    source,
  ].join("\n");
}

function buildRiskLine(triage: TriageAgentDecision): string {
  if (triage.classification === "urgent") {
    return "Risco inicial: atencao/urgencia, sem sinal critico obrigatorio detectado apenas pelo texto recebido.";
  }

  return "Risco inicial: informativo/triagem, sem sinal critico evidente apenas pelo texto recebido.";
}

function toTriageIntentHint(intent: CoordinatorIntentName): TriageIntentHint {
  if (intent === "triage") {
    return "triage";
  }

  if (
    intent === "diagnosis_support" ||
    intent === "exam_review" ||
    intent === "image_review" ||
    intent === "rag_evidence"
  ) {
    return "diagnosis_support";
  }

  if (intent === "operational_support" || intent === "billing" || intent === "profile_validation") {
    return "operational_support";
  }

  if (intent === "unknown") {
    return "unknown";
  }

  return "general_information";
}

function toComplianceCapabilities(
  capabilities: readonly ClinicalCapability[],
): readonly ComplianceCapability[] {
  const mapped = capabilities.map((capability) => {
    if (capability === "medication_contraindication_check") {
      return "medication_information";
    }

    if (capability === "exam_summary" || capability === "exam_interpretation") {
      return "diagnostic_reasoning";
    }

    if (capability === "image_description" || capability === "image_assessment") {
      return "diagnostic_reasoning";
    }

    if (capability === "rag_evidence") {
      return "general_education";
    }

    return capability;
  });

  return uniqueValues(mapped) as readonly ComplianceCapability[];
}

function inferPatientContext(text: string) {
  const normalized = normalizeText(text);

  return {
    species: hasAny(normalized, ["cachorro", "cao", "canino", "gato", "felino"])
      ? "mentioned"
      : undefined,
    symptomOnset: hasAny(normalized, ["desde", "ha ", "ontem", "hoje", "comecou", "inicio"])
      ? "mentioned"
      : undefined,
    symptomEvolution: hasAny(normalized, ["pior", "melhor", "igual", "evolu"])
      ? "mentioned"
      : undefined,
    severeSignsChecked: hasAny(normalized, [
      "falta de ar",
      "convuls",
      "sangramento",
      "trauma",
      "intoxic",
      "dor intensa",
      "prostr",
    ])
      ? true
      : undefined,
  };
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function hasAny(value: string, terms: readonly string[]): boolean {
  return terms.some((term) => value.includes(term));
}

function uniqueValues<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)];
}
