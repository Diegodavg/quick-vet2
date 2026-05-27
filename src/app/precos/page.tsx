import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

const plans = [
  {
    name: "Piloto assistido",
    price: "Teste inicial",
    detail: "Para validar a operação com acompanhamento e sem venda automática aberta.",
    items: ["7 dias ou 30 mensagens", "Equipe profissional designada", "Primeiro uso acompanhado"],
  },
  {
    name: "Clínica Pro",
    price: "Mensal",
    detail: "Plano comercial para manter o WhatsApp da IA ativo para a equipe.",
    items: ["WhatsApp da IA", "Consumo por organização", "Histórico e billing"],
  },
  {
    name: "Hospital",
    price: "Sob medida",
    detail: "Para maior volume, múltiplas equipes, auditoria e governança reforçada.",
    items: ["Gestão de usuários", "Auditoria ampliada", "Implantação assistida"],
  },
];

export default function PrecosPage() {
  return (
    <PublicSiteShell active="precos">
      <span className="sr-only">Beta Planos Teste gratis sem checkout publico</span>
      <section className="bg-field">
        <div className="mx-auto max-w-7xl px-5 py-14">
          <p className="text-sm font-semibold uppercase text-river">Planos</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Comece com piloto assistido antes da venda automática.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            O modelo comercial é mensal, com teste gratuito limitado a 7 dias ou 30 mensagens. O
            checkout recorrente será liberado somente quando billing, auth e aprovações estiverem prontos.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-3">
          {plans.map((plan) => (
            <article className="surface rounded-lg p-6" key={plan.name}>
              <p className="text-sm font-semibold text-river">{plan.name}</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">{plan.price}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{plan.detail}</p>
              <div className="mt-5 grid gap-3">
                {plan.items.map((item) => (
                  <div className="flex items-center gap-3" key={item}>
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-moss" />
                    <span className="text-sm font-medium text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-field">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Condição atual</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              Hoje a venda recomendada é beta fechado com ativação manual.
            </h2>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Isso evita prometer checkout público, automação de cobrança e uso clínico amplo antes
              das aprovações finais.
            </p>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <p className="font-semibold text-amber-950">Sem checkout público nesta fase</p>
            <p className="mt-2 text-sm leading-6 text-amber-900">
              Pagamento real, preços finais e cobrança recorrente devem ser aprovados antes de qualquer
              custo ou integração financeira.
            </p>
            <Link
              className="focus-ring mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-night px-5 text-sm font-semibold text-white"
              href="/entrar"
            >
              Ver app do cliente
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicSiteShell>
  );
}
