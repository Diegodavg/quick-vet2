import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const planRows = [
  {
    label: "Trial",
    value: "7 dias ou 30 mensagens",
    detail: "O primeiro limite atingido bloqueia novas respostas comuns da IA.",
  },
  {
    label: "Gratis",
    value: "Automatico",
    detail: "O contato autorizado comeca o trial no primeiro uso pelo WhatsApp.",
  },
  {
    label: "Pagante",
    value: "Lista ativa",
    detail: "Contato em plano ativo ignora o trial e continua recebendo resposta.",
  },
];

export default function AppBillingPage() {
  return (
    <AppShell active="billing" eyebrow="App da clinica" title="Plano e consumo">
      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Contagem real por contato autorizado no WhatsApp."
          title="Trial"
          tone="good"
          value="7d / 30"
        />
        <StatusCard
          detail="Gateway deve gravar os pagantes ativos para liberar a IA."
          title="Plano"
          tone="warn"
          value="Gateway"
        />
        <StatusCard
          detail="Trial vencido envia aviso e nao roda resposta clinica comum."
          title="Bloqueio"
          tone="danger"
          value="Automatico"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Assinatura</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">
          O cliente ve plano, consumo e proxima acao. O WhatsApp bloqueia automaticamente.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          O WhatsApp ja tem gate de acesso: trial gratis por contato, bloqueio automatico e caminho
          para liberar contatos pagantes. A proxima camada e o Mercado Pago gravar o status pagante
          automaticamente.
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
