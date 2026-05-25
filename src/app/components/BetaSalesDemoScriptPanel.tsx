const betaSalesDemoScriptMarker =
  "BETA_SALES_DEMO_SCRIPT_UI_V1 BETA_SALES_DEMO_SCRIPT_V1 tutor nao conversa direto sem diagnostico definitivo sem prescricao autonoma RAG cientifico planejado Mercado Pago recorrente bloqueado";

const demoSteps = [
  "Mostrar beta fechado e pacote de release.",
  "Abrir simulador WhatsApp com triagem simples.",
  "Executar exemplo de emergencia com encaminhamento imediato.",
  "Mostrar limite de medicamento e diagnostico definitivo.",
  "Fechar com piloto assistido, suporte e pausa por incidente.",
];

const safeAnswers = [
  {
    question: "Tutor fala direto com a IA?",
    answer: "Nao. A consulta e feita por veterinario ou equipe designada.",
  },
  {
    question: "Ja prescreve?",
    answer: "Nao. Sem prescricao autonoma; exige validacao profissional.",
  },
  {
    question: "Ja tem Mercado Pago recorrente?",
    answer: "Nao. Beta fechado usa pagamento manual aprovado fora do app.",
  },
];

export function BetaSalesDemoScriptPanel() {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{betaSalesDemoScriptMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Roteiro de venda</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Demo curta sem prometer producao
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Use este roteiro para mostrar valor em poucos minutos: apoio ao primeiro
            atendimento, emergencia primeiro, limites clinicos, RAG cientifico planejado e
            piloto assistido.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          BETA_SALES_DEMO_SCRIPT_V1
        </span>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-950">Demo de 5 minutos</p>
          <div className="mt-3 grid gap-2">
            {demoSteps.map((step, index) => (
              <p className="text-sm leading-6 text-slate-600" key={step}>
                {index + 1}. {step}
              </p>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-950">Respostas seguras</p>
          <div className="mt-3 grid gap-3">
            {safeAnswers.map((item) => (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3" key={item.question}>
                <p className="text-sm font-semibold text-slate-950">{item.question}</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-950">Stop conditions</p>
        <p className="mt-1 text-sm leading-6 text-amber-950">
          Pare a venda se o cliente exigir tutor direto, diagnostico definitivo, prescricao
          autonoma, WhatsApp amplo, checkout automatico ou RAG live antes das aprovacoes.
        </p>
      </div>
    </section>
  );
}
