import type { CommercialBetaInvitePacket } from "../../modules/commercial";

const marker =
  "BETA_INVITE_UI_V1 COMMERCIAL_BETA_INVITE_PACKET_V1 Convite beta Enviar convite manual Sem primeiro uso automatico Sem dados reais";

const statusLabels = {
  blocked_until_close_ready: "Bloqueado",
  ready_for_manual_invite: "Convidar",
} as const satisfies Record<CommercialBetaInvitePacket["status"], string>;

type BetaInvitePanelProps = {
  readonly invite: CommercialBetaInvitePacket;
};

export function BetaInvitePanel({ invite }: BetaInvitePanelProps) {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{marker}</span>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Convite beta</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Enviar convite manual sem liberar primeiro uso automatico
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
            Este pacote define o convite depois do fechamento. Ele permite orientar o cliente
            piloto, mas mantem ativacao, handoff, pagamento real e uso clinico sob bloqueio
            ate os gates manuais ficarem prontos.
          </p>
        </div>
        <span className="w-fit rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-200">
          {statusLabels[invite.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <MetricCard label="Fechamento" value={invite.sourceCloseReady ? "ready" : "false"} />
        <MetricCard label="Ativacao pendente" value={invite.activationStillRequired ? "sim" : "nao"} />
        <MetricCard label="Handoff pendente" value={invite.handoffStillRequired ? "sim" : "nao"} />
        <MetricCard label="Passos" value={String(invite.safeSummary.inviteStepCount)} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {invite.inviteSteps.map((step) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.id}>
            <p className="font-semibold text-slate-950">{step.label}</p>
            <p className="mt-1 text-xs font-semibold uppercase text-slate-500">{step.owner}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{step.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ListBlock title="Pode constar no convite" tone="good" items={invite.allowedInviteContent} />
        <ListBlock title="Antes do primeiro uso" tone="info" items={invite.requiredBeforeFirstUse} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <ListBlock title="Claims bloqueados" tone="danger" items={invite.blockedInviteClaims} />
        <ListBlock title="Dados proibidos" tone="warn" items={invite.forbiddenData} />
        <ListBlock title="Proximas acoes" tone="info" items={invite.nextActions} />
      </div>
    </section>
  );
}

function MetricCard({ label, value }: { readonly label: string; readonly value: string }) {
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
  readonly tone: "danger" | "good" | "info" | "warn";
  readonly items: readonly string[];
}) {
  const styles = {
    danger: "border-rose-200 bg-rose-50 text-rose-950",
    good: "border-emerald-200 bg-emerald-50 text-emerald-950",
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
