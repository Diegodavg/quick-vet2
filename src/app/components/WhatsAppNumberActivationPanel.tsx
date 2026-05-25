import {
  buildDefaultOfficialWhatsAppNumberActivationPacket,
  type OfficialWhatsAppNumberActivationPacket,
} from "../../modules/whatsapp";

const whatsappNumberActivationMarker =
  "WHATSAPP_NUMBER_ACTIVATION_UI_V1 WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_V1 VERIFIED_NOT_ACTIVE ACTIVE_ON_WHATSAPP_REQUIRED active_on_whatsapp_ready_for_webhook_test blocked_until_number_added_to_waba blocked_until_manager_status_ready DO_NOT_DEBUG_WEBHOOK_FIRST provider-free wa.me WhatsApp Manager Phone numbers";

const statusLabels: Record<OfficialWhatsAppNumberActivationPacket["state"], string> = {
  active_on_whatsapp_ready_for_webhook_test: "Pronto para testar webhook",
  blocked_until_manual_check: "Checklist manual",
  blocked_until_manager_status_ready: "Status pendente",
  blocked_until_number_added_to_waba: "WABA pendente",
  verified_not_active: "Verificado, nao ativo",
};

export function WhatsAppNumberActivationPanel() {
  const packet = buildDefaultOfficialWhatsAppNumberActivationPacket();

  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{whatsappNumberActivationMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Numero oficial</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Ativo no WhatsApp vem antes do webhook
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Numero verificado na Meta nao significa, sozinho, que ele ja aparece como WhatsApp no
            celular. Para piloto real, ele precisa estar conversavel no aplicativo e ativo no
            WhatsApp Manager.
          </p>
        </div>
        <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          {statusLabels[packet.state]}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-4">
        <Metric label="Provider" value={packet.providerFree ? "off" : "on"} />
        <Metric label="Webhook" value={packet.canTestWebhook ? "testar" : "aguardar"} />
        <Metric label="Auto-reply" value={packet.canEnablePilotAutoReply ? "liberado" : "bloqueado"} />
        <Metric label="Telefone bruto" value={packet.rawPhoneLogged ? "logado" : "omitido"} />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {packet.checks.slice(2, 5).map((check, index) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={check.id}>
            <p className="text-xs font-semibold text-slate-500 mono-tabular">W{index + 1}</p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <p className="font-semibold text-slate-950">{check.label}</p>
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
            <p className="mt-1 text-sm leading-6 text-slate-600">{check.summary}</p>
          </article>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-950">Diagnostico rapido</p>
        <p className="mt-1 text-sm leading-6 text-amber-950">
          Se o celular nao reconhece o numero como WhatsApp, o estado e VERIFIED_NOT_ACTIVE. A
          correcao fica na Meta/WhatsApp Manager, nao no codigo da IA.
        </p>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {packet.nextActions.map((action) => (
          <p
            className="rounded-lg border border-slate-200 bg-white p-3 text-sm leading-6 text-slate-700"
            key={action}
          >
            {action}
          </p>
        ))}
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
