import type { CommercialBetaAssistedActivationPacket } from "../../modules/commercial";

const marker =
  "BETA_ASSISTED_ACTIVATION_UI_V1 COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1 Ativacao assistida Primeiro uso controlado Sem producao clinica Sem dados reais";

const statusLabels = {
  blocked_until_invite_activation_handoff_ready: "Bloqueado",
  ready_for_controlled_first_use: "Uso controlado",
} as const satisfies Record<CommercialBetaAssistedActivationPacket["status"], string>;

type BetaAssistedActivationPanelProps = {
  readonly packet: CommercialBetaAssistedActivationPacket;
};

export function BetaAssistedActivationPanel({ packet }: BetaAssistedActivationPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Ativacao assistida</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Primeiro uso controlado sem producao clinica
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Este gate combina convite, checklist de ativacao e handoff. Ele so libera uso
            acompanhado por suporte; producao clinica ampla, tutor direto, checkout e providers
            reais continuam bloqueados.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-5">
        <MetricCard label="Convite" value={packet.sourceInviteReady ? "ready" : "false"} />
        <MetricCard label="Ativacao" value={packet.sourceActivationReady ? "ready" : "false"} />
        <MetricCard label="Handoff" value={packet.sourceHandoffReady ? "ready" : "false"} />
        <MetricCard label="Modo" value={packet.firstUseMode} />
        <MetricCard
          label="Producao"
          value={packet.clinicalProductionTrafficAllowed ? "true" : "false"}
        />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {packet.activationSteps.map((step) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.id}>
            <p className="font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ListBlock title="Modos permitidos" tone="good" items={packet.allowedFirstUseModes} />
        <ListBlock title="Checklist do operador" tone="info" items={packet.requiredOperatorChecks} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Modos bloqueados" tone="danger" items={packet.blockedFirstUseModes} />
        <ListBlock title="Sinais de parada" tone="danger" items={packet.stopSignals} />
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
