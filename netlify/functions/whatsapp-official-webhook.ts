import {
  buildOfficialWhatsAppCommercialGateReply,
  buildOfficialWhatsAppFirstAttendanceReply,
  decideOfficialWhatsAppPilotContactAccess,
  decideOfficialWhatsAppCommercialGate,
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
  const reply = buildOfficialWhatsAppFirstAttendanceReply({
    messageType: candidate.type,
    text: candidate.text,
    actorProfile: "attendant",
  });
  const commercialGate = decideOfficialWhatsAppCommercialGate({
    replyable: true,
    pilotContactAccess: pilotAccess,
    requiresImmediateReferral: reply.safeSummary.requiresImmediateReferral,
  });

  if (!commercialGate.canSendWhatsAppReply) {
    return {
      attempted: false,
      reason: commercialGate.outcome,
      pilotAccess: pilotAccess.safeLog,
      commercialGate: commercialGate.safeSummary,
      requiredActions: commercialGate.requiredActions,
    };
  }

  const commercialGateReply = buildOfficialWhatsAppCommercialGateReply(commercialGate);
  const result = await sendOfficialWhatsAppTextMessage(input.runtimeConfig, {
    to: candidate.to,
    body: commercialGateReply ?? reply.body,
  });

  if (!result.ok) {
    return {
      attempted: true,
      sent: false,
      provider: "official_cloud_api",
      status: result.status,
      error: result.error,
      retryable: result.retryable,
      commercialGate: commercialGate.safeSummary,
      reply: reply.safeSummary,
    };
  }

  return {
    attempted: true,
    sent: true,
    provider: "official_cloud_api",
    status: result.status,
    providerMessageIdPresent: Boolean(result.providerMessageId),
    commercialGate: commercialGate.safeSummary,
    reply: reply.safeSummary,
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
