import type { CommercialPilotDailyOpsPacket } from "../../modules/commercial";

const pilotDailyOpsMarker =
  "PILOT_DAILY_OPS_UI_V1 COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1 ready_for_daily_pilot blocked_until_daily_checks_ready paused_until_incident_review PAUSE_PILOT_FIRST";

const statusLabels: Record<CommercialPilotDailyOpsPacket["status"], string> = {
  ready_for_daily_pilot: "Pronto hoje",
  blocked_until_daily_checks_ready: "Bloqueado hoje",
  paused_until_incident_review: "Pausado",
};

export function PilotDailyOpsPanel({
  packet,
}: {
  readonly packet: CommercialPilotDailyOpsPacket;
}) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{pilotDailyOpsMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Operacao do piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Controle diario antes de usar com cliente
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            O piloto so roda no dia se suporte, canal, numero ativo, rotacao de segredos e
            incidentes estiverem resolvidos. Caso contrario, use somente demo sintetica.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <Metric label="Checks diarios" value={packet.safeSummary.dailyCheckCount} />
        <Metric label="Bloqueios hoje" value={packet.safeSummary.blockedTodayCount} />
        <Metric label="Sinais de pausa" value={packet.safeSummary.pauseSignalCount} />
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-950">Bloqueios de hoje</p>
          <div className="mt-3 grid gap-2">
            {(packet.blockedToday.length ? packet.blockedToday : ["Nenhum bloqueio diario."]).map(
              (item) => (
                <p className="text-sm leading-6 text-slate-600" key={item}>
                  {item}
                </p>
              ),
            )}
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="text-sm font-semibold text-rose-950">PAUSE_PILOT_FIRST</p>
          <div className="mt-3 grid gap-2">
            {packet.pauseSignals.slice(0, 4).map((signal) => (
              <p className="text-sm leading-6 text-rose-900" key={signal}>
                {signal}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
