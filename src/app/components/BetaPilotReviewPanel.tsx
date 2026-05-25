import type { CommercialBetaPilotReviewPacket } from "../../modules/commercial";

const marker =
  "BETA_PILOT_REVIEW_UI_V1 COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1 Revisao do piloto Decisao manual Sem conversao automatica Sem dados reais";

const statusLabels = {
  blocked_until_controlled_first_use_ready: "Bloqueado",
  ready_for_manual_pilot_review: "Revisao manual",
} as const satisfies Record<CommercialBetaPilotReviewPacket["status"], string>;

type BetaPilotReviewPanelProps = {
  readonly packet: CommercialBetaPilotReviewPacket;
};

export function BetaPilotReviewPanel({ packet }: BetaPilotReviewPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Revisao do piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Decisao manual antes de converter ou ampliar
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Esta etapa revisa valor, seguranca, uso, suporte e billing depois do primeiro uso
            controlado. Ela nao converte cliente, nao cobra, nao ativa provider e nao libera
            assinatura publica.
          </p>
        </div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <MetricCard label="Primeiro uso" value={packet.sourceControlledFirstUseReady ? "ready" : "false"} />
        <MetricCard label="Revisao" value={packet.canReviewPilot ? "ready" : "false"} />
        <MetricCard
          label="Conversao"
          value={packet.automaticConversionAllowed ? "true" : "false"}
        />
        <MetricCard
          label="Venda publica"
          value={packet.publicSubscriptionStillBlocked ? "blocked" : "ready"}
        />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {packet.reviewSteps.map((step) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.id}>
            <p className="font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ListBlock title="Criterios de sucesso" tone="good" items={packet.successCriteria} />
        <ListBlock title="Registros permitidos" tone="info" items={packet.allowedReviewRecords} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Sinais de falha" tone="danger" items={packet.failureSignals} />
        <ListBlock title="Claims bloqueados" tone="danger" items={packet.blockedConversionClaims} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <ListBlock
          title="Aprovacoes antes de ampliar"
          tone="warn"
          items={packet.requiredApprovalsBeforeExpansion}
        />
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-950">Proximas acoes</p>
          <div className="mt-3 grid gap-2">
            {packet.nextActions.map((action) => (
              <p className="text-sm leading-6 text-slate-600" key={action}>
                {action}
              </p>
            ))}
          </div>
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
