import type { CommercialPaidPilotReadinessPacket } from "../../modules/commercial";

const paidPilotReadinessMarker =
  "PAID_PILOT_READINESS_UI_V1 COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1 ready_for_assisted_paid_pilot blocked_until_whatsapp_number_active blocked_until_consent_acceptance blocked_until_payment_or_cost_approval checkoutAllowed false provider-free sem checkout real sem cobranca automatica tutor direto bloqueado";

const statusLabels: Record<CommercialPaidPilotReadinessPacket["status"], string> = {
  blocked_until_consent_acceptance: "Aceite pendente",
  blocked_until_first_client_go_no_go: "Go/no-go pendente",
  blocked_until_operational_review: "Revisao operacional",
  blocked_until_payment_or_cost_approval: "Custo pendente",
  blocked_until_whatsapp_number_active: "WhatsApp pendente",
  paused_until_external_or_incident_review: "Pausado",
  ready_for_assisted_paid_pilot: "Pronto assistido",
};

type PaidPilotReadinessPanelProps = {
  readonly packet: CommercialPaidPilotReadinessPacket;
};

export function PaidPilotReadinessPanel({ packet }: PaidPilotReadinessPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{paidPilotReadinessMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Piloto pago assistido</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Venda paga so vira primeiro uso quando todos os gates ficam verdes
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Este painel separa conversa comercial de cobranca e operacao real. Ele nao cria
            checkout, nao chama provider, nao libera tutor direto e nao permite producao clinica
            ampla.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Oferta manual" value={packet.canOfferManualPaidPilot ? "ready" : "blocked"} />
        <Metric label="Checkout" value={packet.checkoutAllowed ? "true" : "false"} />
        <Metric label="Primeiro uso" value={packet.canStartFirstPaidWhatsAppPilot ? "ready" : "blocked"} />
        <Metric label="Provider" value={packet.providerFree ? "off" : "on"} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {packet.checks.map((check) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={check.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{check.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{check.owner}</p>
              </div>
              <span
                className={
                  check.status === "ready"
                    ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200"
                    : "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-200"
                }
              >
                {check.status}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{check.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Permitido" tone="good" items={packet.allowedActions} />
        <ListBlock title="Bloqueado" tone="danger" items={packet.blockedActions} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 break-words text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function ListBlock({
  title,
  tone,
  items,
}: {
  readonly title: string;
  readonly tone: "danger" | "good" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
    good: "border-emerald-200 bg-emerald-50 text-emerald-950",
    warn: "border-amber-200 bg-amber-50 text-amber-950",
  } as const;

  return (
    <div className={`rounded-lg border p-4 ${styles[tone]}`}>
      <p className="font-semibold">{title}</p>
      <div className="mt-3 grid gap-2">
        {items.slice(0, 6).map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
