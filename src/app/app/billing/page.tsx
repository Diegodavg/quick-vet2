import Link from "next/link";
import { ArrowRight, CreditCard, MessageCircle, ShieldCheck } from "lucide-react";

import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const planRows = [
  {
    label: "Starter",
    value: "R$ 39,90/mês",
    detail: "1 contato autorizado, trial grátis e apoio pelo WhatsApp da IA.",
    href: "/api/billing/checkout?plan=starter",
  },
  {
    label: "Pro",
    value: "R$ 59,90/mês",
    detail: "Até 5 usuários da organização, histórico, consumo e billing.",
    href: "/api/billing/checkout?plan=pro",
  },
  {
    label: "Trial",
    value: "7 dias ou 30 mensagens",
    detail: "O primeiro limite atingido bloqueia novas respostas comuns da IA.",
    href: undefined,
  },
];

export default function AppBillingPage() {
  return (
    <AppShell active="billing" eyebrow="App da clínica" title="Plano e consumo">
      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Contagem real por contato autorizado no WhatsApp."
          title="Trial"
          tone="good"
          value="7d / 30"
        />
        <StatusCard
          detail="Starter R$ 39,90 e Pro R$ 59,90 já estão definidos."
          title="Planos"
          tone="good"
          value="2 ativos"
        />
        <StatusCard
          detail="Trial vencido envia aviso e não roda resposta clínica comum."
          title="Bloqueio"
          tone="danger"
          value="Automático"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Assinatura</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">
              O pagamento vai liberar ou bloquear a IA no WhatsApp.
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
              O WhatsApp já bloqueia o trial vencido. A próxima etapa é conectar o Mercado Pago para
              registrar pagamento aprovado e marcar o contato como pagante automaticamente.
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Mercado Pago preparado, aguardando credencial da conta.
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {planRows.map((row) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={row.label}>
              <p className="text-sm font-medium text-slate-500">{row.label}</p>
              <h3 className="mt-1 text-lg font-semibold text-slate-950">{row.value}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{row.detail}</p>
              {row.href ? (
                <Link
                  className="focus-ring mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-night px-4 text-sm font-semibold text-white"
                  href={row.href}
                >
                  Assinar
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <article className="surface rounded-lg p-5">
          <CreditCard aria-hidden="true" className="h-5 w-5 text-river" />
          <h2 className="mt-4 text-lg font-semibold text-slate-950">Checkout recorrente</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Planos mensais definidos para assinatura recorrente no Mercado Pago.
          </p>
        </article>
        <article className="surface rounded-lg p-5">
          <MessageCircle aria-hidden="true" className="h-5 w-5 text-moss" />
          <h2 className="mt-4 text-lg font-semibold text-slate-950">Liberação da IA</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Pagamento aprovado deve liberar o contato e tirar o limite do trial.
          </p>
        </article>
        <article className="surface rounded-lg p-5">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 text-amber-700" />
          <h2 className="mt-4 text-lg font-semibold text-slate-950">Falha fechada</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Pagamento pendente, recusado ou ausente mantém a IA clínica bloqueada.
          </p>
        </article>
      </section>
    </AppShell>
  );
}
