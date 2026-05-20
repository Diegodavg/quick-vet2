import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createWhatsAppWebhookSafeMetadata,
  decideWhatsAppWebhookAcceptance,
  getWhatsAppProviderProfile,
} from "../../src/modules/whatsapp/index.js";

const EVOLUTION_SECRET_HEADER_VALUE = "synthetic-evolution-secret-value";
const TRACE_HEADER_VALUE = "synthetic-trace-value";
const VERIFY_TOKEN_VALUE = "synthetic-verify-token-value";

describe("WhatsApp webhook security provider profiles", () => {
  test("requires the Evolution Cloud contract header and does not log header values", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "evolution_cloud_api",
      method: "POST",
      mode: "header_presence_check",
      environment: "test",
      hasBody: true,
      bodySizeBytes: 256,
      headers: {
        "Content-Type": "application/json",
        "X-Fixture-Trace": TRACE_HEADER_VALUE,
      },
    });

    assert.equal(decision.accepted, false);
    assert.equal(decision.error?.code, "webhook_rejected");
    assert.equal(decision.reason, "Required webhook signature header is absent.");
    assert.deepEqual(decision.safeLog.headerNamesPresent, [
      "content-type",
      "x-fixture-trace",
    ]);
    assert.equal(decision.safeLog.bodySizeBytes, 256);
    assert.deepEqual(decision.safeLog.metadataRedacted, {
      provider: "evolution_cloud_api",
      method: "POST",
      accepted: false,
      headerNameCount: 2,
      queryKeyCount: 0,
      bodySizeBytes: 256,
    });
    assertSafeJsonExcludes(decision.safeLog, TRACE_HEADER_VALUE);
  });

  test("allows controlled Evolution Cloud provider tests outside production when the contract header is present", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "evolution_cloud_api",
      method: "POST",
      mode: "header_presence_check",
      environment: "staging",
      hasBody: true,
      bodySizeBytes: 1024,
      headers: {
        "X-Evolution-Signature": EVOLUTION_SECRET_HEADER_VALUE,
        "X-Fixture-Trace": TRACE_HEADER_VALUE,
      },
    });

    assert.equal(decision.accepted, true);
    assert.equal(decision.provider, "evolution_cloud_api");
    assert.equal(decision.mode, "header_presence_check");
    assert.deepEqual(decision.safeLog.headerNamesPresent, [
      "x-evolution-signature",
      "x-fixture-trace",
    ]);
    assert.ok(
      decision.requiredActions.some((action) =>
        action.includes("real signature or verify-token validation"),
      ),
    );
    assert.ok(
      decision.warnings.some((warning) =>
        warning.includes("needs an ADR before production use"),
      ),
    );
    assertSafeJsonExcludes(decision.safeLog, EVOLUTION_SECRET_HEADER_VALUE);
    assertSafeJsonExcludes(decision.safeLog, TRACE_HEADER_VALUE);
  });

  test("rejects managed middleware providers in production until explicitly approved", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "evolution_cloud_api",
      method: "POST",
      mode: "header_presence_check",
      environment: "production",
      hasBody: true,
      bodySizeBytes: 1024,
      headers: {
        "X-Evolution-Signature": EVOLUTION_SECRET_HEADER_VALUE,
      },
    });

    assert.equal(decision.accepted, false);
    assert.equal(decision.provider, "evolution_cloud_api");
    assert.equal(
      decision.reason,
      "Provider is not approved for production WhatsApp ingestion.",
    );
    assert.deepEqual(decision.requiredActions, [
      "Use official_cloud_api or record an ADR before production traffic.",
    ]);
    assert.deepEqual(decision.safeLog.headerNamesPresent, [
      "x-evolution-signature",
    ]);
    assertSafeJsonExcludes(decision.safeLog, EVOLUTION_SECRET_HEADER_VALUE);
  });

  test("keeps Baileys lab profile and webhook acceptance outside production", () => {
    const profile = getWhatsAppProviderProfile("evolution_baileys_lab");
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "evolution_baileys_lab",
      method: "POST",
      mode: "contract_only_no_secret",
      environment: "production",
      hasBody: true,
      bodySizeBytes: 64,
      headers: {
        "X-Lab-Session": "synthetic-lab-session-value",
      },
    });

    assert.equal(profile.trustLevel, "lab_only");
    assert.equal(profile.productionAllowed, false);
    assert.equal(profile.requiresWebhookSignature, false);
    assert.ok(
      profile.warnings.some((warning) =>
        warning.includes("must not be used for production clinical traffic"),
      ),
    );
    assert.equal(decision.accepted, false);
    assert.equal(
      decision.reason,
      "Provider is not approved for production WhatsApp ingestion.",
    );
    assert.deepEqual(decision.safeLog.headerNamesPresent, ["x-lab-session"]);
    assertSafeJsonExcludes(decision.safeLog, "synthetic-lab-session-value");
  });

  test("safe audit metadata lists header and query names without secret values", () => {
    const decision = decideWhatsAppWebhookAcceptance({
      provider: "official_cloud_api",
      method: "GET",
      mode: "header_presence_check",
      environment: "test",
      headers: {
        Authorization: "Bearer synthetic-auth-secret",
        "X-Hub-Signature-256": "sha256=synthetic-signature-secret",
      },
      query: {
        "hub.challenge": "synthetic-challenge",
        "hub.mode": "subscribe",
        "hub.verify_token": VERIFY_TOKEN_VALUE,
      },
    });

    assert.equal(decision.accepted, true);
    assert.equal(decision.challenge, "synthetic-challenge");
    assert.deepEqual(decision.safeLog.headerNamesPresent, [
      "authorization",
      "x-hub-signature-256",
    ]);
    assert.deepEqual(decision.safeLog.queryKeysPresent, [
      "hub.challenge",
      "hub.mode",
      "hub.verify_token",
    ]);
    assertSafeJsonExcludes(decision.safeLog, "Bearer synthetic-auth-secret");
    assertSafeJsonExcludes(decision.safeLog, "sha256=synthetic-signature-secret");
    assertSafeJsonExcludes(decision.safeLog, VERIFY_TOKEN_VALUE);
  });

  test("provider profiles preserve production approval boundaries", () => {
    const official = getWhatsAppProviderProfile("official_cloud_api");
    const evolution = getWhatsAppProviderProfile("evolution_cloud_api");
    const baileys = getWhatsAppProviderProfile("evolution_baileys_lab");

    assert.equal(official.trustLevel, "production_official");
    assert.equal(official.productionAllowed, true);
    assert.equal(official.requiresWebhookSignature, true);
    assert.equal(official.supportsOfficialTemplates, true);

    assert.equal(evolution.trustLevel, "managed_middleware");
    assert.equal(evolution.productionAllowed, false);
    assert.equal(evolution.requiresWebhookSignature, true);
    assert.equal(evolution.supportsOfficialTemplates, false);

    assert.equal(baileys.trustLevel, "lab_only");
    assert.equal(baileys.productionAllowed, false);
    assert.equal(baileys.requiresWebhookSignature, false);
    assert.equal(baileys.supportsOfficialTemplates, false);
  });

  test("creates central safe metadata for webhook checks without secret values", () => {
    const metadata = createWhatsAppWebhookSafeMetadata({
      provider: "official_cloud_api",
      method: "GET",
      accepted: true,
      headerNameCount: 2,
      queryKeyCount: 3,
      authorization: "Bearer synthetic-auth-secret",
      signature: "sha256=synthetic-signature-secret",
      webhookUrl: "https://webhook.example.test/whatsapp",
      verifyToken: VERIFY_TOKEN_VALUE,
    });

    assert.deepEqual(metadata, {
      provider: "official_cloud_api",
      method: "GET",
      accepted: true,
      headerNameCount: 2,
      queryKeyCount: 3,
    });
    assertSafeJsonExcludes(metadata, "Bearer synthetic-auth-secret");
    assertSafeJsonExcludes(metadata, "sha256=synthetic-signature-secret");
    assertSafeJsonExcludes(metadata, VERIFY_TOKEN_VALUE);
  });
});

function assertSafeJsonExcludes(value: unknown, secret: string): void {
  assert.equal(JSON.stringify(value).includes(secret), false);
}
