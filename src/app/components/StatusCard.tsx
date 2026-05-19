type StatusTone = "neutral" | "good" | "warn" | "danger" | "info";

const toneStyles: Record<StatusTone, string> = {
  neutral: "border-slate-200 bg-white text-slate-900",
  good: "border-emerald-200 bg-emerald-50 text-emerald-950",
  warn: "border-amber-200 bg-amber-50 text-amber-950",
  danger: "border-rose-200 bg-rose-50 text-rose-950",
  info: "border-cyan-200 bg-cyan-50 text-cyan-950",
};

const dotStyles: Record<StatusTone, string> = {
  neutral: "bg-slate-400",
  good: "bg-emerald-500",
  warn: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-cyan-500",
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
  return (
    <section className={`rounded-lg border p-5 ${toneStyles[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{title}</p>
        <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${dotStyles[tone]}`} />
      </div>
      <p className="mt-3 text-2xl font-semibold mono-tabular">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
    </section>
  );
}
