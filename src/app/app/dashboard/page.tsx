import Link from "next/link";
import { ArrowRight, FileText, MessageCircle, ShieldCheck, UsersRound } from "lucide-react";

import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const actions = [
  "Concluir validação do responsável técnico",
  "Confirmar equipe autorizada a consultar a IA",
  "Ativar ou revisar o plano antes de ampliar o uso",
  "Usar o WhatsApp somente para apoio da equipe, não para tutor final",
];

const recentItems = [
  {
    title: "Triagem de primeiro atendimento",
    status: "Pronta para piloto",
    detail: "Fluxo interno para equipe consultar a IA durante balcão, telefone ou WhatsApp da clínica.",
  },
  {
    title: "WhatsApp da IA",
    status: "Configuração assistida",
    detail: "Canal previsto para uso profissional com trial, plano e contatos autorizados.",
  },
  {
    title: "Documentos e exames",
    status: "Planejado",
    detail: "Uploads reais dependem de storage, retenção e política de dados sensíveis.",
  },
];

export default function AppDashboardPage() {
  return (
    <AppShell active="dashboard" eyebrow="App da clínica" title="Painel do QuickVet Pro">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="A equipe pode testar a experiência com acompanhamento, sem venda automática aberta."
          title="Modo atual"
          tone="info"
          value="Piloto"
        />
        <StatusCard
          detail="O WhatsApp da IA fica liberado apenas para equipe autorizada e com acesso comercial válido."
          title="WhatsApp"
          tone="warn"
          value="Configurar"
        />
        <StatusCard
          detail="Controle previsto: 7 dias ou 30 mensagens, o que vencer primeiro."
          title="Trial"
          tone="good"
          value="7d / 30"
        />
        <StatusCard
          detail="Casos graves sempre exigem encaminhamento presencial imediato."
          title="Segurança clínica"
          tone="danger"
          value="Sempre ativa"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <p className="text-sm font-medium text-river">Fluxo correto</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">
              A clínica atende o tutor. A equipe consulta a IA. A equipe decide o encaminhamento.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              O QuickVet Pro não é um chatbot para o tutor final. Ele é um apoio interno para o
              primeiro atendimento feito por veterinários, atendentes e equipe designada.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-moss px-5 text-sm font-semibold text-white"
                href="/app/whatsapp"
              >
                Configurar WhatsApp
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="focus-ring inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
                href="/app/billing"
              >
                Ver plano e consumo
              </Link>
            </div>
          </div>
          <div className="grid gap-3">
            {actions.map((item, index) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
                <p className="text-xs font-semibold text-slate-500 mono-tabular">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        {recentItems.map((item) => (
          <article className="surface rounded-lg p-5" key={item.title}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-river">
                {item.title.includes("WhatsApp") ? (
                  <MessageCircle aria-hidden="true" className="h-5 w-5" />
                ) : item.title.includes("Documentos") ? (
                  <FileText aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <UsersRound aria-hidden="true" className="h-5 w-5" />
                )}
              </span>
              <div>
                <h3 className="font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-1 text-xs font-semibold uppercase text-river">{item.status}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{item.detail}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 text-emerald-700" />
          <div>
            <p className="font-semibold text-emerald-950">Lembrete operacional</p>
            <p className="mt-2 text-sm leading-6 text-emerald-900">
              O uso real deve começar pequeno, assistido e com revisão humana. Não use dados reais
              sensíveis fora do fluxo aprovado de privacidade, retenção e auditoria.
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
