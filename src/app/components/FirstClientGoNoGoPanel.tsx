import type { CommercialFirstClientGoNoGoPacket } from "../../modules/commercial";

const firstClientGoNoGoMarker =
  "FIRST_CLIENT_GO_NO_GO_UI_V1 COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1 ready_for_manual_first_client blocked_until_manual_gates_ready paused_until_external_or_incident_review ASK_BEFORE_COST ASK_BEFORE_PRODUCTION PAUSE_PILOT_FIRST tutor direto bloqueado sem checkout sem dados reais";

const statusLabels: Record<CommercialFirstClientGoNoGoPacket["status"], string> = {
  ready_for_manual_first_client: "Pode iniciar manual",
  blocked_until_manual_gates_ready: "Bloqueado",
  paused_until_external_or_incident_review: "Pausado",
};

type FirstClientGoNoGoPanelProps = {
  readonly packet: CommercialFirstClientGoNoGoPacket;
};

export function FirstClientGoNoGoPanel({ packet }: FirstClientGoNoGoPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{firstClientGoNoGoMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Primeiro cliente</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Go/no-go antes de colocar uma clinica no piloto
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Este semaforo junta comercial, billing, WhatsApp, suporte, seguranca e limite
            clinico. Ele libera somente beta manual assistido, sem venda publica, sem
            checkout, sem tutor direto e sem dados reais fora do processo aprovado.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Checks" value={packet.safeSummary.checkCount} />
        <Metric label="Bloqueios" value={packet.safeSummary.blockedCheckCount} />
        <Metric label="Agentes" value={packet.safeSummary.assignedAgentCount} />
        <Metric label="Claims bloqueados" value={packet.safeSummary.blockedActionCount} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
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
                {check.status === "ready" ? "ready" : "bloqueado"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{check.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Proximas acoes" tone="info" items={packet.nextActions} />
        <ListBlock title="Bloqueado sempre" tone="danger" items={packet.blockedActions} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: number }) {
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
        {items.slice(0, 6).map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
