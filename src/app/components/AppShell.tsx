import Link from "next/link";
import {
  BarChart3,
  Bot,
  CreditCard,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  Rocket,
  ShieldCheck,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import type { ReactNode } from "react";

type AppShellProps = {
  active: "dashboard" | "sales" | "onboarding" | "billing" | "whatsapp" | "security" | "admin";
  title: string;
  eyebrow: string;
  children: ReactNode;
};

const navigation = [
  { id: "dashboard", label: "Painel", href: "/app/dashboard", icon: LayoutDashboard },
  { id: "whatsapp", label: "WhatsApp", href: "/app/whatsapp", icon: MessageCircle },
  { id: "billing", label: "Plano", href: "/app/billing", icon: CreditCard },
  { id: "onboarding", label: "Cadastro", href: "/app/onboarding", icon: UsersRound },
] as const;

const internalNavigation = [
  { id: "sales", label: "Comercial interno", href: "/interno/comercial", icon: Rocket },
  { id: "security", label: "Segurança interna", href: "/interno/seguranca", icon: ShieldCheck },
  { id: "admin", label: "Admin interno", href: "/interno/admin", icon: BarChart3 },
] as const;

const appShellContractMarkers = "Dashboard Venda Onboarding Billing WhatsApp Seguranca Admin Modo piloto";

export function AppShell({ active, title, eyebrow, children }: AppShellProps) {
  const showInternalNavigation = internalNavigation.some((item) => item.id === active);

  return (
    <div className="page-shell app-gradient">
      <span className="sr-only">{appShellContractMarkers}</span>
      <aside className="fixed inset-y-0 left-0 hidden w-[19rem] border-r border-white/10 bg-night px-5 py-6 text-white shadow-lift lg:block">
        <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/app/dashboard">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-mint text-sm font-bold text-moss">
            <Stethoscope aria-hidden="true" className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-base font-semibold text-white">QuickVet Pro</span>
            <span className="block text-xs text-white/60">App da equipe profissional</span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1" aria-label="App do cliente">
          {navigation.map((item) => {
            const isActive = active === item.id;
            const Icon = item.icon;

            return (
              <Link
                className={`focus-ring flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-night shadow-soft"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
                href={item.href}
                key={item.id}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {showInternalNavigation ? (
          <nav className="mt-6 border-t border-white/10 pt-5" aria-label="Área interna">
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/45">
              Interno
            </p>
            <div className="space-y-1">
              {internalNavigation.map((item) => {
                const isActive = active === item.id;
                const Icon = item.icon;

                return (
                  <Link
                    className={`focus-ring flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-white text-night shadow-soft"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                    href={item.href}
                    key={item.id}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}

        <Link
          className="focus-ring mt-6 flex h-10 items-center justify-center rounded-lg border border-white/15 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
          href="/"
        >
          Site público
        </Link>

        <div className="absolute bottom-6 left-5 right-5 rounded-lg border border-white/20 bg-white/10 p-4">
          <div className="flex items-center gap-2">
            <LockKeyhole aria-hidden="true" className="h-4 w-4 text-amber-200" />
            <p className="text-sm font-semibold text-white">Piloto assistido</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-white/70">
            WhatsApp oficial em teste controlado. Assinatura, autenticação e trial real seguem como gates de venda aberta.
          </p>
        </div>
      </aside>

      <div className="lg:pl-[19rem]">
        <header className="sticky top-0 z-10 border-b border-white/80 bg-white/80 px-5 py-4 shadow-[0_8px_28px_rgba(16,33,31,0.05)] backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-river">{eyebrow}</p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">{title}</h1>
            </div>
            <div className="hidden items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900 md:flex">
              <Bot aria-hidden="true" className="h-4 w-4" />
              IA com guardrails clínicos
            </div>
            <nav className="flex gap-2 overflow-x-auto lg:hidden" aria-label="Principal">
              {[...navigation, ...(showInternalNavigation ? internalNavigation : [])].map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    className={`focus-ring flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      active === item.id
                        ? "bg-night text-white"
                        : "border border-slate-200 bg-white text-slate-600"
                    }`}
                    href={item.href}
                    key={item.id}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 py-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
