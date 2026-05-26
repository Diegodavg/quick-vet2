import { AlertCircle, CheckCircle2, Clock3, PlayCircle } from "lucide-react";

type ProgressStatus = "ready" | "active" | "pending" | "blocked";

export type ProgressItem = {
  title: string;
  detail: string;
  status: ProgressStatus;
  meta?: string;
};

type ProgressListProps = {
  items: ProgressItem[];
};

const statusLabels: Record<ProgressStatus, string> = {
  ready: "Pronto para conectar",
  active: "Próximo passo",
  pending: "Planejado",
  blocked: "Bloqueado",
};

const itemStyles: Record<ProgressStatus, string> = {
  ready: "border-emerald-200 bg-emerald-50",
  active: "border-cyan-200 bg-cyan-50",
  pending: "border-slate-200 bg-white",
  blocked: "border-amber-200 bg-amber-50",
};

const markerStyles: Record<ProgressStatus, string> = {
  ready: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  active: "bg-cyan-100 text-cyan-700 ring-cyan-200",
  pending: "bg-slate-100 text-slate-500 ring-slate-200",
  blocked: "bg-amber-100 text-amber-800 ring-amber-200",
};

const statusIcons: Record<ProgressStatus, typeof CheckCircle2> = {
  ready: CheckCircle2,
  active: PlayCircle,
  pending: Clock3,
  blocked: AlertCircle,
};

export function ProgressList({ items }: ProgressListProps) {
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <article className={`rounded-lg border p-4 shadow-soft ${itemStyles[item.status]}`} key={item.title}>
          <div className="flex items-start gap-3">
            <ProgressIcon status={item.status} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-semibold text-slate-950">{item.title}</h3>
                <span className="w-fit rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
                  {statusLabels[item.status]}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
              {item.meta ? <p className="mt-2 text-xs font-medium text-slate-500">{item.meta}</p> : null}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function ProgressIcon({ status }: { status: ProgressStatus }) {
  const Icon = statusIcons[status];

  return (
    <span
      aria-hidden="true"
      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${markerStyles[status]}`}
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}
