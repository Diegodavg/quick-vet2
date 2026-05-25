import type { ReactNode } from "react";
import {
  buildRagClinicalJournalIntakePacket,
  type RagClinicalPipelineAdminReadinessProjection,
} from "../../modules/agents/rag-clinical";

const ragReadinessFixture = {
  agent: "rag_clinical_pipeline_admin_readiness",
  version: "phase_5_rag_clinical_contracts",
  surface: "admin",
  displayStatus: "display_ready",
  displayAllowed: true,
  readinessLevel: "ready",
  blockCodes: [],
  pipelineStatus: "ready_for_coordinator",
  handoffStatus: "safe_to_handoff",
  safeForDurableSurface: true,
  organizationScoped: true,
  stageRows: [
    {
      stage: "metadata",
      status: "ready",
      outputCount: 1,
      blockCount: 0,
      severity: "ok",
    },
    {
      stage: "retrieval_ranking",
      status: "ready",
      outputCount: 1,
      blockCount: 0,
      severity: "ok",
    },
    {
      stage: "evidence_extraction",
      status: "ready",
      outputCount: 1,
      blockCount: 0,
      severity: "ok",
    },
    {
      stage: "rag_clinical_package",
      status: "ready_for_coordinator",
      outputCount: 1,
      blockCount: 0,
      severity: "ok",
    },
  ],
  cards: [
    {
      cardId: "pipeline_status",
      severity: "ok",
      statusCode: "pipeline_ready_for_coordinator",
      primaryCount: 0,
      secondaryCount: 1,
    },
    {
      cardId: "evidence_readiness",
      severity: "ok",
      statusCode: "evidence_metadata_ready",
      primaryCount: 1,
      secondaryCount: 1,
    },
    {
      cardId: "source_coverage",
      severity: "ok",
      statusCode: "source_families_present",
      primaryCount: 1,
      secondaryCount: 1,
    },
    {
      cardId: "safety_gates",
      severity: "ok",
      statusCode: "safety_gate_provider_free",
      primaryCount: 0,
      secondaryCount: 0,
    },
  ],
  sourceFamilyCounts: [{ sourceFamilyId: "pubmed_medline", count: 1 }],
  citationCount: 1,
  evidenceItemCount: 1,
  retrievalResultCount: 1,
  discoveryOnlyCandidateCount: 0,
  skippedDiscoveryOnlySourceCount: 0,
  requiredActionCount: 1,
  requestIdHash: "hash_rag_admin_demo",
  queryTextIncluded: false,
  metadataLookupValueIncluded: false,
  matchedQueryTermsIncluded: false,
  sanitizedExcerptIncluded: false,
  sanitizedFindingIncluded: false,
  citationLabelIncluded: false,
  sourceReferenceIncluded: false,
  blockMessageIncluded: false,
  requiredActionTextIncluded: false,
  rawContentIncluded: false,
  providerPayloadIncluded: false,
  databaseQueryPerformed: false,
  externalApiCalled: false,
  realDataRequired: false,
} satisfies RagClinicalPipelineAdminReadinessProjection;

const scientificSourceMarker =
  "SCIENTIFIC_RAG_SOURCES_UI_V1 SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1 SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1 PubMed/MEDLINE PubMed Central NLM Veterinary Science Search WSAVA Guidelines AAHA Guidelines Veterinary Guidelines And Consensus Peer-Reviewed Veterinary Journals Revistas veterinarias Aprovacao manual Sem ingestao real Sem texto completo citation required source registry provider-free nao indica ingestao real";

const scientificSourceFamilies = [
  {
    familyId: "pubmed_medline",
    label: "PubMed/MEDLINE",
    role: "Artigos e revisoes indexados",
    status: "Permitida com citacao",
  },
  {
    familyId: "pubmed_central",
    label: "PubMed Central",
    role: "Texto completo quando licenca permitir",
    status: "Permitida com revisao",
  },
  {
    familyId: "nlm_veterinary_science_search",
    label: "NLM Veterinary Science Search",
    role: "Descoberta de fontes veterinarias",
    status: "Discovery only",
  },
  {
    familyId: "wsava_guidelines",
    label: "WSAVA Guidelines",
    role: "Guidelines globais veterinarias",
    status: "Alta prioridade",
  },
  {
    familyId: "aaha_guidelines",
    label: "AAHA Guidelines",
    role: "Guidelines para pequenos animais",
    status: "Alta prioridade",
  },
  {
    familyId: "veterinary_guidelines_consensus",
    label: "Veterinary Guidelines And Consensus",
    role: "Consensos e entidades oficiais",
    status: "Revisao manual",
  },
  {
    familyId: "peer_reviewed_veterinary_journals",
    label: "Peer-Reviewed Veterinary Journals",
    role: "Revistas veterinarias revisadas por pares",
    status: "Qualidade por artigo",
  },
];

const cardLabels = {
  evidence_readiness: "Evidencia",
  pipeline_status: "Pipeline",
  safety_gates: "Safety",
  source_coverage: "Fontes",
} as const satisfies Record<
  RagClinicalPipelineAdminReadinessProjection["cards"][number]["cardId"],
  string
>;

const severityStyles = {
  blocked: {
    badge: "bg-rose-50 text-rose-900 ring-rose-200",
    dot: "bg-rose-500",
    text: "text-rose-900",
  },
  info: {
    badge: "bg-cyan-50 text-cyan-800 ring-cyan-200",
    dot: "bg-cyan-500",
    text: "text-cyan-800",
  },
  ok: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
    text: "text-emerald-800",
  },
  warning: {
    badge: "bg-amber-50 text-amber-900 ring-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-900",
  },
} as const;

const stageLabels = {
  evidence_extraction: "Evidencias",
  metadata: "Metadados",
  rag_clinical_package: "Pacote RAG",
  retrieval_ranking: "Ranking",
} as const;

export function RagAdminReadinessPanel() {
  const projection = ragReadinessFixture;
  const journalIntake = buildRagClinicalJournalIntakePacket();
  const safetyFlags = [
    ["Pergunta na tela", projection.queryTextIncluded],
    ["Lookup na tela", projection.metadataLookupValueIncluded],
    ["Achado na tela", projection.sanitizedFindingIncluded],
    ["Referencia bruta", projection.sourceReferenceIncluded],
    ["Payload provider", projection.providerPayloadIncluded],
    ["API externa", projection.externalApiCalled],
  ] as const;

  return (
    <section className="surface rounded-lg p-5">
      <span className="sr-only">{scientificSourceMarker}</span>
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge severity="ok">RAG readiness</Badge>
            <Badge severity="info">Fixture sintetica</Badge>
            <Badge severity="info">Provider-free</Badge>
          </div>
          <h2 className="mt-3 text-xl font-semibold text-slate-950">
            RAG cientifico para admin
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Visao estatica baseada no contrato seguro do pipeline. A tela mostra
            somente status, contagens, severidades e familia de fonte; nao mostra
            pergunta, artigo, achado, citacao textual ou payload de provedor.
          </p>
        </div>
        <div className="grid min-w-full grid-cols-2 gap-2 text-sm sm:min-w-[20rem]">
          <Metric label="Status" value={projection.readinessLevel} />
          <Metric label="Pipeline" value={projection.pipelineStatus} />
          <Metric label="Evidencias" value={String(projection.evidenceItemCount)} />
          <Metric label="Citacoes" value={String(projection.citationCount)} />
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {projection.cards.map((card) => (
          <article
            className="rounded-lg border border-slate-200 bg-white p-4"
            key={card.cardId}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-950">{cardLabels[card.cardId]}</p>
              <Badge severity={card.severity}>{card.severity}</Badge>
            </div>
            <p className="mt-3 text-sm font-medium text-slate-500">{card.statusCode}</p>
            <div className="mt-4 flex items-end justify-between gap-3">
              <span className="text-2xl font-semibold text-slate-950 mono-tabular">
                {card.primaryCount}
              </span>
              <span className="text-sm font-semibold text-slate-500 mono-tabular">
                aux {card.secondaryCount}
              </span>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-4 py-3">
            <p className="text-sm font-semibold text-slate-950">Etapas do pipeline</p>
          </div>
          <div className="divide-y divide-slate-100">
            {projection.stageRows.map((row) => (
              <div
                className="grid gap-3 px-4 py-3 text-sm sm:grid-cols-[1fr_1fr_auto_auto]"
                key={row.stage}
              >
                <span className="font-semibold text-slate-950">{stageLabels[row.stage]}</span>
                <span className="text-slate-600">{row.status}</span>
                <span className="font-semibold text-slate-500 mono-tabular">
                  out {row.outputCount}
                </span>
                <span className={`font-semibold ${severityStyles[row.severity].text}`}>
                  {row.severity}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-sm font-semibold text-slate-950">Guardrails de exibicao</p>
          <div className="mt-3 grid gap-2">
            {safetyFlags.map(([label, active]) => (
              <div className="flex items-center justify-between gap-3" key={label}>
                <span className="text-sm text-slate-600">{label}</span>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    active ? severityStyles.blocked.dot : severityStyles.ok.dot
                  }`}
                  title={active ? "bloqueado" : "ok"}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-xs font-medium text-slate-500">Fonte cientifica</p>
            <p className="mt-1 font-semibold text-slate-950">
              {projection.sourceFamilyCounts[0]?.sourceFamilyId ?? "none"}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-950">Fontes cientificas permitidas</p>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              Lista estatica do source registry planejado. Ela mostra familias aceitas e nao
              indica ingestao real, download de artigo, embedding ou aprovacao clinica final.
            </p>
          </div>
          <Badge severity="info">source registry provider-free</Badge>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {scientificSourceFamilies.map((source) => (
            <article
              className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              key={source.familyId}
            >
              <p className="text-xs font-semibold text-slate-500 mono-tabular">
                {source.familyId}
              </p>
              <p className="mt-2 font-semibold text-slate-950">{source.label}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">{source.role}</p>
              <p className="mt-3 text-xs font-semibold uppercase text-cyan-800">
                {source.status}
              </p>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-950">
              Revistas veterinarias e intake de artigos
            </p>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              Pacote provider-free para revisar revistas e artigos antes de qualquer ingestao.
              Ele separa fonte permitida de artigo aprovado, sem texto completo, embeddings,
              provider, rede ou RAG em producao.
            </p>
          </div>
          <Badge severity="warning">Aprovacao manual</Badge>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-5">
          <Metric label="Status" value={journalIntake.status} />
          <Metric label="Familias" value={String(journalIntake.safeSummary.sourceFamilyCount)} />
          <Metric label="Journals" value={String(journalIntake.safeSummary.journalFamilyCount)} />
          <Metric label="Embeddings" value={journalIntake.embeddingAllowed ? "true" : "false"} />
          <Metric label="RAG live" value={journalIntake.productionRagLive ? "true" : "false"} />
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {journalIntake.intakeSteps.map((step) => (
            <article
              className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              key={step.id}
            >
              <p className="font-semibold text-slate-950">{step.label}</p>
              <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                {step.owner}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
            </article>
          ))}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <RagListBlock title="Usos permitidos" items={journalIntake.allowedSourceUses} />
          <RagListBlock title="Usos bloqueados" items={journalIntake.blockedSourceUses} />
          <RagListBlock title="Dados proibidos" items={journalIntake.forbiddenData} />
        </div>
      </div>
    </section>
  );
}

function Badge({
  children,
  severity,
}: {
  children: ReactNode;
  severity: keyof typeof severityStyles;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${severityStyles[severity].badge}`}
    >
      {children}
    </span>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 break-words font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function RagListBlock({ title, items }: { readonly title: string; readonly items: readonly string[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="font-semibold text-slate-950">{title}</p>
      <div className="mt-3 grid gap-2">
        {items.slice(0, 5).map((item) => (
          <p className="text-sm leading-6 text-slate-600" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
