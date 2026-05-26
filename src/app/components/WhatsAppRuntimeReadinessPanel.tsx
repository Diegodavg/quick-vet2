import type { ReactNode } from "react";

import {
  buildDefaultWhatsAppRuntimeAccessBridge,
  projectWhatsAppRuntimeReadiness,
  resolveOfficialWhatsAppRuntimeConfig,
} from "../../modules/whatsapp";
import type { WhatsAppRuntimeReadinessTone } from "../../modules/whatsapp";

const toneStyles: Record<WhatsAppRuntimeReadinessTone, string> = {
  good: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  info: "bg-cyan-50 text-cyan-800 ring-cyan-200",
  warn: "bg-amber-50 text-amber-900 ring-amber-200",
  danger: "bg-rose-50 text-rose-900 ring-rose-200",
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function WhatsAppRuntimeReadinessPanel() {
  const bridge = buildDefaultWhatsAppRuntimeAccessBridge({
    officialStatus: resolveOfficialWhatsAppRuntimeConfig().safeStatus,
  });
  const projection = projectWhatsAppRuntimeReadiness(bridge);

  return (
    <section className="surface mt-6 rounded-lg p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium text-river">WhatsApp readiness</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            {projection.headline}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {projection.summary}
          </p>
        </div>
        <Badge tone={projection.status === "controlled_pilot_ready" ? "good" : "warn"}>
          {projection.status === "controlled_pilot_ready" ? "Piloto ok" : "Ação pendente"}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {projection.metrics.map((metric) => (
          <div className="rounded-lg border border-slate-200 bg-white p-4" key={metric.label}>
            <p className="text-sm font-medium text-slate-500">{metric.label}</p>
            <div className="mt-2">
              <Badge tone={metric.tone}>{metric.value}</Badge>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-3">
        {projection.blockers.map((blocker) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={blocker.label}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-950">{blocker.label}</h3>
              <Badge tone={blocker.tone}>{blocker.tone === "danger" ? "Bloqueia venda" : "Revisar"}</Badge>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{blocker.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Badge({
  children,
  tone,
}: {
  readonly children: ReactNode;
  readonly tone: WhatsAppRuntimeReadinessTone;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${toneStyles[tone]}`}
    >
      {children}
    </span>
  );
}
