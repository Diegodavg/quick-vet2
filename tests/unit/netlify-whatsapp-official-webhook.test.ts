import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, describe, test } from "node:test";

import whatsappOfficialWebhook from "../../netlify/functions/whatsapp-official-webhook.js";

const ORIGINAL_ENV = { ...process.env };
const ORIGINAL_FETCH = globalThis.fetch;
const ORIGINAL_NETLIFY = (globalThis as NetlifyEnvTestGlobal).Netlify;
const VERIFY_TOKEN = "synthetic-verify-token";
const APP_SECRET = "synthetic-app-secret";
const ACCESS_TOKEN = "synthetic-access-token";
const PHONE_NUMBER_ID = "synthetic-phone-number-id";

type NetlifyEnvTestGlobal = typeof globalThis & {
  Netlify?: {
    env?: {
      get?: (key: string) => string | undefined;
    };
  };
};

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  globalThis.fetch = ORIGINAL_FETCH;
  (globalThis as NetlifyEnvTestGlobal).Netlify = ORIGINAL_NETLIFY;
});

describe("Netlify WhatsApp official webhook", () => {
  test("answers Meta challenge when verify token matches", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = VERIFY_TOKEN;
    const response = await whatsappOfficialWebhook(
      new Request(
        `https://quick-vet-2.netlify.app/api/whatsapp/official/webhook?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=challenge-123`,
      ),
    );

    assert.equal(response.status, 200);
    assert.equal(await response.text(), "challenge-123");
  });

  test("rejects Meta challenge when verify token is missing", async () => {
    const response = await whatsappOfficialWebhook(
      new Request(
        `https://quick-vet-2.netlify.app/api/whatsapp/official/webhook?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=challenge-123`,
      ),
    );
    const body = await readJsonRecord(response);

    assert.equal(response.status, 503);
    assert.equal(body.error, "whatsapp_verify_token_missing");
  });

  test("rejects inbound payload without signature in production callback", async () => {
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    const response = await whatsappOfficialWebhook(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/webhook", {
        method: "POST",
        body: JSON.stringify({ object: "whatsapp_business_account" }),
      }),
    );
    const body = await readJsonRecord(response);

    assert.equal(response.status, 401);
    assert.equal(body.accepted, false);
    assert.equal(body.error, "missing_signature");
  });

  test("accepts signed payload without echoing raw clinical text", async () => {
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: "5511999999999",
                    id: "wamid.synthetic",
                    type: "text",
                    text: {
                      body: "Meu cachorro esta com dificuldade respiratoria",
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const signature = `sha256=${createHmac("sha256", APP_SECRET)
      .update(payload, "utf8")
      .digest("hex")}`;
    const response = await whatsappOfficialWebhook(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/webhook", {
        method: "POST",
        headers: {
          "x-hub-signature-256": signature,
        },
        body: payload,
      }),
    );
    const body = await readJsonRecord(response);

    assert.equal(response.status, 200);
    assert.equal(body.accepted, true);
    assert.equal(readNestedRecord(body, "event").kind, "message");
    assert.equal(readNestedRecord(body, "event").hasText, true);
    assert.equal(readNestedRecord(body, "autoReply").attempted, false);
    assert.equal(JSON.stringify(body).includes("dificuldade respiratoria"), false);
  });

  test("sends controlled pilot auto-reply when real send gate is enabled", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = ACCESS_TOKEN;
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    process.env.WHATSAPP_PHONE_NUMBER_ID = PHONE_NUMBER_ID;
    process.env.WHATSAPP_PILOT_ALLOWED_CONTACTS = "5511999999999";
    process.env.WHATSAPP_SEND_ENABLED = "true";

    let capturedRequest:
      | {
          readonly url: string;
          readonly authorization?: string;
          readonly body: string;
        }
      | undefined;

    globalThis.fetch = async (input, init) => {
      capturedRequest = {
        url: String(input),
        authorization: readHeader(init?.headers, "Authorization"),
        body: String(init?.body ?? ""),
      };

      return Response.json(
        {
          messages: [
            {
              id: "wamid.synthetic-reply",
            },
          ],
        },
        { status: 200 },
      );
    };

    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: "5511999999999",
                    id: "wamid.synthetic",
                    type: "text",
                    text: {
                      body: "Meu cachorro esta com dificuldade respiratoria",
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const signature = `sha256=${createHmac("sha256", APP_SECRET)
      .update(payload, "utf8")
      .digest("hex")}`;
    const response = await whatsappOfficialWebhook(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/webhook", {
        method: "POST",
        headers: {
          "x-hub-signature-256": signature,
        },
        body: payload,
      }),
    );
    const body = await readJsonRecord(response);
    const autoReply = readNestedRecord(body, "autoReply");

    assert.equal(response.status, 200);
    assert.equal(autoReply.attempted, true);
    assert.equal(autoReply.sent, true);
    assert.equal(autoReply.providerMessageIdPresent, true);
    assert.equal(readNestedRecord(autoReply, "commercialGate").outcome, "emergency_referral_only");
    assert.ok(capturedRequest);
    assert.equal(
      capturedRequest.url,
      `https://graph.facebook.com/v23.0/${PHONE_NUMBER_ID}/messages`,
    );
    assert.equal(capturedRequest.authorization, `Bearer ${ACCESS_TOKEN}`);
    assert.equal(JSON.parse(capturedRequest.body).to, "5511999999999");
    assert.equal(JSON.parse(capturedRequest.body).text.body.includes("ALERTA DE URGENCIA"), true);
    assert.equal(JSON.stringify(body).includes("dificuldade respiratoria"), false);
    assert.equal(JSON.stringify(body).includes("5511999999999"), false);
    assert.equal(JSON.stringify(body).includes(ACCESS_TOKEN), false);
  });

  test("blocks pilot auto-reply when sender is outside the allow-list", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = ACCESS_TOKEN;
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    process.env.WHATSAPP_PHONE_NUMBER_ID = PHONE_NUMBER_ID;
    process.env.WHATSAPP_PILOT_ALLOWED_CONTACTS = "5511888888888";
    process.env.WHATSAPP_SEND_ENABLED = "true";

    let fetchCalled = false;

    globalThis.fetch = async () => {
      fetchCalled = true;

      return Response.json({}, { status: 200 });
    };

    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: "5511999999999",
                    id: "wamid.synthetic",
                    type: "text",
                    text: {
                      body: "teste quick vet",
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const signature = `sha256=${createHmac("sha256", APP_SECRET)
      .update(payload, "utf8")
      .digest("hex")}`;
    const response = await whatsappOfficialWebhook(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/webhook", {
        method: "POST",
        headers: {
          "x-hub-signature-256": signature,
        },
        body: payload,
      }),
    );
    const body = await readJsonRecord(response);
    const autoReply = readNestedRecord(body, "autoReply");

    assert.equal(response.status, 200);
    assert.equal(autoReply.attempted, false);
    assert.equal(autoReply.reason, "blocked_until_authorized_contact");
    assert.equal(readNestedRecord(autoReply, "commercialGate").pilotContactAllowed, false);
    assert.equal(fetchCalled, false);
    assert.equal(JSON.stringify(body).includes("5511999999999"), false);
    assert.equal(JSON.stringify(body).includes("teste quick vet"), false);
  });

  test("uses current Netlify runtime env for the send gate over stale build env", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = ACCESS_TOKEN;
    process.env.WHATSAPP_APP_SECRET = APP_SECRET;
    process.env.WHATSAPP_PHONE_NUMBER_ID = PHONE_NUMBER_ID;
    process.env.WHATSAPP_PILOT_ALLOWED_CONTACTS = "5511999999999";
    process.env.WHATSAPP_SEND_ENABLED = "true";

    const runtimeEnv = new Map<string, string>([
      ["WHATSAPP_ACCESS_TOKEN", ACCESS_TOKEN],
      ["WHATSAPP_APP_SECRET", APP_SECRET],
      ["WHATSAPP_PHONE_NUMBER_ID", PHONE_NUMBER_ID],
      ["WHATSAPP_PILOT_ALLOWED_CONTACTS", "5511999999999"],
      ["WHATSAPP_SEND_ENABLED", "false"],
    ]);
    (globalThis as NetlifyEnvTestGlobal).Netlify = {
      env: {
        get: (key: string) => runtimeEnv.get(key),
      },
    };

    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;

      return Response.json({}, { status: 200 });
    };

    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: "5511999999999",
                    id: "wamid.synthetic",
                    type: "text",
                    text: {
                      body: "teste quick vet",
                    },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    const signature = `sha256=${createHmac("sha256", APP_SECRET)
      .update(payload, "utf8")
      .digest("hex")}`;
    const response = await whatsappOfficialWebhook(
      new Request("https://quick-vet-2.netlify.app/api/whatsapp/official/webhook", {
        method: "POST",
        headers: {
          "x-hub-signature-256": signature,
        },
        body: payload,
      }),
    );
    const body = await readJsonRecord(response);
    const autoReply = readNestedRecord(body, "autoReply");

    assert.equal(response.status, 200);
    assert.equal(autoReply.attempted, false);
    assert.equal(autoReply.reason, "send_disabled_cost_gate");
    assert.equal(fetchCalled, false);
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

function readHeader(
  headers: unknown,
  key: string,
): string | undefined {
  if (headers instanceof Headers) {
    return headers.get(key) ?? undefined;
  }

  if (Array.isArray(headers)) {
    return headers.find(([name]) => name.toLowerCase() === key.toLowerCase())?.[1];
  }

  if (typeof headers !== "object" || headers === null) {
    return undefined;
  }

  const record = headers as Readonly<Record<string, string>>;

  return record[key] ?? record[key.toLowerCase()];
}
