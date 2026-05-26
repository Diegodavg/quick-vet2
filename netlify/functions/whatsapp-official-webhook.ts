import {
  decideOfficialWhatsAppPilotContactAccess,
  normalizeOfficialWhatsAppChallenge,
  resolveOfficialWhatsAppRuntimeConfig,
  sendOfficialWhatsAppTextMessage,
  verifyOfficialWhatsAppSignature,
} from "../../src/modules/whatsapp/index.js";

const MAX_WEBHOOK_BYTES = 256 * 1024;

type NetlifyGlobal = typeof globalThis & {
  readonly Netlify?: {
    readonly env?: {
      readonly get?: (key: string) => string | undefined;
    };
  };
};

export default async function whatsappOfficialWebhook(request: Request) {
  switch (request.method) {
    case "GET":
      return handleChallenge(request);
    case "POST":
      return handleWebhookPost(request);
    default:
      return jsonResponse(
        {
          ok: false,
          error: "method_not_allowed",
        },
        405,
      );
  }
}

export const config = {
  path: "/api/whatsapp/official/webhook",
  method: ["GET", "POST"],
};

function handleChallenge(request: Request): Response {
  const runtimeConfig = resolveOfficialWhatsAppRuntimeConfig(readWhatsAppEnv());
  const searchParams = new URL(request.url).searchParams;
  const challenge = normalizeOfficialWhatsAppChallenge({
    mode: searchParams.get("hub.mode"),
    verifyToken: searchParams.get("hub.verify_token"),
    challenge: searchParams.get("hub.challenge"),
    expectedVerifyToken: runtimeConfig.verifyToken,
  });

  if (!challenge.ok) {
    return jsonResponse(
      {
        ok: false,
        error: challenge.error,
        message: "Webhook oficial ainda nao passou no handshake da Meta.",
      },
      challenge.status,
    );
  }

  return new Response(challenge.challenge, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function handleWebhookPost(request: Request): Promise<Response> {
  const runtimeConfig = resolveOfficialWhatsAppRuntimeConfig(readWhatsAppEnv());
  const body = await readLimitedTextBody(request);

  if (!body.ok) {
    return jsonResponse(
      {
        accepted: false,
        error: body.error,
        maxBytes: MAX_WEBHOOK_BYTES,
      },
      413,
    );
  }

  const signature = verifyOfficialWhatsAppSignature({
    body: body.value,
    signatureHeader: request.headers.get("x-hub-signature-256"),
    appSecret: runtimeConfig.appSecret,
  });

  if (!signature.ok) {
    return jsonResponse(
      {
        accepted: false,
        error: signature.reason,
        message: "Webhook oficial rejeitado antes de processar o payload.",
      },
      signature.reason === "missing_app_secret" ? 503 : 401,
    );
  }

  const parsed = parseJson(body.value);

  if (!parsed.ok) {
    return jsonResponse(
      {
        accepted: false,
        error: "invalid_json_body",
      },
      400,
    );
  }

  const autoReply = await maybeSendPilotAutoReply({
    payload: parsed.value,
    runtimeConfig,
  });

  return jsonResponse(
    {
      accepted: true,
      provider: "official_cloud_api",
      event: summarizeOfficialWebhookPayload(parsed.value),
      autoReply,
      warnings: [
        "Payload aceito sem armazenar texto clinico bruto nesta etapa.",
        "Resposta automatica de piloto usa triagem segura sem RAG, banco, trial real ou multiagente completo.",
      ],
    },
    200,
  );
}

async function maybeSendPilotAutoReply(input: {
  readonly payload: unknown;
  readonly runtimeConfig: ReturnType<typeof resolveOfficialWhatsAppRuntimeConfig>;
}) {
  if (!input.runtimeConfig.sendEnabled) {
    return {
      attempted: false,
      reason: "send_disabled_cost_gate",
    };
  }

  if (!input.runtimeConfig.safeStatus.outboundReady) {
    return {
      attempted: false,
      reason: "official_whatsapp_outbound_not_configured",
    };
  }

  const candidate = readReplyCandidate(input.payload);

  if (!candidate) {
    return {
      attempted: false,
      reason: "non_replyable_event",
    };
  }

  const pilotAccess = decideOfficialWhatsAppPilotContactAccess({
    contactPhone: candidate.to,
    allowedContacts: input.runtimeConfig.pilotAllowedContacts,
  });

  if (!pilotAccess.allowed) {
    return {
      attempted: false,
      reason: pilotAccess.reason,
      pilotAccess: pilotAccess.safeLog,
      requiredActions: pilotAccess.requiredActions,
    };
  }

  const result = await sendOfficialWhatsAppTextMessage(input.runtimeConfig, {
    to: candidate.to,
    body: buildPilotReply(candidate),
  });

  if (!result.ok) {
    return {
      attempted: true,
      sent: false,
      provider: "official_cloud_api",
      status: result.status,
      error: result.error,
      retryable: result.retryable,
    };
  }

  return {
    attempted: true,
    sent: true,
    provider: "official_cloud_api",
    status: result.status,
    providerMessageIdPresent: Boolean(result.providerMessageId),
  };
}

function readWhatsAppEnv(): Readonly<Record<string, string | undefined>> {
  const keys = [
    "WHATSAPP_ACCESS_TOKEN",
    "WHATSAPP_APP_SECRET",
    "WHATSAPP_BUSINESS_ACCOUNT_ID",
    "WHATSAPP_GRAPH_API_VERSION",
    "WHATSAPP_PHONE_NUMBER_ID",
    "WHATSAPP_PILOT_ALLOWED_CONTACTS",
    "WHATSAPP_PUBLIC_WEBHOOK_URL",
    "WHATSAPP_SEND_ENABLED",
    "WHATSAPP_VERIFY_TOKEN",
  ] as const;

  return Object.fromEntries(
    keys.map((key) => [key, readRuntimeEnv(key)]),
  ) as Record<string, string | undefined>;
}

function readRuntimeEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as NetlifyGlobal).Netlify?.env?.get?.(key)?.trim();
  const processEnv = process.env[key]?.trim();

  return netlifyEnv || processEnv;
}

async function readLimitedTextBody(
  request: Request,
): Promise<
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: "payload_too_large" }
> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(declaredLength) && declaredLength > MAX_WEBHOOK_BYTES) {
    return { ok: false, error: "payload_too_large" };
  }

  const body = await request.text();

  if (Buffer.byteLength(body, "utf8") > MAX_WEBHOOK_BYTES) {
    return { ok: false, error: "payload_too_large" };
  }

  return { ok: true, value: body };
}

function parseJson(
  value: string,
): { readonly ok: true; readonly value: unknown } | { readonly ok: false } {
  try {
    return {
      ok: true,
      value: JSON.parse(value) as unknown,
    };
  } catch {
    return { ok: false };
  }
}

function summarizeOfficialWebhookPayload(payload: unknown) {
  const value = readFirstWebhookValue(payload);
  const message = Array.isArray(value?.messages) ? value.messages[0] : undefined;
  const status = Array.isArray(value?.statuses) ? value.statuses[0] : undefined;

  if (isRecord(message)) {
    return {
      kind: "message",
      type: typeof message.type === "string" ? message.type : "unknown",
      providerMessageIdPresent: typeof message.id === "string",
      fromPresent: typeof message.from === "string",
      hasText: isRecord(message.text) && typeof message.text.body === "string",
      hasMedia:
        isRecord(message.audio) ||
        isRecord(message.document) ||
        isRecord(message.image) ||
        isRecord(message.video),
    };
  }

  if (isRecord(status)) {
    return {
      kind: "status",
      status: typeof status.status === "string" ? status.status : "unknown",
      providerMessageIdPresent: typeof status.id === "string",
    };
  }

  return {
    kind: "unsupported",
  };
}

function readReplyCandidate(payload: unknown):
  | {
      readonly to: string;
      readonly type: string;
      readonly text?: string;
    }
  | undefined {
  const value = readFirstWebhookValue(payload);
  const message = Array.isArray(value?.messages) ? value.messages[0] : undefined;

  if (!isRecord(message) || typeof message.from !== "string") {
    return undefined;
  }

  const type = typeof message.type === "string" ? message.type : "unknown";
  const text = isRecord(message.text) && typeof message.text.body === "string"
    ? message.text.body
    : undefined;

  return {
    to: message.from,
    type,
    text,
  };
}

function buildPilotReply(candidate: {
  readonly type: string;
  readonly text?: string;
}): string {
  if (candidate.type !== "text" || !candidate.text?.trim()) {
    return [
      "Quick Vet piloto: recebi seu envio.",
      "Nesta versao inicial, descreva em texto especie, idade, peso aproximado, sinais observados, inicio e evolucao.",
      "Se houver falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa ou prostracao grave, encaminhe imediatamente para atendimento veterinario presencial.",
      "Limite: apoio interno de triagem; nao fecha diagnostico e nao prescreve de forma autonoma.",
    ].join("\n");
  }

  if (hasEmergencySignal(candidate.text)) {
    return [
      "ALERTA DE URGENCIA - Quick Vet piloto",
      "Ha sinal critico na mensagem. Encaminhe o animal imediatamente para atendimento veterinario presencial.",
      "Nao atrase o atendimento para conversar com a IA.",
      "Coletar rapidamente: especie, idade, peso, inicio, exposicao a toxicos/trauma, respiracao, consciencia, cor de mucosas e temperatura.",
      "Limite: apoio interno de triagem; nao fecha diagnostico e nao prescreve de forma autonoma.",
    ].join("\n");
  }

  return [
    "Quick Vet piloto - apoio ao primeiro atendimento",
    "Risco inicial: sem sinal critico evidente apenas pelo texto recebido.",
    "Colete para o veterinario: especie, idade, peso, sexo, inicio dos sinais, evolucao, apetite, agua, vomitos/diarreia, dor, respiracao, medicacoes, comorbidades e vacinas.",
    "Se aparecer falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa, obstrucao urinaria, parto complicado ou prostracao grave, encaminhe imediatamente para atendimento presencial.",
    "Limite: apoio interno de triagem; nao substitui consulta, nao fecha diagnostico e nao prescreve de forma autonoma. Fonte: regra segura de piloto, sem RAG externo nesta chamada.",
  ].join("\n");
}

function hasEmergencySignal(value: string): boolean {
  const normalized = normalizeText(value);
  const terms = [
    "falta de ar",
    "dificuldade respiratoria",
    "lingua roxa",
    "convuls",
    "sangramento intenso",
    "atropel",
    "trauma",
    "veneno",
    "intoxic",
    "inconsciente",
    "desmai",
    "dor intensa",
    "torcao gastrica",
    "nao consegue urinar",
    "obstrucao urinaria",
    "parto complicado",
    "choque",
    "muito prostrado",
    "prostracao grave",
  ];

  return terms.some((term) => normalized.includes(term));
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function readFirstWebhookValue(payload: unknown): Record<string, unknown> | undefined {
  if (!isRecord(payload) || !Array.isArray(payload.entry)) {
    return undefined;
  }

  const entry = payload.entry[0];

  if (!isRecord(entry) || !Array.isArray(entry.changes)) {
    return undefined;
  }

  const change = entry.changes[0];

  return isRecord(change) && isRecord(change.value) ? change.value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
