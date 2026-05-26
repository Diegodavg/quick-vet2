import {
  buildDefaultOfficialWhatsAppReplyDiagnosticPacket,
  type OfficialWhatsAppReplyDiagnosticPacket,
} from "../../modules/whatsapp";

const whatsappReplyDiagnosticMarker =
  "WHATSAPP_REPLY_DIAGNOSTIC_UI_V1 WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_V1 ready_for_live_reply_test blocked_until_deploy_current blocked_until_meta_messages_subscription blocked_until_inbound_event_seen blocked_until_pilot_allow_list paused_until_incident_or_external_review provider-free sem telefone bruto sem segredo";

const statusLabels: Record<OfficialWhatsAppReplyDiagnosticPacket["status"], string> = {
  blocked_until_deploy_current: "Deploy pendente",
  blocked_until_inbound_event_seen: "Sem evento",
  blocked_until_meta_messages_subscription: "Meta messages",
  blocked_until_outbound_config: "Outbound pendente",
  blocked_until_pilot_allow_list: "Allow-list",
  blocked_until_whatsapp_number_active: "Número pendente",
  paused_until_incident_or_external_review: "Pausado",
  ready_for_live_reply_test: "Pronto para teste",
};

export function WhatsAppReplyDiagnosticPanel() {
  const packet = buildDefaultOfficialWhatsAppReplyDiagnosticPacket();

  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{whatsappReplyDiagnosticMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Diagnóstico de resposta</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Mensagem recebida sem resposta não significa falha da IA
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Este painel separa configuração verde de resposta real. Antes de depurar IA, o deploy
            público, a assinatura messages, o evento no webhook, o envio e a allow-list precisam
            estar prontos.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
          {statusLabels[packet.status]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Auto-resposta" value={packet.canExpectAutoReply ? "esperada" : "não esperada"} />
        <Metric label="Depurar IA" value={packet.canDebugAi ? "sim" : "ainda não"} />
        <Metric label="Provider" value={packet.providerFree ? "off" : "on"} />
        <Metric label="Telefone bruto" value={packet.rawPhoneLogged ? "logado" : "omitido"} />
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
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
        <ListBlock title="Causas prováveis" tone="warn" items={packet.likelyCauses} />
        <ListBlock title="Próximas ações" tone="good" items={packet.nextActions} />
        <ListBlock title="Não fazer" tone="danger" items={packet.blockedActions} />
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
        {items.slice(0, 5).map((item) => (
          <p className="text-sm leading-6" key={item}>
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
