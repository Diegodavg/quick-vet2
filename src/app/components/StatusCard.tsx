import { AlertTriangle, CheckCircle2, CircleDot, Info, ShieldAlert } from "lucide-react";

type StatusTone = "neutral" | "good" | "warn" | "danger" | "info";

const toneStyles: Record<StatusTone, string> = {
  neutral: "border-slate-200 bg-white text-slate-900",
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warn: "border-amber-200 bg-amber-50 text-amber-950",
  danger: "border-rose-200 bg-rose-50 text-rose-950",
  info: "border-cyan-200 bg-cyan-50 text-cyan-950",
};

const iconStyles: Record<StatusTone, string> = {
  neutral: "bg-slate-100 text-slate-600 ring-slate-200",
  good: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  warn: "bg-amber-100 text-amber-800 ring-amber-200",
  danger: "bg-rose-100 text-rose-800 ring-rose-200",
  info: "bg-cyan-100 text-cyan-800 ring-cyan-200",
};

const toneIcons: Record<StatusTone, typeof CircleDot> = {
  neutral: CircleDot,
  good: CheckCircle2,
  warn: AlertTriangle,
  danger: ShieldAlert,
  info: Info,
};

type StatusCardProps = {
  title: string;
  value: string;
  detail: string;
  tone?: StatusTone;
};

export function StatusCard({
  title,
  value,
  detail,
  tone = "neutral",
}: StatusCardProps) {
  const Icon = toneIcons[tone];

  return (
    <section className={`rounded-lg border p-5 shadow-soft ${toneStyles[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</p>
        <span
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${iconStyles[tone]}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight mono-tabular">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
    </section>
  );
}
