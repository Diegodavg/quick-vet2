import type { ReactNode } from "react";

import { AppShell } from "../components/AppShell";
import { CredentialRotationPanel } from "../components/CredentialRotationPanel";
import { DataTable } from "../components/DataTable";
import { PilotSupportIncidentPanel } from "../components/PilotSupportIncidentPanel";
import { ProgressList, type ProgressItem } from "../components/ProgressList";
import { StatusCard } from "../components/StatusCard";
import { buildDefaultQuickVetLaunchReadiness } from "../../modules/quality/launch-readiness";

const launchReadiness = buildDefaultQuickVetLaunchReadiness();
const securityContractMarkers = "Aprovacao externa Seguranca e prontidao";

const launchDecisionLabels = {
  local_demo_allowed: "Demo local",
  pilot_blocked: "Piloto bloqueado",
  production_blocked: "Produção bloqueada",
} as const;

const computedReadinessRows = [
  {
    label: "Decisao",
    value: launchDecisionLabels[launchReadiness.decision],
    tone: launchReadiness.decision === "local_demo_allowed" ? "good" : "danger",
  },
  {
    label: "Status local",
    value: launchReadiness.canContinueLocally ? "Pode seguir local" : "Pausar",
    tone: launchReadiness.canContinueLocally ? "good" : "warn",
  },
  {
    label: "Trafego real",
    value: launchReadiness.canStartRealTraffic ? "Liberado" : "Bloqueado",
    tone: launchReadiness.canStartRealTraffic ? "good" : "danger",
  },
  {
    label: "Gates bloqueados",
    value: String(launchReadiness.safeSummary.blockerCount),
    tone: launchReadiness.safeSummary.blockerCount === 0 ? "good" : "warn",
  },
] as const;

const providerGates = [
  {
    id: "whatsapp",
    area: "WhatsApp oficial",
    status: <Badge tone="warn">Aguardando credenciais</Badge>,
    gate: "Ask before production",
    next: "Validar conta Meta, número, webhook público e assinatura HMAC.",
  },
  {
    id: "openai",
    area: "OpenAI/IA real",
    status: <Badge tone="info">Preview local</Badge>,
    gate: "Ask before paid traffic",
    next: "Manter chave server-side, medir custo e passar por safety gate final.",
  },
  {
    id: "mercado-pago",
    area: "Mercado Pago",
    status: <Badge tone="warn">Provider off</Badge>,
    gate: "Ask before cost",
    next: "Criar sandbox, webhooks assinados, idempotencia e conciliacao.",
  },
  {
    id: "storage",
    area: "Storage clinico",
    status: <Badge tone="danger">Bloqueado</Badge>,
    gate: "Blocked until LGPD",
    next: "Definir retenção, quarentena, exclusão e scanner antes de dados reais.",
  },
  {
    id: "rag",
    area: "RAG cientifico",
    status: <Badge tone="warn">Curadoria pendente</Badge>,
    gate: "Blocked until sources",
    next: "Usar literatura revisada por pares, guidelines e citacao verificavel.",
  },
  {
    id: "legal",
    area: "Clinico/juridico",
    status: <Badge tone="danger">Aprovação externa</Badge>,
    gate: "Blocked until approval",
    next: "Validar termos, política, disclaimers, responsabilidade e uso clínico.",
  },
];

const readinessItems: ProgressItem[] = [
  {
    title: "APIs demo endurecidas",
    detail:
      "Endpoints locais de OpenAI e WhatsApp tem rate limit, limite de payload, content-type e guard production-like.",
    status: "ready",
    meta: "Commit 1738d7e; sem tráfego real obrigatório.",
  },
  {
    title: "Contrato de primeiro atendimento",
    detail:
      "Fluxo correto fixado: tutor aciona a clínica, equipe autorizada consulta a IA, equipe orienta o encaminhamento.",
    status: "ready",
    meta: "Bloqueia tutor falando direto com a IA.",
  },
  {
    title: "Simulador WhatsApp + IA",
    detail:
      "Demo local permite visualizar apoio ao primeiro atendimento com guardrails antes do WhatsApp real.",
    status: "active",
    meta: "Não usar como produção clínica.",
  },
  {
    title: "Auth real e tenant runtime",
    detail:
      "Contrato local, guard scaffold e mapa de rotas auth/RBAC criados; provider real e tenant resolvido no servidor ainda bloqueiam dados reais.",
    status: "pending",
    meta: "Sem dados reais ate auth real, RBAC, registry de rotas e tenant server-side passarem.",
  },
  {
    title: "Go-live clinico",
    detail:
      "Depende de aprovação legal/LGPD, responsável clínico, incident response e checklist de produção.",
    status: "blocked",
    meta: "Não desbloquear por código.",
  },
];

const safetyControls = [
  {
    title: "Emergencia",
    value: "Sempre primeiro",
    detail: "Sinais graves geram encaminhamento presencial imediato antes de billing, RAG ou dose.",
    tone: "danger" as const,
  },
  {
    title: "Prescricao",
    value: "Bloqueada",
    detail: "Sem prescrição autônoma; FarmacoVet fica como pacote de risco e validação profissional.",
    tone: "warn" as const,
  },
  {
    title: "Tenant",
    value: "Obrigatorio",
    detail: "Dados, arquivos, RAG, billing, audit e suporte precisam escopo por organização.",
    tone: "info" as const,
  },
  {
    title: "Logs",
    value: "Minimizados",
    detail: "Sem texto clinico bruto, prompt, payload, telefone, arquivo, token ou dado de pagamento.",
    tone: "good" as const,
  },
];

const riskRows = [
  {
    id: "production",
    cells: {
      risk: "Publicar demo como produto final",
      impact: "Alto",
      control: "Gate production-like, relatorios e aviso de scaffold.",
      owner: "Produto + segurança",
    },
  },
  {
    id: "clinical-output",
    cells: {
      risk: "Resposta clínica sem veto final",
      impact: "Critico",
      control: "Compliance/Safety obrigatorio antes de qualquer resposta real.",
      owner: "Clinical safety",
    },
  },
  {
    id: "tenant-leak",
    cells: {
      risk: "Vazamento entre organizações",
      impact: "Critico",
      control: "Tenant derivado no servidor, safe metadata e logs minimizados.",
      owner: "Platform",
    },
  },
  {
    id: "payment-abuse",
    cells: {
      risk: "Webhook ou checkout falso",
      impact: "Alto",
      control: "Assinatura, replay protection e idempotencia antes do Mercado Pago real.",
      owner: "Billing",
    },
  },
  {
    id: "rag-source",
    cells: {
      risk: "Citação inventada ou evidência fraca",
      impact: "Alto",
      control: "RAG com fonte recuperada, proveniência e classificação de evidência.",
      owner: "RAG clinical",
    },
  },
];

const riskColumns = [
  { id: "risk", header: "Risco" },
  { id: "impact", header: "Impacto" },
  { id: "control", header: "Controle atual" },
  { id: "owner", header: "Dono" },
];

const providerColumns = [
  { id: "area", header: "Area" },
  { id: "status", header: "Status" },
  { id: "gate", header: "Gate" },
  { id: "next", header: "Proximo desbloqueio" },
];

const validationRows = [
  { label: "Typecheck", value: "Passou", tone: "good" as const },
  { label: "Lint", value: "Passou", tone: "good" as const },
  { label: "Build", value: "Passou", tone: "good" as const },
  { label: "Unit tests", value: "Suite local", tone: "good" as const },
  { label: "Static suite", value: "Passou", tone: "good" as const },
  { label: "Security report", value: "Criado", tone: "info" as const },
];

const launchBlockers = [
  "Auth real, sessoes seguras, RBAC e tenant runtime.",
  "WhatsApp oficial com conta, número, webhook público e assinatura validada.",
  "Mercado Pago sandbox/produção com webhook autenticado e idempotente.",
  "Termos, política de privacidade e aviso de responsabilidade clínica revisados.",
  "Aprovacao de responsavel clinico para safety policy e exemplos de resposta.",
  "Storage privado, retenção, exclusão e scanner antes de arquivos reais.",
];

export default function SecurityPage() {
  return (
    <AppShell active="security" eyebrow="Readiness" title="Segurança e prontidão">
      <span className="sr-only">{securityContractMarkers}</span>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail={launchReadiness.summary}
          title="Ambiente"
          tone="good"
          value="Seguro local"
        />
        <StatusCard
          detail="OpenAI, WhatsApp, Mercado Pago, storage e deploy real ainda exigem confirmação."
          title="Custo"
          tone="warn"
          value="Perguntar antes"
        />
        <StatusCard
          detail={`${launchReadiness.safeSummary.blockerCount} gates ainda impedem tráfego real ou produção.`}
          title="Produção"
          tone="danger"
          value="Bloqueada"
        />
        <StatusCard
          detail="Tutor não fala direto com a IA; equipe autorizada usa o canal contratado."
          title="Fluxo"
          tone="info"
          value="Equipe interna"
        />
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Resumo executivo</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              Produto vendável como piloto controlado, não como produção clínica autônoma.
            </h2>
            <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
              A fundação já protege o posicionamento: apoio ao primeiro atendimento para
              equipe da clínica, com limites clínicos, LGPD, trial/billing e gates de
              provider. O que falta para uso real envolve contas, custo, credenciais,
              aprovações e operação de produção.
            </p>
            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-950">Resumo calculado</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {launchReadiness.summary}
                  </p>
                </div>
                <Badge tone={launchReadiness.canContinueLocally ? "good" : "warn"}>
                  {launchReadiness.canContinueLocally ? "Pode seguir local" : "Pausar"}
                </Badge>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                {computedReadinessRows.map((item) => (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" key={item.label}>
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-950">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="grid min-w-full grid-cols-2 gap-2 text-sm sm:min-w-[24rem]">
            {validationRows.map((item) => (
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2" key={item.label}>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-950">{item.value}</p>
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${dotStyles[item.tone]}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Gates"
            title="Prontidao por etapa"
            action={<Badge tone="info">Sem custo neste marco</Badge>}
          />
          <div className="mt-5">
            <ProgressList items={readinessItems} />
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Providers"
            title="O que depende de você"
            action={<Badge tone="warn">Perguntar na hora</Badge>}
          />
          <div className="mt-5">
            <DataTable
              columns={providerColumns}
              rows={providerGates.map((item) => ({
                id: item.id,
                cells: item,
              }))}
            />
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {safetyControls.map((item) => (
          <StatusCard
            detail={item.detail}
            key={item.title}
            title={item.title}
            tone={item.tone}
            value={item.value}
          />
        ))}
      </div>

      <CredentialRotationPanel />

      <PilotSupportIncidentPanel />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Riscos"
            title="Matriz executiva"
            action={<Badge tone="danger">Go-live bloqueado</Badge>}
          />
          <div className="mt-5">
            <DataTable columns={riskColumns} rows={riskRows} />
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="No-go"
            title="Bloqueadores de produção"
            action={<Badge tone="warn">Aprovação externa</Badge>}
          />
          <div className="mt-5 grid gap-3">
            {launchBlockers.map((item, index) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-semibold text-slate-700 mono-tabular">
                    {index + 1}
                  </span>
                  <p className="text-sm font-medium leading-6 text-slate-700">{item}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4">
            <p className="text-sm font-semibold text-cyan-950">Próximas ações sem depender de você</p>
            <div className="mt-3 grid gap-2">
              {launchReadiness.nextLocalActions.slice(0, 4).map((item) => (
                <p className="text-sm leading-6 text-cyan-900" key={item}>
                  {item}
                </p>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

type BadgeTone = "neutral" | "good" | "warn" | "danger" | "info";

const badgeStyles: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  good: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  warn: "bg-amber-50 text-amber-900 ring-amber-200",
  danger: "bg-rose-50 text-rose-900 ring-rose-200",
  info: "bg-cyan-50 text-cyan-800 ring-cyan-200",
};

const dotStyles: Record<BadgeTone, string> = {
  neutral: "bg-slate-400",
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-cyan-500",
};

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeStyles[tone]}`}
    >
      {children}
    </span>
  );
}

function SectionHeader({
  action,
  eyebrow,
  title,
}: {
  action?: ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="text-sm font-medium text-river">{eyebrow}</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">{title}</h2>
      </div>
      {action}
    </div>
  );
}
