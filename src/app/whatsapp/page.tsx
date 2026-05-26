import Link from "next/link";

import { AppShell } from "../components/AppShell";
import { ProgressList, type ProgressItem } from "../components/ProgressList";
import { StatusCard } from "../components/StatusCard";
import { WhatsAppNumberActivationPanel } from "../components/WhatsAppNumberActivationPanel";
import { WhatsAppReplyDiagnosticPanel } from "../components/WhatsAppReplyDiagnosticPanel";
import { WhatsAppRuntimeReadinessPanel } from "../components/WhatsAppRuntimeReadinessPanel";

const inboundTypes = [
  {
    title: "Texto",
    detail: "Pergunta enviada pela equipe para consultar a IA especializada durante o primeiro atendimento.",
  },
  {
    title: "Áudio",
    detail: "Evento reservado com metadados de mídia; sem transcrição ou IA nesta fase.",
  },
  {
    title: "Imagem",
    detail: "Entrada prevista para foto clínica ou documento visual, sem upload real ainda.",
  },
  {
    title: "PDF",
    detail: "Contrato preparado para exames e documentos, sem storage ou parsing real.",
  },
  {
    title: "Status",
    detail: "Estados de entrega/leitura tratados como evento operacional, não como conversa.",
  },
];

const ingestionChecklist: ProgressItem[] = [
  {
    title: "Idempotência",
    detail: "Deduplicar eventos por identificador externo antes de fila, custo ou contagem de trial.",
    status: "ready",
    meta: "Contrato de readiness, sem persistencia real.",
  },
  {
    title: "Verificação",
    detail: "Validar origem, assinatura e formato do payload antes de aceitar mensagens de entrada.",
    status: "ready",
    meta: "Sem token, secret ou chamada externa nesta tela.",
  },
  {
    title: "Trial",
    detail: "Liberar consulta da equipe ao WhatsApp da IA apenas com trial ou assinatura ativa.",
    status: "pending",
    meta: "Depende dos contadores reais de produto.",
  },
  {
    title: "Profile",
    detail: "Aplicar limites por perfil: veterinário, estudante e atendente antes de respostas clínicas.",
    status: "pending",
    meta: "Sem auth real nesta fase.",
  },
  {
    title: "Media",
    detail: "Registrar somente referências seguras para áudio, imagem e PDF, sem expor dado clínico bruto em log.",
    status: "pending",
    meta: "Depende de storage segregado por organização.",
  },
  {
    title: "Audit",
    detail: "Criar trilha mínima para evento aceito, rejeitado, duplicado ou bloqueado por política.",
    status: "pending",
    meta: "Auditoria preparada em contrato, sem banco real.",
  },
];

export default function WhatsAppPage() {
  return (
    <AppShell active="whatsapp" eyebrow="Fase 3" title="Status de ingestão WhatsApp">
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Caminho alvo para produção comercial, ainda sem API real ou credenciais."
          title="Provider alvo"
          tone="good"
          value="API oficial"
        />
        <StatusCard
          detail="Pode servir como lab/middleware controlado, com risco operacional maior."
          title="Evolution"
          tone="warn"
          value="Lab"
        />
        <StatusCard
          detail="Não libera consulta real da equipe enquanto plano/trial, credenciais e gates não estiverem prontos."
          title="Estado atual"
          tone="info"
          value="provider-free"
        />
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
              <p className="text-sm font-medium text-river">Primeira tela testável</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Simulador WhatsApp + IA</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Prévia local do apoio ao primeiro atendimento: o atendente ou veterinário consulta a IA pelo
              WhatsApp pago da clínica durante atendimento no balcão, telefone ou WhatsApp do
              tutor. A resposta volta para a equipe, que faz o encaminhamento.
            </p>
          </div>
          <Link
            className="focus-ring inline-flex h-11 w-fit items-center justify-center rounded-lg bg-moss px-5 text-sm font-semibold text-white"
            href="/whatsapp/simulator"
          >
            Abrir simulador
          </Link>
        </div>
      </section>

      <WhatsAppNumberActivationPanel />

      <WhatsAppReplyDiagnosticPanel />

      <WhatsAppRuntimeReadinessPanel />

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Fluxo comercial correto</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">
          Tutor procura a clínica; equipe consulta a IA; equipe orienta o encaminhamento.
        </h2>
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {[
            "Tutor chega, liga ou manda mensagem para a clínica.",
            "Atendente ou veterinário consulta a IA especializada pelo WhatsApp contratado.",
            "IA responde com apoio de triagem, limites clínicos e próximas perguntas.",
            "Equipe decide e orienta atendimento presencial, encaixe ou escalonamento.",
          ].map((item, index) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
              <p className="text-xs font-semibold text-slate-500 mono-tabular">0{index + 1}</p>
              <p className="mt-2 text-sm font-semibold leading-6 text-slate-950">{item}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="surface rounded-lg p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-river">Entrada prevista</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Tipos recebidos</h2>
            </div>
            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Sem webhook real
            </span>
          </div>
          <div className="mt-5 grid gap-3">
            {inboundTypes.map((type) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={type.title}>
                <p className="font-semibold text-slate-950">{type.title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">{type.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-river">Readiness</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Checklist de ingestion</h2>
            </div>
            <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
              Provider-free
            </span>
          </div>
          <div className="mt-5">
            <ProgressList items={ingestionChecklist} />
          </div>
        </section>
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Proximo passo</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Webhook skeleton</h2>
          </div>
          <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
            Sem credenciais
          </span>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">Contrato de payload</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Definir entrada unica para API oficial e adaptador Evolution sem amarrar provider real.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">Estados recuperaveis</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Separar aceito, rejeitado, duplicado, bloqueado por trial e pendente de mídia.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">Limite clinico</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Encaminhar emergências para atendimento presencial e bloquear diagnóstico ou prescrição autônoma.
            </p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
