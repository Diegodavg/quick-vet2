const activationSteps = [
  {
    label: "Cliente qualificado",
    detail: "Clinica, hospital, pet shop ou profissional entende beta fechado e uso por equipe.",
    owner: "Comercial",
  },
  {
    label: "Responsavel identificado",
    detail: "Nome, organizacao e canal operacional ficam registrados fora de dados clinicos.",
    owner: "Operacao",
  },
  {
    label: "Perfis validados",
    detail: "CRMV, RA ou vinculo institucional ficam pendentes ou aprovados manualmente.",
    owner: "Onboarding",
  },
  {
    label: "Termos aceitos",
    detail: "Termos, privacidade e aviso clinico aceitos antes de qualquer uso real.",
    owner: "Privacy",
  },
  {
    label: "Plano beta aprovado",
    detail: "Preco, limite, trial ou pagamento manual definidos sem checkout automatico.",
    owner: "Billing",
  },
  {
    label: "WhatsApp ou simulador definido",
    detail: "Canal oficial, envio controlado ou simulador aceito pelo cliente piloto.",
    owner: "WhatsApp",
  },
  {
    label: "Primeiro teste assistido",
    detail: "Triagem simples, emergencia, medicamento bloqueado e diagnostico definitivo negado.",
    owner: "Suporte",
  },
  {
    label: "Revisao marcada",
    detail: "Data para avaliar valor, incidentes, uso, seguranca percebida e conversao.",
    owner: "Comercial",
  },
];

const pauseSignals = [
  "prescricao indevida",
  "emergencia minimizada",
  "dados de outra organizacao",
  "arquivo sensivel publico",
  "cobranca sem autorizacao",
  "mensagem fora do escopo",
  "uso direto pelo tutor",
];

const marker =
  "PILOT_ACTIVATION_UI_V1 Cliente qualificado Termos aceitos Privacidade aceita Aviso clinico aceito Primeiro teste assistido Pausar cliente piloto";

export function PilotActivationChecklist() {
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
          MUST_BE_MANUAL
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {activationSteps.map((step, index) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.label}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500 mono-tabular">
                {String(index + 1).padStart(2, "0")}
              </p>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                {step.owner}
              </span>
            </div>
            <p className="mt-3 font-semibold text-slate-950">{step.label}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.detail}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4">
        <p className="font-semibold text-rose-950">Pausar cliente piloto se aparecer:</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {pauseSignals.map((signal) => (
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
