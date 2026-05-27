import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const steps = [
  {
    title: "1. Equipe autorizada",
    detail: "Somente veterinário, atendente ou pessoa designada pela organização usa a IA.",
  },
  {
    title: "2. Plano ou trial ativo",
    detail: "O WhatsApp da IA responde apenas quando o acesso comercial estiver liberado.",
  },
  {
    title: "3. Consulta pelo WhatsApp",
    detail: "A equipe descreve o caso e recebe apoio para triagem, perguntas e encaminhamento.",
  },
  {
    title: "4. Decisão humana",
    detail: "A clínica orienta o tutor e encaminha casos graves para atendimento presencial.",
  },
];

export default function AppWhatsAppPage() {
  return (
    <AppShell active="whatsapp" eyebrow="App da clínica" title="WhatsApp da IA">
      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Canal oficial configurado para piloto assistido, sem abertura ampla para clientes finais."
          title="Canal"
          tone="info"
          value="Piloto"
        />
        <StatusCard
          detail="Apenas contatos profissionais autorizados devem consultar a IA."
          title="Acesso"
          tone="warn"
          value="Equipe"
        />
        <StatusCard
          detail="Mensagem do tutor final deve continuar sendo atendida pela clínica."
          title="Tutor"
          tone="danger"
          value="Não acessa"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Como usar</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">
          O WhatsApp é um apoio de bastidor para o primeiro atendimento.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          O atendente ou veterinário consulta o QuickVet Pro durante o atendimento. A resposta volta
          para a equipe com limites clínicos claros, sem diagnóstico definitivo e sem prescrição
          autônoma.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {steps.map((step) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.title}>
              <h3 className="text-sm font-semibold text-slate-950">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{step.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Estado do canal</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Pronto para teste assistido</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            O painel do cliente mostra apenas o que importa para operar: canal, acesso, plano e
            próxima ação. Diagnóstico de provider, webhook, token e logs fica na área interna.
          </p>
        </article>
        <article className="rounded-lg border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-medium text-amber-900">Importante</p>
          <h2 className="mt-1 text-xl font-semibold text-amber-950">Casos graves não esperam IA</h2>
          <p className="mt-3 text-sm leading-6 text-amber-900">
            Dificuldade respiratória, convulsões, sangramento intenso, intoxicação, trauma,
            obstrução urinária, choque e prostração grave devem ir para atendimento presencial
            imediato.
          </p>
        </article>
      </section>
    </AppShell>
  );
}
