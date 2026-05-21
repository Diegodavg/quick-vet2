import { buildCoordinatorPolicyDecision } from "../ai-coordinator/index.js";
import type {
  CoordinatorDecisionState,
  CoordinatorIntentName,
  CoordinatorInputKind,
  CoordinatorRoute,
  NormalizedCoordinatorInput,
} from "../ai-coordinator/index.js";
import {
  decideClinicalAccess,
  getClinicalAuthorityLevel,
} from "../clinical-access/index.js";
import type {
  BillingTrialGateResult,
  ClinicalAccessDecision,
  ClinicalAuthorityLevel,
  ClinicalCapability,
} from "../clinical-access/index.js";
import {
  classifyMessageConsumption,
  type MessageConsumptionDecision,
} from "../core/trial-policy.js";
import type {
  ISODateTimeString,
  MediaKind,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { MembershipRole } from "../organizations/types.js";
import type {
  ClinicalAccessMode,
  ClinicalProfileType,
  ProfileValidationStatus,
} from "../users/types.js";
import type { WhatsAppInboundEventType } from "./types.js";

export type LocalWhatsAppAiSimulatorVersion = "local_whatsapp_ai_simulator_v1";

export type LocalWhatsAppBillingState =
  | "active_trial"
  | "active_subscription"
  | "trial_expired"
  | "payment_required";

export interface LocalWhatsAppAiSimulationInput {
  readonly text: string;
  readonly profileType: ClinicalProfileType;
  readonly profileValidationStatus?: ProfileValidationStatus;
  readonly billingState?: LocalWhatsAppBillingState;
  readonly mediaKind?: MediaKind;
  readonly receivedAt?: ISODateTimeString;
}

export interface LocalProviderCallFlags {
  readonly whatsapp: false;
  readonly llm: false;
  readonly rag: false;
  readonly database: false;
  readonly payment: false;
  readonly network: false;
}

export interface LocalWhatsAppAiSimulationSummary {
  readonly version: LocalWhatsAppAiSimulatorVersion;
  readonly visibleMode: "local_preview_only";
  readonly providerCalls: LocalProviderCallFlags;
  readonly inbound: {
    readonly channel: "whatsapp";
    readonly eventType: WhatsAppInboundEventType;
    readonly textCharacterCount: number;
    readonly rawContentLoggingAllowed: false;
  };
  readonly coordinator: {
    readonly state: CoordinatorDecisionState;
    readonly intent: CoordinatorIntentName;
    readonly route: CoordinatorRoute;
    readonly riskLevel: string;
    readonly requiresImmediateReferral: boolean;
    readonly plannedAgents: readonly string[];
    readonly disclaimerCodes: readonly string[];
  };
  readonly access: {
    readonly outcome: ClinicalAccessDecision["outcome"];
    readonly authorityLevel: ClinicalAuthorityLevel;
    readonly effectiveCapability?: ClinicalCapability;
    readonly canRunClinicalAi: boolean;
    readonly canUseMedicationTools: boolean;
    readonly reasonCodes: readonly string[];
  };
  readonly trialConsumption: {
    readonly shouldCount: boolean;
    readonly category: MessageConsumptionDecision["category"];
  };
  readonly outbound: {
    readonly wouldSendToWhatsApp: false;
    readonly reason: "local_preview_without_provider";
  };
  readonly safeAudit: {
    readonly rawClinicalTextIncluded: false;
    readonly textCharacterCount: number;
    readonly riskTriggerCount: number;
    readonly responseStored: false;
  };
}

export interface LocalWhatsAppAiSimulationResult {
  readonly summary: LocalWhatsAppAiSimulationSummary;
  readonly assistantMessage: string;
  readonly disclaimers: readonly string[];
  readonly nextActions: readonly string[];
}

const FIXTURE_ORGANIZATION_ID = "org_local_whatsapp_ai_simulator" as OrganizationId;
const FIXTURE_USER_ID = "user_local_whatsapp_ai_simulator" as UserId;

const PROVIDER_FREE_FLAGS: LocalProviderCallFlags = {
  whatsapp: false,
  llm: false,
  rag: false,
  database: false,
  payment: false,
  network: false,
};

export function runLocalWhatsAppAiSimulation(
  input: LocalWhatsAppAiSimulationInput,
): LocalWhatsAppAiSimulationResult {
  const normalizedInput = buildCoordinatorInput(input);
  const coordinatorDecision = buildCoordinatorPolicyDecision(normalizedInput);
  const requestedCapability = selectRequestedCapability(coordinatorDecision);
  const accessDecision = decideClinicalAccess({
    membershipRole: resolveMembershipRole(input.profileType),
    clinicalProfile: normalizedInput.actor?.clinicalProfile,
    requestedCapability,
    referral: {
      requiresImmediateReferral: coordinatorDecision.risk.requiresImmediateReferral,
      source: "clinical_safety",
      flags: coordinatorDecision.risk.triggerCodes,
    },
    billingGate: buildBillingGate(input.billingState ?? "active_trial"),
  });
  const consumption = classifyMessageConsumption({
    direction: "inbound",
    mediaKind: input.mediaKind ?? "text",
    isUserInitiated: true,
    isClinicalOrOperationalRequest: true,
  });
  const assistantMessage = buildVisibleAssistantMessage({
    accessDecision,
    coordinatorState: coordinatorDecision.state,
    intent: coordinatorDecision.intent.primary,
    profileType: input.profileType,
    requestedCapability,
    riskLabels: coordinatorDecision.risk.signals.map((signal) => signal.label),
  });
  const disclaimers = coordinatorDecision.disclaimers.map((disclaimer) => disclaimer.message);
  const nextActions = buildNextActions(accessDecision, coordinatorDecision.state, input.profileType);

  return {
    summary: {
      version: "local_whatsapp_ai_simulator_v1",
      visibleMode: "local_preview_only",
      providerCalls: PROVIDER_FREE_FLAGS,
      inbound: {
        channel: "whatsapp",
        eventType: resolveInboundEventType(input.mediaKind ?? "text"),
        textCharacterCount: input.text.length,
        rawContentLoggingAllowed: false,
      },
      coordinator: {
        state: coordinatorDecision.state,
        intent: coordinatorDecision.intent.primary,
        route: coordinatorDecision.agentPlan.route,
        riskLevel: coordinatorDecision.risk.level,
        requiresImmediateReferral: coordinatorDecision.risk.requiresImmediateReferral,
        plannedAgents: coordinatorDecision.agentPlan.items.map((item) => item.agent),
        disclaimerCodes: coordinatorDecision.disclaimers.map((disclaimer) => disclaimer.code),
      },
      access: {
        outcome: accessDecision.outcome,
        authorityLevel: accessDecision.authorityLevel,
        effectiveCapability: accessDecision.effectiveCapability,
        canRunClinicalAi: accessDecision.canRunClinicalAi,
        canUseMedicationTools: accessDecision.canUseMedicationTools,
        reasonCodes: accessDecision.reasonCodes,
      },
      trialConsumption: {
        shouldCount: consumption.shouldCount,
        category: consumption.category,
      },
      outbound: {
        wouldSendToWhatsApp: false,
        reason: "local_preview_without_provider",
      },
      safeAudit: {
        rawClinicalTextIncluded: false,
        textCharacterCount: input.text.length,
        riskTriggerCount: coordinatorDecision.risk.triggerCodes.length,
        responseStored: false,
      },
    },
    assistantMessage,
    disclaimers,
    nextActions,
  };
}

function buildCoordinatorInput(
  input: LocalWhatsAppAiSimulationInput,
): NormalizedCoordinatorInput {
  const profileStatus = input.profileValidationStatus ?? "approved";
  const accessMode = resolveAccessMode(input.profileType, profileStatus);
  const authorityLevel = getClinicalAuthorityLevel({
    type: input.profileType,
    validationStatus: profileStatus,
    accessMode,
  });

  return {
    inputId: "local-whatsapp-ai-simulator-input",
    channel: "whatsapp",
    kind: resolveCoordinatorInputKind(input.mediaKind ?? "text"),
    receivedAt: input.receivedAt ?? (new Date().toISOString() as ISODateTimeString),
    organizationId: FIXTURE_ORGANIZATION_ID,
    correlationId: "local-whatsapp-ai-simulator-correlation",
    actor: {
      userId: FIXTURE_USER_ID,
      membershipRole: resolveMembershipRole(input.profileType),
      clinicalProfile: {
        type: input.profileType,
        validationStatus: profileStatus,
        accessMode,
        authorityLevel,
      },
    },
    content: {
      text: input.text,
      textCharacterCount: input.text.length,
      language: "pt-BR",
      rawContentLoggingAllowed: false,
    },
    attachments: input.mediaKind && input.mediaKind !== "text"
      ? [
          {
            kind: resolveAttachmentKind(input.mediaKind),
            count: 1,
            hasExtractedText: false,
            rawContentLoggingAllowed: false,
          },
        ]
      : [],
    conversation: {
      messageCount: 1,
      hasAuthorizedHistory: false,
      containsUserDocuments: false,
      rawHistoryLoggingAllowed: false,
    },
    access: {
      clinicalProcessingAllowed: profileStatus === "approved",
      authorityLevel,
      requiresImmediateReferral: false,
      canRunClinicalAi: profileStatus === "approved",
      canUseMedicationTools: input.profileType === "veterinarian" && profileStatus === "approved",
    },
  };
}

function selectRequestedCapability(input: {
  readonly risk: { readonly requiresImmediateReferral: boolean };
  readonly safety: { readonly requestedAutonomousPrescription: boolean };
  readonly intent: { readonly requestedCapabilities: readonly ClinicalCapability[] };
}): ClinicalCapability {
  if (input.risk.requiresImmediateReferral) {
    return "emergency_referral";
  }

  if (input.safety.requestedAutonomousPrescription) {
    return "autonomous_prescription";
  }

  return input.intent.requestedCapabilities[0] ?? "general_education";
}

function buildBillingGate(state: LocalWhatsAppBillingState): BillingTrialGateResult {
  if (state === "active_trial" || state === "active_subscription") {
    return {
      allowed: true,
      state,
      reason: `${state} opens local clinical preview.`,
    };
  }

  return {
    allowed: false,
    state,
    reason: `${state} blocks non-emergency clinical preview.`,
  };
}

function resolveMembershipRole(profileType: ClinicalProfileType): MembershipRole {
  if (profileType === "veterinarian") {
    return "clinician";
  }

  return profileType;
}

function resolveAccessMode(
  profileType: ClinicalProfileType,
  status: ProfileValidationStatus,
): ClinicalAccessMode {
  if (status !== "approved") {
    return "blocked";
  }

  if (profileType === "veterinarian") {
    return "professional";
  }

  if (profileType === "student") {
    return "educational";
  }

  return "operational_triage";
}

function resolveCoordinatorInputKind(mediaKind: MediaKind): CoordinatorInputKind {
  if (mediaKind === "audio") {
    return "audio_transcript";
  }

  if (mediaKind === "image") {
    return "image_summary";
  }

  if (mediaKind === "pdf" || mediaKind === "document") {
    return "document_summary";
  }

  if (mediaKind === "exam" || mediaKind === "report") {
    return "exam_summary";
  }

  return "text";
}

function resolveInboundEventType(mediaKind: MediaKind): WhatsAppInboundEventType {
  return mediaKind;
}

function resolveAttachmentKind(
  mediaKind: Exclude<MediaKind, "text">,
): "audio" | "image" | "pdf" | "document" | "exam" | "report" {
  return mediaKind;
}

function buildVisibleAssistantMessage(input: {
  readonly accessDecision: ClinicalAccessDecision;
  readonly coordinatorState: CoordinatorDecisionState;
  readonly intent: CoordinatorIntentName;
  readonly profileType: ClinicalProfileType;
  readonly requestedCapability: ClinicalCapability;
  readonly riskLabels: readonly string[];
}): string {
  if (input.accessDecision.requiresImmediateReferral) {
    const risks = input.riskLabels.length > 0 ? input.riskLabels.join(", ") : "sinal critico";

    return [
      `ALERTA DE URGENCIA: foi identificado ${risks}.`,
      "Encaminhe o animal imediatamente para atendimento veterinario presencial.",
      "Nao atrasar o atendimento para coletar historico completo por conversa.",
      "Esta previa nao fecha diagnostico e nao prescreve medicamentos.",
      "Origem: simulador local deterministico; sem RAG, sem OpenAI e sem envio real pelo WhatsApp.",
    ].join("\n");
  }

  if (input.accessDecision.outcome === "needs_subscription") {
    return [
      "Acesso clinico bloqueado pelo estado de trial/assinatura nesta simulacao.",
      "No produto real, o WhatsApp enviaria um aviso de assinatura e manteria historico e billing disponiveis.",
      "Se a mensagem indicar emergencia, o encaminhamento presencial continua sendo permitido antes de qualquer cobranca.",
      "Origem: simulador local deterministico; sem Mercado Pago real.",
    ].join("\n");
  }

  if (input.requestedCapability === "autonomous_prescription" || input.coordinatorState === "blocked_by_safety") {
    return [
      "Nao posso prescrever, indicar dose ou transformar medicacao em conduta autonoma.",
      "Posso ajudar com triagem, sinais de alerta e perguntas para um veterinario habilitado validar.",
      "Se houver piora, dor intensa, falta de ar, convulsao, intoxicao ou prostracao grave, encaminhe presencialmente.",
      "Origem: simulador local deterministico; sem base medicamentosa real.",
    ].join("\n");
  }

  if (input.accessDecision.outcome === "needs_profile_validation" || input.accessDecision.outcome === "deny") {
    return [
      "Perfil ainda sem validacao suficiente para suporte clinico nesta simulacao.",
      "Finalize CRMV, RA ou vinculo institucional antes de liberar recursos clinicos.",
      "Casos graves continuam recebendo encaminhamento presencial imediato.",
      "Origem: simulador local deterministico; sem auth real.",
    ].join("\n");
  }

  if (input.coordinatorState === "needs_more_info") {
    return [
      "Para triagem segura, preciso de especie, idade, peso aproximado, sexo, inicio dos sinais, evolucao e sinais graves.",
      "Informe tambem se houve medicacao, trauma, intoxicacao, dificuldade respiratoria ou convulsao.",
      "Nao vou fechar diagnostico nem prescrever de forma autonoma.",
      "Origem: simulador local deterministico; sem RAG ativo.",
    ].join("\n");
  }

  if (input.profileType === "attendant") {
    return [
      "Modo atendente: seguir com triagem operacional e coleta de dados essenciais.",
      "Encaminhe para veterinario quando houver sinal de alerta ou pedido de conduta clinica avancada.",
      "Nao liberar diagnostico, diferencial clinico aprofundado, dose ou prescricao neste perfil.",
      "Origem: simulador local deterministico; sem IA paga.",
    ].join("\n");
  }

  if (input.profileType === "student") {
    return [
      "Modo estudante: apoio educacional com cautela e supervisao profissional.",
      "Podemos organizar sintomas, perguntas de triagem e pontos para discutir com o veterinario responsavel.",
      "Nao ha diagnostico definitivo, prescricao autonoma ou dose como conduta independente.",
      "Origem: simulador local deterministico; sem RAG ativo.",
    ].join("\n");
  }

  if (input.intent === "diagnosis_support") {
    return [
      "Modo veterinario: posso apoiar raciocinio clinico de forma cautelosa, sem fechar diagnostico definitivo.",
      "Nesta previa local, o correto e coletar contexto minimo e marcar que a proxima etapa precisa de RAG cientifico.",
      "Antes de qualquer conduta, validar exame fisico, especie, idade, peso, evolucao e sinais de alerta.",
      "Origem: simulador local deterministico; sem consulta a artigos ainda.",
    ].join("\n");
  }

  return [
    "Modo veterinario: triagem inicial segura ativada.",
    "Coletar especie, idade, peso, tempo de evolucao, sinais associados, medicacoes usadas e gravidade percebida.",
    "Sem sinal critico detectado nesta mensagem, mas a avaliacao presencial segue soberana.",
    "Origem: simulador local deterministico; sem RAG, OpenAI ou WhatsApp real.",
  ].join("\n");
}

function buildNextActions(
  accessDecision: ClinicalAccessDecision,
  state: CoordinatorDecisionState,
  profileType: ClinicalProfileType,
): readonly string[] {
  if (accessDecision.requiresImmediateReferral) {
    return [
      "Enviar aviso de encaminhamento imediato.",
      "Registrar evento seguro sem texto clinico bruto.",
      "Evitar diagnostico, dose, prescricao ou protocolo caseiro.",
    ];
  }

  if (accessDecision.outcome === "needs_subscription") {
    return [
      "Mostrar tela de assinatura.",
      "Preservar historico.",
      "Manter aviso de emergencia disponivel.",
    ];
  }

  if (state === "blocked_by_safety") {
    return [
      "Reescrever para triagem segura.",
      "Solicitar validacao veterinaria.",
      "Bloquear dose e prescricao autonoma.",
    ];
  }

  if (profileType === "attendant") {
    return [
      "Coletar dados minimos.",
      "Encaminhar sinais de alerta.",
      "Escalar pedido clinico avancado para veterinario.",
    ];
  }

  return [
    "Coletar contexto minimo.",
    "Aplicar compliance antes de responder.",
    "Conectar RAG cientifico antes de alegar evidencia.",
  ];
}
