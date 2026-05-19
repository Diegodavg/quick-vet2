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
  active: "Proximo passo",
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
  ready: "bg-emerald-500",
  active: "bg-cyan-500",
  pending: "bg-slate-300",
  blocked: "bg-amber-500",
};

export function ProgressList({ items }: ProgressListProps) {
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <article className={`rounded-lg border p-4 ${itemStyles[item.status]}`} key={item.title}>
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${markerStyles[item.status]}`}
            />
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
