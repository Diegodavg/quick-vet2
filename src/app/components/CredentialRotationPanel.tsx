const credentialRotationMarker =
  "CREDENTIAL_ROTATION_UI_V1 EXPOSED_SECRET_ROTATION_REQUIRED ROTATE_BEFORE_PRODUCTION NO_SECRET_VALUES_IN_REPO ROTATED_SAFE_TO_TEST";

const rotationStates = [
  {
    state: "EXPOSED_SECRET_ROTATION_REQUIRED",
    detail: "Qualquer token, app secret ou chave vista em chat, print ou suporte vira incidente.",
  },
  {
    state: "ROTATE_BEFORE_PRODUCTION",
    detail: "Trafego real, WhatsApp amplo, checkout e dados reais ficam bloqueados ate regenerar.",
  },
  {
    state: "ROTATED_SAFE_TO_TEST",
    detail: "Credencial nova fica apenas em ambiente seguro e o teste nao imprime segredo.",
  },
];

export function CredentialRotationPanel() {
  return (
    <section className="surface mt-6 rounded-lg p-5">
      <span className="sr-only">{credentialRotationMarker}</span>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-river">Segredos e go-live</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">
            Credencial exposta deve ser rotacionada antes de producao
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Se app secret, access token, chave de IA, token de pagamento ou segredo de auth
            apareceu fora do cofre, o produto continua vendavel somente como beta manual e demo
            segura ate a rotacao.
          </p>
        </div>
        <span className="w-fit rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-900 ring-1 ring-inset ring-rose-200">
          NO_SECRET_VALUES_IN_REPO
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {rotationStates.map((item) => (
          <article className="rounded-lg border border-slate-200 bg-white p-4" key={item.state}>
            <p className="text-xs font-semibold uppercase text-slate-500">{item.state}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.detail}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
