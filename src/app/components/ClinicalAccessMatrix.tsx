const matrixRows = [
  {
    profile: "Veterinario",
    operationalRole: "Owner ou admin",
    allowed: "Recursos clinicos completos apos CRMV validado",
    blocked: "Diagnostico definitivo e prescricao autonoma pelo sistema",
    guardrail: "Exige validacao profissional e auditoria em acoes sensiveis.",
  },
  {
    profile: "Estudante",
    operationalRole: "Membro educacional",
    allowed: "Conteudo educativo, raciocinio guiado e alertas de seguranca",
    blocked: "Condutas avancadas, doses e decisao clinica sem supervisao",
    guardrail: "Respostas devem declarar finalidade educacional e pedir validacao.",
  },
  {
    profile: "Atendente",
    operationalRole: "Membro operacional",
    allowed: "Triagem inicial, coleta de dados e orientacao de encaminhamento",
    blocked: "Hipoteses avancadas, medicamentos, doses e condutas clinicas",
    guardrail: "Casos graves devem ser encaminhados imediatamente.",
  },
  {
    profile: "Nao validado",
    operationalRole: "Qualquer role",
    allowed: "Onboarding, billing, status de trial e suporte administrativo",
    blocked: "Interacoes clinicas, RAG, FarmacoVet e analise de exames",
    guardrail: "Acesso clinico fica bloqueado ate validacao do perfil.",
  },
];

const roleNotes = [
  "Owner/admin controla organizacao, mas nao vira autoridade clinica automaticamente.",
  "Perfil clinico e role operacional devem ser avaliados separadamente.",
  "Emergencias sempre exigem atendimento veterinario presencial imediato.",
  "Esta matriz e estatica e nao consulta banco, provider de auth, WhatsApp ou IA.",
];

export function ClinicalAccessMatrix() {
  return (
    <section className="surface rounded-lg p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Limites clinicos</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Matriz de acesso por perfil</h2>
        </div>
        <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          Contrato estatico
        </span>
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">
        A administracao deve separar permissao operacional de autoridade clinica. Esta matriz
        resume os limites esperados antes de qualquer integracao real de auth, IA, WhatsApp ou
        billing.
      </p>

      <div className="mt-5 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-slate-600" scope="col">
                  Perfil
                </th>
                <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-slate-600" scope="col">
                  Role operacional
                </th>
                <th className="min-w-56 px-4 py-3 text-left font-semibold text-slate-600" scope="col">
                  Pode acessar
                </th>
                <th className="min-w-56 px-4 py-3 text-left font-semibold text-slate-600" scope="col">
                  Deve bloquear
                </th>
                <th className="min-w-56 px-4 py-3 text-left font-semibold text-slate-600" scope="col">
                  Guardrail
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrixRows.map((row) => (
                <tr className="align-top" key={row.profile}>
                  <td className="px-4 py-3 font-semibold text-slate-950">{row.profile}</td>
                  <td className="px-4 py-3 text-slate-700">{row.operationalRole}</td>
                  <td className="px-4 py-3 text-slate-700">{row.allowed}</td>
                  <td className="px-4 py-3 text-slate-700">{row.blocked}</td>
                  <td className="px-4 py-3 text-slate-700">{row.guardrail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="font-semibold text-amber-950">Regras de leitura</p>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-amber-950 md:grid-cols-2">
          {roleNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
