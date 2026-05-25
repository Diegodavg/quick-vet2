import type { CommercialBetaOfferPacket } from "../../modules/commercial";

const marker =
  "BETA_OFFER_UI_V1 COMMERCIAL_BETA_OFFER_PACKET_V1 Oferta beta Preco sob aprovacao 7 dias 30 mensagens Sem checkout real";

const statusLabels = {
  blocked_until_closed_beta_ready: "Bloqueada",
  ready_for_manual_offer: "Apresentar",
} as const satisfies Record<CommercialBetaOfferPacket["status"], string>;

type BetaOfferPanelProps = {
  readonly offer: CommercialBetaOfferPacket;
};

export function BetaOfferPanel({ offer }: BetaOfferPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Oferta beta</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">{offer.offerName}</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Pacote para conversa comercial manual. Preco final, cobranca real e checkout continuam
            sob aprovacao antes de qualquer custo.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[offer.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <MetricCard label="Trial dias" value={offer.trialDays} />
        <MetricCard label="Mensagens" value={offer.trialMessageLimit} />
        <MetricCard label="Termos" value={offer.safeSummary.termCount} />
        <MetricCard label="Claims bloqueados" value={offer.safeSummary.blockedClaimCount} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {offer.terms.map((term) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={term.id}>
            <p className="font-semibold text-slate-950">{term.label}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{term.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ListBlock title="Inclui na conversa" tone="good" items={offer.includedAccess} />
        <ListBlock title="Responsabilidade do comprador" tone="info" items={offer.buyerResponsibilities} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Nao prometer" tone="danger" items={offer.blockedOfferClaims} />
        <ListBlock title="Registro manual permitido" tone="info" items={offer.allowedManualRecords} />
        <ListBlock title="Dados proibidos" tone="warn" items={offer.forbiddenData} />
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { readonly label: string; readonly value: number }) {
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
