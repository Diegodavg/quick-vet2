import type { CommercialPilotQualificationPacket } from "../../modules/commercial";

const marker =
  "PILOT_QUALIFICATION_UI_V1 COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1 Qualificacao manual Cliente ideal Tutor final direto bloqueado Sem dados reais";

const statusLabels = {
  blocked_until_closed_beta_ready: "Bloqueado",
  ready_for_manual_qualification: "Qualificar",
} as const satisfies Record<CommercialPilotQualificationPacket["status"], string>;

type PilotQualificationPanelProps = {
  readonly qualification: CommercialPilotQualificationPacket;
};

export function PilotQualificationPanel({ qualification }: PilotQualificationPanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Qualificacao do piloto</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Quem pode entrar no beta fechado
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote orienta a conversa comercial antes do convite. Ele nao cria cadastro,
            nao captura lead real e nao registra dado pessoal na tela publica.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[qualification.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <MetricCard label="Cliente ideal" value={qualification.safeSummary.targetProfileCount} />
        <MetricCard label="Perguntas" value={qualification.safeSummary.questionCount} />
        <MetricCard label="Recusas" value={qualification.safeSummary.disqualifierCount} />
        <MetricCard label="Dados proibidos" value={qualification.safeSummary.forbiddenDataCount} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="font-semibold text-emerald-950">Cliente ideal</p>
          <div className="mt-3 grid gap-2">
            {qualification.targetProfiles.map((profile) => (
              <p className="text-sm leading-6 text-emerald-900" key={profile}>
                {profile}
              </p>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="font-semibold text-slate-950">Perguntas obrigatorias</p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {qualification.qualificationQuestions.map((question) => (
              <article className="rounded-lg border border-slate-200 bg-slate-50 p-3" key={question.id}>
                <p className="text-sm font-semibold text-slate-950">{question.label}</p>
                <p className="mt-1 text-xs font-semibold uppercase text-slate-500">
                  {question.owner}
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-600">{question.riskIfMissing}</p>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ChecklistBlock title="Recusar ou pausar" tone="danger" items={qualification.disqualifiers} />
        <ChecklistBlock
          title="Registro manual permitido"
          tone="info"
          items={qualification.allowedManualRecords}
        />
        <ChecklistBlock title="Dados proibidos" tone="warn" items={qualification.forbiddenData} />
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950 mono-tabular">{value}</p>
    </div>
  );
}

function ChecklistBlock({
  title,
  tone,
  items,
}: {
  readonly title: string;
  readonly tone: "danger" | "info" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
    info: "border-cyan-200 bg-cyan-50 text-cyan-950",
    warn: "border-amber-200 bg-amber-50 text-amber-950",
  } as const;

  return (
    <div className={`rounded-lg border p-4 ${styles[tone]}`}>
      <p className="font-semibold">{title}</p>
      <div className="mt-3 grid gap-2">
        {items.map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
