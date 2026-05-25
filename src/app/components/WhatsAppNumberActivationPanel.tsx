const whatsappNumberActivationMarker =
  "WHATSAPP_NUMBER_ACTIVATION_UI_V1 VERIFIED_NOT_ACTIVE ACTIVE_ON_WHATSAPP_REQUIRED DO_NOT_DEBUG_WEBHOOK_FIRST wa.me WhatsApp Manager Phone numbers";

const checks = [
  {
    title: "Teste no celular",
    detail:
      "Abrir wa.me/<numero_em_E164> a partir de outro WhatsApp. Se o app sugerir convidar o numero, ele ainda nao esta ativo para conversa.",
  },
  {
    title: "WhatsApp Manager",
    detail:
      "Em Phone numbers, o numero precisa aparecer conectado, ativo ou pronto para mensagens; verificacao por codigo so prova posse do telefone.",
  },
  {
    title: "Webhook depois",
    detail:
      "So investigar webhook, IA ou billing quando o numero ja abrir uma conversa normal no WhatsApp.",
  },
];

export function WhatsAppNumberActivationPanel() {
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
          Gate externo
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {checks.map((check, index) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={check.title}>
            <p className="text-xs font-semibold text-slate-500 mono-tabular">W{index + 1}</p>
            <p className="mt-2 font-semibold text-slate-950">{check.title}</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{check.detail}</p>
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
    </section>
  );
}
