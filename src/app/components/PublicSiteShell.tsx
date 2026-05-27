import Link from "next/link";
import { ArrowRight, LogIn, ShieldCheck, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";

type PublicSiteShellProps = {
  active?: "home" | "como-funciona" | "precos" | "seguranca" | "entrar";
  children: ReactNode;
};

const navigation = [
  { id: "como-funciona", label: "Como funciona", href: "/como-funciona" },
  { id: "seguranca", label: "Segurança clínica", href: "/seguranca-clinica" },
  { id: "precos", label: "Planos", href: "/precos" },
] as const;

export function PublicSiteShell({ active = "home", children }: PublicSiteShellProps) {
  return (
    <main className="page-shell bg-white text-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-[0_10px_30px_rgba(15,23,42,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0A3161] text-white">
              <Stethoscope aria-hidden="true" className="h-5 w-5" />
            </span>
            <span>
              <span className="block whitespace-nowrap text-base font-semibold text-slate-950">
                QuickVet Pro
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                IA veterinária pelo WhatsApp
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-semibold text-slate-600 md:flex" aria-label="Site">
            {navigation.map((item) => (
              <Link
                className={active === item.id ? "text-[#0A3161]" : "hover:text-slate-950"}
                href={item.href}
                key={item.id}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              className="focus-ring hidden h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 sm:inline-flex"
              href="/entrar"
            >
              <LogIn aria-hidden="true" className="h-4 w-4" />
              Entrar
            </Link>
            <Link
              className="focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#B31942] px-4 text-sm font-semibold text-white shadow-soft hover:bg-[#971434]"
              href="/precos"
            >
              Solicitar piloto
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {children}

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-[#0A3161]" />
              <p className="font-semibold text-slate-950">QuickVet Pro</p>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Apoio profissional ao primeiro atendimento veterinário. Não substitui consulta
              presencial, não fecha diagnóstico definitivo e não prescreve de forma autônoma.
            </p>
          </div>
          <nav className="flex flex-wrap gap-3 text-sm font-semibold text-slate-600" aria-label="Documentos legais">
            <Link className="hover:text-slate-950" href="/terms.html">
              Termos
            </Link>
            <Link className="hover:text-slate-950" href="/privacy.html">
              Privacidade
            </Link>
            <Link className="hover:text-slate-950" href="/clinical-disclaimer.html">
              Aviso clínico
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
