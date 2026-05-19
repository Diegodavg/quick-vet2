import { AppShell } from "../components/AppShell";
import { AuthReadinessPanel } from "../components/AuthReadinessPanel";
import { ClinicalAccessMatrix } from "../components/ClinicalAccessMatrix";
import { DataTable } from "../components/DataTable";
import { StatusCard } from "../components/StatusCard";

const areas = [
  "Organizacoes",
  "Usuarios",
  "Validacoes",
  "Consumo",
  "Arquivos",
  "Auditoria",
  "Configuracoes",
  "Seguranca clinica",
];

const memberColumns = [
  { id: "member", header: "Membro" },
  { id: "profile", header: "Perfil" },
  { id: "validation", header: "Validacao" },
  { id: "access", header: "Acesso" },
  { id: "notes", header: "Observacao" },
];

const memberRows = [
  {
    id: "owner-placeholder",
    cells: {
      member: "Responsavel da organizacao",
      profile: "Veterinario",
      validation: "CRMV pendente",
      access: "Admin da clinica",
      notes: "Registro estatico; sem usuario real.",
    },
  },
  {
    id: "student-placeholder",
    cells: {
      member: "Aluno convidado",
      profile: "Estudante",
      validation: "RA pendente",
      access: "Educacional limitado",
      notes: "Nao acessa condutas avancadas.",
    },
  },
  {
    id: "attendant-placeholder",
    cells: {
      member: "Atendente vinculado",
      profile: "Atendente",
      validation: "Vinculo pendente",
      access: "Triagem operacional",
      notes: "Encaminha casos graves.",
    },
  },
];

export default function AdminPage() {
  return (
    <AppShell active="admin" eyebrow="Governanca" title="Area administrativa">
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Papeis e permissoes ainda serao implementados."
          title="Acesso"
          tone="warn"
          value="Restrito"
        />
        <StatusCard
          detail="Membros devem pertencer a uma organizacao antes de acessar recursos clinicos."
          title="Organizacao"
          tone="info"
          value="Modelo"
        />
        <StatusCard
          detail="Toda acao sensivel deve registrar auditoria."
          title="Auditoria"
          tone="neutral"
          value="Contrato"
        />
      </div>

      <div className="mt-6">
        <AuthReadinessPanel />
      </div>

      <div className="mt-6">
        <ClinicalAccessMatrix />
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Membros</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Tabela placeholder</h2>
          </div>
          <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
            Sem auth real
          </span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          A area administrativa ja reserva a leitura de membros, papeis e status de validacao.
          Nenhum registro abaixo vem de banco, provider de auth ou API externa.
        </p>
        <div className="mt-5">
          <DataTable columns={memberColumns} rows={memberRows} />
        </div>
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Mapa da administracao</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">Areas previstas</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((area) => (
            <div className="rounded-lg border border-slate-200 bg-white p-4" key={area}>
              <p className="font-semibold text-slate-950">{area}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Tela reservada para modulo futuro.</p>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
