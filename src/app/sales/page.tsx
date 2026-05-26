import {
  buildDefaultCommercialReadinessSnapshot,
  buildCommercialFirstClientGoNoGoPacket,
  buildDefaultCommercialPaidPilotReadinessPacket,
  type CommercialReadinessGate,
  type CommercialReadinessGateStatus,
  type CommercialSalesMotion,
} from "../../modules/commercial";
import { AppShell } from "../components/AppShell";
import { BetaAssistedActivationPanel } from "../components/BetaAssistedActivationPanel";
import { BetaClosePanel } from "../components/BetaClosePanel";
import { BetaExpansionApprovalPanel } from "../components/BetaExpansionApprovalPanel";
import { BetaInvitePanel } from "../components/BetaInvitePanel";
import { BetaOfferPanel } from "../components/BetaOfferPanel";
import { BetaPilotReviewPanel } from "../components/BetaPilotReviewPanel";
import { BetaSalesDemoScriptPanel } from "../components/BetaSalesDemoScriptPanel";
import { ClosedBetaReleasePacketPanel } from "../components/ClosedBetaReleasePacketPanel";
import { FirstClientGoNoGoPanel } from "../components/FirstClientGoNoGoPanel";
import { PilotActivationChecklist } from "../components/PilotActivationChecklist";
import { PilotDailyOpsPanel } from "../components/PilotDailyOpsPanel";
import { PilotDemoScriptPanel } from "../components/PilotDemoScriptPanel";
import { PilotHandoffPacket } from "../components/PilotHandoffPacket";
import { PilotQualificationPanel } from "../components/PilotQualificationPanel";
import { PaidPilotReadinessPanel } from "../components/PaidPilotReadinessPanel";
import { ScientificEvidenceSalesPanel } from "../components/ScientificEvidenceSalesPanel";
import { StatusCard } from "../components/StatusCard";

const salesContractMarker =
  "SALES_READINESS_UI_V1 LAUNCH_GO_NO_GO_REPORT_V1 COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1 canSellClosedBeta beta fechado manual venda publica automatica bloqueada tutor nao recebe acesso direto Mercado Pago not_connected sem checkout real PaidPilotReadinessPanel BetaInvitePanel BetaAssistedActivationPanel BetaPilotReviewPanel BetaExpansionApprovalPanel";

const salesMotionLabels: Record<CommercialSalesMotion, string> = {
  closed_beta_manual: "Beta manual",
  assisted_pilot: "Piloto assistido",
  public_subscription_blocked: "Venda bloqueada",
  public_subscription_ready: "Assinatura pronta",
};

const gateStatusLabels: Record<CommercialReadinessGateStatus, string> = {
  ready: "Pronto",
  manual: "Manual",
  contract: "Contrato",
  blocked: "Bloqueado",
};

const gateStatusStyles: Record<CommercialReadinessGateStatus, string> = {
  ready: "border-emerald-200 bg-emerald-50 text-emerald-900",
  manual: "border-amber-200 bg-amber-50 text-amber-900",
  contract: "border-cyan-200 bg-cyan-50 text-cyan-900",
  blocked: "border-rose-200 bg-rose-50 text-rose-900",
};

const betaRules = [
  {
    title: "Quem usa a IA",
    detail: "Veterinário, atendente autorizado ou equipe designada da organização.",
  },
  {
    title: "Quem não usa direto",
    detail: "Tutor não recebe acesso livre ao WhatsApp da IA nesta oferta inicial.",
  },
  {
    title: "Como vender agora",
    detail: "Beta fechado manual, com ativacao acompanhada e aceite dos limites clinicos.",
  },
  {
    title: "Como cobrar agora",
    detail: "Pagamento manual ou contrato assistido; Mercado Pago recorrente segue not_connected.",
  },
];

export default function SalesReadinessPage() {
  const snapshot = buildDefaultCommercialReadinessSnapshot();
  const firstClientGoNoGo = buildCommercialFirstClientGoNoGoPacket(snapshot);
  const paidPilotReadiness = buildDefaultCommercialPaidPilotReadinessPacket();
  const blockedReasons = snapshot.blockedPublicSaleReasons.length
    ? snapshot.blockedPublicSaleReasons
    : ["Nenhum bloqueio publico no contrato local."];

  return (
    <AppShell active="sales" eyebrow="Prontidao comercial" title="Venda e beta fechado">
      <span className="sr-only">{salesContractMarker}</span>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatusCard
          detail="Permitido somente com processo manual, cliente piloto selecionado e equipe profissional designada."
          title="Beta fechado"
          tone={snapshot.canSellClosedBeta ? "good" : "danger"}
          value={snapshot.canSellClosedBeta ? "Pode vender" : "Bloqueado"}
        />
        <StatusCard
          detail="Self-service com checkout automático continua bloqueado até auth, banco, trial real, billing real e aprovações."
          title="Venda pública"
          tone={snapshot.canSellPublicSubscription ? "good" : "danger"}
          value={snapshot.canSellPublicSubscription ? "Liberada" : "Bloqueada"}
        />
        <StatusCard
          detail="Relatório provider-free permite pré-ativação assistida, sem liberar produção clínica."
          title="Go/no-go"
          tone={snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed ? "good" : "danger"}
          value={snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed ? "Go beta" : "No-go"}
        />
        <StatusCard
          detail="Recomendacao operacional do contrato provider-free atual."
          title="Movimento"
          tone="info"
          value={salesMotionLabels[snapshot.recommendedSalesMotion]}
        />
        <StatusCard
          detail="Billing e histórico seguem acessíveis quando a clínica está bloqueada para nova IA clínica."
          title="Billing"
          tone={snapshot.billingAccessDecision.allowBillingAccess ? "good" : "warn"}
          value={snapshot.billingAccessDecision.allowBillingAccess ? "Acessivel" : "Revisar"}
        />
      </div>

      <ClosedBetaReleasePacketPanel />

      <BetaSalesDemoScriptPanel />

      <FirstClientGoNoGoPanel packet={firstClientGoNoGo} />

      <PaidPilotReadinessPanel packet={paidPilotReadiness} />

      <PilotQualificationPanel qualification={snapshot.pilotQualification} />

      <BetaOfferPanel offer={snapshot.betaOffer} />

      <BetaClosePanel close={snapshot.betaClose} />

      <BetaInvitePanel invite={snapshot.betaInvite} />

      <BetaAssistedActivationPanel packet={snapshot.betaAssistedActivation} />

      <BetaPilotReviewPanel packet={snapshot.betaPilotReview} />

      <BetaExpansionApprovalPanel packet={snapshot.betaExpansionApproval} />

      <PilotActivationChecklist activation={snapshot.pilotActivation} />

      <PilotHandoffPacket handoff={snapshot.pilotHandoff} />

      <PilotDemoScriptPanel script={snapshot.pilotDemoScript} />

      <PilotDailyOpsPanel packet={snapshot.pilotDailyOps} />

      <ScientificEvidenceSalesPanel packet={snapshot.scientificEvidenceSales} />

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Decisão atual</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              {snapshot.summary}
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              Esta tela traduz o contrato comercial em uma resposta simples: pode vender beta
              fechado manual para clínicas e equipes autorizadas, mas não vender assinatura
              pública automática enquanto os bloqueios abaixo estiverem abertos.
            </p>
          </div>
          <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
            Sem checkout real
          </span>
        </div>

        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm font-semibold text-emerald-950">
            {snapshot.launchGoNoGoReport.decision}
          </p>
          <p className="mt-2 text-sm leading-6 text-emerald-900">
            O relatório libera somente venda manual assistida: venda pública,
            tráfego clínico real, checkout automático, custo e credenciais reais seguem
            bloqueados até aprovação.
          </p>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {betaRules.map((item) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.title}>
              <p className="font-semibold text-slate-950">{item.title}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <section className="surface rounded-lg p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-river">Gates de venda pública</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">
                O que ainda bloqueia assinatura self-service
              </h2>
            </div>
            <span className="w-fit rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-200">
              BLOCK_PUBLIC_SALE
            </span>
          </div>
          <div className="mt-5 grid gap-3">
            {blockedReasons.map((reason) => (
              <div className="rounded-lg border border-rose-100 bg-rose-50 p-4" key={reason}>
                <p className="text-sm font-semibold leading-6 text-rose-950">{reason}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Próximas ações sem custo</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Fila de execução</h2>
          <div className="mt-5 grid gap-3">
            {snapshot.nextActions.map((action, index) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={action}>
                <p className="text-xs font-semibold text-slate-500 mono-tabular">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">{action}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Mapa de prontidão</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Gates comerciais</h2>
          </div>
          <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
            Provider-free
          </span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {snapshot.gates.map((gate) => (
            <GateCard gate={gate} key={gate.id} />
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function GateCard({ gate }: { readonly gate: CommercialReadinessGate }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-950">{gate.label}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
            {gate.requiredBeforePublicSale ? "Obrigatorio" : "Informativo"}
          </p>
        </div>
        <span
          className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${gateStatusStyles[gate.status]}`}
        >
          {gateStatusLabels[gate.status]}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{gate.summary}</p>
    </article>
  );
}
