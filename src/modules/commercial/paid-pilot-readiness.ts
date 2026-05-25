import type { PilotConsentPacket } from "../onboarding/index.js";
import {
  buildDefaultOfficialWhatsAppNumberActivationPacket,
  type OfficialWhatsAppNumberActivationPacket,
} from "../whatsapp/index.js";
import type { CommercialFirstClientGoNoGoPacket } from "./first-client-go-no-go.js";
import {
  buildCommercialFirstClientGoNoGoPacket,
} from "./first-client-go-no-go.js";
import { buildDefaultPilotConsentPacket } from "../onboarding/index.js";
import { buildDefaultCommercialReadinessSnapshot } from "./commercial-readiness.js";

export type CommercialPaidPilotReadinessStatus =
  | "ready_for_assisted_paid_pilot"
  | "blocked_until_whatsapp_number_active"
  | "blocked_until_consent_acceptance"
  | "blocked_until_payment_or_cost_approval"
  | "blocked_until_operational_review"
  | "blocked_until_first_client_go_no_go"
  | "paused_until_external_or_incident_review";

export type CommercialPaidPilotReadinessCheckStatus = "ready" | "blocked";

export type CommercialPaidPilotReadinessCheckId =
  | "whatsapp_number_active"
  | "consent_ready"
  | "manual_payment_path_ready"
  | "price_approved_by_user"
  | "support_owner_assigned"
  | "credential_rotation_complete"
  | "clinical_legal_approval"
  | "first_client_go_no_go"
  | "no_open_incident";

export interface CommercialPaidPilotReadinessInput {
  readonly whatsappNumber: Pick<
    OfficialWhatsAppNumberActivationPacket,
    "canTestWebhook" | "state"
  >;
  readonly consent: Pick<PilotConsentPacket, "canStartPilotAfterConsent" | "status">;
  readonly firstClient: Pick<
    CommercialFirstClientGoNoGoPacket,
    "canStartFirstClientPilot" | "status"
  >;
  readonly manualPaymentPathReady: boolean;
  readonly priceApprovedByUser: boolean;
  readonly supportOwnerAssigned: boolean;
  readonly credentialRotationComplete: boolean;
  readonly clinicalLegalApprovalForRealUse: boolean;
  readonly noOpenIncident: boolean;
}

export interface CommercialPaidPilotReadinessCheck {
  readonly id: CommercialPaidPilotReadinessCheckId;
  readonly label: string;
  readonly owner: string;
  readonly status: CommercialPaidPilotReadinessCheckStatus;
  readonly summary: string;
  readonly requiredBeforeFirstPaidPilot: true;
}

export interface CommercialPaidPilotReadinessPacket {
  readonly marker: "COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1";
  readonly status: CommercialPaidPilotReadinessStatus;
  readonly canOfferManualPaidPilot: boolean;
  readonly canCollectPaymentInApp: false;
  readonly canStartFirstPaidWhatsAppPilot: boolean;
  readonly publicSaleAllowed: false;
  readonly checkoutAllowed: false;
  readonly providerCostAllowed: false;
  readonly productionClinicalTrafficAllowed: false;
  readonly providerFree: true;
  readonly externalApiCalled: false;
  readonly checks: readonly CommercialPaidPilotReadinessCheck[];
  readonly assignedAgents: readonly string[];
  readonly allowedActions: readonly string[];
  readonly blockedActions: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canOfferManualPaidPilot: boolean;
    readonly canStartFirstPaidWhatsAppPilot: boolean;
    readonly checkCount: number;
    readonly blockedCheckCount: number;
    readonly assignedAgentCount: number;
    readonly blockedActionCount: number;
    readonly forbiddenDataCount: number;
  };
}

const PAID_PILOT_ASSIGNED_AGENTS = [
  "commercial-agent",
  "billing-specialist",
  "whatsapp-specialist",
  "privacy-reviewer",
  "security-reviewer",
  "clinical-safety-reviewer",
  "support-lead",
  "operator",
] as const;

const PAID_PILOT_ALLOWED_ACTIONS_WHEN_BLOCKED = [
  "continuar conversa comercial manual sem cobrar pelo app",
  "executar demo sintetica sem dados reais",
  "preparar aceite termos suporte canal e plano beta sem provider real",
] as const;

const PAID_PILOT_ALLOWED_ACTIONS_WHEN_READY = [
  "ofertar piloto pago assistido com preco aprovado pelo usuario",
  "agendar primeiro uso acompanhado por suporte e clinical-safety-reviewer",
  "usar somente contato autorizado e escopo profissional da clinica",
  "registrar apenas metadados minimizados de aceite canal billing e suporte",
] as const;

const PAID_PILOT_BLOCKED_ACTIONS = [
  "checkout Mercado Pago dentro do app",
  "cobranca automatica recorrente",
  "envio WhatsApp real fora da allow-list",
  "uso direto pelo tutor final",
  "diagnostico definitivo",
  "prescricao autonoma",
  "RAG cientifico live como fonte de resposta clinica",
  "producao clinica ampla ou venda publica self-service",
] as const;

const PAID_PILOT_FORBIDDEN_DATA = [
  "telefone bruto de cliente profissional tutor ou paciente",
  "nome email CPF CRMV RA documento pessoal ou comprovante",
  "texto clinico bruto conversa real exame laudo audio imagem PDF ou arquivo",
  "token segredo webhook header callback payload provider ou chave de API",
  "dado de pagamento Pix boleto cartao checkout comprovante ou pagador",
] as const;

export function buildCommercialPaidPilotReadinessPacket(
  input: CommercialPaidPilotReadinessInput,
): CommercialPaidPilotReadinessPacket {
  const checks = buildPaidPilotChecks(input);
  const blockedCheckCount = checks.filter((check) => check.status === "blocked").length;
  const status = resolvePaidPilotReadinessStatus(input);
  const canStartFirstPaidWhatsAppPilot = status === "ready_for_assisted_paid_pilot";
  const canOfferManualPaidPilot =
    input.noOpenIncident &&
    input.manualPaymentPathReady &&
    input.priceApprovedByUser &&
    input.consent.canStartPilotAfterConsent;

  return {
    marker: "COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1",
    status,
    canOfferManualPaidPilot,
    canCollectPaymentInApp: false,
    canStartFirstPaidWhatsAppPilot,
    publicSaleAllowed: false,
    checkoutAllowed: false,
    providerCostAllowed: false,
    productionClinicalTrafficAllowed: false,
    providerFree: true,
    externalApiCalled: false,
    checks,
    assignedAgents: PAID_PILOT_ASSIGNED_AGENTS,
    allowedActions: canStartFirstPaidWhatsAppPilot
      ? PAID_PILOT_ALLOWED_ACTIONS_WHEN_READY
      : PAID_PILOT_ALLOWED_ACTIONS_WHEN_BLOCKED,
    blockedActions: PAID_PILOT_BLOCKED_ACTIONS,
    forbiddenData: PAID_PILOT_FORBIDDEN_DATA,
    nextActions: buildPaidPilotNextActions({ status, checks }),
    safeSummary: {
      canOfferManualPaidPilot,
      canStartFirstPaidWhatsAppPilot,
      checkCount: checks.length,
      blockedCheckCount,
      assignedAgentCount: PAID_PILOT_ASSIGNED_AGENTS.length,
      blockedActionCount: PAID_PILOT_BLOCKED_ACTIONS.length,
      forbiddenDataCount: PAID_PILOT_FORBIDDEN_DATA.length,
    },
  };
}

export function buildDefaultCommercialPaidPilotReadinessPacket(): CommercialPaidPilotReadinessPacket {
  const snapshot = buildDefaultCommercialReadinessSnapshot();

  return buildCommercialPaidPilotReadinessPacket({
    whatsappNumber: buildDefaultOfficialWhatsAppNumberActivationPacket(),
    consent: buildDefaultPilotConsentPacket(),
    firstClient: buildCommercialFirstClientGoNoGoPacket(snapshot),
    manualPaymentPathReady: false,
    priceApprovedByUser: false,
    supportOwnerAssigned: false,
    credentialRotationComplete: false,
    clinicalLegalApprovalForRealUse: false,
    noOpenIncident: true,
  });
}

function resolvePaidPilotReadinessStatus(
  input: CommercialPaidPilotReadinessInput,
): CommercialPaidPilotReadinessStatus {
  if (!input.noOpenIncident) {
    return "paused_until_external_or_incident_review";
  }

  if (!input.whatsappNumber.canTestWebhook) {
    return "blocked_until_whatsapp_number_active";
  }

  if (!input.consent.canStartPilotAfterConsent) {
    return "blocked_until_consent_acceptance";
  }

  if (!input.manualPaymentPathReady || !input.priceApprovedByUser) {
    return "blocked_until_payment_or_cost_approval";
  }

  if (
    !input.supportOwnerAssigned ||
    !input.credentialRotationComplete ||
    !input.clinicalLegalApprovalForRealUse
  ) {
    return "blocked_until_operational_review";
  }

  if (!input.firstClient.canStartFirstClientPilot) {
    return "blocked_until_first_client_go_no_go";
  }

  return "ready_for_assisted_paid_pilot";
}

function buildPaidPilotChecks(
  input: CommercialPaidPilotReadinessInput,
): readonly CommercialPaidPilotReadinessCheck[] {
  return [
    buildCheck({
      id: "whatsapp_number_active",
      label: "Numero WhatsApp ativo",
      owner: "whatsapp-specialist",
      ready: input.whatsappNumber.canTestWebhook,
      summary: `Estado do numero: ${input.whatsappNumber.state}.`,
    }),
    buildCheck({
      id: "consent_ready",
      label: "Aceite pronto",
      owner: "privacy-reviewer",
      ready: input.consent.canStartPilotAfterConsent,
      summary: `Status do pacote de consentimento: ${input.consent.status}.`,
    }),
    buildCheck({
      id: "manual_payment_path_ready",
      label: "Pagamento manual",
      owner: "billing-specialist",
      ready: input.manualPaymentPathReady,
      summary: "Caminho manual aprovado fora do app, sem checkout ou captura de pagamento.",
    }),
    buildCheck({
      id: "price_approved_by_user",
      label: "Preco aprovado",
      owner: "commercial-agent",
      ready: input.priceApprovedByUser,
      summary: "Qualquer preco ou custo real exige aprovacao explicita do usuario.",
    }),
    buildCheck({
      id: "support_owner_assigned",
      label: "Suporte dono",
      owner: "support-lead",
      ready: input.supportOwnerAssigned,
      summary: "Primeiro uso pago precisa ter responsavel de suporte acompanhando.",
    }),
    buildCheck({
      id: "credential_rotation_complete",
      label: "Credenciais seguras",
      owner: "security-reviewer",
      ready: input.credentialRotationComplete,
      summary: "Segredos expostos ou antigos precisam estar rotacionados antes de producao.",
    }),
    buildCheck({
      id: "clinical_legal_approval",
      label: "Aprovacao clinica/juridica",
      owner: "clinical-safety-reviewer",
      ready: input.clinicalLegalApprovalForRealUse,
      summary: "Uso real pago exige aceite dos limites clinicos, LGPD e responsabilidade.",
    }),
    buildCheck({
      id: "first_client_go_no_go",
      label: "Go/no-go primeiro cliente",
      owner: "operator",
      ready: input.firstClient.canStartFirstClientPilot,
      summary: `Estado do primeiro cliente: ${input.firstClient.status}.`,
    }),
    buildCheck({
      id: "no_open_incident",
      label: "Sem incidente aberto",
      owner: "operator",
      ready: input.noOpenIncident,
      summary: "Incidente aberto pausa piloto antes de venda, primeiro uso ou expansao.",
    }),
  ];
}

function buildCheck(input: {
  readonly id: CommercialPaidPilotReadinessCheckId;
  readonly label: string;
  readonly owner: string;
  readonly ready: boolean;
  readonly summary: string;
}): CommercialPaidPilotReadinessCheck {
  return {
    id: input.id,
    label: input.label,
    owner: input.owner,
    status: input.ready ? "ready" : "blocked",
    summary: input.summary,
    requiredBeforeFirstPaidPilot: true,
  };
}

function buildPaidPilotNextActions(input: {
  readonly status: CommercialPaidPilotReadinessStatus;
  readonly checks: readonly CommercialPaidPilotReadinessCheck[];
}): readonly string[] {
  if (input.status === "ready_for_assisted_paid_pilot") {
    return [
      "Agendar primeiro piloto pago assistido com suporte, billing e clinical-safety-reviewer.",
      "Manter checkout, venda publica, tutor direto e producao clinica ampla bloqueados.",
      "Registrar somente metadados minimizados e revisar o piloto antes de ampliar.",
    ];
  }

  const blocked = input.checks
    .filter((check) => check.status === "blocked")
    .slice(0, 4)
    .map((check) => `Resolver: ${check.label}.`);

  return [
    "Nao iniciar primeiro piloto pago ate zerar os gates obrigatorios.",
    ...blocked,
    "Continuar somente demo sintetica e conversa comercial manual.",
  ];
}
