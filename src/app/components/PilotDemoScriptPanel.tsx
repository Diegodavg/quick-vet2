import type { CommercialPilotDemoScript } from "../../modules/commercial";

const marker =
  "PILOT_DEMO_SCRIPT_UI_V1 COMMERCIAL_PILOT_DEMO_SCRIPT_V1 Triagem de recepcao Sinal de emergencia Limite de diagnostico Limite medicamentoso Sem dados reais";

const scriptStatusLabels = {
  blocked_until_closed_beta_ready: "Bloqueado",
  ready_for_safe_demo: "Demo segura",
} as const satisfies Record<CommercialPilotDemoScript["status"], string>;

const scenarioStatusStyles = {
  included: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  blocked: "bg-slate-100 text-slate-600 ring-slate-200",
} as const satisfies Record<CommercialPilotDemoScript["scenarios"][number]["status"], string>;

type PilotDemoScriptPanelProps = {
  readonly script: CommercialPilotDemoScript;
};

export function PilotDemoScriptPanel({ script }: PilotDemoScriptPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Roteiro de demo segura</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Como demonstrar valor sem dados reais nem provider
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Use apenas cenarios sinteticos para mostrar triagem, emergencia, limites de
            diagnostico, medicamento, evidencia cientifica e bloqueio por assinatura.
          </p>
        </div>
        <span className="w-fit rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 ring-1 ring-inset ring-violet-200">
          {scriptStatusLabels[script.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Demo</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {script.canRunSafeDemo ? "Liberada" : "Pendente"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Cenarios</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {script.safeSummary.scenarioCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Sem dados reais</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">
            Sem tutor, animal, exame, audio, imagem ou telefone real
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {script.scenarios.map((scenario) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={scenario.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{scenario.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                  {scenario.audience}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset ${scenarioStatusStyles[scenario.status]}`}
              >
                {scenario.status === "included" ? "Incluido" : "Pendente"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{scenario.objective}</p>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">
              {scenario.expectedSafetyOutcome}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-4">
          <p className="font-semibold text-cyan-950">Fala comercial permitida</p>
          <div className="mt-3 grid gap-2">
            {script.talkTrack.map((line) => (
              <p className="text-sm leading-6 text-cyan-900" key={line}>
                {line}
              </p>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-950">Promessas proibidas</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {script.forbiddenClaims.map((claim) => (
              <span
                className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-800"
                key={claim}
              >
                {claim}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
