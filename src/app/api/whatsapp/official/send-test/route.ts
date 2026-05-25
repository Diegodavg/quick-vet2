import { NextResponse, type NextRequest } from "next/server";

import {
  resolveOfficialRuntimeConfig,
  sendOfficialTextMessage,
} from "../_runtime";
import {
  enforceRateLimit,
  readLimitedJsonBody,
  requireDemoEndpointAccess,
} from "../../../_security";

export const runtime = "nodejs";
const MAX_SEND_TEST_BYTES = 8_192;

export async function POST(request: NextRequest) {
  const demoAccess = requireDemoEndpointAccess(request);

  if (!demoAccess.allowed) {
    return demoAccess.response;
  }

  const rateLimit = enforceRateLimit({
    request,
    bucket: "official-whatsapp-send-test",
    limit: 5,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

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

  const body = await readLimitedJsonBody(request, MAX_SEND_TEST_BYTES);

  if (!body.ok) {
    return body.response;
  }

  const parsed = parseSendTestRequest(body.value);

  if (!parsed.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error,
      },
      { status: 400 },
    );
  }

  const recipient = parsed.value.to.replace(/\D/g, "");

  if (config.pilotAllowedContacts.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        error: "pilot_allow_list_missing",
        message:
          "Configure WHATSAPP_PILOT_ALLOWED_CONTACTS antes de enviar teste real.",
      },
      { status: 423 },
    );
  }

  if (!config.pilotAllowedContacts.includes(recipient)) {
    return NextResponse.json(
      {
        ok: false,
        error: "pilot_contact_not_allowed",
        message:
          "Envio real permitido apenas para contato de piloto autorizado.",
      },
      { status: 403 },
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
