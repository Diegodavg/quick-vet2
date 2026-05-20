import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildWhatsAppIdempotencyKey,
  getWhatsAppProviderProfile,
  normalizeWhatsAppInboundEvent,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppNormalizationResult,
  WhatsAppNormalizationSuccess,
  WhatsAppProviderWebhookEnvelope,
} from "../../src/modules/whatsapp/index.js";
import type { ISODateTimeString, OrganizationId } from "../../src/modules/core/types.js";

const RECEIVED_AT = "2026-05-19T12:30:00.000Z" as ISODateTimeString;
const ORG_ID = "org_whatsapp_evolution_fixture" as OrganizationId;
const OCCURRED_AT_SECONDS = "1779193800";
const SYNTHETIC_TEXT = "synthetic evolution cloud triage fixture";
const SYNTHETIC_MEDIA_CAPTION = "synthetic evolution document caption";
const SYNTHETIC_MEDIA_URL = "https://media.example.invalid/synthetic-document";

describe("WhatsApp Evolution Cloud provider-free contracts", () => {
  test("normalizes Evolution Cloud text payload with stable idempotency", () => {
    const envelope = evolutionEnvelope({
      payload: evolutionTextPayload(),
    });
    const first = assertNormalizationSuccess(normalizeWhatsAppInboundEvent(envelope));
    const second = assertNormalizationSuccess(normalizeWhatsAppInboundEvent(envelope));

    assert.equal(first.event.provider, "evolution_cloud_api");
    assert.equal(first.event.eventType, "text");
    assert.equal(first.event.providerEventId, "MESSAGES_UPSERT:synthetic-instance:msg synthetic evolution text");
    assert.equal(first.event.providerMessageId, "msg synthetic evolution text");
    assert.equal(
      first.event.idempotencyKey,
      buildWhatsAppIdempotencyKey({
        provider: "evolution_cloud_api",
        providerEventId: "MESSAGES_UPSERT:synthetic-instance:msg synthetic evolution text",
        providerMessageId: "msg synthetic evolution text",
      }),
    );
    assert.equal(second.event.idempotencyKey, first.event.idempotencyKey);
    assert.equal(first.event.content?.text, SYNTHETIC_TEXT);
    assert.equal(first.event.content?.characterCount, SYNTHETIC_TEXT.length);
    assert.equal(first.event.auditSafeLog.content.hasText, true);
    assert.equal(first.event.auditSafeLog.content.textCharacterCount, SYNTHETIC_TEXT.length);
    assert.match(first.event.auditSafeLog.idempotencyKeyHash ?? "", /^qvhash_v1_idempotency_/);
    assert.match(first.event.auditSafeLog.providerEventIdHash ?? "", /^qvhash_v1_provider_event_/);
    assert.match(first.event.auditSafeLog.providerMessageIdHash ?? "", /^qvhash_v1_provider_message_/);
    assert.equal(
      JSON.stringify(first.event.auditSafeLog).includes("MESSAGES_UPSERT:synthetic-instance"),
      false,
    );
    assert.equal(JSON.stringify(first.event.auditSafeLog).includes("msg synthetic evolution text"), false);
    assert.equal(JSON.stringify(first.event.auditSafeLog).includes(SYNTHETIC_TEXT), false);
    assert.ok(
      first.warnings.some((warning) =>
        warning.includes("Evolution Cloud API payload is treated as middleware"),
      ),
    );
  });

  test("normalizes Evolution Cloud document media through provider media reference and safe log metadata", () => {
    const normalized = assertNormalizationSuccess(
      normalizeWhatsAppInboundEvent(
        evolutionEnvelope({
          payload: evolutionDocumentPayload(),
        }),
      ),
    );

    assert.equal(normalized.event.eventType, "pdf");
    assert.equal(normalized.event.content?.text, SYNTHETIC_MEDIA_CAPTION);
    assert.equal(normalized.event.risk.containsMedia, true);
    assert.equal(normalized.event.risk.rawContentLoggingAllowed, false);
    assert.deepEqual(normalized.event.media, {
      eventType: "pdf",
      providerMediaId: "media synthetic evolution document",
      fileName: "synthetic-evolution-file.pdf",
      mimeType: "application/pdf",
      sizeBytes: 4096,
      sha256: "synthetic-evolution-sha256",
      durationMs: undefined,
      pageCount: 2,
    });
    assert.deepEqual(normalized.event.mediaContentRef, {
      kind: "provider_media_id",
      providerMediaId: "media synthetic evolution document",
    });
    assert.equal(normalized.event.auditSafeLog.content.hasMedia, true);
    assert.equal(normalized.event.auditSafeLog.content.mediaEventType, "pdf");
    assert.equal(normalized.event.auditSafeLog.content.mediaMimeType, "application/pdf");
    assert.equal(normalized.event.auditSafeLog.content.mediaSizeBytes, 4096);
    assert.equal(normalized.event.auditSafeLog.content.fileNamePresent, true);
    assert.equal(normalized.event.auditSafeLog.content.providerMediaIdPresent, true);
    assert.equal(normalized.event.auditSafeLog.content.sha256Present, true);
    assert.equal(JSON.stringify(normalized.event.auditSafeLog).includes(SYNTHETIC_MEDIA_CAPTION), false);
    assert.equal(JSON.stringify(normalized.event.auditSafeLog).includes(SYNTHETIC_MEDIA_URL), false);
    assert.equal(JSON.stringify(normalized.event.auditSafeLog).includes("synthetic-evolution-file.pdf"), false);
  });

  test("normalizes Evolution Cloud delivery status as a non-clinical event", () => {
    const normalized = assertNormalizationSuccess(
      normalizeWhatsAppInboundEvent(
        evolutionEnvelope({
          payload: evolutionStatusPayload(),
        }),
      ),
    );

    assert.equal(normalized.event.eventType, "status");
    assert.equal(normalized.event.providerEventId, "MESSAGES_UPDATE:synthetic-instance:msg synthetic evolution status");
    assert.equal(normalized.event.status?.status, "delivered");
    assert.equal(normalized.event.status?.targetMessageId, "msg synthetic evolution status");
    assert.equal(normalized.event.risk.containsSensitiveClinicalData, false);
    assert.equal(normalized.event.risk.requiresClinicalSafetyReview, false);
    assert.equal(normalized.event.risk.containsMedia, false);
    assert.equal(normalized.event.auditSafeLog.content.status, "delivered");
    assert.equal(normalized.event.auditSafeLog.content.hasText, false);
  });

  test("keeps Baileys lab payload explicitly outside production clinical traffic", () => {
    const profile = getWhatsAppProviderProfile("evolution_baileys_lab");
    const normalized = assertNormalizationSuccess(
      normalizeWhatsAppInboundEvent(
        evolutionEnvelope({
          provider: "evolution_baileys_lab",
          payload: evolutionTextPayload({
            messageId: "msg synthetic baileys lab text",
          }),
        }),
      ),
    );

    assert.equal(profile.trustLevel, "lab_only");
    assert.equal(profile.productionAllowed, false);
    assert.equal(profile.requiresWebhookSignature, false);
    assert.ok(
      profile.warnings.some((warning) =>
        warning.includes("must not be used for production clinical traffic"),
      ),
    );
    assert.equal(normalized.event.provider, "evolution_baileys_lab");
    assert.ok(
      normalized.warnings.some((warning) =>
        warning.includes("prototype-only and outside production clinical traffic"),
      ),
    );
    assert.ok(
      normalized.event.auditSafeLog.warnings.some((warning) =>
        warning.includes("prototype-only and outside production clinical traffic"),
      ),
    );
  });
});

function evolutionEnvelope(
  overrides: Partial<WhatsAppProviderWebhookEnvelope> = {},
): WhatsAppProviderWebhookEnvelope {
  return {
    provider: "evolution_cloud_api",
    receivedAt: RECEIVED_AT,
    organizationId: ORG_ID,
    payload: {},
    headers: {
      "x-evolution-signature": "synthetic-signature-placeholder",
    },
    ...overrides,
  };
}

function evolutionTextPayload(overrides: { readonly messageId?: string } = {}): unknown {
  const messageId = overrides.messageId ?? "msg synthetic evolution text";

  return {
    event: "MESSAGES_UPSERT",
    instance: "synthetic-instance",
    data: {
      key: {
        id: messageId,
        remoteJid: "contact synthetic evolution@s.whatsapp.net",
      },
      messageType: "conversation",
      messageTimestamp: OCCURRED_AT_SECONDS,
      pushName: "Synthetic Evolution Contact",
      message: {
        conversation: SYNTHETIC_TEXT,
      },
    },
  };
}

function evolutionDocumentPayload(): unknown {
  return {
    event: "MESSAGES_UPSERT",
    instance: "synthetic-instance",
    data: {
      key: {
        id: "msg synthetic evolution document",
        remoteJid: "contact synthetic document@s.whatsapp.net",
      },
      messageType: "documentMessage",
      messageTimestamp: OCCURRED_AT_SECONDS,
      mediaId: "media synthetic evolution document",
      mimetype: "application/pdf",
      fileName: "synthetic-evolution-file.pdf",
      fileLength: 4096,
      fileSha256: "synthetic-evolution-sha256",
      pageCount: 2,
      url: SYNTHETIC_MEDIA_URL,
      message: {
        documentMessage: {
          caption: SYNTHETIC_MEDIA_CAPTION,
        },
      },
    },
  };
}

function evolutionStatusPayload(): unknown {
  return {
    event: "MESSAGES_UPDATE",
    instance: "synthetic-instance",
    data: {
      key: {
        id: "msg synthetic evolution status",
        remoteJid: "contact synthetic status@s.whatsapp.net",
      },
      messageType: "message-status",
      timestamp: OCCURRED_AT_SECONDS,
      status: "delivered",
    },
  };
}

function assertNormalizationSuccess(
  result: WhatsAppNormalizationResult,
): WhatsAppNormalizationSuccess {
  assert.equal(result.ok, true);

  return result;
}
