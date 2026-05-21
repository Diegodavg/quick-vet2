import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, test } from "node:test";

import {
  buildOfficialWhatsAppTextPayload,
  normalizeOfficialWhatsAppChallenge,
  prepareOfficialWhatsAppTextRequest,
  resolveOfficialWhatsAppRuntimeConfig,
  verifyOfficialWhatsAppSignature,
} from "../../src/modules/whatsapp/index.js";

const SYNTHETIC_TOKEN = "synthetic-meta-access-token";
const SYNTHETIC_PHONE_ID = "synthetic-phone-number-id";
const SYNTHETIC_APP_SECRET = "synthetic-app-secret";
const SYNTHETIC_VERIFY_TOKEN = "synthetic-verify-token";
const SYNTHETIC_BODY = "Resposta segura de triagem sem prescricao autonoma.";
const SYNTHETIC_RECIPIENT = "+55 (11) 99999-0000";

describe("Official WhatsApp Cloud API runtime contract", () => {
  test("resolves safe status without exposing provider secrets", () => {
    const config = resolveOfficialWhatsAppRuntimeConfig({
      WHATSAPP_GRAPH_API_VERSION: "23.0",
      WHATSAPP_ACCESS_TOKEN: SYNTHETIC_TOKEN,
      WHATSAPP_PHONE_NUMBER_ID: SYNTHETIC_PHONE_ID,
      WHATSAPP_VERIFY_TOKEN: SYNTHETIC_VERIFY_TOKEN,
      WHATSAPP_SEND_ENABLED: "false",
    });

    assert.equal(config.graphApiVersion, "v23.0");
    assert.equal(config.safeStatus.accessTokenConfigured, true);
    assert.equal(config.safeStatus.phoneNumberIdConfigured, true);
    assert.equal(config.safeStatus.verifyTokenConfigured, true);
    assert.equal(config.safeStatus.sendEnabled, false);
    assert.equal(config.safeStatus.inboundReady, true);
    assert.equal(config.safeStatus.outboundReady, true);
    assert.equal(config.safeStatus.productionReady, false);
    assert.equal(
      JSON.stringify(config.safeStatus).includes(SYNTHETIC_TOKEN),
      false,
    );
    assert.equal(
      JSON.stringify(config.safeStatus).includes(SYNTHETIC_PHONE_ID),
      false,
    );
  });

  test("builds official text payload with normalized recipient and length guard", () => {
    const payload = buildOfficialWhatsAppTextPayload({
      to: SYNTHETIC_RECIPIENT,
      body: SYNTHETIC_BODY,
    });

    assert.deepEqual(payload, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "5511999990000",
      type: "text",
      text: {
        preview_url: false,
        body: SYNTHETIC_BODY,
      },
    });
  });

  test("prepares Graph API request while safe log excludes token, recipient, and body", () => {
    const config = resolveOfficialWhatsAppRuntimeConfig({
      WHATSAPP_GRAPH_API_VERSION: "v23.0",
      WHATSAPP_ACCESS_TOKEN: SYNTHETIC_TOKEN,
      WHATSAPP_PHONE_NUMBER_ID: SYNTHETIC_PHONE_ID,
    });
    const request = prepareOfficialWhatsAppTextRequest(config, {
      to: SYNTHETIC_RECIPIENT,
      body: SYNTHETIC_BODY,
    });

    assert.equal(
      request.url,
      `https://graph.facebook.com/v23.0/${SYNTHETIC_PHONE_ID}/messages`,
    );
    assert.equal(request.headers.Authorization, `Bearer ${SYNTHETIC_TOKEN}`);
    assert.equal(request.safeLog.textCharacterCount, SYNTHETIC_BODY.length);
    assert.equal(JSON.stringify(request.safeLog).includes(SYNTHETIC_TOKEN), false);
    assert.equal(JSON.stringify(request.safeLog).includes("5511999990000"), false);
    assert.equal(JSON.stringify(request.safeLog).includes(SYNTHETIC_BODY), false);
  });

  test("validates official webhook challenge against configured verify token", () => {
    const challenge = normalizeOfficialWhatsAppChallenge({
      mode: "subscribe",
      verifyToken: SYNTHETIC_VERIFY_TOKEN,
      challenge: "synthetic-challenge",
      expectedVerifyToken: SYNTHETIC_VERIFY_TOKEN,
    });

    assert.deepEqual(challenge, {
      ok: true,
      challenge: "synthetic-challenge",
    });
  });

  test("rejects official webhook challenge when verify token does not match", () => {
    const challenge = normalizeOfficialWhatsAppChallenge({
      mode: "subscribe",
      verifyToken: "wrong-token",
      challenge: "synthetic-challenge",
      expectedVerifyToken: SYNTHETIC_VERIFY_TOKEN,
    });

    assert.deepEqual(challenge, {
      ok: false,
      error: "invalid_whatsapp_verify_token",
      status: 403,
    });
  });

  test("validates x-hub-signature-256 without exposing app secret", () => {
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    const signature = `sha256=${createHmac("sha256", SYNTHETIC_APP_SECRET)
      .update(body, "utf8")
      .digest("hex")}`;
    const decision = verifyOfficialWhatsAppSignature({
      body,
      signatureHeader: signature,
      appSecret: SYNTHETIC_APP_SECRET,
    });

    assert.deepEqual(decision, {
      ok: true,
      signaturePresent: true,
      appSecretConfigured: true,
    });
    assert.equal(JSON.stringify(decision).includes(SYNTHETIC_APP_SECRET), false);
  });
});
