import { AlertTriangle, LockKeyhole, ShieldCheck, Stethoscope } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

const urgentSigns = [
  "dificuldade respiratória",
  "convulsões",
  "sangramento intenso",
  "trauma",
  "intoxicação",
  "perda de consciência",
  "dor intensa",
  "suspeita de torção gástrica",
  "obstrução urinária",
  "parto complicado",
  "choque",
  "temperatura extrema",
  "animal prostrado com sinais graves",
];

export default function SegurancaClinicaPage() {
  return (
    <PublicSiteShell active="seguranca">
      <span className="sr-only">Seguranca Casos graves Aviso clinico</span>
      <section className="bg-field">
        <div className="mx-auto max-w-7xl px-5 py-14">
          <p className="text-sm font-semibold uppercase text-river">Segurança clínica</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            A IA é apoio. A responsabilidade clínica continua humana.
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            O QuickVet Pro deve operar com limites explícitos, trilha de auditoria e proteção de
            dados sensíveis. Em risco grave, o encaminhamento presencial vem antes da conversa.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-5 py-12 lg:grid-cols-3">
          <article className="surface rounded-lg p-5">
            <Stethoscope aria-hidden="true" className="h-6 w-6 text-river" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Sem diagnóstico definitivo</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              A IA levanta hipóteses, organiza raciocínio e pede dados. Ela não crava diagnóstico.
            </p>
          </article>
          <article className="surface rounded-lg p-5">
            <ShieldCheck aria-hidden="true" className="h-6 w-6 text-moss" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Sem prescrição autônoma</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Medicamentos exigem validação profissional e regras diferentes por perfil de usuário.
            </p>
          </article>
          <article className="surface rounded-lg p-5">
            <LockKeyhole aria-hidden="true" className="h-6 w-6 text-amber-700" />
            <h2 className="mt-4 text-xl font-semibold text-slate-950">Dados protegidos</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Logs não devem expor conversas, exames, telefone, tutor, animal, token ou arquivo bruto.
            </p>
          </article>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-field">
        <div className="mx-auto max-w-7xl px-5 py-12">
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="mt-1 h-6 w-6 shrink-0 text-rose-700" />
            <div>
              <p className="text-sm font-semibold uppercase text-rose-800">Casos graves</p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-950">
                Encaminhamento presencial imediato.
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                Estes sinais não devem virar uma conversa longa com IA. A equipe deve priorizar
                atendimento veterinário presencial.
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {urgentSigns.map((sign) => (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4" key={sign}>
                <p className="text-sm font-semibold text-rose-950">{sign}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicSiteShell>
  );
}
