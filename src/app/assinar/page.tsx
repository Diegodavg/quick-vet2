import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

const plans = [
  {
    slug: "starter",
    name: "Starter",
    price: "R$ 39,90",
    description: "Para começar com um contato autorizado no WhatsApp.",
  },
  {
    slug: "pro",
    name: "Pro",
    price: "R$ 59,90",
    description: "Para clínica, hospital ou pet shop com equipe designada.",
  },
] as const;

export default function AssinarPage() {
  return (
    <PublicSiteShell active="precos">
      <section className="bg-field">
        <div className="mx-auto max-w-7xl px-5 py-14">
          <p className="text-sm font-semibold uppercase text-river">Assinar</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Escolha o plano para liberar a IA no WhatsApp.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            No próximo passo você informa o WhatsApp da equipe. Esse vínculo permite liberar a IA
            automaticamente quando o Mercado Pago aprovar a assinatura.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-2">
          {plans.map((plan) => (
            <article className="surface rounded-lg p-6" key={plan.slug}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-river">{plan.name}</p>
                  <h2 className="mt-2 text-4xl font-semibold tracking-tight text-slate-950">
                    {plan.price}
                    <span className="ml-1 text-base font-medium text-slate-500">/mês</span>
                  </h2>
                </div>
                <CheckCircle2 aria-hidden="true" className="h-6 w-6 text-moss" />
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">{plan.description}</p>
              <Link
                className="focus-ring mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-moss px-5 text-sm font-semibold text-white shadow-soft hover:bg-[#17654f]"
                href={`/assinar/${plan.slug}`}
              >
                Continuar com {plan.name}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
      </section>
    </PublicSiteShell>
  );
}
