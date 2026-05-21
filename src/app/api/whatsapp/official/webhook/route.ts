import { NextResponse, type NextRequest } from "next/server";

import {
  resolveOfficialRuntimeConfig,
  summarizeWebhookPayload,
  verifyChallenge,
  verifySignature,
} from "../_runtime";
import {
  enforceRateLimit,
  readLimitedTextBody,
} from "../../../_security";

export const runtime = "nodejs";
const MAX_WEBHOOK_BYTES = 256 * 1024;

export async function GET(request: NextRequest) {
  const rateLimit = enforceRateLimit({
    request,
    bucket: "official-whatsapp-webhook-challenge",
    limit: 30,
    windowMs: 5 * 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  const config = resolveOfficialRuntimeConfig();
  const challenge = verifyChallenge({
    mode: request.nextUrl.searchParams.get("hub.mode"),
    verifyToken: request.nextUrl.searchParams.get("hub.verify_token"),
    challenge: request.nextUrl.searchParams.get("hub.challenge"),
    expectedVerifyToken: config.verifyToken,
  });

  if (!challenge.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: challenge.error,
        message:
          "A verificacao do webhook oficial do WhatsApp ainda nao passou no gate local.",
      },
      { status: challenge.status },
    );
  }

  return new Response(challenge.challenge, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

export async function POST(request: NextRequest) {
  const rateLimit = enforceRateLimit({
    request,
    bucket: "official-whatsapp-webhook-ingest",
    limit: 120,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  const config = resolveOfficialRuntimeConfig();
  const body = await readLimitedTextBody(request, MAX_WEBHOOK_BYTES);

  if (!body.ok) {
    return body.response;
  }

  const rawBody = body.body;
  const signature = verifySignature({
    body: rawBody,
    signatureHeader: request.headers.get("x-hub-signature-256"),
    appSecret: config.appSecret,
  });

  if (!signature.ok && shouldRejectSignatureFailure(signature.reason)) {
    return NextResponse.json(
      {
        accepted: false,
        error: signature.reason,
        message: "Webhook oficial rejeitado antes de processar o payload.",
      },
      { status: signature.reason === "missing_app_secret" ? 503 : 401 },
    );
  }

  const payload = parseJsonBody(rawBody);

  if (!payload.ok) {
    return NextResponse.json(
      {
        accepted: false,
        error: "invalid_json_body",
      },
      { status: 400 },
    );
  }

  const normalized = summarizeWebhookPayload(payload.value);

  if (normalized.normalized === false) {
    return NextResponse.json(
      {
        accepted: true,
        normalized: false,
        provider: "official_cloud_api",
        error: normalized.error,
        recoverable: normalized.recoverable,
        requiredActions: normalized.requiredActions,
        safeLog: normalized.safeLog,
      },
      { status: 202 },
    );
  }

  return NextResponse.json({
    accepted: true,
    normalized: true,
    provider: "official_cloud_api",
    eventType: normalized.eventType,
    content: normalized.content,
    gateStates: normalized.gateStates,
    warnings: [
      ...normalized.warnings,
      ...buildSignatureWarnings(signature),
    ],
    safeLog: {
      provider: "official_cloud_api",
      content: normalized.content,
      gateStates: normalized.gateStates,
    },
  });
}

function shouldRejectSignatureFailure(
  reason: "missing_app_secret" | "missing_signature" | "invalid_signature",
): boolean {
  if (reason === "missing_app_secret" && process.env.NODE_ENV !== "production") {
    return false;
  }

  return true;
}

function buildSignatureWarnings(
  signature: ReturnType<typeof verifySignature>,
): readonly string[] {
  if (signature.ok) {
    return [];
  }

  return [
    "Assinatura do webhook nao foi validada porque WHATSAPP_APP_SECRET nao esta configurado neste ambiente local.",
  ];
}

function parseJsonBody(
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
