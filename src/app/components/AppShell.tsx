import Link from "next/link";
import type { ReactNode } from "react";

type AppShellProps = {
  active: "dashboard" | "sales" | "onboarding" | "billing" | "whatsapp" | "security" | "admin";
  title: string;
  eyebrow: string;
  children: ReactNode;
};

const navigation = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard" },
  { id: "sales", label: "Venda", href: "/sales" },
  { id: "onboarding", label: "Onboarding", href: "/onboarding" },
  { id: "billing", label: "Billing", href: "/billing" },
  { id: "whatsapp", label: "WhatsApp", href: "/whatsapp" },
  { id: "security", label: "Seguranca", href: "/security" },
  { id: "admin", label: "Admin", href: "/admin" },
] as const;

export function AppShell({ active, title, eyebrow, children }: AppShellProps) {
  return (
    <div className="page-shell">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-slate-200 bg-white/90 px-5 py-6 lg:block">
        <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-moss text-sm font-bold text-white">
            QV
          </span>
          <span>
            <span className="block text-base font-semibold text-slate-950">Quick Vet 2</span>
            <span className="block text-xs text-slate-500">Clinical AI workspace</span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1" aria-label="Principal">
          {navigation.map((item) => {
            const isActive = active === item.id;

            return (
              <Link
                className={`focus-ring flex h-11 items-center rounded-lg px-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-mint text-moss"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
                href={item.href}
                key={item.id}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-5 right-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-950">Modo piloto</p>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            WhatsApp oficial ativo para piloto. Billing, auth e trial ainda estao em implantacao.
          </p>
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-field/90 px-5 py-4 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-river">{eyebrow}</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950">{title}</h1>
            </div>
            <nav className="flex gap-2 overflow-x-auto lg:hidden" aria-label="Principal">
              {navigation.map((item) => (
                <Link
                  className={`focus-ring shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${
                    active === item.id ? "bg-mint text-moss" : "bg-white text-slate-600"
                  }`}
                  href={item.href}
                  key={item.id}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
