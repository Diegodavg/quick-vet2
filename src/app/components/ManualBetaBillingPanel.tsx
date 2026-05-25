const manualBetaBillingMarker =
  "MANUAL_BETA_BILLING_UI_V1 pagamento manual aprovado sem checkout real sem link de pagamento sem QR Code sem Pix copia-e-cola sem dados de cartao Mercado Pago not_connected ASK_BEFORE_COST MUST_BE_MANUAL billing-only nao libera clinica sem acesso ativo";

const manualFlow = [
  {
    label: "Plano beta aprovado",
    detail: "Valor, periodo e limite ficam aprovados fora do app antes de qualquer cobranca.",
    owner: "Comercial",
  },
  {
    label: "Pagamento manual confirmado",
    detail: "Operacao marca apenas status interno e referencia segura; sem dados de cartao ou pagador.",
    owner: "Billing",
  },
  {
    label: "Acesso manual revisado",
    detail: "Ativacao pode virar active_manual, mas perfil, safety e compliance continuam obrigatorios.",
    owner: "Operacao",
  },
  {
    label: "Reconciliacao manual",
    detail: "Duvida, disputa ou comprovante pendente mantem pending_subscription e billing-only.",
    owner: "Suporte",
  },
];

const providerFreeState = [
  { label: "mercado_pago_status", value: "not_connected" },
  { label: "checkout_url", value: "null" },
  { label: "provider_subscription_id", value: "null" },
  { label: "payment_collection", value: "manual_or_pending" },
];

const manualBillingBlocks = [
  "sem checkout real",
  "sem link de pagamento",
  "sem QR Code",
  "sem Pix copia-e-cola",
  "sem boleto no app",
  "sem dados de cartao",
  "sem captura de dados do pagador",
  "sem liberacao clinica por comprovante pendente",
];

export function ManualBetaBillingPanel() {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{manualBetaBillingMarker}</span>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Cobranca manual de beta</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Venda piloto sem Mercado Pago ativo
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Esta tela permite orientar um piloto pago manual sem criar checkout, sem capturar
            dados financeiros e sem liberar nova clinica ate existir acesso ativo confirmado.
          </p>
        </div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          ASK_BEFORE_COST
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {manualFlow.map((step, index) => (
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

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border border-cyan-200 bg-cyan-50 p-4">
          <p className="font-semibold text-cyan-950">Estado provider-free</p>
          <div className="mt-3 grid gap-2">
            {providerFreeState.map((item) => (
              <div
                className="flex flex-col gap-1 rounded-lg bg-white/80 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                key={item.label}
              >
                <span className="text-sm font-medium text-slate-600">{item.label}</span>
                <span className="text-sm font-semibold text-slate-950 mono-tabular">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-950">Bloqueios obrigatorios</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {manualBillingBlocks.map((block) => (
              <span
                className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-800"
                key={block}
              >
                {block}
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-rose-900">
            Pagamento manual aprovado pode liberar apenas o gate comercial. Acesso clinico ainda
            exige organizacao correta, perfil autorizado, aceite clinico e Compliance/Safety.
          </p>
        </div>
      </div>
    </section>
  );
}
