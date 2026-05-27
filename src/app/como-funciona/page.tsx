import Link from "next/link";
import { ArrowRight, MessageCircle, Stethoscope, UsersRound } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

const steps = [
  {
    title: "Tutor procura a clínica",
    detail: "Chega ao balcão, liga ou manda mensagem para o WhatsApp da clínica.",
  },
  {
    title: "Equipe consulta a IA",
    detail: "Atendente ou veterinário usa o WhatsApp contratado do QuickVet Pro como apoio interno.",
  },
  {
    title: "IA organiza o raciocínio",
    detail: "Apoia triagem, sinais de alerta, perguntas iniciais, exames e evidências quando disponíveis.",
  },
  {
    title: "Equipe decide e orienta",
    detail: "A decisão e a comunicação com o tutor continuam com a equipe profissional.",
  },
];

export default function ComoFuncionaPage() {
  return (
    <PublicSiteShell active="como-funciona">
      <section className="bg-field">
        <div className="mx-auto max-w-7xl px-5 py-14">
          <p className="text-sm font-semibold uppercase text-river">Como funciona</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            QuickVet Pro não substitui a equipe. Ele deixa o primeiro atendimento mais organizado.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            O produto foi desenhado para clínicas, hospitais, pet shops e equipes veterinárias que
            precisam consultar uma IA especializada durante o atendimento.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-4 px-5 py-12 md:grid-cols-4">
          {steps.map((step, index) => (
            <article className="surface rounded-lg p-5" key={step.title}>
              <p className="text-xs font-semibold text-river mono-tabular">
                {String(index + 1).padStart(2, "0")}
              </p>
              <h2 className="mt-3 text-lg font-semibold text-slate-950">{step.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{step.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-field">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 lg:grid-cols-3">
          <article className="surface rounded-lg p-5">
            <MessageCircle aria-hidden="true" className="h-6 w-6 text-river" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">WhatsApp como canal</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              A equipe consulta a IA pelo WhatsApp do plano, sem expor o tutor a atendimento autônomo.
            </p>
          </article>
          <article className="surface rounded-lg p-5">
            <Stethoscope aria-hidden="true" className="h-6 w-6 text-moss" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Apoio clínico com limite</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              A resposta deve ser cautelosa, pedir contexto quando faltar dado e evitar certeza diagnóstica.
            </p>
          </article>
          <article className="surface rounded-lg p-5">
            <UsersRound aria-hidden="true" className="h-6 w-6 text-amber-700" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Perfis diferentes</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Veterinário, estudante e atendente têm permissões diferentes dentro do fluxo.
            </p>
          </article>
        </div>
      </section>

      <section className="bg-night text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-emerald-200">Próximo passo</p>
            <h2 className="mt-2 text-2xl font-semibold">Veja o plano de piloto para sua clínica.</h2>
          </div>
          <Link
            className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-night"
            href="/precos"
          >
            Ver planos
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicSiteShell>
  );
}
