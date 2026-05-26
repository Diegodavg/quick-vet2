import Link from "next/link";
import { ArrowRight, Bot, CheckCircle2, MessageCircle, ShieldCheck, Stethoscope } from "lucide-react";

import { ClinicalCommandVisual } from "./components/ClinicalCommandVisual";
import { Phase2LandingSections } from "./components/Phase2LandingSections";
import { TrialStatusPanel } from "./components/TrialStatusPanel";

const heroHighlights = [
  "Apoio ao primeiro atendimento",
  "Atendente consulta a IA pelo WhatsApp",
  "Plano pago libera o WhatsApp da IA",
  "Trial de 7 dias ou 30 mensagens",
];

const landingContractMarkers = "Seguranca Planos Casos graves Teste gratis Aviso clinico";

export default function HomePage() {
  return (
    <main className="page-shell app-gradient">
      <span className="sr-only">{landingContractMarkers}</span>
      <header className="sticky top-0 z-20 border-b border-white/80 bg-white/80 shadow-[0_8px_28px_rgba(16,33,31,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-night text-white">
              <Stethoscope aria-hidden="true" className="h-5 w-5" />
            </span>
            <span>
              <span className="block whitespace-nowrap font-semibold text-slate-950">QuickVet Pro</span>
              <span className="hidden text-xs text-slate-500 sm:block">Assistente veterinário com IA</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex">
            <a className="hover:text-slate-950" href="#whatsapp">
              WhatsApp
            </a>
            <a className="hover:text-slate-950" href="#evidencias">
              Evidências
            </a>
            <a className="hover:text-slate-950" href="#seguranca">
              Segurança
            </a>
            <a className="hover:text-slate-950" href="#planos">
              Planos
            </a>
            <a className="hover:text-slate-950" href="#beta">
              Beta
            </a>
          </nav>
          <Link
            className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-night px-4 text-sm font-semibold text-white shadow-soft"
            href="/onboarding"
          >
            <span className="sm:hidden">Teste grátis</span>
            <span className="hidden sm:inline">Iniciar teste gratuito</span>
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-white/80 bg-night text-white">
        <div className="tech-grid absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#f4f8f7] to-transparent" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[1fr_0.86fr] lg:items-center lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm font-semibold text-emerald-100">
              <Bot aria-hidden="true" className="h-4 w-4" />
              Apoio ao primeiro atendimento veterinário
            </p>
            <h1 className="mt-5 max-w-4xl text-balance text-4xl font-semibold leading-tight tracking-tight text-white sm:text-6xl">
              IA especializada para a equipe da clínica decidir melhor, mais rápido e com segurança.
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-white/75">
              QuickVet Pro organiza textos, áudios, imagens, PDFs e exames em um fluxo seguro para
              veterinários, atendentes autorizados, hospitais, clínicas e pet shops. O sistema apoia
              raciocínio e triagem, mas não substitui consulta presencial, não fecha diagnóstico
              definitivo e não prescreve de forma autônoma.
            </p>
            <p className="mt-5 max-w-3xl rounded-lg border border-cyan-300/30 bg-cyan-300/10 p-4 text-sm font-semibold leading-6 text-cyan-50">
              O fluxo é interno: o tutor chega à clínica, liga ou manda mensagem. O atendente ou
              médico veterinário consulta a IA pelo WhatsApp contratado da clínica e usa a resposta
              como apoio para orientar o próximo encaminhamento.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-night shadow-soft"
                href="/onboarding"
              >
                Iniciar teste gratuito
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur"
                href="/dashboard"
              >
                Ver app básico
              </Link>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {heroHighlights.map((item) => (
                <div className="flex items-center gap-3 rounded-lg border border-white/20 bg-white/10 p-4" key={item}>
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-200" />
                  <span className="text-sm font-medium text-white/80">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div aria-label="Prévia do atendimento comercial">
            <ClinicalCommandVisual />
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-6 lg:grid-cols-[1fr_1fr_1fr]">
          <article className="surface rounded-lg p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-river">
                <MessageCircle aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-river">WhatsApp profissional</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">Equipe autorizada consulta a IA</h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              O número da IA vira apoio do balcão, telefone e atendimento via WhatsApp da clínica, sempre com plano ativo.
            </p>
          </article>

          <article className="surface rounded-lg p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-moss">
                <ShieldCheck aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-medium text-moss">Limite clínico claro</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">Segurança vem antes da resposta</h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Casos graves são encaminhados presencialmente antes de qualquer conversa longa, cobrança ou análise avançada.
            </p>
          </article>

          <section className="surface rounded-lg p-5" aria-label="Trial comercial">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-medium text-river">Trial comercial</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-950">7 dias ou 30 mensagens</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Trial ativo
              </span>
            </div>
            <div className="mt-5 grid gap-4">
              <TrialStatusPanel compact />
            </div>
          </section>
        </div>
      </section>

      <Phase2LandingSections />

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold text-slate-950">QuickVet Pro</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Apoio profissional ao primeiro atendimento veterinário, com limites clínicos claros.
            </p>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm font-semibold text-slate-600" aria-label="Documentos legais">
            <Link className="hover:text-slate-950" href="/terms.html">
              Termos
            </Link>
            <Link className="hover:text-slate-950" href="/privacy.html">
              Privacidade
            </Link>
            <Link className="hover:text-slate-950" href="/clinical-disclaimer.html">
              Aviso clínico
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
