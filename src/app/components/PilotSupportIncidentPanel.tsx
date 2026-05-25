const pilotSupportIncidentMarker =
  "PILOT_SUPPORT_INCIDENT_UI_V1 PILOT_SUPPORT_READY PAUSE_PILOT_FIRST INCIDENT_REVIEW_REQUIRED RESUME_ONLY_AFTER_REVIEW";

const incidentSignals = [
  "Emergencia minimizada ou prescricao indevida.",
  "Tutor final tentando usar a IA diretamente.",
  "WhatsApp, billing, segredo ou dado sensivel fora do escopo.",
  "Trial vencido com interacao clinica liberada.",
];

export function PilotSupportIncidentPanel() {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{pilotSupportIncidentMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Suporte do piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Pausar primeiro, revisar depois
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            O primeiro cliente beta precisa de dono de suporte, canal interno e criterios de
            pausa. Incidente clinico, LGPD, billing, WhatsApp ou segredo exposto bloqueia novas
            interacoes ate revisao.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          PILOT_SUPPORT_READY
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {incidentSignals.map((signal) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={signal}>
            <p className="text-xs font-semibold uppercase text-rose-700">PAUSE_PILOT_FIRST</p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">{signal}</p>
          </article>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold text-slate-950">Retomada</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          INCIDENT_REVIEW_REQUIRED: retomar somente com owner definido, evidencia redigida,
          decisao registrada e plano de contencao. Estado final: RESUME_ONLY_AFTER_REVIEW.
        </p>
      </div>
    </section>
  );
}
