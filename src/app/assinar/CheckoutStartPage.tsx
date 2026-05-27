import Link from "next/link";
import { ArrowRight, CheckCircle2, LockKeyhole, MessageCircle, ShieldCheck } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

type CheckoutPlan = {
  readonly slug: "starter" | "pro";
  readonly name: string;
  readonly price: string;
  readonly description: string;
  readonly highlights: readonly string[];
};

const plans: Record<CheckoutPlan["slug"], CheckoutPlan> = {
  starter: {
    slug: "starter",
    name: "Starter",
    price: "R$ 39,90",
    description: "Para um profissional ou uma operação pequena começar a usar a IA pelo WhatsApp.",
    highlights: [
      "1 contato autorizado no WhatsApp",
      "7 dias ou 30 mensagens de teste",
      "Triagem e primeiro atendimento",
    ],
  },
  pro: {
    slug: "pro",
    name: "Pro",
    price: "R$ 59,90",
    description: "Para clínica, hospital ou pet shop com equipe designada no primeiro atendimento.",
    highlights: [
      "Até 5 usuários da organização",
      "7 dias ou 30 mensagens de teste",
      "Histórico, consumo e billing",
    ],
  },
};

export function CheckoutStartPage({ planSlug }: { readonly planSlug: CheckoutPlan["slug"] }) {
  const plan = plans[planSlug];
  const otherPlan = planSlug === "starter" ? plans.pro : plans.starter;

  return (
    <PublicSiteShell active="precos">
      <section className="bg-field">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <aside className="lg:sticky lg:top-28">
            <p className="text-sm font-semibold uppercase text-river">Assinatura QuickVet Pro</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Primeiro cadastramos o WhatsApp. Depois você paga.
            </h1>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Esse passo liga o pagamento ao número que vai conversar com a IA. Assim, quando o
              Mercado Pago aprovar, o WhatsApp certo é liberado automaticamente.
            </p>

            <div className="mt-8 surface rounded-lg p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-river">Plano escolhido</p>
                  <h2 className="mt-1 text-3xl font-semibold text-slate-950">{plan.name}</h2>
                </div>
                <p className="text-right text-2xl font-semibold text-moss">
                  {plan.price}
                  <span className="block text-sm font-medium text-slate-500">/mês</span>
                </p>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">{plan.description}</p>
              <div className="mt-5 grid gap-3">
                {plan.highlights.map((item) => (
                  <div className="flex items-center gap-3" key={item}>
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-moss" />
                    <span className="text-sm font-medium text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
              <Link
                className="mt-5 inline-flex text-sm font-semibold text-river hover:text-slate-950"
                href={`/assinar/${otherPlan.slug}`}
              >
                Trocar para {otherPlan.name}
              </Link>
            </div>
          </aside>

          <div className="surface rounded-lg p-6">
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 pb-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-moss text-white">
                <MessageCircle aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-xl font-semibold text-slate-950">Dados para liberar a IA</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Use o WhatsApp do veterinário ou da equipe designada que vai consultar o QuickVet Pro.
                </p>
              </div>
            </div>

            <form action="/api/billing/precheckout" className="mt-6 grid gap-5" method="post">
              <input name="plan" type="hidden" value={plan.slug} />

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-800">Nome do responsável</span>
                <input
                  autoComplete="name"
                  className="focus-ring h-12 rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950"
                  maxLength={120}
                  name="customerName"
                  placeholder="Dr. Diego Dias"
                  required
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-800">E-mail de cobrança</span>
                <input
                  autoComplete="email"
                  className="focus-ring h-12 rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950"
                  inputMode="email"
                  maxLength={160}
                  name="email"
                  placeholder="email@clinica.com.br"
                  required
                  type="email"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-semibold text-slate-800">WhatsApp que usará a IA</span>
                <input
                  autoComplete="tel"
                  className="focus-ring h-12 rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950"
                  inputMode="tel"
                  maxLength={24}
                  name="whatsappPhone"
                  placeholder="+55 44 99909-1148"
                  required
                  type="tel"
                />
              </label>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                <input
                  className="mt-1 h-4 w-4 accent-[#1f7a5f]"
                  name="acceptedTerms"
                  required
                  type="checkbox"
                />
                <span className="text-sm leading-6 text-slate-600">
                  Confirmo que o QuickVet Pro será usado por veterinário ou equipe designada como
                  apoio ao primeiro atendimento, sem substituir consulta presencial, diagnóstico
                  definitivo ou prescrição autônoma.
                </span>
              </label>

              <button
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-moss px-5 text-sm font-semibold text-white shadow-soft hover:bg-[#17654f]"
                type="submit"
              >
                Ir para pagamento seguro
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <LockKeyhole aria-hidden="true" className="mt-1 h-4 w-4 text-river" />
                <p className="text-sm leading-6 text-slate-600">
                  O app registra hashes, não telefone ou e-mail bruto, para liberar o WhatsApp.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck aria-hidden="true" className="mt-1 h-4 w-4 text-moss" />
                <p className="text-sm leading-6 text-slate-600">
                  O pagamento aprovado libera a IA; trial vencido continua bloqueando novas consultas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicSiteShell>
  );
}
