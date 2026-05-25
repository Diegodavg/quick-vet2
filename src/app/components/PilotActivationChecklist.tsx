import type { CommercialPilotActivationSnapshot } from "../../modules/commercial";

const marker =
  "PILOT_ACTIVATION_UI_V1 COMMERCIAL_PILOT_ACTIVATION_V1 Cliente qualificado Termos aceitos Privacidade aceita Aviso clinico aceito Primeiro teste assistido Pausar cliente piloto";

const stepStatusLabels = {
  complete: "Completo",
  pending: "Pendente",
} as const satisfies Record<CommercialPilotActivationSnapshot["steps"][number]["status"], string>;

const stepStatusStyles = {
  complete: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  pending: "bg-slate-100 text-slate-600 ring-slate-200",
} as const satisfies Record<CommercialPilotActivationSnapshot["steps"][number]["status"], string>;

type PilotActivationChecklistProps = {
  readonly activation: CommercialPilotActivationSnapshot;
};

export function PilotActivationChecklist({ activation }: PilotActivationChecklistProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Ativacao do cliente piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Checklist manual antes de liberar uso acompanhado
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Esta lista transforma o runbook de onboarding em passos operacionais para vender
            beta fechado sem provider pago, sem checkout automatico e sem dado real nesta tela.
          </p>
        </div>
        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
          {activation.canActivateFirstPilot ? "READY_MANUAL_ACTIVATION" : "PENDING_MANUAL_ACTIVATION"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Status</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {activation.canActivateFirstPilot ? "Pronto" : "Pendente"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Etapas completas</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {activation.completedStepCount}/{activation.requiredStepCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Proxima acao</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">
            {activation.nextActions[0] ?? "Manter acompanhamento comercial."}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {activation.steps.map((step, index) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.label}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500 mono-tabular">
                {String(index + 1).padStart(2, "0")}
              </p>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset ${stepStatusStyles[step.status]}`}
              >
                {stepStatusLabels[step.status]}
              </span>
            </div>
            <p className="mt-3 font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4">
        <p className="font-semibold text-rose-950">Pausar cliente piloto se aparecer:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {activation.pauseSignals.map((signal) => (
            <span
              className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-800"
              key={signal}
            >
              {signal}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
