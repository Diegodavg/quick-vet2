import type { CommercialScientificEvidenceSalesPacket } from "../../modules/commercial";

const marker =
  "SCIENTIFIC_EVIDENCE_SALES_UI_V1 COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1 PubMed/MEDLINE PubMed Central WSAVA Global Guidelines AAHA Guidelines Peer-Reviewed Veterinary Journals RAG production false";

const statusLabels = {
  blocked_until_source_registry_ready: "Bloqueado",
  ready_to_explain_provider_free_basis: "Explicavel",
} as const satisfies Record<CommercialScientificEvidenceSalesPacket["status"], string>;

const claimStatusStyles = {
  can_explain_as_planned_source: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  manual_review_required: "bg-amber-50 text-amber-900 ring-amber-200",
} as const satisfies Record<
  CommercialScientificEvidenceSalesPacket["sourceFamilies"][number]["claimStatus"],
  string
>;

type ScientificEvidenceSalesPanelProps = {
  readonly packet: CommercialScientificEvidenceSalesPacket;
};

export function ScientificEvidenceSalesPanel({ packet }: ScientificEvidenceSalesPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Base cientifica e RAG</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            O que pode ser dito sobre evidencia cientifica
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            A promessa comercial pode explicar a arquitetura cientifica planejada, mas deve
            deixar claro que RAG de producao, indexacao e citacoes reais dependem dos gates.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">RAG producao</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {packet.productionRagLive ? "Ativo" : "false"}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Familias</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {packet.safeSummary.sourceFamilyCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Com citacao</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {packet.safeSummary.citationRequiredCount}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-slate-500">Revisao manual</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">
            {packet.safeSummary.manualReviewSourceCount}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {packet.sourceFamilies.map((source) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={source.sourceFamilyId}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{source.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                  {source.evidenceRole}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset ${claimStatusStyles[source.claimStatus]}`}
              >
                {source.claimStatus === "manual_review_required" ? "Revisar" : "Planejada"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Citacao obrigatoria: {source.citationRequired ? "sim" : "nao"}
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Producao: {source.productionReady ? "ativa" : "false"}
            </p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-950">Claims permitidos</p>
          <div className="mt-3 grid gap-2">
            {packet.allowedClaims.map((claim) => (
              <p className="text-sm leading-6 text-emerald-900" key={claim}>
                {claim}
              </p>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-950">Claims proibidos</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {packet.forbiddenClaims.map((claim) => (
              <span
                className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-800"
                key={claim}
              >
                {claim}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
