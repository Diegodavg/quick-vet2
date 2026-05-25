const closedBetaReleasePacketMarker =
  "CLOSED_BETA_RELEASE_PACKET_UI_V1 CLOSED_BETA_RELEASE_PACKET_V1 OK_FOR_CLOSED_BETA BLOCKER_PUBLIC_SALE MUST_BE_MANUAL ASK_BEFORE_COST ASK_BEFORE_PRODUCTION";

const releasedItems = [
  "Landing, simulador e app web de demonstracao.",
  "Oferta beta assistida com trial de 7 dias ou 30 mensagens.",
  "Qualificacao, handoff, suporte e controle diario provider-free.",
  "Pagamento manual aprovado fora do app, sem checkout real.",
];

const blockedItems = [
  "Assinatura publica self-service.",
  "Mercado Pago recorrente e webhook real.",
  "RAG cientifico live como fonte clinica final.",
  "Producao clinica ampla, tutor direto, diagnostico definitivo ou prescricao autonoma.",
];

export function ClosedBetaReleasePacketPanel() {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{closedBetaReleasePacketMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Release comercial</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Vendavel como beta fechado assistido
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            O pacote comercial permite conversar com clientes piloto e fechar acesso manual,
            mantendo assinatura publica, producao clinica e providers pagos bloqueados ate
            aprovacao.
          </p>
        </div>
        <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
          OK_FOR_CLOSED_BETA
        </span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ReleaseList title="Liberado" items={releasedItems} tone="good" />
        <ReleaseList title="Bloqueado" items={blockedItems} tone="danger" />
      </div>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-950">MUST_BE_MANUAL</p>
        <p className="mt-1 text-sm leading-6 text-amber-950">
          Cadastro, pagamento, ativacao, suporte e go/no-go ficam manuais ate auth, banco,
          billing, auditoria, RAG e revisoes externas estarem prontos.
        </p>
      </div>
    </section>
  );
}

function ReleaseList({
  items,
  title,
  tone,
}: {
  readonly items: readonly string[];
  readonly title: string;
  readonly tone: "good" | "danger";
}) {
  const styles =
    tone === "good"
      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
      : "border-rose-200 bg-rose-50 text-rose-950";

  return (
    <div className={`rounded-lg border p-4 ${styles}`}>
      <p className="text-sm font-semibold">{title}</p>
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
