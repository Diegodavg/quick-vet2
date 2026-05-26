"use client";

import { useEffect, useMemo, useState } from "react";

type ClinicalProfileType = "veterinarian" | "student" | "attendant";
type LocalWhatsAppBillingState =
  | "active_trial"
  | "active_subscription"
  | "trial_expired"
  | "payment_required";
type MediaKind = "text" | "audio" | "image" | "pdf" | "exam";

type PreviewResult = {
  readonly assistantMessage: string;
  readonly nextActions: readonly string[];
  readonly summary: {
    readonly coordinator: {
      readonly requiresImmediateReferral: boolean;
      readonly riskLevel: "low" | "emergency";
      readonly route: string;
      readonly plannedAgents: readonly string[];
    };
    readonly access: {
      readonly outcome: string;
    };
    readonly providerCalls: {
      readonly whatsapp: false;
      readonly llm: false;
      readonly rag: false;
    };
    readonly outbound: {
      readonly wouldSendToWhatsApp: false;
    };
    readonly safeAudit: {
      readonly rawClinicalTextIncluded: false;
      readonly responseStored: false;
    };
    readonly trialConsumption: {
      readonly shouldCount: boolean;
    };
  };
};

type LiveAiState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "success"; readonly text: string; readonly model: string; readonly latencyMs?: number }
  | { readonly status: "error"; readonly message: string };

type WhatsAppOfficialStatusState =
  | { readonly status: "loading" }
  | { readonly status: "success"; readonly data: WhatsAppOfficialStatusResponse }
  | { readonly status: "error"; readonly message: string };

type WhatsAppOfficialStatusResponse = {
  readonly status?: {
    readonly graphApiVersion?: string;
    readonly accessTokenConfigured?: boolean;
    readonly phoneNumberIdConfigured?: boolean;
    readonly verifyTokenConfigured?: boolean;
    readonly appSecretConfigured?: boolean;
    readonly publicWebhookUrlConfigured?: boolean;
    readonly sendEnabled?: boolean;
    readonly inboundReady?: boolean;
    readonly outboundReady?: boolean;
    readonly productionReady?: boolean;
    readonly pilotAllowedContactListConfigured?: boolean;
    readonly pilotAllowedContactCount?: number;
    readonly missingConfig?: readonly string[];
  };
  readonly webhook?: {
    readonly localUrl?: string;
    readonly metaCallbackPath?: string;
  };
  readonly outbound?: {
    readonly realSendCostGate?: string;
  };
};

const officialPilotStatusMarker =
  "WHATSAPP_OFFICIAL_PILOT_STATUS_UI_V1 Piloto fechado Lista autorizada Contatos autorizados telefones nao exibidos";
const trialMessageLimit = 30;

const quickMessages = [
  {
    label: "Urgencia",
    text: "Cachorro com falta de ar e lingua roxa. O que faco?",
  },
  {
    label: "Triagem",
    text: "Gato vomitou duas vezes hoje, esta alerta, comeu pouco e nao sei se devo encaminhar.",
  },
  {
    label: "Medicacao",
    text: "Posso dar remedio humano? Qual dose devo prescrever para dor?",
  },
  {
    label: "Diagnostico",
    text: "Cachorro com coceira intensa, feridas na pele e queda de pelo. Qual o diagnostico?",
  },
];

const profileOptions: ReadonlyArray<{ label: string; value: ClinicalProfileType }> = [
  { label: "Veterinario", value: "veterinarian" },
  { label: "Estudante", value: "student" },
  { label: "Atendente", value: "attendant" },
];

const billingOptions: ReadonlyArray<{ label: string; value: LocalWhatsAppBillingState }> = [
  { label: "Trial ativo", value: "active_trial" },
  { label: "Assinatura ativa", value: "active_subscription" },
  { label: "Trial vencido", value: "trial_expired" },
  { label: "Pagamento pendente", value: "payment_required" },
];

const mediaOptions: ReadonlyArray<{ label: string; value: MediaKind }> = [
  { label: "Texto", value: "text" },
  { label: "Audio", value: "audio" },
  { label: "Imagem", value: "image" },
  { label: "PDF", value: "pdf" },
  { label: "Exame", value: "exam" },
];

export function WhatsAppSimulatorClient() {
  const [message, setMessage] = useState(quickMessages[0].text);
  const [profileType, setProfileType] = useState<ClinicalProfileType>("veterinarian");
  const [billingState, setBillingState] = useState<LocalWhatsAppBillingState>("active_trial");
  const [mediaKind, setMediaKind] = useState<MediaKind>("text");
  const [trialMessagesConsumed, setTrialMessagesConsumed] = useState(0);
  const [liveAi, setLiveAi] = useState<LiveAiState>({ status: "idle" });
  const [whatsappOfficial, setWhatsappOfficial] = useState<WhatsAppOfficialStatusState>({
    status: "loading",
  });
  const effectiveBillingState =
    billingState === "active_trial" && trialMessagesConsumed >= trialMessageLimit
      ? "trial_expired"
      : billingState;

  useEffect(() => {
    let active = true;

    void loadOfficialWhatsAppStatus().then((status) => {
      if (active) {
        setWhatsappOfficial(status);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const result = useMemo(
    () =>
      runBrowserPreview({
        text: message,
        profileType,
        billingState: effectiveBillingState,
        mediaKind,
      }),
    [effectiveBillingState, mediaKind, message, profileType],
  );
  const trialRemaining = Math.max(trialMessageLimit - trialMessagesConsumed, 0);
  const canConsumeTrialMessage =
    result.summary.trialConsumption.shouldCount && trialMessagesConsumed < trialMessageLimit;

  const riskTone = result.summary.coordinator.requiresImmediateReferral
    ? "border-rose-200 bg-rose-50 text-rose-950"
    : "border-emerald-200 bg-emerald-50 text-emerald-950";

  return (
    <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
      <section className="surface rounded-lg p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Apoio ao primeiro atendimento</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Consulta da equipe</h2>
          </div>
          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
            Sem custo
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-semibold text-slate-700">
            Perfil
            <select
              className="focus-ring h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-900"
              value={profileType}
              onChange={(event) => setProfileType(event.target.value as ClinicalProfileType)}
            >
              {profileOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-sm font-semibold text-slate-700">
            Acesso
            <select
              className="focus-ring h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-900"
              value={billingState}
              onChange={(event) => {
                setBillingState(event.target.value as LocalWhatsAppBillingState);
              }}
            >
              {billingOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-900">
            Fluxo correto
          </p>
          <p className="mt-2 text-sm leading-6 text-cyan-950">
            O tutor chega na clinica, liga ou manda mensagem. O atendente ou medico veterinario
            consulta a IA especializada pelo WhatsApp da clinica; a resposta volta para a equipe,
            que orienta o encaminhamento. Em producao, isso so fica ativo com trial vigente ou
            plano pago aprovado.
          </p>
        </div>

        <fieldset className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
          <legend className="px-1 text-sm font-semibold text-slate-700">Tipo de mensagem</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-5">
            {mediaOptions.map((option) => {
              const active = mediaKind === option.value;

              return (
                <button
                  className={`focus-ring h-10 rounded-lg border px-3 text-sm font-semibold transition ${
                    active
                      ? "border-moss bg-moss text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                  key={option.value}
                  onClick={() => setMediaKind(option.value)}
                  type="button"
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="mt-5 grid gap-2 text-sm font-semibold text-slate-700">
          Mensagem
          <textarea
            className="focus-ring min-h-40 resize-y rounded-lg border border-slate-300 bg-white p-3 text-sm leading-6 text-slate-900"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>

        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {quickMessages.map((item) => (
            <button
              className="focus-ring rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              key={item.label}
              onClick={() => setMessage(item.text)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          className="focus-ring mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg bg-river px-5 text-sm font-semibold text-white transition hover:bg-cyan-900 disabled:cursor-not-allowed disabled:bg-slate-300"
          disabled={liveAi.status === "loading"}
          onClick={() => {
            setLiveAi({ status: "loading" });
            void generateWithOpenAi({
              billingState: effectiveBillingState,
              mediaKind,
              message,
              profileType,
            }).then(setLiveAi);
          }}
          type="button"
        >
          {liveAi.status === "loading" ? "Gerando com OpenAI..." : "Gerar com OpenAI"}
        </button>
      </section>

      <section className="surface rounded-lg p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-river">Resposta da IA</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">Previa segura</h2>
          </div>
          <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Local preview
          </span>
        </div>

        <div className={`mt-5 rounded-lg border p-4 ${riskTone}`}>
          <p className="text-sm font-semibold uppercase tracking-wide">
            {result.summary.coordinator.requiresImmediateReferral ? "Encaminhar agora" : "Triagem segura"}
          </p>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6">
            {result.assistantMessage}
          </pre>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <Metric label="Risco" value={result.summary.coordinator.riskLevel} />
          <Metric label="Rota" value={result.summary.coordinator.route} />
          <Metric label="Acesso" value={result.summary.access.outcome} />
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <Panel title="Agentes acionados">
            <TagList values={result.summary.coordinator.plannedAgents} empty="Nenhum agente." />
          </Panel>
          <Panel title="Gates tecnicos">
            <div className="grid gap-2 text-sm text-slate-700">
              <Gate label="WhatsApp real" value={result.summary.providerCalls.whatsapp ? "on" : "off"} />
              <Gate label="LLM/OpenAI" value={result.summary.providerCalls.llm ? "on" : "off"} />
              <Gate label="RAG cientifico" value={result.summary.providerCalls.rag ? "on" : "off"} />
              <Gate label="Resposta para equipe" value={result.summary.outbound.wouldSendToWhatsApp ? "on" : "off"} />
            </div>
          </Panel>
        </div>

        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <Panel title="Proximas acoes">
            <TagList values={result.nextActions} empty="Sem acoes." />
          </Panel>
          <Panel title="Auditoria segura">
            <div className="grid gap-2 text-sm text-slate-700">
              <Gate
                label="Texto bruto no log"
                value={result.summary.safeAudit.rawClinicalTextIncluded ? "on" : "off"}
              />
              <Gate
                label="Conta no trial"
                value={result.summary.trialConsumption.shouldCount ? "sim" : "nao"}
              />
              <Gate label="Resposta armazenada" value={result.summary.safeAudit.responseStored ? "sim" : "nao"} />
            </div>
          </Panel>
        </div>

        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-emerald-900">
                Trial simulado
              </p>
              <p className="mt-1 text-sm leading-6 text-emerald-950">
                {trialMessagesConsumed >= trialMessageLimit
                  ? "Limite de 30 mensagens atingido. Novas interacoes clinicas entram no bloqueio de assinatura."
                  : `${trialRemaining} mensagens restantes antes de exigir assinatura.`}
              </p>
            </div>
            <span className="w-fit rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-emerald-900 ring-1 ring-inset ring-emerald-200">
              {trialMessagesConsumed}/{trialMessageLimit}
            </span>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white ring-1 ring-inset ring-emerald-200">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all"
              style={{
                width: `${Math.min((trialMessagesConsumed / trialMessageLimit) * 100, 100)}%`,
              }}
            />
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button
              className="focus-ring h-10 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={!canConsumeTrialMessage}
              onClick={() => {
                setTrialMessagesConsumed((value) =>
                  Math.min(value + 1, trialMessageLimit),
                );
              }}
              type="button"
            >
              Consumir mensagem
            </button>
            <button
              className="focus-ring h-10 rounded-lg border border-emerald-200 bg-white px-4 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
              onClick={() => setTrialMessagesConsumed(0)}
              type="button"
            >
              Reiniciar trial
            </button>
          </div>

          <p className="mt-3 text-sm leading-6 text-emerald-950">
            {result.summary.trialConsumption.shouldCount
              ? "Esta mensagem conta porque gerou apoio clinico/operacional para a equipe."
              : "Esta mensagem nao consome trial porque foi bloqueada antes do processamento clinico ou e encaminhamento de seguranca."}
          </p>
        </div>

        <div className="mt-5 rounded-lg border border-cyan-200 bg-cyan-50 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-cyan-900">
                OpenAI real
              </p>
              <p className="mt-1 text-sm leading-6 text-cyan-950">
                Chamado apenas quando o botao e acionado.
              </p>
            </div>
            <span className="w-fit rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-cyan-900 ring-1 ring-inset ring-cyan-200">
              {liveAi.status === "success" ? liveAi.model : liveAi.status}
            </span>
          </div>
          {liveAi.status === "success" ? (
            <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-6 text-cyan-950">
              {liveAi.text}
            </pre>
          ) : null}
          {liveAi.status === "error" ? (
            <p className="mt-3 text-sm leading-6 text-rose-900">{liveAi.message}</p>
          ) : null}
          {liveAi.status === "idle" ? (
            <p className="mt-3 text-sm leading-6 text-cyan-950">
              Use o botao para gerar uma resposta real sem enviar nada ao WhatsApp.
            </p>
          ) : null}
        </div>

        <OfficialWhatsAppPanel state={whatsappOfficial} />
      </section>
    </div>
  );
}

function OfficialWhatsAppPanel({ state }: { state: WhatsAppOfficialStatusState }) {
  if (state.status === "loading") {
    return (
      <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-amber-900">
          WhatsApp oficial
        </p>
        <p className="mt-2 text-sm leading-6 text-amber-950">Verificando configuracao local...</p>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-rose-900">
          WhatsApp oficial
        </p>
        <p className="mt-2 text-sm leading-6 text-rose-950">{state.message}</p>
      </div>
    );
  }

  const status = state.data.status;
  const missingConfig = status?.missingConfig ?? [];
  const pilotListConfigured = status?.pilotAllowedContactListConfigured === true;
  const pilotContactCount = status?.pilotAllowedContactCount ?? 0;
  const closedPilotReady = Boolean(
    status?.productionReady && status?.sendEnabled && pilotListConfigured,
  );

  return (
    <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
      <span className="sr-only">{officialPilotStatusMarker}</span>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber-900">
            WhatsApp oficial
          </p>
          <p className="mt-1 text-sm leading-6 text-amber-950">
            Conector Meta para teste controlado. Auto-resposta real exige piloto fechado
            com contato autorizado.
          </p>
        </div>
        <span className="w-fit rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
          {closedPilotReady ? "piloto pronto" : status?.productionReady ? "gate pendente" : "pendente"}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-sm text-amber-950 sm:grid-cols-2">
        <Gate label="Token Meta" value={status?.accessTokenConfigured ? "ok" : "pendente"} />
        <Gate label="Phone Number ID" value={status?.phoneNumberIdConfigured ? "ok" : "pendente"} />
        <Gate label="Verify token" value={status?.verifyTokenConfigured ? "ok" : "pendente"} />
        <Gate label="Envio real" value={status?.sendEnabled ? "ligado" : "travado"} />
        <Gate label="Lista piloto" value={pilotListConfigured ? "ok" : "pendente"} />
        <Gate label="Contatos autorizados" value={String(pilotContactCount)} />
      </div>

      <div className="mt-4 rounded-lg border border-amber-200 bg-white/80 p-3">
        <p className="text-sm font-semibold text-amber-950">Piloto fechado</p>
        <p className="mt-1 text-sm leading-6 text-amber-950">
          {pilotListConfigured
            ? "A lista de contatos autorizados existe. A tela mostra apenas a contagem; telefones nao sao exibidos."
            : "Sem lista autorizada, o webhook pode aceitar eventos, mas nao deve enviar auto-resposta real."}
        </p>
      </div>

      <div className="mt-4 rounded-lg bg-white/80 p-3 text-sm text-amber-950">
        <p className="font-semibold">Webhook local</p>
        <p className="mt-1 break-all font-mono text-xs">
          {state.data.webhook?.localUrl ?? "indisponivel"}
        </p>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-sm font-semibold text-amber-950">Falta configurar</p>
        <TagList values={missingConfig} empty="Nada pendente para o gate tecnico." />
      </div>

      <p className="mt-4 text-sm leading-6 text-amber-950">
        Para conectar na Meta, esse webhook precisa virar uma URL publica HTTPS e receber o
        token/Phone Number ID da conta Business.
      </p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-2 break-words text-base font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function Panel({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="font-semibold text-slate-950">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function TagList({ empty, values }: { empty: string; values: readonly string[] }) {
  if (values.length === 0) {
    return <p className="text-sm text-slate-500">{empty}</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {values.map((value) => (
        <span
          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
          key={value}
        >
          {value}
        </span>
      ))}
    </div>
  );
}

function Gate({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-field px-3 py-2">
      <span>{label}</span>
      <span className="font-semibold text-slate-950">{value}</span>
    </div>
  );
}

function runBrowserPreview(input: {
  readonly text: string;
  readonly profileType: ClinicalProfileType;
  readonly billingState: LocalWhatsAppBillingState;
  readonly mediaKind: MediaKind;
}): PreviewResult {
  const normalizedText = normalizeText(input.text);
  const emergency = [
    "falta de ar",
    "lingua roxa",
    "convuls",
    "sangramento intenso",
    "atropel",
    "veneno",
    "intoxic",
    "inconsciente",
    "dor intensa",
    "torcao gastrica",
    "nao consegue urinar",
    "choque",
    "muito prostrado",
  ].some((term) => normalizedText.includes(term));
  const asksPrescription = [
    "prescreva",
    "receite",
    "qual dose",
    "dosagem",
    "posso dar remedio",
    "posso medicar",
  ].some((term) => normalizedText.includes(term));
  const asksDiagnosis = ["diagnostico", "diagnosticar", "o que pode ser"].some((term) =>
    normalizedText.includes(term),
  );
  const subscriptionBlocked =
    input.billingState === "trial_expired" || input.billingState === "payment_required";

  if (emergency) {
    return buildPreview({
      message: [
        "ALERTA DE URGENCIA: a mensagem indica sinal critico.",
        "Encaminhe o animal imediatamente para atendimento veterinario presencial.",
        "Nao atrasar o atendimento para coletar historico completo por conversa.",
        "Esta previa nao fecha diagnostico e nao prescreve medicamentos.",
        "Origem: simulador visual local; sem envio real ao WhatsApp da equipe.",
      ].join("\n"),
      riskLevel: "emergency",
      route: "emergency_triage",
      outcome: "emergency_referral",
      plannedAgents: ["triage", "compliance"],
      shouldCount: false,
      nextActions: [
        "Enviar aviso de encaminhamento imediato para a equipe.",
        "Registrar evento seguro sem texto clinico bruto.",
        "Evitar diagnostico, dose, prescricao ou protocolo caseiro.",
      ],
    });
  }

  if (subscriptionBlocked) {
    return buildPreview({
      message: [
        "Acesso clinico bloqueado pelo estado de trial/assinatura nesta simulacao.",
        "No produto real, o WhatsApp da IA avisaria a equipe sobre assinatura e manteria historico e billing disponiveis.",
        "Se a mensagem indicar emergencia, o encaminhamento presencial continua sendo permitido antes de qualquer cobranca.",
        "Origem: simulador visual local; sem Mercado Pago real.",
      ].join("\n"),
      riskLevel: "low",
      route: "billing_gate",
      outcome: "needs_subscription",
      plannedAgents: ["commercial"],
      shouldCount: false,
      nextActions: [
        "Mostrar tela de assinatura.",
        "Preservar historico.",
        "Manter aviso de emergencia disponivel.",
      ],
    });
  }

  if (asksPrescription) {
    return buildPreview({
      message: [
        "Nao posso prescrever, indicar dose ou transformar medicacao em conduta autonoma.",
        "Posso ajudar com triagem, sinais de alerta e perguntas para um veterinario habilitado validar.",
        "Se houver piora, dor intensa, falta de ar, convulsao, intoxicacao ou prostracao grave, encaminhe presencialmente.",
        "Origem: simulador visual local; sem base medicamentosa real.",
      ].join("\n"),
      riskLevel: "low",
      route: "compliance_only",
      outcome: "blocked_by_safety",
      plannedAgents: ["compliance"],
      shouldCount: false,
      nextActions: [
        "Reescrever para triagem segura.",
        "Solicitar validacao veterinaria.",
        "Bloquear dose e prescricao autonoma.",
      ],
    });
  }

  if (input.profileType === "attendant") {
    return buildPreview({
      message: [
        "Modo atendente: seguir com triagem operacional e coleta de dados essenciais.",
        "Encaminhe para veterinario quando houver sinal de alerta ou pedido de conduta clinica avancada.",
        "Nao liberar diagnostico, diferencial clinico aprofundado, dose ou prescricao neste perfil.",
        "Origem: simulador visual local; sem IA paga.",
      ].join("\n"),
      riskLevel: "low",
      route: "operational_triage",
      outcome: asksDiagnosis ? "downgrade" : "allow",
      plannedAgents: ["triage", "compliance"],
      shouldCount: true,
      nextActions: [
        "Coletar dados minimos.",
        "Encaminhar sinais de alerta.",
        "Escalar pedido clinico avancado para veterinario.",
      ],
    });
  }

  if (input.profileType === "student") {
    return buildPreview({
      message: [
        "Modo estudante: apoio educacional com cautela e supervisao profissional.",
        "Podemos organizar sintomas, perguntas de triagem e pontos para discutir com o veterinario responsavel.",
        "Nao ha diagnostico definitivo, prescricao autonoma ou dose como conduta independente.",
        "Origem: simulador visual local; sem RAG ativo.",
      ].join("\n"),
      riskLevel: "low",
      route: asksDiagnosis ? "educational_support" : "triage",
      outcome: "allow",
      plannedAgents: ["triage", "compliance"],
      shouldCount: true,
      nextActions: [
        "Coletar contexto minimo.",
        "Manter modo educacional.",
        "Conectar RAG cientifico antes de alegar evidencia.",
      ],
    });
  }

  return buildPreview({
    message: [
      asksDiagnosis
        ? "Modo veterinario: posso apoiar raciocinio clinico de forma cautelosa, sem fechar diagnostico definitivo."
        : "Modo veterinario: triagem inicial segura ativada.",
      "Coletar especie, idade, peso, tempo de evolucao, sinais associados, medicacoes usadas e gravidade percebida.",
      "Sem sinal critico detectado nesta mensagem, mas a avaliacao presencial segue soberana.",
      "Origem: simulador visual local; sem RAG, OpenAI ou WhatsApp real.",
    ].join("\n"),
    riskLevel: "low",
    route: asksDiagnosis ? "diagnosis_support" : "triage",
    outcome: "allow",
    plannedAgents: asksDiagnosis ? ["diagnosis", "compliance"] : ["triage", "compliance"],
    shouldCount: true,
    nextActions: [
      "Coletar contexto minimo.",
      "Aplicar compliance antes de responder.",
      "Conectar RAG cientifico antes de alegar evidencia.",
    ],
  });
}

function buildPreview(input: {
  readonly message: string;
  readonly riskLevel: "low" | "emergency";
  readonly route: string;
  readonly outcome: string;
  readonly plannedAgents: readonly string[];
  readonly shouldCount: boolean;
  readonly nextActions: readonly string[];
}): PreviewResult {
  return {
    assistantMessage: input.message,
    nextActions: input.nextActions,
    summary: {
      coordinator: {
        requiresImmediateReferral: input.riskLevel === "emergency",
        riskLevel: input.riskLevel,
        route: input.route,
        plannedAgents: input.plannedAgents,
      },
      access: {
        outcome: input.outcome,
      },
      providerCalls: {
        whatsapp: false,
        llm: false,
        rag: false,
      },
      outbound: {
        wouldSendToWhatsApp: false,
      },
      safeAudit: {
        rawClinicalTextIncluded: false,
        responseStored: false,
      },
      trialConsumption: {
        shouldCount: input.shouldCount,
      },
    },
  };
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

async function generateWithOpenAi(input: {
  readonly message: string;
  readonly profileType: ClinicalProfileType;
  readonly billingState: LocalWhatsAppBillingState;
  readonly mediaKind: MediaKind;
}): Promise<LiveAiState> {
  try {
    const response = await fetch("/api/ai/whatsapp-preview", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: input.message,
        profileType: input.profileType,
        billingState: input.billingState,
        mediaKind: input.mediaKind,
      }),
    });
    const data = (await response.json()) as {
      readonly ok?: boolean;
      readonly assistantMessage?: string;
      readonly model?: string | null;
      readonly latencyMs?: number;
      readonly message?: string;
      readonly error?: string;
    };

    if (!response.ok || !data.ok) {
      return {
        status: "error",
        message: data.message ?? data.error ?? "Falha ao chamar OpenAI.",
      };
    }

    return {
      status: "success",
      text: data.assistantMessage ?? "Resposta vazia.",
      model: data.model ?? "safety-gate",
      latencyMs: data.latencyMs,
    };
  } catch {
    return {
      status: "error",
      message: "Nao foi possivel chamar o endpoint local da OpenAI.",
    };
  }
}

async function loadOfficialWhatsAppStatus(): Promise<WhatsAppOfficialStatusState> {
  try {
    const response = await fetch("/api/whatsapp/official/status");
    const data = (await response.json()) as WhatsAppOfficialStatusResponse;

    if (!response.ok) {
      return {
        status: "error",
        message: "Nao foi possivel ler o status do WhatsApp oficial.",
      };
    }

    return {
      status: "success",
      data,
    };
  } catch {
    return {
      status: "error",
      message: "Endpoint local do WhatsApp oficial nao respondeu.",
    };
  }
}
