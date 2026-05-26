import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";

import whatsappOfficialStatus from "../../netlify/functions/whatsapp-official-status.js";

const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_NETLIFY = (globalThis as NetlifyEnvTestGlobal).Netlify;

type NetlifyEnvTestGlobal = typeof globalThis & {
  Netlify?: {
    env?: {
      get?: (key: string) => string | undefined;
    };
  };
};

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  (globalThis as NetlifyEnvTestGlobal).Netlify = ORIGINAL_NETLIFY;
});

describe("Netlify WhatsApp official status", () => {
  test("returns safe configured booleans without exposing secrets", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "synthetic-access-token";
    process.env.WHATSAPP_APP_SECRET = "synthetic-app-secret";
    process.env.WHATSAPP_BUSINESS_ACCOUNT_ID = "synthetic-waba-id";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "synthetic-phone-number-id";
    process.env.WHATSAPP_PUBLIC_WEBHOOK_URL =
      "https://quick-vet-2.netlify.app/api/whatsapp/official/webhook";
    process.env.WHATSAPP_VERIFY_TOKEN = "synthetic-verify-token";
    process.env.OPENAI_API_KEY = "synthetic-openai-key";
    process.env.WHATSAPP_AI_REPLY_MODE = "openai";
    const response = await whatsappOfficialStatus(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/status"),
    );
    const body = await readJsonRecord(response);
    const status = readNestedRecord(body, "status");
    const accessBridge = readNestedRecord(body, "accessBridge");
    const aiReply = readNestedRecord(body, "aiReply");

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(status.accessTokenConfigured, true);
    assert.equal(status.appSecretConfigured, true);
    assert.equal(status.businessAccountIdConfigured, true);
    assert.equal(status.phoneNumberIdConfigured, true);
    assert.equal(status.productionReady, true);
    assert.equal(accessBridge.providerProductionReady, true);
    assert.equal(accessBridge.realCustomerReady, false);
    assert.equal(aiReply.openAiKeyConfigured, true);
    assert.equal(aiReply.openAiCostApproved, false);
    assert.equal(aiReply.openAiReplyReady, false);
    assert.equal(JSON.stringify(body).includes("synthetic-access-token"), false);
    assert.equal(JSON.stringify(body).includes("synthetic-app-secret"), false);
    assert.equal(JSON.stringify(body).includes("synthetic-phone-number-id"), false);
    assert.equal(JSON.stringify(body).includes("synthetic-openai-key"), false);
  });

  test("prefers current Netlify runtime env over stale process env", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "stale-build-access-token";
    process.env.WHATSAPP_APP_SECRET = "stale-build-app-secret";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "stale-build-phone-number-id";
    process.env.WHATSAPP_PUBLIC_WEBHOOK_URL =
      "https://quick-vet-2.netlify.app/api/whatsapp/official/webhook";
    process.env.WHATSAPP_SEND_ENABLED = "true";
    process.env.WHATSAPP_VERIFY_TOKEN = "stale-build-verify-token";

    const runtimeEnv = new Map<string, string>([
      ["WHATSAPP_ACCESS_TOKEN", "runtime-access-token"],
      ["WHATSAPP_APP_SECRET", "runtime-app-secret"],
      ["WHATSAPP_PHONE_NUMBER_ID", "runtime-phone-number-id"],
      [
        "WHATSAPP_PUBLIC_WEBHOOK_URL",
        "https://quick-vet-2.netlify.app/api/whatsapp/official/webhook",
      ],
      ["WHATSAPP_SEND_ENABLED", "false"],
      ["WHATSAPP_VERIFY_TOKEN", "runtime-verify-token"],
    ]);
    (globalThis as NetlifyEnvTestGlobal).Netlify = {
      env: {
        get: (key: string) => runtimeEnv.get(key),
      },
    };

    const response = await whatsappOfficialStatus(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/status"),
    );
    const body = await readJsonRecord(response);
    const status = readNestedRecord(body, "status");
    const outbound = readNestedRecord(body, "outbound");
    const accessBridge = readNestedRecord(body, "accessBridge");
    const aiReply = readNestedRecord(body, "aiReply");

    assert.equal(response.status, 200);
    assert.equal(status.sendEnabled, false);
    assert.equal(outbound.sendEnabled, false);
    assert.equal(accessBridge.sendEnabled, false);
    assert.equal(accessBridge.controlledPilotReady, false);
    assert.equal(aiReply.providerCallPerformed, false);
    assert.equal(JSON.stringify(body).includes("runtime-access-token"), false);
    assert.equal(JSON.stringify(body).includes("stale-build-access-token"), false);
  });

  test("rejects non-GET requests", async () => {
    const response = await whatsappOfficialStatus(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/status", {
        method: "POST",
      }),
    );
    const body = await readJsonRecord(response);

    assert.equal(response.status, 405);
    assert.equal(body.error, "method_not_allowed");
  });
});

async function readJsonRecord(response: Response): Promise<Record<string, unknown>> {
  const value = await response.json();

  assert.equal(typeof value, "object");
  assert.notEqual(value, null);
  assert.equal(Array.isArray(value), false);

  return value as Record<string, unknown>;
}

function readNestedRecord(
  value: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  const nested = value[key];

  assert.equal(typeof nested, "object");
  assert.notEqual(nested, null);
  assert.equal(Array.isArray(nested), false);

  return nested as Record<string, unknown>;
}
