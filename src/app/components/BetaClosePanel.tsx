import type { CommercialBetaClosePacket } from "../../modules/commercial";

const marker =
  "BETA_CLOSE_UI_V1 COMMERCIAL_BETA_CLOSE_PACKET_V1 Fechamento beta Fechar beta manual Stop conditions Sem pagamento real";

const statusLabels = {
  blocked_until_offer_and_qualification_ready: "Bloqueado",
  ready_for_manual_close: "Fechar manual",
} as const satisfies Record<CommercialBetaClosePacket["status"], string>;

type BetaClosePanelProps = {
  readonly close: CommercialBetaClosePacket;
};

export function BetaClosePanel({ close }: BetaClosePanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Fechamento beta</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Fechar piloto manual sem ativar provider
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Use este pacote para decidir se a conversa comercial pode virar piloto manual. Ele
            nao aceita pagamento, nao cria cliente real e nao libera uso clinico automaticamente.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[close.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <MetricCard label="Qualificacao" value={close.sourceQualificationReady ? "ready" : "false"} />
        <MetricCard label="Oferta" value={close.sourceOfferReady ? "ready" : "false"} />
        <MetricCard label="Passos" value={String(close.safeSummary.stepCount)} />
        <MetricCard label="Paradas" value={String(close.safeSummary.stopConditionCount)} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {close.closeSteps.map((step) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.id}>
            <p className="font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Stop conditions" tone="danger" items={close.stopConditions} />
        <ListBlock title="Registro manual permitido" tone="info" items={close.allowedManualRecords} />
        <ListBlock title="Dados proibidos" tone="warn" items={close.forbiddenData} />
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
  readonly tone: "danger" | "info" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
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
