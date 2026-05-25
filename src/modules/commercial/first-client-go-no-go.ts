import type { CommercialReadinessSnapshot } from "./types.js";

export type CommercialFirstClientGoNoGoStatus =
  | "ready_for_manual_first_client"
  | "blocked_until_manual_gates_ready"
  | "paused_until_external_or_incident_review";

export type CommercialFirstClientGoNoGoCheckStatus = "ready" | "blocked";

export type CommercialFirstClientGoNoGoCheckId =
  | "lead_qualified"
  | "manual_offer_ready"
  | "manual_close_ready"
  | "manual_invite_ready"
  | "activation_ready"
  | "handoff_ready"
  | "controlled_first_use_ready"
  | "daily_ops_ready";

export interface CommercialFirstClientGoNoGoCheck {
  readonly id: CommercialFirstClientGoNoGoCheckId;
  readonly label: string;
  readonly owner: string;
  readonly status: CommercialFirstClientGoNoGoCheckStatus;
  readonly summary: string;
  readonly requiredBeforeFirstClient: true;
}

export interface CommercialFirstClientGoNoGoPacket {
  readonly marker: "COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1";
  readonly status: CommercialFirstClientGoNoGoStatus;
  readonly canStartFirstClientPilot: boolean;
  readonly firstClientMode: "manual_assisted_beta";
  readonly publicSaleAllowed: false;
  readonly providerCostAllowed: false;
  readonly productionClinicalTrafficAllowed: false;
  readonly checks: readonly CommercialFirstClientGoNoGoCheck[];
  readonly blockedReasons: readonly string[];
  readonly assignedAgents: readonly string[];
  readonly allowedActions: readonly string[];
  readonly blockedActions: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canStartFirstClientPilot: boolean;
    readonly checkCount: number;
    readonly blockedCheckCount: number;
    readonly assignedAgentCount: number;
    readonly blockedActionCount: number;
    readonly forbiddenDataCount: number;
  };
}

const FIRST_CLIENT_ASSIGNED_AGENTS = [
  "commercial-agent",
  "billing-specialist",
  "whatsapp-specialist",
  "support-lead",
  "security-reviewer",
  "clinical-safety-reviewer",
  "operator",
] as const;

const FIRST_CLIENT_ALLOWED_ACTIONS_WHEN_READY = [
  "agendar primeiro uso assistido com equipe designada",
  "executar somente cenario controlado e sem dados reais sensiveis",
  "registrar metadados minimizados de aceite suporte billing e canal",
  "revisar valor seguranca e incidentes antes de ampliar",
] as const;

const FIRST_CLIENT_ALLOWED_ACTIONS_WHEN_BLOCKED = [
  "continuar qualificacao comercial manual",
  "executar demo sintetica sem dados reais",
  "preparar termos aceite suporte e canal sem acionar provider pago",
] as const;

const FIRST_CLIENT_BLOCKED_ACTIONS = [
  "venda publica self-service",
  "checkout Mercado Pago ou cobranca recorrente automatica",
  "uso direto pelo tutor final",
  "producao clinica ampla",
  "RAG cientifico live sem indexacao e revisao clinica",
  "diagnostico definitivo",
  "prescricao autonoma",
  "envio real WhatsApp sem allow-list e suporte",
] as const;

const FIRST_CLIENT_FORBIDDEN_DATA = [
  "telefone bruto de tutor cliente ou profissional",
  "nome email CPF CRMV RA documento pessoal ou identificador completo",
  "texto clinico bruto conversa real exame laudo audio imagem PDF ou arquivo",
  "token segredo webhook header payload provider ou chave de API",
  "dado de pagamento Pix boleto cartao checkout comprovante ou pagador",
] as const;

export function buildCommercialFirstClientGoNoGoPacket(
  snapshot: Pick<
    CommercialReadinessSnapshot,
    | "pilotQualification"
    | "betaOffer"
    | "betaClose"
    | "betaInvite"
    | "pilotActivation"
    | "pilotHandoff"
    | "betaAssistedActivation"
    | "pilotDailyOps"
  >,
): CommercialFirstClientGoNoGoPacket {
  const checks = [
    buildFirstClientCheck({
      id: "lead_qualified",
      label: "Lead qualificado",
      owner: "Comercial",
      ready: snapshot.pilotQualification.canQualifyPilot,
      summary: "Cliente entende beta fechado, equipe designada e limites clinicos.",
    }),
    buildFirstClientCheck({
      id: "manual_offer_ready",
      label: "Oferta manual pronta",
      owner: "Comercial",
      ready: snapshot.betaOffer.canPresentOffer,
      summary: "Trial, preco sob aprovacao e ausencia de checkout real foram explicados.",
    }),
    buildFirstClientCheck({
      id: "manual_close_ready",
      label: "Fechamento manual pronto",
      owner: "Billing",
      ready: snapshot.betaClose.canCloseManualBeta,
      summary: "Pagamento real, se houver, fica fora do app e depende de aprovacao.",
    }),
    buildFirstClientCheck({
      id: "manual_invite_ready",
      label: "Convite manual pronto",
      owner: "Onboarding",
      ready: snapshot.betaInvite.canSendManualInvite,
      summary: "Convite nao promete tutor direto, checkout, RAG live ou producao.",
    }),
    buildFirstClientCheck({
      id: "activation_ready",
      label: "Ativacao completa",
      owner: "Operacao",
      ready: snapshot.pilotActivation.canActivateFirstPilot,
      summary: "Perfis, termos, plano, canal, primeiro teste e revisao estao prontos.",
    }),
    buildFirstClientCheck({
      id: "handoff_ready",
      label: "Handoff pronto",
      owner: "Suporte",
      ready: snapshot.pilotHandoff.canStartAssistedPilot,
      summary: "Suporte, billing, consentimento, canal e parada clinica foram alinhados.",
    }),
    buildFirstClientCheck({
      id: "controlled_first_use_ready",
      label: "Primeiro uso controlado",
      owner: "Clinical Safety",
      ready: snapshot.betaAssistedActivation.canStartControlledFirstUse,
      summary: "Uso real continua assistido, sem trafego clinico amplo e sem tutor direto.",
    }),
    buildFirstClientCheck({
      id: "daily_ops_ready",
      label: "Operacao do dia",
      owner: "Operator",
      ready: snapshot.pilotDailyOps.canRunPilotToday,
      summary: "Suporte, canal, numero, credenciais e incidentes estao liberados para hoje.",
    }),
  ] satisfies readonly CommercialFirstClientGoNoGoCheck[];
  const blockedReasons = checks
    .filter((check) => check.status === "blocked")
    .map((check) => `${check.label}: ${check.summary}`);
  const canStartFirstClientPilot = blockedReasons.length === 0;
  const status = snapshot.pilotDailyOps.openIncidentRequiresReview
    ? "paused_until_external_or_incident_review"
    : canStartFirstClientPilot
      ? "ready_for_manual_first_client"
      : "blocked_until_manual_gates_ready";

  return {
    marker: "COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1",
    status,
    canStartFirstClientPilot,
    firstClientMode: "manual_assisted_beta",
    publicSaleAllowed: false,
    providerCostAllowed: false,
    productionClinicalTrafficAllowed: false,
    checks,
    blockedReasons,
    assignedAgents: FIRST_CLIENT_ASSIGNED_AGENTS,
    allowedActions: canStartFirstClientPilot
      ? FIRST_CLIENT_ALLOWED_ACTIONS_WHEN_READY
      : FIRST_CLIENT_ALLOWED_ACTIONS_WHEN_BLOCKED,
    blockedActions: FIRST_CLIENT_BLOCKED_ACTIONS,
    forbiddenData: FIRST_CLIENT_FORBIDDEN_DATA,
    nextActions: buildFirstClientNextActions({ canStartFirstClientPilot, blockedReasons }),
    safeSummary: {
      canStartFirstClientPilot,
      checkCount: checks.length,
      blockedCheckCount: blockedReasons.length,
      assignedAgentCount: FIRST_CLIENT_ASSIGNED_AGENTS.length,
      blockedActionCount: FIRST_CLIENT_BLOCKED_ACTIONS.length,
      forbiddenDataCount: FIRST_CLIENT_FORBIDDEN_DATA.length,
    },
  };
}

function buildFirstClientCheck(input: {
  readonly id: CommercialFirstClientGoNoGoCheckId;
  readonly label: string;
  readonly owner: string;
  readonly ready: boolean;
  readonly summary: string;
}): CommercialFirstClientGoNoGoCheck {
  return {
    id: input.id,
    label: input.label,
    owner: input.owner,
    status: input.ready ? "ready" : "blocked",
    summary: input.summary,
    requiredBeforeFirstClient: true,
  };
}

function buildFirstClientNextActions(input: {
  readonly canStartFirstClientPilot: boolean;
  readonly blockedReasons: readonly string[];
}): readonly string[] {
  if (input.canStartFirstClientPilot) {
    return [
      "Fazer primeiro uso assistido com suporte e clinical-safety-reviewer acompanhando.",
      "Registrar somente metadados minimizados e revisar valor antes de ampliar.",
      "Pedir aprovacao antes de qualquer custo, provider, producao ou venda publica.",
    ];
  }

  return [
    "Nao iniciar primeiro cliente ate zerar os bloqueios manuais.",
    ...input.blockedReasons.slice(0, 3).map((reason) => `Resolver: ${reason}`),
    "Manter somente demo sintetica e conversa comercial controlada.",
  ];
}
