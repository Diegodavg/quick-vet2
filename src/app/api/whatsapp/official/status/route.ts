import { NextResponse, type NextRequest } from "next/server";

import {
  buildDefaultWhatsAppRuntimeAccessBridge,
  resolveWhatsAppAiReplyRuntimeConfig,
  resolveOfficialWhatsAppRuntimeConfig,
} from "../../../../../modules/whatsapp";
import {
  enforceRateLimit,
  requireDemoEndpointAccess,
} from "../../../_security";

export const runtime = "nodejs";

const WEBHOOK_PATH = "/api/whatsapp/official/webhook";
const SEND_TEST_PATH = "/api/whatsapp/official/send-test";

export async function GET(request: NextRequest) {
  const demoAccess = requireDemoEndpointAccess(request);

  if (!demoAccess.allowed) {
    return demoAccess.response;
  }

  const rateLimit = enforceRateLimit({
    request,
    bucket: "official-whatsapp-status",
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  const config = resolveOfficialWhatsAppRuntimeConfig();
  const aiReplyConfig = resolveWhatsAppAiReplyRuntimeConfig();
  const runtimeBridge = buildDefaultWhatsAppRuntimeAccessBridge({
    officialStatus: config.safeStatus,
  });

  return NextResponse.json({
    ok: true,
    provider: "official_cloud_api",
    status: config.safeStatus,
    accessBridge: runtimeBridge.safeSummary,
    aiReply: aiReplyConfig.safeStatus,
    webhook: {
      localUrl: new URL(WEBHOOK_PATH, request.nextUrl.origin).toString(),
      publicUrlConfigured: config.safeStatus.publicWebhookUrlConfigured,
      metaCallbackPath: WEBHOOK_PATH,
    },
    outbound: {
      sendTestPath: SEND_TEST_PATH,
      sendEnabled: config.sendEnabled,
      realSendCostGate:
        "Envio real pelo WhatsApp oficial fica bloqueado ate WHATSAPP_SEND_ENABLED=true.",
    },
    trial: {
      enabled: true,
      maxDays: 7,
      maxCountedMessages: 30,
      store: "netlify_blobs",
      paidContactsConfigured: Boolean(process.env.WHATSAPP_PAID_CONTACTS?.trim()),
      trialStoreSaltConfigured: Boolean(process.env.WHATSAPP_TRIAL_STORE_SALT?.trim()),
    },
  });
}
