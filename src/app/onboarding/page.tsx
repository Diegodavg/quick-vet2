import { AppShell } from "../components/AppShell";
import { ProgressList } from "../components/ProgressList";

const steps = [
  {
    title: "Conta",
    detail: "Identidade do responsavel pela organizacao; login real ainda nao esta conectado.",
    status: "active" as const,
    meta: "Depende da decisao de Auth.",
  },
  {
    title: "Organizacao",
    detail: "Cadastro de clinica, hospital, pet shop ou perfil profissional com isolamento por tenant.",
    status: "ready" as const,
    meta: "Campos de negocio ja aparecem na tela.",
  },
  {
    title: "Perfil de acesso",
    detail: "Veterinario, estudante ou atendente vinculado determinam limites clinicos diferentes.",
    status: "ready" as const,
    meta: "Sem permissao real nesta thread.",
  },
  {
    title: "Validacao documental",
    detail: "CRMV, RA, matricula ou comprovante institucional entram como requisitos de aprovacao.",
    status: "pending" as const,
    meta: "Upload e revisao ficam para threads futuras.",
  },
  {
    title: "Consentimento",
    detail: "Termos, privacidade, limites clinicos e uso de dados devem ser aceitos antes do trial.",
    status: "pending" as const,
    meta: "Sem assinatura juridica real.",
  },
  {
    title: "Trial",
    detail: "Ativacao por 7 dias ou 30 mensagens, com bloqueio clinico no primeiro limite atingido.",
    status: "pending" as const,
    meta: "Contagem real depende do modulo de trial.",
  },
];

const validationCards = [
  {
    title: "Veterinario",
    requirement: "CRMV valido",
    access: "Recursos clinicos completos depois de aprovado.",
  },
  {
    title: "Estudante",
    requirement: "RA, matricula ou comprovante institucional",
    access: "Uso educacional com alertas e limitacoes.",
  },
  {
    title: "Atendente",
    requirement: "Vinculo com organizacao cadastrada",
    access: "Triagem, operacao e encaminhamento sem conduta avancada.",
  },
];

export default function OnboardingPage() {
  return (
    <AppShell active="onboarding" eyebrow="Cadastro e validacao" title="Onboarding">
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Fluxo previsto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Etapas de entrada</h2>
          <div className="mt-5">
            <ProgressList items={steps} />
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Formulario estatico</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Dados de validacao</h2>
          <div className="mt-5 grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Tipo de usuario</span>
              <select className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-700" disabled>
                <option>Veterinario com CRMV</option>
                <option>Estudante de medicina veterinaria</option>
                <option>Atendente vinculado a organizacao</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Organizacao</span>
              <input
                className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-700"
                disabled
                placeholder="Clinica exemplo"
              />
            </label>
            <label className="grid gap-2">
              <span className="text-sm font-medium text-slate-700">Documento profissional ou institucional</span>
              <input
                className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-700"
                disabled
                placeholder="CRMV, RA, matricula ou comprovante"
              />
            </label>
          </div>
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold text-amber-950">Sem envio real</p>
            <p className="mt-2 text-sm leading-6 text-amber-900">
              Esta tela apenas reserva o fluxo; validacao, upload e auth ficam para threads futuras.
            </p>
          </div>
        </section>
      </div>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Perfis e limites</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">Regras visiveis antes da aprovacao</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {validationCards.map((card) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={card.title}>
              <h3 className="font-semibold text-slate-950">{card.title}</h3>
              <p className="mt-3 text-sm font-medium text-slate-600">{card.requirement}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{card.access}</p>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
