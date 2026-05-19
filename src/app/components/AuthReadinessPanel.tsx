const readinessItems = [
  {
    label: "Sessao local/mock",
    status: "Dev only",
    detail: "Pode simular usuario logado para telas internas, sem criar sessao confiavel.",
  },
  {
    label: "Organizacao ativa",
    status: "Mock",
    detail: "Pode exibir uma organizacao de exemplo, sempre marcada como dado estatico.",
  },
  {
    label: "Perfil profissional",
    status: "Pendente",
    detail: "CRMV, RA e vinculo institucional continuam sem validacao real nesta fase.",
  },
  {
    label: "Bloqueios de acesso",
    status: "Contrato",
    detail: "Regras de role, trial e perfil devem ficar em politica testavel antes do provider real.",
  },
];

const guardrails = [
  "Nao usa cookies reais, tokens reais, banco, provider externo ou chamadas de rede.",
  "Nao libera interacoes clinicas, WhatsApp, billing, arquivos ou IA.",
  "Nao deve ser usado como fonte de verdade para permissoes.",
  "Deve falhar fechado quando o provider real estiver ausente em ambiente de producao.",
];

export function AuthReadinessPanel() {
  return (
    <section className="surface rounded-lg p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Auth local/mock</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Prontidao antes do provider real</h2>
        </div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          Sem auth real
        </span>
      </div>

      <p className="mt-4 text-sm leading-6 text-slate-600">
        Este painel mostra o contrato esperado para um adapter local de desenvolvimento. Ele ajuda a
        testar telas e estados de acesso sem conectar Clerk, Supabase Auth, Auth.js ou APIs internas.
      </p>

      <div className="mt-5 grid gap-3">
        {readinessItems.map((item) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.label}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <h3 className="font-semibold text-slate-950">{item.label}</h3>
              <span className="w-fit rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {item.status}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4">
        <p className="font-semibold text-cyan-950">Guardrails obrigatorios</p>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-cyan-950">
          {guardrails.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
