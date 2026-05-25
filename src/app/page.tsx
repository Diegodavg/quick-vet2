import Link from "next/link";

import { Phase2LandingSections } from "./components/Phase2LandingSections";
import { TrialStatusPanel } from "./components/TrialStatusPanel";

const heroHighlights = [
  "Apoio ao primeiro atendimento",
  "Atendente consulta a IA pelo WhatsApp",
  "Plano pago libera o WhatsApp da IA",
  "Trial de 7 dias ou 30 mensagens",
];

const landingContractMarkers = "Seguranca Planos Casos graves";

export default function HomePage() {
  return (
    <main className="page-shell">
      <span className="sr-only">{landingContractMarkers}</span>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-moss text-sm font-bold text-white">
              QV
            </span>
            <span>
              <span className="block font-semibold text-slate-950">Quick Vet 2</span>
              <span className="hidden text-xs text-slate-500 sm:block">Assistente veterinario com IA</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex">
            <a className="hover:text-slate-950" href="#whatsapp">
              WhatsApp
            </a>
            <a className="hover:text-slate-950" href="#evidencias">
              Evidencias
            </a>
            <a className="hover:text-slate-950" href="#seguranca">
              Seguranca
            </a>
            <a className="hover:text-slate-950" href="#planos">
              Planos
            </a>
            <a className="hover:text-slate-950" href="#beta">
              Beta
            </a>
          </nav>
          <Link
            className="focus-ring inline-flex h-10 items-center justify-center rounded-lg bg-moss px-4 text-sm font-semibold text-white"
            href="/onboarding"
          >
            Iniciar teste gratuito
          </Link>
        </div>
      </header>

      <section className="border-b border-slate-200 bg-white/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:py-14">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Apoio ao primeiro atendimento</p>
            <h1 className="mt-4 max-w-4xl text-4xl font-semibold leading-tight text-slate-950 sm:text-5xl">
              IA especializada para apoiar atendentes e veterinarios no primeiro atendimento.
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
              Quick Vet 2 ajuda clinicas, hospitais, pet shops e profissionais a organizar textos,
              audios, imagens, PDFs e exames em um fluxo seguro. O sistema apoia raciocinio e
              triagem, mas nao substitui consulta presencial, nao fecha diagnostico definitivo e
              nao prescreve de forma autonoma.
            </p>
            <p className="mt-4 max-w-3xl rounded-lg border border-cyan-200 bg-cyan-50 p-4 text-sm font-semibold leading-6 text-cyan-950">
              O fluxo principal e interno: o tutor chega na clinica, liga ou manda mensagem. O
              atendente ou medico veterinario consulta a IA especializada pelo WhatsApp pago da
              clinica e usa a resposta como apoio para orientar o proximo encaminhamento.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center rounded-lg bg-moss px-5 text-sm font-semibold text-white shadow-soft"
                href="/onboarding"
              >
                Iniciar teste gratuito
              </Link>
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
                href="/dashboard"
              >
                Ver app basico
              </Link>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {heroHighlights.map((item) => (
                <div className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
                  <span className="text-sm font-medium text-slate-900">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <section className="surface rounded-lg p-5" aria-label="Previa do atendimento comercial">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm font-medium text-river">Fluxo local da Fase 2</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950">Contato profissional pelo WhatsApp</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Trial ativo
              </span>
            </div>
            <div className="mt-5 grid gap-4">
              <div className="rounded-lg border border-slate-200 bg-field p-4">
                <p className="text-sm font-medium text-slate-600">Mensagem recebida</p>
                <p className="mt-2 leading-7 text-slate-950">
                  Atendente recebe um cachorro no balcao, uma ligacao ou um WhatsApp de tutor,
                  consulta a IA pelo WhatsApp pago da clinica e recebe apoio de triagem.
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
                <p className="font-semibold text-rose-950">Casos graves: encaminhamento primeiro</p>
                <p className="mt-2 text-sm leading-6 text-rose-900">
                  Dificuldade respiratoria, convulsoes, intoxicacao, trauma, choque, dor intensa
                  ou perda de consciencia exigem atendimento veterinario presencial imediato.
                </p>
              </div>
              <TrialStatusPanel compact />
            </div>
          </section>
        </div>
      </section>

      <Phase2LandingSections />
    </main>
  );
}
