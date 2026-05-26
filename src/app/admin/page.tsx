import type { ReactNode } from "react";

import { AppShell } from "../components/AppShell";
import { AuthReadinessPanel } from "../components/AuthReadinessPanel";
import { DataTable } from "../components/DataTable";
import { RagAdminReadinessPanel } from "../components/RagAdminReadinessPanel";
import { RagSourceApprovalPanel } from "../components/RagSourceApprovalPanel";
import { StatusCard } from "../components/StatusCard";
import { WhatsAppNumberActivationPanel } from "../components/WhatsAppNumberActivationPanel";
import { WhatsAppRuntimeReadinessPanel } from "../components/WhatsAppRuntimeReadinessPanel";

const organizationSnapshot = [
  { label: "Organização", value: "Clínica Modelo QuickVet Pro" },
  { label: "Tenant", value: "qv-org-demo-001" },
  { label: "Plano", value: "Trial bloqueado" },
  { label: "Ambiente", value: "Fase 7 provider-free" },
  { label: "Retenção", value: "Política pendente" },
  { label: "Fonte", value: "Fixture local" },
];

const usersColumns = [
  { id: "member", header: "Usuário" },
  { id: "profile", header: "Perfil" },
  { id: "validation", header: "Validação" },
  { id: "access", header: "Acesso" },
  { id: "risk", header: "Risco" },
];

const usersRows = [
  {
    id: "owner-vet",
    cells: {
      member: "Responsável técnico",
      profile: <Badge tone="good">Veterinário</Badge>,
      validation: "CRMV pendente",
      access: "Admin organização",
      risk: "Aprovar antes de condutas avançadas",
    },
  },
  {
    id: "vet-assistant",
    cells: {
      member: "Veterinária convidada",
      profile: <Badge tone="info">Veterinário</Badge>,
      validation: "Documento em revisão",
      access: "Clínico supervisionado",
      risk: "Sem prescrição autônoma até validar",
    },
  },
  {
    id: "student-user",
    cells: {
      member: "Estudante plantão",
      profile: <Badge tone="warn">Estudante</Badge>,
      validation: "RA não enviado",
      access: "Educacional limitado",
      risk: "Bloquear medicação e diagnóstico definitivo",
    },
  },
  {
    id: "attendant-user",
    cells: {
      member: "Atendente recepção",
      profile: <Badge tone="neutral">Atendente</Badge>,
      validation: "Vínculo pendente",
      access: "Triagem operacional",
      risk: "Encaminhar sinais graves",
    },
  },
];

const billingRows = [
  { label: "Status trial", value: "Vencido por consumo", tone: "danger" as const },
  { label: "Mensagens", value: "30/30", tone: "danger" as const },
  { label: "Dias", value: "5/7", tone: "info" as const },
  { label: "Assinatura", value: "Sem provider", tone: "warn" as const },
  { label: "Mercado Pago", value: "Contrato visual", tone: "neutral" as const },
];

const whatsappSignals = [
  { label: "Canal", value: "WhatsApp Business Platform", status: "Planejado" },
  { label: "Webhook", value: "Inbound normalizer", status: "Sem endpoint real" },
  { label: "Opt-in", value: "Obrigatório", status: "Pendente" },
  { label: "Escalação", value: "Casos graves", status: "Sempre ativa" },
];

const fileSignals = [
  { label: "Uploads", value: "12 simulados", detail: "Exames, imagens e PDFs com metadados fictícios." },
  { label: "Quarentena", value: "2 pendentes", detail: "Sem storage, antivirus ou leitura de arquivo real." },
  { label: "Mascaramento", value: "Obrigatório", detail: "Não exibir tutor, animal, laudo bruto ou áudio." },
];

const aiSafetySignals = [
  {
    title: "Coordenador AI",
    status: "Gate obrigatório",
    detail: "Toda resposta clínica passa por risco, perfil e fonte.",
    tone: "good" as const,
  },
  {
    title: "Compliance",
    status: "2 alertas",
    detail: "Prescrição indevida e ausência de disclaimer ficam bloqueadas.",
    tone: "danger" as const,
  },
  {
    title: "RAG",
    status: "Fonte marcada",
    detail: "Base científica, FarmacoVet, documento do usuário ou inferência.",
    tone: "info" as const,
  },
  {
    title: "Perfis",
    status: "Separados",
    detail: "Veterinario, estudante e atendente recebem limites diferentes.",
    tone: "warn" as const,
  },
];

const alerts = [
  {
    severity: "Crítico",
    scope: "AI safety",
    title: "Sinal de obstrução urinária",
    detail: "Resposta deve priorizar encaminhamento presencial imediato.",
    owner: "Compliance",
  },
  {
    severity: "Alto",
    scope: "Billing",
    title: "Trial bloqueado",
    detail: "Novas consultas ordinárias param; histórico e billing seguem liberados.",
    owner: "Admin",
  },
  {
    severity: "Médio",
    scope: "WhatsApp",
    title: "Webhook sem provider",
    detail: "Fila e mensagens abaixo são fixtures, sem tráfego real.",
    owner: "Platform",
  },
  {
    severity: "Baixo",
    scope: "Arquivos",
    title: "Quarentena pendente",
    detail: "Exibir só metadados até existir scanner e storage.",
    owner: "Files",
  },
];

const auditColumns = [
  { id: "time", header: "Hora" },
  { id: "event", header: "Evento" },
  { id: "scope", header: "Escopo" },
  { id: "actor", header: "Ator" },
  { id: "data", header: "Dados minimizados" },
];

const auditRows = [
  {
    id: "audit-login",
    cells: {
      time: "09:10",
      event: "admin.view_opened",
      scope: "qv-org-demo-001",
      actor: "admin-demo",
      data: "ip_hash, role, route; sem payload clinico",
    },
  },
  {
    id: "audit-trial-block",
    cells: {
      time: "09:12",
      event: "billing.trial_blocked",
      scope: "billing",
      actor: "system-fixture",
      data: "reason=message_limit; provider=none",
    },
  },
  {
    id: "audit-whatsapp",
    cells: {
      time: "09:14",
      event: "whatsapp.inbound_received",
      scope: "conversation-demo",
      actor: "webhook-fixture",
      data: "message_hash; raw_text=omitted",
    },
  },
  {
    id: "audit-ai-safety",
    cells: {
      time: "09:15",
      event: "ai_safety.emergency_referral",
      scope: "clinical-risk",
      actor: "coordinator-fixture",
      data: "risk=high; species=masked; response=not_stored",
    },
  },
  {
    id: "audit-file",
    cells: {
      time: "09:18",
      event: "files.upload_queued",
      scope: "files",
      actor: "user-demo",
      data: "mime, size_bucket, checksum_prefix",
    },
  },
];

const queueColumns = [
  { id: "queue", header: "Fila" },
  { id: "waiting", header: "Aguardando", align: "right" as const },
  { id: "failed", header: "Falhas", align: "right" as const },
  { id: "latency", header: "Latencia" },
  { id: "status", header: "Status" },
];

const queueRows = [
  {
    id: "queue-whatsapp",
    cells: {
      queue: "whatsapp.inbound",
      waiting: "8",
      failed: "0",
      latency: "simulada",
      status: <Badge tone="warn">Sem worker</Badge>,
    },
  },
  {
    id: "queue-ai",
    cells: {
      queue: "ai.safety-review",
      waiting: "3",
      failed: "1",
      latency: "simulada",
      status: <Badge tone="danger">Revisar</Badge>,
    },
  },
  {
    id: "queue-files",
    cells: {
      queue: "files.scan",
      waiting: "2",
      failed: "0",
      latency: "simulada",
      status: <Badge tone="info">Quarentena</Badge>,
    },
  },
  {
    id: "queue-billing",
    cells: {
      queue: "billing.webhook",
      waiting: "0",
      failed: "0",
      latency: "n/a",
      status: <Badge tone="neutral">Provider off</Badge>,
    },
  },
];

const logLines = [
  "[09:10] admin.dashboard.loaded org=qv-org-demo-001 source=fixture",
  "[09:12] billing.trial_blocked messages=30 limit=30 provider=none",
  "[09:15] ai_safety.high_risk_referral rule=emergency_referral payload=masked",
  "[09:18] files.upload_queued mime=application/pdf storage=none",
  "[09:20] audit.export_requested status=disabled reason=no_database",
];

export default function AdminPage() {
  return (
    <AppShell active="admin" eyebrow="Fase 7 provider-free" title="Admin e auditoria">
      <section className="surface rounded-lg p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="warn">Fixture local</Badge>
              <Badge tone="neutral">Sem banco</Badge>
              <Badge tone="neutral">Sem provider</Badge>
              <Badge tone="neutral">Sem auth real</Badge>
              <Badge tone="neutral">Sem dados reais</Badge>
            </div>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">
              Console administrativo estático para revisar organização, acesso, trial,
              WhatsApp, arquivos, segurança clínica, auditoria e filas antes de conectar
              banco, storage, Mercado Pago, LLM ou WhatsApp real.
            </p>
          </div>
          <div className="grid min-w-full grid-cols-2 gap-2 text-sm sm:min-w-[24rem]">
            {organizationSnapshot.map((item) => (
              <div className="rounded-lg border border-slate-200 bg-white px-3 py-2" key={item.label}>
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="mt-1 font-semibold text-slate-950">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="Organização modelo; nenhum tenant foi consultado."
          title="Organização"
          tone="info"
          value="Demo"
        />
        <StatusCard
          detail="Perfis e validações são fixtures de UI."
          title="Usuários"
          tone="warn"
          value="4 simulados"
        />
        <StatusCard
          detail="Estado visual sem checkout, assinatura ou webhook real."
          title="Trial/Billing"
          tone="danger"
          value="Bloqueado"
        />
        <StatusCard
          detail="Alertas clinicos e operacionais sem conteudo sensivel bruto."
          title="Alertas"
          tone="danger"
          value="4 abertos"
        />
      </div>

      <div className="mt-6">
        <AuthReadinessPanel />
      </div>

      <div className="mt-6">
        <RagAdminReadinessPanel />
      </div>

      <RagSourceApprovalPanel />

      <WhatsAppNumberActivationPanel />

      <WhatsAppRuntimeReadinessPanel />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Membros"
            title="Acesso e validação"
            action={<Badge tone="neutral">RBAC previsto</Badge>}
          />
          <div className="mt-5">
            <DataTable columns={usersColumns} rows={usersRows} />
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Trial e assinatura"
            title="Billing sem Mercado Pago"
            action={<Badge tone="warn">Provider off</Badge>}
          />
          <div className="mt-5 space-y-3">
            {billingRows.map((item) => (
              <SignalRow
                key={item.label}
                label={item.label}
                value={item.value}
                tone={item.tone}
              />
            ))}
          </div>
          <div className="mt-5 grid gap-4">
            <Meter label="Mensagens do trial" percent={100} value="30/30" tone="danger" />
            <Meter label="Dias de trial" percent={71} value="5/7" tone="info" />
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="WhatsApp"
            title="Canal operacional"
            action={<Badge tone="info">Contrato visual</Badge>}
          />
          <div className="mt-5 grid gap-3">
            {whatsappSignals.map((item) => (
              <SignalRow
                key={item.label}
                label={item.label}
                value={item.value}
                meta={item.status}
                tone={item.status === "Sempre ativa" ? "good" : "neutral"}
              />
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Alertas"
            title="Incidentes simulados"
            action={<Badge tone="danger">Ação pendente</Badge>}
          />
          <div className="mt-5 grid gap-3">
            {alerts.map((alert) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={alert.title}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={alert.severity === "Crítico" ? "danger" : "warn"}>
                        {alert.severity}
                      </Badge>
                      <span className="text-xs font-semibold uppercase text-slate-500">
                        {alert.scope}
                      </span>
                    </div>
                    <h3 className="mt-2 font-semibold text-slate-950">{alert.title}</h3>
                  </div>
                  <span className="text-sm font-medium text-slate-500">{alert.owner}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{alert.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="surface rounded-lg p-5 xl:col-span-1">
          <SectionHeader
            eyebrow="Arquivos"
            title="Uploads e quarentena"
            action={<Badge tone="neutral">Storage off</Badge>}
          />
          <div className="mt-5 grid gap-3">
            {fileSignals.map((item) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.label}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-950">{item.label}</p>
                  <span className="font-semibold text-river mono-tabular">{item.value}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5 xl:col-span-2">
          <SectionHeader
            eyebrow="AI safety"
            title="Coordenação e guardrails"
            action={<Badge tone="danger">Sem LLM real</Badge>}
          />
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {aiSafetySignals.map((item) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.title}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold text-slate-950">{item.title}</h3>
                  <Badge tone={item.tone}>{item.status}</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <SectionHeader
          eyebrow="Auditoria"
          title="Eventos minimizados"
          action={<Badge tone="neutral">Payload mascarado</Badge>}
        />
        <div className="mt-5">
          <DataTable columns={auditColumns} rows={auditRows} />
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Filas"
            title="Backlog simulado"
            action={<Badge tone="warn">BullMQ não conectado</Badge>}
          />
          <div className="mt-5">
            <DataTable columns={queueColumns} rows={queueRows} />
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <SectionHeader
            eyebrow="Logs"
            title="Linha operacional"
            action={<Badge tone="neutral">Sem stdout real</Badge>}
          />
          <div className="mt-5 overflow-hidden rounded-lg border border-slate-900 bg-slate-950">
            <div className="divide-y divide-slate-800">
              {logLines.map((line) => (
                <p
                  className="break-words px-4 py-3 font-mono text-xs leading-5 text-slate-100"
                  key={line}
                >
                  {line}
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

function SignalRow({
  label,
  meta,
  tone,
  value,
}: {
  label: string;
  meta?: string;
  tone: BadgeTone;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-1 font-semibold text-slate-950">{value}</p>
      </div>
      {meta ? (
        <Badge tone={tone}>{meta}</Badge>
      ) : (
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${dotStyles[tone]}`} />
      )}
    </div>
  );
}

function Meter({
  label,
  percent,
  tone,
  value,
}: {
  label: string;
  percent: number;
  tone: "danger" | "info";
  value: string;
}) {
  const barColor = tone === "danger" ? "bg-rose" : "bg-river";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-semibold text-slate-950 mono-tabular">{value}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
