import type { CommercialPilotHandoffPacket } from "../../modules/commercial";

const marker =
  "PILOT_HANDOFF_PACKET_UI_V1 COMMERCIAL_PILOT_HANDOFF_PACKET_V1 Handoff suporte Aceite manual Registro sem dados reais Sem dados clinicos";

const handoffStatusLabels = {
  blocked_until_activation_ready: "Bloqueado",
  ready_for_manual_handoff: "Pronto",
} as const satisfies Record<CommercialPilotHandoffPacket["status"], string>;

const itemStatusStyles = {
  ready: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  blocked: "bg-slate-100 text-slate-600 ring-slate-200",
} as const satisfies Record<CommercialPilotHandoffPacket["items"][number]["status"], string>;

type PilotHandoffPacketProps = {
  readonly handoff: CommercialPilotHandoffPacket;
};

export function PilotHandoffPacket({ handoff }: PilotHandoffPacketProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Pacote do primeiro piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Handoff operacional antes do primeiro uso assistido
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote define o que suporte, comercial, billing, privacidade e seguranca
            clinica precisam preparar sem provider, sem custo e sem dado real nesta tela.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {handoffStatusLabels[handoff.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Primeiro uso</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {handoff.canStartAssistedPilot ? "Liberavel" : "Bloqueado"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Itens bloqueados</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {handoff.safeSummary.blockedItemCount}/{handoff.safeSummary.itemCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Registro</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">
            Registro sem dados reais
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {handoff.items.map((item) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{item.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{item.owner}</p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset ${itemStatusStyles[item.status]}`}
              >
                {item.status === "ready" ? "OK" : "Pendente"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{item.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-950">Registros manuais permitidos</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {handoff.requiredManualRecords.map((record) => (
              <span
                className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-800"
                key={record}
              >
                {record}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-950">Nunca registrar aqui</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {handoff.forbiddenData.map((item) => (
              <span
                className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-800"
                key={item}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
        <p className="font-semibold text-slate-950">Proximas acoes</p>
        <div className="mt-3 grid gap-2">
          {handoff.nextActions.map((action) => (
            <p className="text-sm leading-6 text-slate-600" key={action}>
              {action}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
