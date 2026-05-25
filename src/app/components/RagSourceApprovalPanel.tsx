import {
  buildDefaultRagClinicalSourceApprovalPacket,
  type RagClinicalSourceApprovalPacket,
} from "../../modules/agents/rag-clinical";

const sourceApprovalMarker =
  "SCIENTIFIC_RAG_SOURCE_APPROVAL_UI_V1 SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1 ready_for_metadata_only ready_for_citation_only blocked_until_source_review blocked_until_license_or_budget_approval provider-free Sem texto completo Sem embedding Sem RAG live ASK_BEFORE_COST ASK_BEFORE_PRODUCTION";

const statusLabels: Record<RagClinicalSourceApprovalPacket["status"], string> = {
  ready_for_metadata_only: "Metadado",
  ready_for_citation_only: "Citacao metadata-only",
  blocked_until_source_review: "Revisao pendente",
  blocked_until_license_or_budget_approval: "Licenca ou custo",
};

export function RagSourceApprovalPanel() {
  const packet = buildDefaultRagClinicalSourceApprovalPacket();

  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{sourceApprovalMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Aprovacao de fonte RAG</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Fonte cientifica entra primeiro como metadado seguro
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote decide se uma fonte pode virar metadado, citacao, texto completo ou
            embedding. No estado atual, ele e provider-free, sem texto completo, sem embedding,
            sem RAG live e sem resposta clinica final.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Metadado" value={packet.canUseForMetadata ? "ready" : "false"} />
        <Metric label="Citacao" value={packet.canUseForCitation ? "ready" : "false"} />
        <Metric label="Embedding" value={packet.canUseForEmbedding ? "true" : "false"} />
        <Metric label="RAG live" value={packet.productionRagLive ? "true" : "false"} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {packet.checks.map((check) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={check.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{check.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{check.owner}</p>
              </div>
              <span
                className={
                  check.status === "ready"
                    ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200"
                    : "rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 ring-1 ring-inset ring-rose-200"
                }
              >
                {check.status}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{check.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Permitido agora" tone="good" items={packet.allowedActions} />
        <ListBlock title="Bloqueado" tone="danger" items={packet.blockedActions} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 break-words text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function ListBlock({
  title,
  tone,
  items,
}: {
  readonly title: string;
  readonly tone: "danger" | "good" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
    good: "border-emerald-200 bg-emerald-50 text-emerald-950",
    warn: "border-amber-200 bg-amber-50 text-amber-950",
  } as const;

  return (
    <div className={`rounded-lg border p-4 ${styles[tone]}`}>
      <p className="font-semibold">{title}</p>
      <div className="mt-3 grid gap-2">
        {items.slice(0, 6).map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
