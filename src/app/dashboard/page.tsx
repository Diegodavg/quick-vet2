import { AppShell } from "../components/AppShell";
import { AuthReadinessPanel } from "../components/AuthReadinessPanel";
import { ProgressList } from "../components/ProgressList";
import { StatusCard } from "../components/StatusCard";

const readiness = [
  {
    title: "Auth",
    detail: "Rotas e telas reservam login, cadastro e sessao; provider real ainda nao foi ligado.",
    status: "active" as const,
    meta: "Proxima camada para venda automatica.",
  },
  {
    title: "Organizacao",
    detail: "Dashboard preparado para clinica, hospital, pet shop ou profissional com membros e papeis.",
    status: "ready" as const,
    meta: "Isolamento multi-tenant sera implementado no backend.",
  },
  {
    title: "Validacao de perfil",
    detail: "CRMV, RA e vinculo institucional aparecem como estados de produto, ainda sem envio de documentos.",
    status: "ready" as const,
    meta: "Fluxo real fica para onboarding + storage.",
  },
  {
    title: "Trial",
    detail: "A politica de 7 dias ou 30 mensagens ja existe em contrato; falta persistencia real por organizacao.",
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
    <AppShell active="dashboard" eyebrow="Visao geral" title="Dashboard da organizacao">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="Regra definida: 7 dias ou 30 mensagens, o que vencer primeiro."
          title="Trial"
          tone="warn"
          value="Contrato"
        />
        <StatusCard
          detail="Webhook, credenciais e envio real estao publicados para piloto controlado."
          title="WhatsApp"
          tone="good"
          value="Piloto"
        />
        <StatusCard
          detail="Pode vender beta fechado com acompanhamento manual; venda automatica ainda nao."
          title="Venda"
          tone="info"
          value="Beta"
        />
        <StatusCard
          detail="Checkout recorrente, webhook de pagamento e bloqueio automatico ainda faltam."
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
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Prontidao comercial</h2>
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
