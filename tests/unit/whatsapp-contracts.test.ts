import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildWhatsAppIdempotencyKey,
  createWhatsAppIngestionSafeMetadata,
  decideOfficialWhatsAppPilotContactAccess,
  decideWhatsAppWebhookAcceptance,
  getWhatsAppProviderProfile,
  normalizeWhatsAppInboundEvent,
  resolveOfficialWhatsAppRuntimeConfig,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppNormalizationFailure,
  WhatsAppNormalizationResult,
  WhatsAppNormalizationSuccess,
  WhatsAppProviderWebhookEnvelope,
} from "../../src/modules/whatsapp/index.js";
import type { ISODateTimeString, OrganizationId } from "../../src/modules/core/types.js";

const RECEIVED_AT = "2026-05-19T12:00:00.000Z" as ISODateTimeString;
const ORG_ID = "org_whatsapp_fixture" as OrganizationId;
const OCCURRED_AT_SECONDS = "1779192000";
const SYNTHETIC_TEXT = "synthetic triage message fixture";
const SYNTHETIC_VERIFY_TOKEN = "synthetic-verify-token-value";

describe("WhatsApp provider-free contracts", () => {
  test("normalizes official text payload with idempotency and audit-safe text counts", () => {
    const result = normalizeWhatsAppInboundEvent(
      officialEnvelope({
        payload: officialTextPayload(),
      }),
    );
    const normalized = assertNormalizationSuccess(result);

    assert.equal(normalized.event.eventType, "text");
    assert.equal(normalized.event.providerEventId, "change synthetic text");
    assert.equal(normalized.event.providerMessageId, "msg synthetic text");
    assert.equal(
      normalized.event.idempotencyKey,
      buildWhatsAppIdempotencyKey({
        provider: "official_cloud_api",
        providerEventId: "change synthetic text",
        providerMessageId: "msg synthetic text",
      }),
    );
    assert.equal(normalized.event.content?.text, SYNTHETIC_TEXT);
    assert.equal(normalized.event.auditSafeLog.content.hasText, true);
    assert.match(normalized.event.auditSafeLog.idempotencyKeyHash ?? "", /^qvhash_v1_idempotency_/);
    assert.match(normalized.event.auditSafeLog.providerEventIdHash ?? "", /^qvhash_v1_provider_event_/);
    assert.match(normalized.event.auditSafeLog.providerMessageIdHash ?? "", /^qvhash_v1_provider_message_/);
    assert.equal(JSON.stringify(normalized.event.auditSafeLog).includes("change synthetic text"), false);
    assert.equal(JSON.stringify(normalized.event.auditSafeLog).includes("msg synthetic text"), false);
    assert.equal(
      normalized.event.auditSafeLog.content.textCharacterCount,
      SYNTHETIC_TEXT.length,
    );
    assert.equal(
      JSON.stringify(normalized.event.auditSafeLog).includes(SYNTHETIC_TEXT),
      false,
    );
    assert.equal(normalized.event.auditSafeLog.metadataRedacted.provider, "official_cloud_api");
    assert.equal(normalized.event.auditSafeLog.metadataRedacted.hasText, true);
    assert.equal(
      normalized.event.auditSafeLog.metadataRedacted.textCharacterCount,
      SYNTHETIC_TEXT.length,
    );
    assert.equal(
      normalized.event.auditSafeLog.metadataRedacted.providerEventIdPresent,
      true,
    );
  });

  test("normalizes official PDF payload with media metadata and provider content reference", () => {
    const result = normalizeWhatsAppInboundEvent(
      officialEnvelope({
        payload: officialPdfPayload(),
      }),
    );
    const normalized = assertNormalizationSuccess(result);

    assert.equal(normalized.event.eventType, "pdf");
    assert.equal(normalized.event.risk.containsMedia, true);
    assert.deepEqual(normalized.event.media, {
      eventType: "pdf",
      providerMediaId: "media synthetic pdf",
      fileName: "synthetic-file.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      sha256: "synthetic-sha256-pdf",
      durationMs: undefined,
      pageCount: 3,
    });
    assert.deepEqual(normalized.event.mediaContentRef, {
      kind: "provider_media_id",
      providerMediaId: "media synthetic pdf",
    });
    assert.equal(normalized.event.auditSafeLog.content.hasMedia, true);
    assert.equal(normalized.event.auditSafeLog.content.mediaEventType, "pdf");
    assert.equal(normalized.event.auditSafeLog.content.providerMediaIdPresent, true);
  });

  test("normalizes official status payload without clinical-sensitive risk flags", () => {
    const result = normalizeWhatsAppInboundEvent(
      officialEnvelope({
        payload: officialStatusPayload(),
      }),
    );
    const normalized = assertNormalizationSuccess(result);

    assert.equal(normalized.event.eventType, "status");
    assert.equal(normalized.event.risk.containsSensitiveClinicalData, false);
    assert.equal(normalized.event.risk.requiresClinicalSafetyReview, false);
    assert.equal(normalized.event.risk.containsMedia, false);
    assert.equal(normalized.event.status?.status, "delivered");
    assert.equal(normalized.event.auditSafeLog.content.status, "delivered");
  });

  test("fails normalization with missing_required_id when official message identifiers are absent", () => {
    const result = normalizeWhatsAppInboundEvent(
      officialEnvelope({
        payload: {
          entry: [
            {
              id: "entry synthetic missing ids",
              changes: [
                {
                  field: "messages",
                  value: {
                    messages: [
                      {
                        type: "text",
                        timestamp: OCCURRED_AT_SECONDS,
                        text: {
                          body: SYNTHETIC_TEXT,
                        },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        },
      }),
    );
    const failure = assertNormalizationFailure(result);

    assert.equal(failure.error.code, "missing_required_id");
    assert.equal(failure.error.safeDetails?.hasProviderEventId, true);
    assert.equal(failure.error.safeDetails?.hasProviderMessageId, false);
    assert.equal(failure.safeLog.providerMessageIdHash, undefined);
    assert.equal(failure.safeLog.content.textCharacterCount, SYNTHETIC_TEXT.length);
    assert.equal(JSON.stringify(failure.safeLog).includes(SYNTHETIC_TEXT), false);
  });

  test("rejects missing official signature header while safe log lists only header names", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "official_cloud_api",
      method: "POST",
      mode: "header_presence_check",
      environment: "test",
      hasBody: true,
      bodySizeBytes: 512,
      headers: {
        "Content-Type": "application/json",
        "X-Fixture-Trace": "synthetic header value that must not be logged",
      },
    });

    assert.equal(decision.accepted, false);
    assert.equal(decision.error?.code, "webhook_rejected");
    assert.equal(decision.reason, "Required webhook signature header is absent.");
    assert.deepEqual(decision.safeLog.headerNamesPresent, [
      "content-type",
      "x-fixture-trace",
    ]);
    assert.equal(
      JSON.stringify(decision.safeLog).includes("synthetic header value"),
      false,
    );
    assert.equal(decision.safeLog.queryKeysPresent.length, 0);
  });

  test("accepts GET challenge shape without validating or logging verify-token value", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "official_cloud_api",
      method: "GET",
      mode: "header_presence_check",
      environment: "test",
      headers: {
        "User-Agent": "synthetic client",
      },
      query: {
        "hub.mode": "subscribe",
        "hub.challenge": "synthetic-challenge",
        "hub.verify_token": SYNTHETIC_VERIFY_TOKEN,
      },
    });

    assert.equal(decision.accepted, true);
    assert.equal(decision.challenge, "synthetic-challenge");
    assert.match(decision.reason, /shape only/);
    assert.deepEqual(decision.safeLog.headerNamesPresent, ["user-agent"]);
    assert.deepEqual(decision.safeLog.queryKeysPresent, [
      "hub.challenge",
      "hub.mode",
      "hub.verify_token",
    ]);
    assert.equal(
      JSON.stringify(decision.safeLog).includes(SYNTHETIC_VERIFY_TOKEN),
      false,
    );
    assert.ok(
      decision.warnings.some((warning) =>
        warning.includes("intentionally not validated"),
      ),
    );
  });

  test("creates central safe metadata for WhatsApp ingestion without payload values", () => {
    const metadata = createWhatsAppIngestionSafeMetadata({
      provider: "official_cloud_api",
      eventType: "text",
      hasText: true,
      textCharacterCount: SYNTHETIC_TEXT.length,
      warningCount: 1,
      status: "Bearer synthetic-token",
      phoneNumber: "+5500000000000",
      messageBody: SYNTHETIC_TEXT,
      rawPayload: JSON.stringify(officialTextPayload()),
      callbackUrl: "https://whatsapp.example.test/callback",
    });

    assert.deepEqual(metadata, {
      provider: "official_cloud_api",
      eventType: "text",
      hasText: true,
      textCharacterCount: SYNTHETIC_TEXT.length,
      warningCount: 1,
      status: "[redacted:unsafe_string]",
    });
    assert.equal(JSON.stringify(metadata).includes(SYNTHETIC_TEXT), false);
    assert.equal(JSON.stringify(metadata).includes("+5500000000000"), false);
  });

  test("marks official provider production-ready and Baileys lab outside production", () => {
    const official = getWhatsAppProviderProfile("official_cloud_api");
    const baileys = getWhatsAppProviderProfile("evolution_baileys_lab");

    assert.equal(official.trustLevel, "production_official");
    assert.equal(official.productionAllowed, true);
    assert.equal(official.requiresWebhookSignature, true);
    assert.equal(official.supportsOfficialTemplates, true);
    assert.equal(baileys.trustLevel, "lab_only");
    assert.equal(baileys.productionAllowed, false);
    assert.equal(baileys.requiresWebhookSignature, false);
    assert.ok(
      baileys.warnings.some((warning) =>
        warning.includes("must not be used for production clinical traffic"),
      ),
    );
  });

  test("gates official WhatsApp pilot auto-replies by an allow-list without logging phones", () => {
    const allowed = decideOfficialWhatsAppPilotContactAccess({
      contactPhone: "+55 (11) 90000-0001",
      allowedContacts: "5511900000001, 5511900000002",
    });

    assert.equal(allowed.allowed, true);
    assert.equal(allowed.reason, "pilot_contact_allowed");
    assert.deepEqual(allowed.requiredActions, []);
    assert.deepEqual(allowed.safeLog, {
      mode: "allow_list",
      contactPresent: true,
      allowedContactCount: 2,
      rawContactLogged: false,
    });
    assert.equal(JSON.stringify(allowed).includes("5511900000001"), false);

    const blocked = decideOfficialWhatsAppPilotContactAccess({
      contactPhone: "+55 (11) 90000-9999",
      allowedContacts: "5511900000001",
    });

    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, "pilot_contact_not_allowed");
    assert.equal(blocked.safeLog.contactPresent, true);
    assert.equal(blocked.safeLog.allowedContactCount, 1);
    assert.equal(JSON.stringify(blocked).includes("5511900009999"), false);

    const missingList = decideOfficialWhatsAppPilotContactAccess({
      contactPhone: "+55 (11) 90000-0001",
      allowedContacts: "",
    });

    assert.equal(missingList.allowed, false);
    assert.equal(missingList.reason, "pilot_allow_list_missing");
    assert.equal(missingList.safeLog.allowedContactCount, 0);
  });

  test("official runtime status exposes only pilot allow-list readiness counts", () => {
    const runtime = resolveOfficialWhatsAppRuntimeConfig({
      WHATSAPP_ACCESS_TOKEN: "synthetic-token",
      WHATSAPP_APP_SECRET: "synthetic-secret",
      WHATSAPP_BUSINESS_ACCOUNT_ID: "synthetic-business-account",
      WHATSAPP_GRAPH_API_VERSION: "v23.0",
      WHATSAPP_PHONE_NUMBER_ID: "synthetic-phone-id",
      WHATSAPP_PILOT_ALLOWED_CONTACTS: "5511900000001 5511900000002",
      WHATSAPP_PUBLIC_WEBHOOK_URL: "https://callback.example.test/webhook",
      WHATSAPP_SEND_ENABLED: "true",
      WHATSAPP_VERIFY_TOKEN: "synthetic-verify-token",
    });

    assert.equal(runtime.safeStatus.pilotAllowedContactListConfigured, true);
    assert.equal(runtime.safeStatus.pilotAllowedContactCount, 2);
    assert.equal(runtime.safeStatus.metadataRedacted.pilotAllowedContactListConfigured, true);
    assert.equal(runtime.safeStatus.metadataRedacted.pilotAllowedContactCount, 2);
    assert.equal(JSON.stringify(runtime.safeStatus).includes("5511900000001"), false);
    assert.equal(JSON.stringify(runtime.safeStatus).includes("synthetic-token"), false);
  });
});

function officialEnvelope(
  overrides: Partial<WhatsAppProviderWebhookEnvelope> = {},
): WhatsAppProviderWebhookEnvelope {
  return {
    provider: "official_cloud_api",
    receivedAt: RECEIVED_AT,
    organizationId: ORG_ID,
    payload: {},
    headers: {
      "x-hub-signature-256": "synthetic-signature-placeholder",
    },
    ...overrides,
  };
}

function officialTextPayload(): unknown {
  return {
    entry: [
      {
        id: "entry synthetic text",
        changes: [
          {
            id: "change synthetic text",
            field: "messages",
            value: {
              contacts: [
                {
                  wa_id: "contact synthetic text",
                  profile: {
                    name: "Synthetic Contact",
                  },
                },
              ],
              messages: [
                {
                  id: "msg synthetic text",
                  from: "contact synthetic text",
                  timestamp: OCCURRED_AT_SECONDS,
                  type: "text",
                  text: {
                    body: SYNTHETIC_TEXT,
                  },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

function officialPdfPayload(): unknown {
  return {
    entry: [
      {
        id: "entry synthetic pdf",
        changes: [
          {
            id: "change synthetic pdf",
            field: "messages",
            value: {
              messages: [
                {
                  id: "msg synthetic pdf",
                  from: "contact synthetic pdf",
                  timestamp: OCCURRED_AT_SECONDS,
                  type: "document",
                  document: {
                    id: "media synthetic pdf",
                    mime_type: "application/pdf",
                    filename: "synthetic-file.pdf",
                    sha256: "synthetic-sha256-pdf",
                    size: 2048,
                    pages: 3,
                  },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

function officialStatusPayload(): unknown {
  return {
    entry: [
      {
        id: "entry synthetic status",
        changes: [
          {
            field: "messages",
            value: {
              statuses: [
                {
                  id: "msg synthetic status",
                  status: "delivered",
                  timestamp: OCCURRED_AT_SECONDS,
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

function assertNormalizationSuccess(
  result: WhatsAppNormalizationResult,
): WhatsAppNormalizationSuccess {
  assert.equal(result.ok, true);

  return result;
}

function assertNormalizationFailure(
  result: WhatsAppNormalizationResult,
): WhatsAppNormalizationFailure {
  assert.equal(result.ok, false);

  return result;
}
