import type { PilotConsentPacket } from "../../modules/onboarding";

const pilotConsentPacketMarker =
  "PILOT_CONSENT_PACKET_UI_V1 PILOT_CONSENT_PACKET_V1 ready_for_manual_acceptance blocked_until_required_acceptance blocked_until_document_versions LGPD termos privacidade aviso clinico consentimento beta fechado sem dados reais";

const statusLabels: Record<PilotConsentPacket["status"], string> = {
  ready_for_manual_acceptance: "Aceite manual pronto",
  blocked_until_required_acceptance: "Aceites pendentes",
  blocked_until_document_versions: "Versoes pendentes",
};

type PilotConsentPacketPanelProps = {
  readonly packet: PilotConsentPacket;
};

export function PilotConsentPacketPanel({ packet }: PilotConsentPacketPanelProps) {
  return (
    <section className="surface rounded-lg p-5">
      <span className="sr-only">{pilotConsentPacketMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Aceite do piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Termos, privacidade, LGPD e aviso clinico antes do uso
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote define o minimo para iniciar um cliente beta sem expor dado
            sensivel: documentos versionados, aceite manual, registro minimizado e bloqueio
            de dados reais fora do processo aprovado.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Documentos" value={packet.safeSummary.documentCount} />
        <Metric label="Pendencias" value={packet.safeSummary.missingDocumentCount} />
        <Metric label="Agentes" value={packet.safeSummary.assignedAgentCount} />
        <Metric label="Dados proibidos" value={packet.safeSummary.forbiddenDataCount} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {packet.documents.map((document) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={document.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-950">{document.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                  {document.version ?? "sem versao"}
                </p>
              </div>
              <span
                className={
                  document.status === "accepted"
                    ? "rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200"
                    : "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200"
                }
              >
                {document.status === "accepted" ? "aceito" : "pendente"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-600">{document.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Proximas acoes" tone="info" items={packet.nextActions} />
        <ListBlock title="Registro permitido" tone="good" items={packet.allowedManualRecords} />
        <ListBlock title="Dados proibidos" tone="warn" items={packet.forbiddenData} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">{value}</p>
    </div>
  );
}

function ListBlock({
  title,
  tone,
  items,
}: {
  readonly title: string;
  readonly tone: "good" | "info" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    good: "border-emerald-200 bg-emerald-50 text-emerald-950",
    info: "border-cyan-200 bg-cyan-50 text-cyan-950",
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
