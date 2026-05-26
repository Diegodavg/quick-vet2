import type {
  WhatsAppRuntimeAccessBridge,
  WhatsAppRuntimeAccessBridgeStatus,
} from "./runtime-access-bridge.js";

export const WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION =
  "whatsapp_runtime_readiness_projection_v1";

export type WhatsAppRuntimeReadinessProjectionStatus =
  | "controlled_pilot_ready"
  | "tenant_dry_run_ready"
  | "blocked";

export type WhatsAppRuntimeReadinessPublicSaleStatus =
  | "blocked_until_real_persistence_billing_auth_and_approvals";

export type WhatsAppRuntimeReadinessTone =
  | "good"
  | "info"
  | "warn"
  | "danger"
  | "neutral";

export interface WhatsAppRuntimeReadinessProjectionMetric {
  readonly label: string;
  readonly value: string;
  readonly tone: WhatsAppRuntimeReadinessTone;
}

export interface WhatsAppRuntimeReadinessProjectionBlocker {
  readonly label: string;
  readonly detail: string;
  readonly tone: WhatsAppRuntimeReadinessTone;
}

export interface WhatsAppRuntimeReadinessProjection {
  readonly version: typeof WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION;
  readonly status: WhatsAppRuntimeReadinessProjectionStatus;
  readonly publicSaleStatus: WhatsAppRuntimeReadinessPublicSaleStatus;
  readonly headline: string;
  readonly summary: string;
  readonly metrics: readonly WhatsAppRuntimeReadinessProjectionMetric[];
  readonly blockers: readonly WhatsAppRuntimeReadinessProjectionBlocker[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION;
    readonly status: WhatsAppRuntimeReadinessProjectionStatus;
    readonly bridgeStatus: WhatsAppRuntimeAccessBridgeStatus;
    readonly controlledPilotReady: boolean;
    readonly tenantDryRunReady: boolean;
    readonly realCustomerReady: false;
    readonly publicSaleBlocked: true;
    readonly blockerCount: number;
    readonly rawContactLogged: false;
    readonly rawContentLogged: false;
    readonly rawProviderPayloadLogged: false;
    readonly rawPaymentLogged: false;
  };
}

export function projectWhatsAppRuntimeReadiness(
  bridge: WhatsAppRuntimeAccessBridge,
): WhatsAppRuntimeReadinessProjection {
  const status = resolveProjectionStatus(bridge);
  const blockers = buildBlockers(bridge);

  return {
    version: WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION,
    status,
    publicSaleStatus: "blocked_until_real_persistence_billing_auth_and_approvals",
    headline: headlineFor(status),
    summary: summaryFor(status),
    metrics: buildMetrics(bridge),
    blockers,
    safeSummary: {
      version: WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION,
      status,
      bridgeStatus: bridge.status,
      controlledPilotReady: bridge.controlledPilotReady,
      tenantDryRunReady: bridge.tenantDryRunReady,
      realCustomerReady: false,
      publicSaleBlocked: true,
      blockerCount: blockers.length,
      rawContactLogged: false,
      rawContentLogged: false,
      rawProviderPayloadLogged: false,
      rawPaymentLogged: false,
    },
  };
}

function resolveProjectionStatus(
  bridge: WhatsAppRuntimeAccessBridge,
): WhatsAppRuntimeReadinessProjectionStatus {
  if (bridge.controlledPilotReady) {
    return "controlled_pilot_ready";
  }

  if (bridge.tenantDryRunReady) {
    return "tenant_dry_run_ready";
  }

  return "blocked";
}

function headlineFor(status: WhatsAppRuntimeReadinessProjectionStatus): string {
  switch (status) {
    case "controlled_pilot_ready":
      return "Piloto controlado do WhatsApp esta pronto";
    case "tenant_dry_run_ready":
      return "Contratos internos prontos; envio real ainda pausado";
    case "blocked":
      return "WhatsApp ainda bloqueado para operacao real";
  }
}

function summaryFor(status: WhatsAppRuntimeReadinessProjectionStatus): string {
  switch (status) {
    case "controlled_pilot_ready":
      return "A equipe autorizada pode testar o fluxo controlado, mas a venda aberta segue bloqueada ate persistencia, billing e aprovacoes.";
    case "tenant_dry_run_ready":
      return "Contato, acesso e trial estao alinhados em dry-run, mas o envio real ou a configuracao oficial ainda precisam de liberacao.";
    case "blocked":
      return "Existe pelo menos um bloqueio antes de qualquer uso operacional real pelo WhatsApp.";
  }
}

function buildMetrics(
  bridge: WhatsAppRuntimeAccessBridge,
): readonly WhatsAppRuntimeReadinessProjectionMetric[] {
  return [
    {
      label: "Piloto controlado",
      value: bridge.controlledPilotReady ? "Pronto" : "Bloqueado",
      tone: bridge.controlledPilotReady ? "good" : "warn",
    },
    {
      label: "Dry-run tenant/trial",
      value: bridge.tenantDryRunReady ? "Pronto" : "Bloqueado",
      tone: bridge.tenantDryRunReady ? "good" : "danger",
    },
    {
      label: "Venda aberta",
      value: "Bloqueada",
      tone: "danger",
    },
    {
      label: "Dados sensiveis",
      value: "Sem bruto",
      tone: "good",
    },
  ];
}

function buildBlockers(
  bridge: WhatsAppRuntimeAccessBridge,
): readonly WhatsAppRuntimeReadinessProjectionBlocker[] {
  const blockers: WhatsAppRuntimeReadinessProjectionBlocker[] = [];

  if (!bridge.controlledPilotReady) {
    blockers.push({
      label: "Piloto WhatsApp",
      detail: bridge.requiredActions[0] ?? "Resolver configuracao do WhatsApp oficial antes do piloto real.",
      tone: bridge.tenantDryRunReady ? "warn" : "danger",
    });
  }

  blockers.push(
    {
      label: "Persistencia real",
      detail: "Conectar banco com isolamento por organizacao, contador de trial atomico e auditoria persistente.",
      tone: "danger",
    },
    {
      label: "Billing recorrente",
      detail: "Ativar Mercado Pago recorrente com webhook assinado, idempotencia duravel e bloqueio automatico.",
      tone: "danger",
    },
    {
      label: "Auth e aprovacoes",
      detail: "Liberar auth real, validacao profissional, LGPD, termos e revisao clinica/juridica antes da venda aberta.",
      tone: "danger",
    },
  );

  return blockers;
}
