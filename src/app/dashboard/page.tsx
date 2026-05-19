import { AppShell } from "../components/AppShell";
import { AuthReadinessPanel } from "../components/AuthReadinessPanel";
import { ProgressList } from "../components/ProgressList";
import { StatusCard } from "../components/StatusCard";

const readiness = [
  {
    title: "Auth",
    detail: "Rotas e telas ja reservam login, cadastro e sessao; provider sera escolhido por ADR antes da conexao real.",
    status: "active" as const,
    meta: "Sem login real nesta thread.",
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
    detail: "A interface mostra o limite de 7 dias ou 30 mensagens, o que vencer primeiro.",
    status: "pending" as const,
    meta: "Contadores reais dependem de banco e eventos.",
  },
];

export default function DashboardPage() {
  return (
    <AppShell active="dashboard" eyebrow="Visao geral" title="Dashboard da organizacao">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatusCard
          detail="Fim automatico por 7 dias ou 30 mensagens; contagem estatica por enquanto."
          title="Trial"
          tone="good"
          value="Ativo"
        />
        <StatusCard
          detail="Perfil pendente ate confirmar CRMV, RA ou vinculo institucional."
          title="Validacao"
          tone="info"
          value="Pendente"
        />
        <StatusCard
          detail="Clinica modelo usada apenas para preparar o layout multi-tenant."
          title="Organizacao"
          tone="warn"
          value="Scaffold"
        />
        <StatusCard
          detail="Sem exposicao de conteudo clinico bruto."
          title="Auditoria"
          tone="neutral"
          value="Basica"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="surface rounded-lg p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-river">Fase 1.1</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Prontidao do core</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Placeholder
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
