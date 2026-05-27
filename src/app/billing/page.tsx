import { AppShell } from "../components/AppShell";
import { ManualBetaBillingPanel } from "../components/ManualBetaBillingPanel";
import { StatusCard } from "../components/StatusCard";

const billingSnapshot = {
  organizationName: "Clinica Modelo QuickVet Pro",
  planLabel: "Sem plano pago",
  trialStatus: "Vencido por consumo",
  subscriptionStatus: "blocked",
  messagesUsed: 30,
  messageLimit: 30,
  daysUsed: 5,
  dayLimit: 7,
  blockedAt: "Bloqueio local de Fase 6",
};

const states = [
  { label: "trialing", detail: "Trial ativo ate 7 dias ou 30 mensagens." },
  { label: "active", detail: "Assinatura paga libera a equipe para consultar a IA pelo WhatsApp." },
  { label: "past_due", detail: "Pagamento pendente entra em aviso antes de bloquear." },
  { label: "blocked", detail: "Trial vencido ou assinatura sem acesso ativo." },
  { label: "canceled", detail: "Acesso pago encerrado, mantendo billing e historico." },
  { label: "expired", detail: "Estado local para trial encerrado sem provider." },
];

const readinessItems = [
  {
    title: "Contratos de plano",
    state: "Pronto para spec",
    detail: "Definir codigos, limites, preco exibido e ciclo mensal antes de qualquer checkout.",
  },
  {
    title: "Checkout futuro",
    state: "Nao conectado",
    detail: "Nenhuma preferencia, link de pagamento, token ou chamada ao Mercado Pago existe nesta tela.",
  },
  {
    title: "Webhook",
    state: "Pendente",
    detail: "Assinatura, idempotencia, ordem de eventos e auditoria devem nascer no backend.",
  },
  {
    title: "Logs e LGPD",
    state: "Contrato",
    detail: "Eventos financeiros devem guardar metadados minimos, sem cartao e sem payload bruto.",
  },
];

const accessRows = [
  {
    area: "WhatsApp da IA",
    status: "Bloqueado",
    detail: "Novas consultas da equipe param quando o trial vence.",
  },
  {
    area: "Historico",
    status: "Liberado",
    detail: "Consulta de registros existentes continua prevista apos bloqueio.",
  },
  {
    area: "Billing",
    status: "Liberado",
    detail: "Tela de assinatura permanece acessivel para reativacao futura.",
  },
  {
    area: "Emergencia",
    status: "Encaminhar",
    detail: "Sinais graves nunca devem ficar escondidos atras de trial ou pagamento.",
  },
];

export default function BillingPage() {
  const messagePercent = percent(billingSnapshot.messagesUsed, billingSnapshot.messageLimit);
  const dayPercent = percent(billingSnapshot.daysUsed, billingSnapshot.dayLimit);

  return (
    <AppShell active="billing" eyebrow="Fase 6 provider-free" title="Billing e trial">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="Fim no primeiro limite atingido: 7 dias ou 30 mensagens/arquivos relevantes."
          title="Trial"
          tone="danger"
          value={billingSnapshot.trialStatus}
        />
        <StatusCard
          detail="Sem assinatura ativa; o backend sera a fonte de verdade no fluxo real."
          title="Assinatura"
          tone="warn"
          value={billingSnapshot.subscriptionStatus}
        />
        <StatusCard
          detail="Contagem local de exemplo; respostas do assistente nao contam no MVP."
          title="Consumo"
          tone="danger"
          value={`${billingSnapshot.messagesUsed}/${billingSnapshot.messageLimit}`}
        />
        <StatusCard
          detail="Sem checkout, token, webhook real, cobranca ou chamada externa nesta fase."
          title="Mercado Pago"
          tone="info"
          value="Readiness"
        />
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Organizacao</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              {billingSnapshot.organizationName}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Painel local para validar estados de trial, assinatura e bloqueio antes de conectar
              Mercado Pago. Esta tela nao cobra, nao cria checkout e nao consulta provider.
            </p>
          </div>
          <span className="w-fit rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-900">
            {billingSnapshot.blockedAt}
          </span>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Plano atual</p>
                <p className="mt-1 text-2xl font-semibold text-slate-950">{billingSnapshot.planLabel}</p>
              </div>
              <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
                Sem cobranca real
              </span>
            </div>

            <div className="mt-5 grid gap-4">
              <Meter
                label="Mensagens consumidas"
                value={`${billingSnapshot.messagesUsed}/${billingSnapshot.messageLimit}`}
                percent={messagePercent}
                tone="danger"
              />
              <Meter
                label="Dias usados"
                value={`${billingSnapshot.daysUsed}/${billingSnapshot.dayLimit}`}
                percent={dayPercent}
                tone="info"
              />
            </div>
          </div>

          <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
            <p className="font-semibold text-rose-950">Bloqueio por trial vencido</p>
            <p className="mt-2 text-sm leading-6 text-rose-900">
              O limite de mensagens ja foi atingido. O app deve bloquear novas interacoes
              clinicas da equipe pelo WhatsApp da IA, preservar historico e manter billing aberto para uma
              assinatura.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {accessRows.map((row) => (
                <div className="rounded-lg border border-white/70 bg-white/80 p-3" key={row.area}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-950">{row.area}</p>
                    <span className="text-xs font-semibold uppercase tracking-wide text-rose-800">
                      {row.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{row.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ManualBetaBillingPanel />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <section className="surface rounded-lg p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-river">Mercado Pago</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Readiness sem provider</h2>
            </div>
            <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
              Sandbox-readiness
            </span>
          </div>
          <div className="mt-5 grid gap-3">
            {readinessItems.map((item) => (
              <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.title}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="font-semibold text-slate-950">{item.title}</h3>
                  <span className="w-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    {item.state}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">CTA futuro</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Assinatura planejada</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            O botao abaixo representa o destino comercial futuro. Ele fica visualmente pronto,
            mas desabilitado ate existir backend de assinatura, webhook idempotente e provider
            configurado. No fluxo real, a assinatura libera consultas da equipe ao WhatsApp da IA.
          </p>

          <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-slate-950">Plano Profissional</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Valor, limites e periodo serao definidos por decisao comercial.
                </p>
              </div>
              <button
                className="focus-ring w-full rounded-lg bg-slate-200 px-4 py-3 text-sm font-semibold text-slate-500 sm:w-auto"
                disabled
                type="button"
              >
                Assinar em breve
              </button>
            </div>
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-950">
              Estado demonstrativo: sem cobranca, sem redirect externo, sem credenciais e sem
              armazenamento de dados de pagamento.
            </p>
          </div>
        </section>
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Contrato visual de acesso</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">Estados previstos</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {states.map((state) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={state.label}>
              <p className="font-semibold text-slate-950">{state.label}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{state.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

type MeterProps = {
  label: string;
  value: string;
  percent: number;
  tone: "danger" | "info";
};

function Meter({ label, value, percent: progress, tone }: MeterProps) {
  const barColor = tone === "danger" ? "bg-rose" : "bg-river";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-semibold text-slate-950 mono-tabular">{value}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-slate-200">
        <div className={`h-2 rounded-full ${barColor}`} style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

function percent(used: number, limit: number) {
  if (limit <= 0) {
    return 100;
  }

  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}
