import Link from "next/link";
import { ArrowRight, LockKeyhole, UserCheck } from "lucide-react";

import { PublicSiteShell } from "../components/PublicSiteShell";

export default function EntrarPage() {
  return (
    <PublicSiteShell active="entrar">
      <section className="bg-field">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Acesso do cliente</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
              Área do QuickVet Pro para clínicas em piloto.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
              O login real ainda será conectado ao provedor de autenticação. Por enquanto, esta
              porta separa claramente o site público do app usado pela equipe da clínica.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-night px-5 text-sm font-semibold text-white"
                href="/app/dashboard"
              >
                Ver app do cliente
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                className="focus-ring inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
                href="/precos"
              >
                Solicitar piloto
              </Link>
            </div>
          </div>
          <div className="surface rounded-lg p-5">
            <div className="grid gap-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-3">
                  <LockKeyhole aria-hidden="true" className="h-5 w-5 text-moss" />
                  <p className="font-semibold text-slate-950">Login protegido</p>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  Sessões reais, RBAC, organização e validação profissional entram antes de dados reais.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-3">
                  <UserCheck aria-hidden="true" className="h-5 w-5 text-river" />
                  <p className="font-semibold text-slate-950">Equipe designada</p>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  A IA é usada por profissionais autorizados, não pelo tutor final.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicSiteShell>
  );
}
