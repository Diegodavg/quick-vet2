import { NextResponse, type NextRequest } from "next/server";

import {
  resolveOfficialRuntimeConfig,
  sendOfficialTextMessage,
  summarizeWebhookPayload,
  verifyChallenge,
  verifySignature,
} from "../_runtime";
import {
  buildOfficialWhatsAppFirstAttendanceReply,
  parsePaidContacts,
  resolveAndConsumeWhatsAppMvpAccess,
} from "../../../../../modules/whatsapp";
import type { ISODateTimeString } from "../../../../../modules/core/types";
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

  const inbound = extractReplyableInboundMessage(payload.value);
  const autoReply = await processMvpAutoReply({
    config,
    inbound,
    normalizedEventType: normalized.eventType,
  });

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
      ...autoReply.warnings,
    ],
    autoReply,
    safeLog: {
      provider: "official_cloud_api",
      content: normalized.content,
      gateStates: normalized.gateStates,
      autoReplyStatus: autoReply.status,
    },
  });
}

async function processMvpAutoReply(input: {
  readonly config: ReturnType<typeof resolveOfficialRuntimeConfig>;
  readonly inbound?: ReplyableInboundMessage;
  readonly normalizedEventType: string;
}): Promise<MvpAutoReplyResult> {
  if (!input.inbound) {
    return {
      status: "not_replyable",
      sent: false,
      warnings: ["Evento aceito, mas nao era mensagem respondível."],
    };
  }

  if (!input.config.sendEnabled || !input.config.safeStatus.outboundReady) {
    return {
      status: "send_disabled_or_not_configured",
      sent: false,
      warnings: [
        "Auto-resposta nao enviada porque WHATSAPP_SEND_ENABLED ou credenciais oficiais nao estao prontas.",
      ],
    };
  }

  const pilotAllowed = input.config.pilotAllowedContacts.includes(input.inbound.from);

  if (!pilotAllowed) {
    return {
      status: "contact_not_authorized",
      sent: false,
      warnings: ["Contato nao esta autorizado para o piloto do WhatsApp."],
    };
  }

  const now = new Date().toISOString() as ISODateTimeString;
  const firstAttendanceReply = buildOfficialWhatsAppFirstAttendanceReply({
    messageType: input.normalizedEventType,
    text: input.inbound.text,
    actorProfile: "attendant",
    receivedAt: now,
  });

  if (firstAttendanceReply.safeSummary.requiresImmediateReferral) {
    const emergencyResult = await sendOfficialTextMessage({
      config: input.config,
      to: input.inbound.from,
      body: firstAttendanceReply.body,
    });

    return {
      status: emergencyResult.ok ? "emergency_reply_sent" : "send_failed",
      sent: emergencyResult.ok,
      accessSource: "emergency_referral",
      providerStatus: emergencyResult.status,
      providerError: emergencyResult.ok ? undefined : emergencyResult.error,
      warnings: emergencyResult.ok
        ? ["Resposta de urgencia enviada sem consumir trial."]
        : ["Falha ao enviar resposta de urgencia pelo WhatsApp oficial."],
    };
  }

  const access = await resolveAndConsumeWhatsAppMvpAccess({
    contactPhone: input.inbound.from,
    now,
    paidContacts: parsePaidContacts(process.env.WHATSAPP_PAID_CONTACTS),
  });

  if (!access.allowed) {
    const blockResult = await sendOfficialTextMessage({
      config: input.config,
      to: input.inbound.from,
      body: buildTrialExpiredReply(access.trial.status),
    });

    return {
      status: blockResult.ok ? "trial_block_notice_sent" : "send_failed",
      sent: blockResult.ok,
      accessSource: "free_trial_expired",
      trialStatus: access.trial.status,
      countedMessages: access.trial.countedMessages,
      countedMessagesRemaining: access.trial.countedMessagesRemaining,
      providerStatus: blockResult.status,
      providerError: blockResult.ok ? undefined : blockResult.error,
      warnings: blockResult.ok
        ? ["Trial gratuito encerrado; aviso de bloqueio enviado sem rodar IA clinica."]
        : ["Falha ao enviar aviso de bloqueio do trial."],
    };
  }

  const replyBody = appendAccessFooter(firstAttendanceReply.body, access);
  const result = await sendOfficialTextMessage({
    config: input.config,
    to: input.inbound.from,
    body: replyBody,
  });

  return {
    status: result.ok ? "reply_sent" : "send_failed",
    sent: result.ok,
    accessSource: access.source,
    trialStatus: access.trial?.status,
    countedMessages: access.trial?.countedMessages,
    countedMessagesRemaining: access.trial?.countedMessagesRemaining,
    providerStatus: result.status,
    providerError: result.ok ? undefined : result.error,
    warnings: result.ok
      ? ["Auto-resposta enviada pelo WhatsApp oficial com gate de pagamento/trial."]
      : ["Falha ao enviar auto-resposta pelo WhatsApp oficial."],
  };
}

function appendAccessFooter(
  body: string,
  access: Awaited<ReturnType<typeof resolveAndConsumeWhatsAppMvpAccess>>,
): string {
  if (access.source === "paid_contact") {
    return `${body}\nAcesso: plano ativo.`;
  }

  return [
    body,
    `Acesso: trial gratis ativo - ${access.trial.countedMessages}/30 mensagens usadas; expira em ${formatDatePtBr(access.trial.expiresAt)}.`,
  ].join("\n");
}

function buildTrialExpiredReply(status: "expired_by_days" | "expired_by_messages" | "active"): string {
  const reason =
    status === "expired_by_days"
      ? "os 7 dias gratuitos terminaram"
      : "as 30 mensagens gratuitas foram consumidas";

  return [
    "QuickVet Pro - trial gratuito encerrado",
    `O acesso da IA esta pausado porque ${reason}.`,
    "Para continuar usando o assistente pelo WhatsApp, ative uma assinatura no painel do QuickVet Pro.",
    "Historico e tela de assinatura permanecem disponiveis.",
    "Se houver falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa, obstrucao urinaria, parto complicado ou prostracao grave, encaminhe imediatamente para atendimento veterinario presencial.",
  ].join("\n");
}

function formatDatePtBr(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

type ReplyableInboundMessage = {
  readonly from: string;
  readonly text?: string;
};

type MvpAutoReplyResult = {
  readonly status:
    | "not_replyable"
    | "send_disabled_or_not_configured"
    | "contact_not_authorized"
    | "reply_sent"
    | "emergency_reply_sent"
    | "trial_block_notice_sent"
    | "send_failed";
  readonly sent: boolean;
  readonly accessSource?: "free_trial" | "free_trial_expired" | "paid_contact" | "emergency_referral";
  readonly trialStatus?: string;
  readonly countedMessages?: number;
  readonly countedMessagesRemaining?: number;
  readonly providerStatus?: number;
  readonly providerError?: string;
  readonly warnings: readonly string[];
};

function extractReplyableInboundMessage(payload: unknown): ReplyableInboundMessage | undefined {
  const change = readFirstChange(payload);
  const value = isRecord(change?.value) ? change.value : undefined;
  const message = Array.isArray(value?.messages) ? value.messages[0] : undefined;

  if (!isRecord(message) || typeof message.from !== "string") {
    return undefined;
  }

  const from = message.from.replace(/\D/g, "");

  if (!from) {
    return undefined;
  }

  return {
    from,
    text: readInboundText(message),
  };
}

function readInboundText(message: Record<string, unknown>): string | undefined {
  const text = isRecord(message.text) ? message.text.body : undefined;

  return typeof text === "string" && text.trim() ? text.trim() : undefined;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
