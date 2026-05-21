import { NextResponse, type NextRequest } from "next/server";

import { resolveOfficialRuntimeConfig } from "../_runtime";

export const runtime = "nodejs";

const WEBHOOK_PATH = "/api/whatsapp/official/webhook";
const SEND_TEST_PATH = "/api/whatsapp/official/send-test";

export async function GET(request: NextRequest) {
  const config = resolveOfficialRuntimeConfig();

  return NextResponse.json({
    ok: true,
    provider: "official_cloud_api",
    status: config.safeStatus,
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
  });
}
