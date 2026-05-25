import type { ISODateTimeString, OrganizationId } from "../core/types.js";
import {
  createBillingTrialSnapshot,
  decideBillingClinicalAccess,
} from "../billing/billing-policy.js";
import type { BillingPlanCode } from "../billing/types.js";
import {
  buildDefaultQuickVetLaunchReadiness,
  buildLaunchGoNoGoReport,
} from "../quality/launch-readiness.js";
import type {
  CommercialReadinessGate,
  CommercialReadinessInput,
  CommercialReadinessSnapshot,
} from "./types.js";

const DEFAULT_ORGANIZATION_ID = "org_quick_vet_beta_demo" as OrganizationId;
const DEFAULT_PLAN_CODE = "professional_monthly" as BillingPlanCode;
const DEFAULT_TRIAL_STARTED_AT = "2026-05-20T12:00:00.000Z" as ISODateTimeString;
const DEFAULT_NOW = "2026-05-25T12:00:00.000Z" as ISODateTimeString;

export function buildCommercialReadinessSnapshot(
  input: CommercialReadinessInput,
): CommercialReadinessSnapshot {
  const gates = buildGates(input);
  const blockedPublicSaleReasons = gates
    .filter((gate) => gate.requiredBeforePublicSale && gate.status !== "ready")
    .map((gate) => `${gate.label}: ${gate.summary}`);
  const canSellClosedBeta =
    input.landingPublished &&
    input.whatsappPilotReady &&
    input.whatsappSendEnabled &&
    hasGate(gates, "clinical_safety", "ready");
  const canSellPublicSubscription = blockedPublicSaleReasons.length === 0;
  const launchGoNoGoReport = buildLaunchGoNoGoReport({
    readiness: buildDefaultQuickVetLaunchReadiness(),
    target: "closed_beta_manual_sale",
    generatedAt: DEFAULT_NOW,
    supportOwnerAssigned: input.supportOwnerAssigned ?? input.whatsappPilotReady,
    manualTermsReady: input.manualTermsReady ?? input.landingPublished,
    netlifyPublicReleaseCheckPassed:
      input.netlifyPublicReleaseCheckPassed ?? input.landingPublished,
  });
  const recommendedSalesMotion = getRecommendedSalesMotion({
    canSellClosedBeta,
    canSellPublicSubscription,
    billingRuntimeReady: input.billingRuntimeReady,
  });

  return {
    canSellClosedBeta,
    canSellPublicSubscription,
    recommendedSalesMotion,
    launchGoNoGoReport: {
      marker: launchGoNoGoReport.marker,
      target: launchGoNoGoReport.target,
      decision: launchGoNoGoReport.decision,
      closedBetaManualSaleAllowed: canSellClosedBeta && launchGoNoGoReport.closedBetaManualSaleAllowed,
      publicSelfServiceSaleAllowed:
        canSellPublicSubscription && launchGoNoGoReport.publicSelfServiceSaleAllowed,
      clinicalProductionTrafficAllowed:
        canSellPublicSubscription && launchGoNoGoReport.clinicalProductionTrafficAllowed,
      mustAskUserBeforeCostCredentialProductionOrApproval:
        launchGoNoGoReport.mustAskUserBeforeCostCredentialProductionOrApproval,
      blockerCount: launchGoNoGoReport.blockerCount,
      requiredExternalApprovals: launchGoNoGoReport.requiredExternalApprovals,
      operatingLimits: launchGoNoGoReport.operatingLimits,
    },
    summary: canSellPublicSubscription
      ? "Venda publica automatica liberada."
      : canSellClosedBeta
        ? "Pode vender beta fechado com acompanhamento manual; assinatura publica automatica ainda esta bloqueada."
        : "Ainda nao vender: falta pelo menos landing, WhatsApp piloto ou seguranca clinica.",
    gates,
    nextActions: buildNextActions(input, blockedPublicSaleReasons),
    blockedPublicSaleReasons,
    billingAccessDecision: {
      allowed: input.billingAccessDecision.allowed,
      reason: input.billingAccessDecision.reason,
      preserveHistory: input.billingAccessDecision.preserveHistory,
      allowBillingAccess: input.billingAccessDecision.allowBillingAccess,
      canViewHistory: input.billingAccessDecision.canViewHistory,
      canManageBilling: input.billingAccessDecision.canManageBilling,
      blockClinicalInteractions: input.billingAccessDecision.blockClinicalInteractions,
    },
  };
}

export function buildDefaultCommercialReadinessSnapshot(): CommercialReadinessSnapshot {
  const trial = createBillingTrialSnapshot({
    organizationId: DEFAULT_ORGANIZATION_ID,
    startedAt: DEFAULT_TRIAL_STARTED_AT,
    countedMessages: 30,
  });
  const billingAccessDecision = decideBillingClinicalAccess({
    subscription: {
      organizationId: DEFAULT_ORGANIZATION_ID,
      provider: "mercado_pago",
      planCode: DEFAULT_PLAN_CODE,
      status: "canceled",
      currency: "BRL",
      amountCents: 0,
    },
    trial,
    now: DEFAULT_NOW,
  });

  return buildCommercialReadinessSnapshot({
    whatsappPilotReady: true,
    whatsappSendEnabled: true,
    landingPublished: true,
    authRuntimeReady: false,
    organizationRuntimeReady: false,
    trialRuntimeReady: false,
    billingRuntimeReady: false,
    persistenceRuntimeReady: false,
    auditRuntimeReady: false,
    legalClinicalApproved: false,
    billingAccessDecision,
  });
}

function buildGates(input: CommercialReadinessInput): readonly CommercialReadinessGate[] {
  return [
    {
      id: "landing",
      label: "Landing publica",
      status: input.landingPublished ? "ready" : "blocked",
      summary: input.landingPublished
        ? "Site publico e paginas legais estao no ar."
        : "Publicar landing, termos, privacidade e aviso clinico.",
      requiredBeforePublicSale: true,
    },
    {
      id: "whatsapp",
      label: "WhatsApp oficial",
      status: input.whatsappPilotReady && input.whatsappSendEnabled ? "ready" : "blocked",
      summary: input.whatsappPilotReady && input.whatsappSendEnabled
        ? "Webhook oficial e resposta piloto estao ativos."
        : "Webhook, credenciais e envio real precisam estar ativos para piloto.",
      requiredBeforePublicSale: true,
    },
    {
      id: "clinical_safety",
      label: "Seguranca clinica",
      status: "ready",
      summary: "Piloto aplica limites: apoio interno, sem diagnostico definitivo e sem prescricao autonoma.",
      requiredBeforePublicSale: true,
    },
    {
      id: "auth",
      label: "Login e cadastro",
      status: input.authRuntimeReady ? "ready" : "blocked",
      summary: input.authRuntimeReady
        ? "Auth real controla usuarios e sessoes."
        : "Falta auth real com sessao server-side e rotas protegidas.",
      requiredBeforePublicSale: true,
    },
    {
      id: "organization",
      label: "Organizacao",
      status: input.organizationRuntimeReady ? "ready" : "blocked",
      summary: input.organizationRuntimeReady
        ? "Organizacoes e membros sao fonte de verdade."
        : "Falta criar organizacao real, membros e papeis por tenant.",
      requiredBeforePublicSale: true,
    },
    {
      id: "trial",
      label: "Trial",
      status: input.trialRuntimeReady ? "ready" : "contract",
      summary: input.trialRuntimeReady
        ? "Contadores de 7 dias ou 30 mensagens estao persistidos."
        : "Regra existe em contrato; falta persistencia e consumo real por organizacao.",
      requiredBeforePublicSale: true,
    },
    {
      id: "billing",
      label: "Mercado Pago",
      status: input.billingRuntimeReady ? "ready" : "blocked",
      summary: input.billingRuntimeReady
        ? "Checkout recorrente e webhooks estao ativos."
        : "Falta checkout recorrente, webhook assinado, idempotencia persistida e preco aprovado.",
      requiredBeforePublicSale: true,
    },
    {
      id: "persistence",
      label: "Banco de dados",
      status: input.persistenceRuntimeReady ? "ready" : "blocked",
      summary: input.persistenceRuntimeReady
        ? "Estado comercial esta persistido."
        : "Falta banco/runtime para clientes, assinaturas, consumo e historico.",
      requiredBeforePublicSale: true,
    },
    {
      id: "audit",
      label: "Auditoria",
      status: input.auditRuntimeReady ? "ready" : "contract",
      summary: input.auditRuntimeReady
        ? "Eventos comerciais e clinicos sao auditados sem payload bruto."
        : "Contratos existem; falta append store duravel e tenant-scoped.",
      requiredBeforePublicSale: true,
    },
    {
      id: "legal_clinical_review",
      label: "Revisao juridica/clinica",
      status: input.legalClinicalApproved ? "ready" : "manual",
      summary: input.legalClinicalApproved
        ? "Aprovacao registrada para lancamento."
        : "Beta fechado pode usar aviso claro; venda publica precisa aprovacao formal.",
      requiredBeforePublicSale: true,
    },
  ];
}

function getRecommendedSalesMotion(input: {
  readonly canSellClosedBeta: boolean;
  readonly canSellPublicSubscription: boolean;
  readonly billingRuntimeReady: boolean;
}) {
  if (input.canSellPublicSubscription) {
    return "public_subscription_ready" as const;
  }

  if (input.canSellClosedBeta && input.billingRuntimeReady) {
    return "assisted_pilot" as const;
  }

  if (input.canSellClosedBeta) {
    return "closed_beta_manual" as const;
  }

  return "public_subscription_blocked" as const;
}

function buildNextActions(
  input: CommercialReadinessInput,
  blockedPublicSaleReasons: readonly string[],
): readonly string[] {
  if (blockedPublicSaleReasons.length === 0) {
    return ["Monitorar vendas, suporte, auditoria, custo de IA e incidentes clinicos."];
  }

  const actions = [
    "Vender somente beta fechado e assistido enquanto assinatura automatica nao estiver pronta.",
  ];

  if (!input.authRuntimeReady || !input.organizationRuntimeReady) {
    actions.push("Implementar auth real, cadastro de organizacao e papeis.");
  }

  if (!input.trialRuntimeReady || !input.billingRuntimeReady) {
    actions.push("Implementar trial persistido, checkout Mercado Pago recorrente e webhooks idempotentes.");
  }

  if (!input.persistenceRuntimeReady || !input.auditRuntimeReady) {
    actions.push("Ligar banco, auditoria append-only e segregacao por organizacao.");
  }

  if (!input.legalClinicalApproved) {
    actions.push("Fechar aprovacao juridica/clinica antes de venda publica.");
  }

  return actions;
}

function hasGate(
  gates: readonly CommercialReadinessGate[],
  id: CommercialReadinessGate["id"],
  status: CommercialReadinessGate["status"],
): boolean {
  return gates.some((gate) => gate.id === id && gate.status === status);
}
