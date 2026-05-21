import { NextResponse, type NextRequest } from "next/server";

import {
  resolveOfficialRuntimeConfig,
  sendOfficialTextMessage,
} from "../_runtime";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const config = resolveOfficialRuntimeConfig();

  if (!config.sendEnabled) {
    return NextResponse.json(
      {
        ok: false,
        error: "whatsapp_send_disabled_cost_gate",
        message:
          "Envio real esta desligado. Para liberar conscientemente, configure WHATSAPP_SEND_ENABLED=true.",
      },
      { status: 423 },
    );
  }

  if (!config.safeStatus.outboundReady) {
    return NextResponse.json(
      {
        ok: false,
        error: "official_whatsapp_outbound_not_configured",
        missingConfig: config.safeStatus.missingConfig,
      },
      { status: 503 },
    );
  }

  const parsed = parseSendTestRequest(await request.json().catch(() => undefined));

  if (!parsed.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error,
      },
      { status: 400 },
    );
  }

  const result = await sendOfficialTextMessage({
    config,
    to: parsed.value.to,
    body: parsed.value.body,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 502,
  });
}

function parseSendTestRequest(value: unknown):
  | {
      readonly ok: true;
      readonly value: {
        readonly to: string;
        readonly body: string;
      };
    }
  | { readonly ok: false; readonly error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: "invalid_json_body" };
  }

  const to = typeof value.to === "string" ? value.to.trim() : "";
  const body = typeof value.body === "string" ? value.body.trim() : "";

  if (!to) {
    return { ok: false, error: "recipient_phone_required" };
  }

  if (!body) {
    return { ok: false, error: "message_body_required" };
  }

  return {
    ok: true,
    value: { to, body },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
