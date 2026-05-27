import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const planRows = [
  { label: "Trial", value: "7 dias ou 30 mensagens", detail: "O primeiro limite atingido encerra o teste." },
  { label: "Acesso", value: "Equipe da clínica", detail: "Plano libera o WhatsApp da IA para profissionais autorizados." },
  { label: "Histórico", value: "Preservado", detail: "Bloqueio de trial não apaga histórico nem acesso ao billing." },
];

export default function AppBillingPage() {
  return (
    <AppShell active="billing" eyebrow="App da clínica" title="Plano e consumo">
      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Controle comercial previsto para o piloto assistido."
          title="Trial"
          tone="good"
          value="7d / 30"
        />
        <StatusCard
          detail="Assinatura recorrente será ativada depois do fluxo de pagamento aprovado."
          title="Plano"
          tone="warn"
          value="Manual"
        />
        <StatusCard
          detail="Novas consultas clínicas ficam bloqueadas quando trial ou plano vencem."
          title="Bloqueio"
          tone="danger"
          value="Automático"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Assinatura</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">
          O cliente vê plano, consumo e próxima ação. Nada de provider ou debug.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          A cobrança automática via Mercado Pago ainda deve passar por configuração e aprovação.
          Enquanto isso, a experiência do cliente fica simples: saber se pode usar, quanto já usou
          e o que precisa fazer para continuar.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {planRows.map((row) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={row.label}>
              <p className="text-sm font-medium text-slate-500">{row.label}</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-950">{row.value}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{row.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
