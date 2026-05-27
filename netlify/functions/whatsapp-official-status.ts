import {
  buildDefaultWhatsAppRuntimeAccessBridge,
  resolveWhatsAppAiReplyRuntimeConfig,
  resolveOfficialWhatsAppRuntimeConfig,
} from "../../src/modules/whatsapp/index.js";

type NetlifyGlobal = typeof globalThis & {
  readonly Netlify?: {
    readonly env?: {
      readonly get?: (key: string) => string | undefined;
    };
  };
};

export default function whatsappOfficialStatus(request: Request) {
  if (request.method !== "GET") {
    return Response.json(
      {
        ok: false,
        error: "method_not_allowed",
      },
      {
        status: 405,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const runtimeConfig = resolveOfficialWhatsAppRuntimeConfig(readWhatsAppEnv());
  const aiReplyConfig = resolveWhatsAppAiReplyRuntimeConfig(readAiReplyEnv());
  const runtimeBridge = buildDefaultWhatsAppRuntimeAccessBridge({
    officialStatus: runtimeConfig.safeStatus,
  });

  return Response.json(
    {
      ok: true,
      provider: "official_cloud_api",
      status: runtimeConfig.safeStatus,
      accessBridge: runtimeBridge.safeSummary,
      aiReply: aiReplyConfig.safeStatus,
      webhook: {
        callbackUrl: runtimeConfig.publicWebhookUrl,
        callbackUrlConfigured: runtimeConfig.safeStatus.publicWebhookUrlConfigured,
      },
      outbound: {
        sendEnabled: runtimeConfig.sendEnabled,
        realSendCostGate:
          "Envio real pelo WhatsApp oficial fica bloqueado ate WHATSAPP_SEND_ENABLED=true.",
      },
      trial: {
        enabled: true,
        maxDays: 7,
        maxCountedMessages: 30,
        store: "netlify_blobs",
        paidContactsConfigured: Boolean(readRuntimeEnv("WHATSAPP_PAID_CONTACTS")),
        trialStoreSaltConfigured: Boolean(readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT")),
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export const config = {
  path: "/api/whatsapp/official/status",
  method: ["GET"],
};

function readAiReplyEnv(): Readonly<Record<string, string | undefined>> {
  const keys = [
    "OPENAI_API_KEY",
    "OPENAI_MODEL",
    "WHATSAPP_AI_COST_APPROVED",
    "WHATSAPP_AI_REPLY_MODE",
  ] as const;

  return Object.fromEntries(
    keys.map((key) => [key, readRuntimeEnv(key)]),
  ) as Record<string, string | undefined>;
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
