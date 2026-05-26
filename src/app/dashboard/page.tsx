import { AppShell } from "../components/AppShell";
import { AuthReadinessPanel } from "../components/AuthReadinessPanel";
import { ProgressList } from "../components/ProgressList";
import { StatusCard } from "../components/StatusCard";

const readiness = [
  {
    title: "Auth",
    detail: "Rotas e telas reservam login, cadastro e sessão; provider real ainda não foi ligado.",
    status: "active" as const,
    meta: "Próxima camada para venda automática.",
  },
  {
    title: "Organização",
    detail: "Dashboard preparado para clínica, hospital, pet shop ou profissional com membros e papéis.",
    status: "ready" as const,
    meta: "Isolamento multi-tenant sera implementado no backend.",
  },
  {
    title: "Validacao de perfil",
    detail: "CRMV, RA e vínculo institucional aparecem como estados de produto, ainda sem envio de documentos.",
    status: "ready" as const,
    meta: "Fluxo real fica para onboarding + storage.",
  },
  {
    title: "Trial",
    detail: "A política de 7 dias ou 30 mensagens já existe em contrato; falta persistência real por organização.",
    status: "active" as const,
    meta: "Essencial antes de venda aberta.",
  },
  {
    title: "Mercado Pago",
    detail: "Contratos de billing existem; checkout recorrente e webhooks reais ainda precisam de credenciais e sandbox.",
    status: "blocked" as const,
    meta: "Depende de credencial e decisao de preco.",
  },
];

export default function DashboardPage() {
  return (
    <AppShell active="dashboard" eyebrow="Visão geral" title="Dashboard da organização">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="Regra definida: 7 dias ou 30 mensagens, o que vencer primeiro."
          title="Trial"
          tone="warn"
          value="Contrato"
        />
        <StatusCard
          detail="Webhook, credenciais e envio real estão publicados para piloto controlado."
          title="WhatsApp"
          tone="good"
          value="Piloto"
        />
        <StatusCard
          detail="Pode vender beta fechado com acompanhamento manual; venda automática ainda não."
          title="Venda"
          tone="info"
          value="Beta"
        />
        <StatusCard
          detail="Checkout recorrente, webhook de pagamento e bloqueio automático ainda faltam."
          title="Billing"
          tone="warn"
          value="Pendente"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="surface rounded-lg p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-river">Venda do beta</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Prontidão comercial</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Beta fechado
            </span>
          </div>
          <div className="mt-5">
            <ProgressList items={readiness} />
          </div>
        </section>

        <AuthReadinessPanel />
      </div>
    </AppShell>
  );
}
