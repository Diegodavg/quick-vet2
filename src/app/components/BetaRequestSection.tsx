import Link from "next/link";

const betaRequestMarker =
  "BETA_REQUEST_UI_V1 Solicitar beta fechado MUST_BE_MANUAL sem formulario real sem checkout publico pagamento manual aprovado equipe designada tutor final nao conversa direto";

const requestSteps = [
  {
    title: "1. Qualificar a clínica",
    detail: "Confirmar organização, responsável, equipe designada e caso de uso do primeiro atendimento.",
  },
  {
    title: "2. Aceitar limites",
    detail: "Registrar ciência de que a IA apoia triagem e raciocínio, sem diagnóstico final ou prescrição autônoma.",
  },
  {
    title: "3. Ativar beta manual",
    detail: "Definir trial, plano piloto ou pagamento manual aprovado antes de qualquer cobrança.",
  },
];

const betaFit = [
  "clínica, hospital, pet shop ou profissional selecionado",
  "veterinário ou equipe designada como usuário da IA",
  "tutor final atendido pela equipe humana",
  "suporte acompanhado nos primeiros testes",
];

export function BetaRequestSection() {
  return (
    <section className="border-b border-slate-200 bg-field" id="beta">
      <span className="sr-only">{betaRequestMarker}</span>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-sm font-semibold uppercase text-river">Beta fechado</p>
          <h2 className="mt-2 text-3xl font-semibold text-slate-950">
            Solicitar beta fechado, sem checkout público.
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            Nesta fase, o QuickVet Pro pode ser vendido como piloto assistido para clientes
            selecionados. A ativação é manual, o pagamento é combinado fora do checkout
            automático, e a IA fica restrita ao veterinário ou equipe designada.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              className="focus-ring inline-flex h-11 items-center justify-center rounded-lg bg-moss px-5 text-sm font-semibold text-white"
              href="/sales"
            >
              Ver prontidão de venda
            </Link>
            <Link
              className="focus-ring inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
              href="/onboarding"
            >
              Começar onboarding piloto
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <p className="text-sm font-semibold uppercase text-amber-900">MUST_BE_MANUAL</p>
            <p className="mt-2 text-sm leading-6 text-amber-950">
              Sem formulário real, sem checkout público, sem Mercado Pago recorrente e sem
              captura de dados sensíveis nesta seção.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {requestSteps.map((step) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.title}>
                <h3 className="font-semibold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.detail}</p>
              </article>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <p className="font-semibold text-slate-950">Perfil ideal para o piloto</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {betaFit.map((item) => (
                <span
                  className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200"
                  key={item}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
