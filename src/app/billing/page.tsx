import { AppShell } from "../components/AppShell";
import { StatusCard } from "../components/StatusCard";

const states = ["trialing", "active", "past_due", "blocked", "canceled"];

export default function BillingPage() {
  return (
    <AppShell active="billing" eyebrow="Assinatura e trial" title="Billing">
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Bloqueio ocorre no primeiro limite alcancado."
          title="Trial"
          tone="good"
          value="5 dias"
        />
        <StatusCard
          detail="Respostas automaticas nao contam na recomendacao inicial."
          title="Mensagens"
          tone="info"
          value="12/30"
        />
        <StatusCard
          detail="Mercado Pago sera integrado em etapa posterior."
          title="Pagamento"
          tone="warn"
          value="Nao conectado"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Planos</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Oferta inicial prevista</h2>
          <div className="mt-5 grid gap-3">
            {["Profissional", "Clinica", "Hospital"].map((plan) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={plan}>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-semibold text-slate-950">{plan}</h3>
                  <span className="text-sm font-medium text-moss">Mensal</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Preco final, limites e volume ainda dependem da decisao comercial.
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Estados</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Contrato visual de acesso</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {states.map((state) => (
              <span className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700" key={state}>
                {state}
              </span>
            ))}
          </div>
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4">
            <p className="font-semibold text-rose-950">Bloqueio esperado</p>
            <p className="mt-2 text-sm leading-6 text-rose-900">
              Ao fim do trial, novas interacoes clinicas param; historico e tela de assinatura continuam acessiveis.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
