import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle, ShieldCheck } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

const plans = [
  {
    name: "Starter",
    price: "R$ 39,90",
    detail: "Para profissional ou equipe pequena validar o apoio da IA pelo WhatsApp.",
    highlighted: false,
    checkoutHref: "/api/billing/checkout?plan=starter",
    items: [
      "Teste grátis: 7 dias ou 30 mensagens",
      "1 contato autorizado no WhatsApp",
      "Triagem e primeiro atendimento",
      "Alertas de segurança clínica",
    ],
  },
  {
    name: "Pro",
    price: "R$ 59,90",
    detail: "Para clínica, hospital ou pet shop com equipe designada usando a IA no balcão.",
    highlighted: true,
    checkoutHref: "/api/billing/checkout?plan=pro",
    items: [
      "Teste grátis: 7 dias ou 30 mensagens",
      "Até 5 usuários da organização",
      "WhatsApp da IA para a equipe",
      "Histórico, consumo e billing",
    ],
  },
];

export default function PrecosPage() {
  return (
    <PublicSiteShell active="precos">
      <span className="sr-only">Planos Starter Pro Mercado Pago em preparacao</span>
      <section className="bg-field">
        <div className="mx-auto max-w-7xl px-5 py-14">
          <p className="text-sm font-semibold uppercase text-river">Planos</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Escolha o plano e comece o teste gratuito pelo WhatsApp.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            O QuickVet Pro é um apoio de primeiro atendimento para veterinários e equipes
            designadas. O trial acaba quando atingir 7 dias ou 30 mensagens, o que vier primeiro.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-2">
          {plans.map((plan) => (
            <article
              className={
                plan.highlighted
                  ? "rounded-lg border border-moss bg-moss p-6 text-white shadow-soft"
                  : "surface rounded-lg p-6"
              }
              key={plan.name}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className={plan.highlighted ? "text-sm font-semibold text-emerald-100" : "text-sm font-semibold text-river"}>
                    {plan.name}
                  </p>
                  <h2 className="mt-2 text-4xl font-semibold tracking-tight">
                    {plan.price}
                    <span className={plan.highlighted ? "ml-1 text-base font-medium text-emerald-100" : "ml-1 text-base font-medium text-slate-500"}>
                      /mês
                    </span>
                  </h2>
                </div>
                {plan.highlighted ? (
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-moss">
                    Mais vendido
                  </span>
                ) : null}
              </div>
              <p className={plan.highlighted ? "mt-4 text-sm leading-6 text-emerald-50" : "mt-4 text-sm leading-6 text-slate-600"}>
                {plan.detail}
              </p>
              <div className="mt-6 grid gap-3">
                {plan.items.map((item) => (
                  <div className="flex items-center gap-3" key={item}>
                    <CheckCircle2
                      aria-hidden="true"
                      className={plan.highlighted ? "h-4 w-4 text-emerald-100" : "h-4 w-4 text-moss"}
                    />
                    <span className={plan.highlighted ? "text-sm font-medium text-white" : "text-sm font-medium text-slate-700"}>
                      {item}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                className={
                  plan.highlighted
                    ? "focus-ring mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-moss"
                    : "focus-ring mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-night px-5 text-sm font-semibold text-white"
                }
                href={plan.checkoutHref}
              >
                Assinar {plan.name}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-field">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-2">
          <article className="surface rounded-lg p-5">
            <MessageCircle aria-hidden="true" className="h-6 w-6 text-river" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">A IA responde pelo WhatsApp da equipe</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              O tutor fala com a clínica. A equipe consulta o QuickVet Pro pelo WhatsApp contratado e
              conduz o atendimento com responsabilidade profissional.
            </p>
          </article>
          <article className="surface rounded-lg p-5">
            <ShieldCheck aria-hidden="true" className="h-6 w-6 text-moss" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Pagamento libera o acesso da IA</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              O bloqueio por trial já está ativo. A próxima camada conecta o Mercado Pago para
              liberar automaticamente o contato pagante e bloquear inadimplentes.
            </p>
          </article>
        </div>
      </section>
    </PublicSiteShell>
  );
}
