import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_GRAPH_API_VERSION = "v23.0";
const MAX_TEXT_LENGTH = 4_096;

export interface OfficialRuntimeConfig {
  readonly graphApiVersion: string;
  readonly accessToken?: string;
  readonly phoneNumberId?: string;
  readonly businessAccountId?: string;
  readonly verifyToken?: string;
  readonly appSecret?: string;
  readonly publicWebhookUrl?: string;
  readonly sendEnabled: boolean;
  readonly pilotAllowedContacts: readonly string[];
  readonly safeStatus: {
    readonly provider: "official_cloud_api";
    readonly graphApiVersion: string;
    readonly accessTokenConfigured: boolean;
    readonly phoneNumberIdConfigured: boolean;
    readonly businessAccountIdConfigured: boolean;
    readonly verifyTokenConfigured: boolean;
    readonly appSecretConfigured: boolean;
    readonly publicWebhookUrlConfigured: boolean;
    readonly sendEnabled: boolean;
    readonly inboundReady: boolean;
    readonly outboundReady: boolean;
    readonly productionReady: boolean;
    readonly pilotAllowedContactListConfigured: boolean;
    readonly pilotAllowedContactCount: number;
    readonly missingConfig: readonly string[];
  };
}

export type SignatureDecision =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly reason: "missing_app_secret" | "missing_signature" | "invalid_signature";
    };

type SafeContentSummary = {
  readonly hasText: boolean;
  readonly textCharacterCount?: number;
  readonly hasMedia: boolean;
  readonly mediaEventType?: string;
  readonly mediaMimeType?: string;
  readonly providerMediaIdPresent?: boolean;
  readonly status?: string;
};

export type OfficialWebhookPayloadSummary =
  | {
      readonly normalized: true;
      readonly eventType: string;
      readonly content: SafeContentSummary;
      readonly gateStates?: {
        readonly trial: "unknown";
        readonly subscription: "unknown";
        readonly profile: "unknown";
      };
      readonly warnings: readonly string[];
    }
  | {
      readonly normalized: false;
      readonly error: string;
      readonly recoverable: true;
      readonly requiredActions: readonly string[];
      readonly safeLog: {
        readonly provider: "official_cloud_api";
        readonly content: SafeContentSummary;
      };
    };

export function resolveOfficialRuntimeConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): OfficialRuntimeConfig {
  const graphApiVersion = normalizeGraphApiVersion(env.WHATSAPP_GRAPH_API_VERSION);
  const accessToken = readEnv(env.WHATSAPP_ACCESS_TOKEN);
  const phoneNumberId = readEnv(env.WHATSAPP_PHONE_NUMBER_ID);
  const businessAccountId = readEnv(env.WHATSAPP_BUSINESS_ACCOUNT_ID);
  const verifyToken = readEnv(env.WHATSAPP_VERIFY_TOKEN);
  const appSecret = readEnv(env.WHATSAPP_APP_SECRET);
  const publicWebhookUrl = readEnv(env.WHATSAPP_PUBLIC_WEBHOOK_URL);
  const sendEnabled = env.WHATSAPP_SEND_ENABLED === "true";
  const pilotAllowedContacts = parseAllowedPilotContacts(
    env.WHATSAPP_PILOT_ALLOWED_CONTACTS,
  );
  const inboundReady = Boolean(verifyToken);
  const outboundReady = Boolean(accessToken && phoneNumberId);
  const productionReady = Boolean(inboundReady && outboundReady && appSecret && publicWebhookUrl);

  return {
    graphApiVersion,
    accessToken,
    phoneNumberId,
    businessAccountId,
    verifyToken,
    appSecret,
    publicWebhookUrl,
    sendEnabled,
    pilotAllowedContacts,
    safeStatus: {
      provider: "official_cloud_api",
      graphApiVersion,
      accessTokenConfigured: Boolean(accessToken),
      phoneNumberIdConfigured: Boolean(phoneNumberId),
      businessAccountIdConfigured: Boolean(businessAccountId),
      verifyTokenConfigured: Boolean(verifyToken),
      appSecretConfigured: Boolean(appSecret),
      publicWebhookUrlConfigured: Boolean(publicWebhookUrl),
      sendEnabled,
      inboundReady,
      outboundReady,
      productionReady,
      pilotAllowedContactListConfigured: pilotAllowedContacts.length > 0,
      pilotAllowedContactCount: pilotAllowedContacts.length,
      missingConfig: buildMissingConfig({
        accessToken,
        appSecret,
        businessAccountId,
        phoneNumberId,
        publicWebhookUrl,
        verifyToken,
      }),
    },
  };
}

export function verifyChallenge(input: {
  readonly mode: string | null;
  readonly verifyToken: string | null;
  readonly challenge: string | null;
  readonly expectedVerifyToken?: string;
}):
  | { readonly ok: true; readonly challenge: string }
  | { readonly ok: false; readonly error: string; readonly status: number } {
  if (!input.expectedVerifyToken) {
    return { ok: false, error: "whatsapp_verify_token_missing", status: 503 };
  }

  if (input.mode !== "subscribe" || !input.challenge) {
    return { ok: false, error: "invalid_whatsapp_challenge_shape", status: 400 };
  }

  if (!constantTimeEquals(input.verifyToken ?? "", input.expectedVerifyToken)) {
    return { ok: false, error: "invalid_whatsapp_verify_token", status: 403 };
  }

  return { ok: true, challenge: input.challenge };
}

export function verifySignature(input: {
  readonly body: string;
  readonly signatureHeader: string | null;
  readonly appSecret?: string;
}): SignatureDecision {
  if (!input.appSecret) {
    return { ok: false, reason: "missing_app_secret" };
  }

  if (!input.signatureHeader) {
    return { ok: false, reason: "missing_signature" };
  }

  const expectedSignature = `sha256=${createHmac("sha256", input.appSecret)
    .update(input.body, "utf8")
    .digest("hex")}`;

  return constantTimeEquals(input.signatureHeader, expectedSignature)
    ? { ok: true }
    : { ok: false, reason: "invalid_signature" };
}

export async function sendOfficialTextMessage(input: {
  readonly config: OfficialRuntimeConfig;
  readonly to: string;
  readonly body: string;
}) {
  if (!input.config.accessToken || !input.config.phoneNumberId) {
    return {
      ok: false,
      provider: "official_cloud_api",
      status: 503,
      error: "official_whatsapp_outbound_not_configured",
      retryable: false,
    };
  }

  const payload = buildTextPayload(input.to, input.body);
  const response = await fetch(
    `https://graph.facebook.com/${input.config.graphApiVersion}/${input.config.phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  const providerPayload = await response.json().catch(() => undefined);

  if (!response.ok) {
    return {
      ok: false,
      provider: "official_cloud_api",
      status: response.status,
      error: "official_whatsapp_graph_api_failed",
      message: readProviderErrorMessage(providerPayload),
      retryable: response.status >= 500 || response.status === 429,
    };
  }

  return {
    ok: true,
    provider: "official_cloud_api",
    status: response.status,
    providerMessageId: readProviderMessageId(providerPayload),
  };
}

export function summarizeWebhookPayload(payload: unknown): OfficialWebhookPayloadSummary {
  const change = readFirstChange(payload);
  const value = isRecord(change?.value) ? change.value : undefined;
  const message = Array.isArray(value?.messages) ? value.messages[0] : undefined;
  const status = Array.isArray(value?.statuses) ? value.statuses[0] : undefined;

  if (isRecord(status)) {
    return {
      normalized: true,
      eventType: "status",
      content: {
        hasText: false,
        hasMedia: false,
        status: typeof status.status === "string" ? status.status : "unknown",
      } satisfies SafeContentSummary,
      gateStates: undefined,
      warnings: ["Status recebido sem conteudo clinico."],
    };
  }

  if (!isRecord(message)) {
    return {
      normalized: false,
      error: "unsupported_event_type",
      recoverable: true,
      requiredActions: ["Enviar payload oficial contendo messages ou statuses."],
      safeLog: {
        provider: "official_cloud_api",
        content: { hasText: false, hasMedia: false } satisfies SafeContentSummary,
      },
    };
  }

  const eventType = normalizeEventType(message);
  const text = readText(message);
  const media = readMediaSummary(message, eventType);

  return {
      normalized: true,
    eventType,
    content: {
      hasText: Boolean(text),
      textCharacterCount: text?.length,
      hasMedia: Boolean(media),
      mediaEventType: media?.mediaEventType,
      mediaMimeType: media?.mediaMimeType,
      providerMediaIdPresent: media?.providerMediaIdPresent,
    } satisfies SafeContentSummary,
    gateStates: {
      trial: "unknown",
      subscription: "unknown",
      profile: "unknown",
    },
    warnings: [
      "Payload aceito sem armazenar texto clinico bruto nesta etapa.",
      "Trial, assinatura e perfil ainda devem ser resolvidos antes de resposta clinica real.",
    ],
  };
}

function buildTextPayload(to: string, body: string) {
  const recipient = to.replace(/\D/g, "");
  const message = body.trim().slice(0, MAX_TEXT_LENGTH);

  if (!recipient || !message) {
    throw new Error("invalid_whatsapp_text_payload");
  }

  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
    type: "text",
    text: {
      preview_url: false,
      body: message,
    },
  };
}

function readFirstChange(payload: unknown): Record<string, unknown> | undefined {
  if (!isRecord(payload) || !Array.isArray(payload.entry)) {
    return undefined;
  }

  const entry = payload.entry[0];

  if (!isRecord(entry) || !Array.isArray(entry.changes)) {
    return undefined;
  }

  const change = entry.changes[0];

  return isRecord(change) ? change : undefined;
}

function normalizeEventType(message: Record<string, unknown>): string {
  if (message.type === "document") {
    const document = isRecord(message.document) ? message.document : undefined;
    const mimeType = typeof document?.mime_type === "string" ? document.mime_type : "";

    return mimeType.includes("pdf") ? "pdf" : "document";
  }

  return typeof message.type === "string" ? message.type : "unknown";
}

function readText(message: Record<string, unknown>): string | undefined {
  const text = isRecord(message.text) ? message.text.body : undefined;

  return typeof text === "string" && text.trim() ? text.trim() : undefined;
}

function readMediaSummary(message: Record<string, unknown>, eventType: string) {
  const source =
    eventType === "image"
      ? message.image
      : eventType === "audio"
        ? message.audio
        : eventType === "pdf" || eventType === "document"
          ? message.document
          : undefined;

  if (!isRecord(source)) {
    return undefined;
  }

  return {
    mediaEventType: eventType,
    mediaMimeType: typeof source.mime_type === "string" ? source.mime_type : undefined,
    providerMediaIdPresent: typeof source.id === "string" && source.id.length > 0,
  };
}

function buildMissingConfig(input: {
  readonly accessToken?: string;
  readonly phoneNumberId?: string;
  readonly businessAccountId?: string;
  readonly verifyToken?: string;
  readonly appSecret?: string;
  readonly publicWebhookUrl?: string;
}): readonly string[] {
  const missing: string[] = [];

  if (!input.accessToken) missing.push("WHATSAPP_ACCESS_TOKEN");
  if (!input.phoneNumberId) missing.push("WHATSAPP_PHONE_NUMBER_ID");
  if (!input.businessAccountId) missing.push("WHATSAPP_BUSINESS_ACCOUNT_ID");
  if (!input.verifyToken) missing.push("WHATSAPP_VERIFY_TOKEN");
  if (!input.appSecret) missing.push("WHATSAPP_APP_SECRET");
  if (!input.publicWebhookUrl) missing.push("WHATSAPP_PUBLIC_WEBHOOK_URL");

  return missing;
}

function normalizeGraphApiVersion(value: string | undefined): string {
  const normalized = value?.trim().toLowerCase();

  if (!normalized) {
    return DEFAULT_GRAPH_API_VERSION;
  }

  return normalized.startsWith("v") ? normalized : `v${normalized}`;
}

function readEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}

function parseAllowedPilotContacts(value: string | undefined): readonly string[] {
  const normalized = (value ?? "")
    .split(/[\s,;]+/u)
    .map((entry) => entry.replace(/\D/g, ""))
    .filter((entry) => entry.length >= 8 && entry.length <= 15);

  return [...new Set(normalized)];
}

function readProviderErrorMessage(payload: unknown): string {
  if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === "string") {
    return payload.error.message.slice(0, 240);
  }

  return "WhatsApp Graph API request failed without a safe provider message.";
}

function readProviderMessageId(payload: unknown): string | undefined {
  if (!isRecord(payload) || !Array.isArray(payload.messages)) {
    return undefined;
  }

  const firstMessage = payload.messages[0];

  return isRecord(firstMessage) && typeof firstMessage.id === "string"
    ? firstMessage.id
    : undefined;
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
