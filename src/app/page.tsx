import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UsersRound,
} from "lucide-react";

import { PublicSiteShell } from "./components/PublicSiteShell";

const landingContractMarkers = "Seguranca Planos Casos graves Teste gratis Aviso clinico Mercado Pago WhatsApp oficial Beta";

const proofPoints = [
  "IA pelo WhatsApp oficial para equipe profissional",
  "Apoio de triagem e primeiro atendimento",
  "Trial de 7 dias ou 30 mensagens",
  "Limites clínicos explícitos",
];

const audiences = [
  "Clínicas veterinárias",
  "Hospitais veterinários",
  "Pet shops com atendimento",
  "Equipes e estudantes supervisionados",
];

const flow = [
  {
    title: "Tutor fala com a clínica",
    detail: "No balcão, por telefone ou pelo WhatsApp da própria clínica.",
  },
  {
    title: "Equipe consulta o QuickVet Pro",
    detail: "O atendente ou veterinário pede apoio pelo WhatsApp da IA.",
  },
  {
    title: "IA organiza o atendimento",
    detail: "Triagem, sinais de alerta, perguntas iniciais e cautela clínica.",
  },
  {
    title: "Equipe orienta o tutor",
    detail: "A decisão final continua com a equipe profissional.",
  },
];

const commercialHighlights = [
  {
    title: "Mais segurança no balcão",
    detail: "Ajuda a equipe a reconhecer sinais de alerta e encaminhar casos graves.",
    icon: ShieldAlert,
  },
  {
    title: "Resposta padronizada",
    detail: "Organiza informações antes de escalar para o veterinário responsável.",
    icon: MessageCircle,
  },
  {
    title: "Posicionamento profissional",
    detail: "Não promete diagnóstico automático nem atendimento direto ao tutor.",
    icon: Stethoscope,
  },
];

export default function HomePage() {
  return (
    <PublicSiteShell active="home">
      <span className="sr-only">{landingContractMarkers}</span>

      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,0.12)_0_1px,transparent_1px_80px)] opacity-30" />
        <div className="absolute right-0 top-0 hidden h-full w-[45%] bg-slate-100/10 lg:block" />
        <div className="absolute bottom-0 right-0 hidden h-40 w-[55%] bg-moss lg:block" />
        <div className="relative mx-auto max-w-7xl px-5 py-14 sm:py-16 lg:py-20">
          <div className="max-w-4xl">
            <p className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-semibold text-white">
              <Sparkles aria-hidden="true" className="h-4 w-4 text-white" />
              Assistente veterinário de primeiro atendimento
            </p>
            <h1 className="mt-6 text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
              IA veterinária pelo WhatsApp para apoiar a equipe da clínica.
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-mint/90">
              O QuickVet Pro ajuda veterinários, atendentes e equipes autorizadas a organizar
              triagem, sintomas, exames e próximos passos sem substituir a consulta presencial.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-moss px-5 text-sm font-semibold text-white shadow-soft hover:bg-[#17654f]"
                href="/precos"
              >
                Iniciar teste gratuito
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center rounded-lg border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white"
                href="/como-funciona"
              >
                Entender o fluxo
              </Link>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
              {proofPoints.map((item) => (
                <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-white/10 p-4" key={item}>
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-white" />
                  <span className="text-sm font-medium text-white/80">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-slate-100">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase text-moss">Não é app genérico</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              É um canal de apoio para quem está atendendo.
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {audiences.map((item) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
                <p className="text-sm font-semibold text-slate-800">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-5 py-12">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase text-river">Como funciona</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              O tutor continua sendo atendido pela clínica. A IA apoia a equipe.
            </h2>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {flow.map((step, index) => (
              <article className="rounded-lg border border-slate-200 bg-slate-50 p-5" key={step.title}>
                <p className="text-xs font-semibold text-moss mono-tabular">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-3 text-lg font-semibold text-slate-950">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{step.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-moss text-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-3">
          {commercialHighlights.map((item) => {
            const Icon = item.icon;

            return (
              <article className="rounded-lg border border-white/15 bg-white/10 p-5" key={item.title}>
                <Icon aria-hidden="true" className="h-6 w-6 text-white" />
                <h3 className="mt-4 text-xl font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-mint/90">{item.detail}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <div>
            <p className="text-sm font-semibold uppercase text-moss">Planos e pagamento</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              Venda inicial com trial e assinatura mensal.
            </h2>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              O trial termina em 7 dias ou 30 mensagens. Depois disso, novas consultas clínicas
              pelo WhatsApp da IA dependem de plano ativo com checkout seguro pelo Mercado Pago.
            </p>
            <Link
              className="focus-ring mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-moss px-5 text-sm font-semibold text-white hover:bg-[#17654f]"
              href="/precos"
            >
              Ver planos
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
            <div className="flex items-start gap-3">
              <ShieldCheck aria-hidden="true" className="mt-1 h-5 w-5 text-moss" />
              <div>
                <p className="font-semibold text-slate-950">Limites clínicos antes da venda</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  O QuickVet Pro não substitui consulta presencial, não emite diagnóstico definitivo
                  e não prescreve de forma autônoma.
                </p>
              </div>
            </div>
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4">
              <p className="text-sm font-semibold text-rose-950">Casos graves</p>
              <p className="mt-2 text-sm leading-6 text-rose-900">
                Dificuldade respiratória, convulsões, intoxicação, trauma, obstrução urinária,
                choque e prostração grave exigem atendimento veterinário presencial imediato.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <UsersRound aria-hidden="true" className="mt-1 h-6 w-6 text-river" />
            <div>
              <p className="text-sm font-semibold uppercase text-river">Pronto para vender melhor</p>
              <h2 className="mt-1 text-2xl font-semibold text-slate-950">
                Site público, app do cliente e área técnica agora têm papéis separados.
              </h2>
            </div>
          </div>
          <Link
            className="focus-ring inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
            href="/entrar"
          >
            Ver app do cliente
          </Link>
        </div>
      </section>
    </PublicSiteShell>
  );
}
