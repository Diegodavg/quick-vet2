import type { CommercialBetaExpansionApprovalPacket } from "../../modules/commercial";

const marker =
  "BETA_EXPANSION_APPROVAL_UI_V1 COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1 Aprovacao de expansao Decisao manual Sem expansao automatica Sem dados reais";

const statusLabels = {
  blocked_until_pilot_review_ready: "Bloqueado",
  ready_for_manual_expansion_approval: "Aprovacao manual",
} as const satisfies Record<CommercialBetaExpansionApprovalPacket["status"], string>;

type BetaExpansionApprovalPanelProps = {
  readonly packet: CommercialBetaExpansionApprovalPacket;
};

export function BetaExpansionApprovalPanel({ packet }: BetaExpansionApprovalPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Aprovacao de expansao</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Decisao manual antes de ampliar o beta
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote transforma a revisao do piloto em uma decisao formal: continuar, pausar,
            encerrar ou pedir aprovacao para proximo lote. Ele nao expande automaticamente, nao
            cobra e nao ativa providers.
          </p>
        </div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-5">
        <MetricCard label="Revisao" value={packet.sourcePilotReviewReady ? "ready" : "false"} />
        <MetricCard label="Aprovacao" value={packet.canRequestExpansionApproval ? "ready" : "false"} />
        <MetricCard
          label="Expansao"
          value={packet.automaticExpansionAllowed ? "true" : "false"}
        />
        <MetricCard
          label="Provider"
          value={packet.realProviderActivationAllowed ? "true" : "false"}
        />
        <MetricCard
          label="Venda publica"
          value={packet.publicSubscriptionSaleAllowed ? "true" : "false"}
        />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {packet.approvalSteps.map((step) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.id}>
            <p className="font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ListBlock title="Resultados permitidos" tone="good" items={packet.allowedApprovalOutcomes} />
        <ListBlock title="Evidencias exigidas" tone="info" items={packet.requiredEvidence} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Resultados bloqueados" tone="danger" items={packet.blockedApprovalOutcomes} />
        <ListBlock title="Condicoes de parada" tone="danger" items={packet.stopConditions} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
        <p className="font-semibold text-slate-950">Proximas acoes</p>
        <div className="mt-3 grid gap-2">
          {packet.nextActions.map((action) => (
            <p className="text-sm leading-6 text-slate-600" key={action}>
              {action}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">{value}</p>
    </div>
  );
}

function ListBlock({
  title,
  tone,
  items,
}: {
  readonly title: string;
  readonly tone: "danger" | "good" | "info" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
    good: "border-emerald-200 bg-emerald-50 text-emerald-950",
    info: "border-cyan-200 bg-cyan-50 text-cyan-950",
    warn: "border-amber-200 bg-amber-50 text-amber-950",
  } as const;

  return (
    <div className={`rounded-lg border p-4 ${styles[tone]}`}>
      <p className="font-semibold">{title}</p>
      <div className="mt-3 grid gap-2">
        {items.map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
