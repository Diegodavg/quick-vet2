import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, describe, test } from "node:test";

import whatsappOfficialWebhook from "../../netlify/functions/whatsapp-official-webhook.js";

const ORIGINAL_ENV = { ...process.env };
const VERIFY_TOKEN = "synthetic-verify-token";
const APP_SECRET = "synthetic-app-secret";

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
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
    assert.equal(JSON.stringify(body).includes("dificuldade respiratoria"), false);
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
