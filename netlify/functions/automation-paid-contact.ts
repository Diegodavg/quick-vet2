import { timingSafeEqual } from "node:crypto";

import type { ISODateTimeString } from "../../src/modules/core/types.js";
import {
  markBillingCheckoutIntentActivated,
  resolveBillingCheckoutIntentForActivation,
} from "../../src/modules/billing/index.js";
import {
  activateWhatsAppPaidContact,
  activateWhatsAppPaidContactHash,
  parseWhatsAppPaidContactPlanCode,
} from "../../src/modules/whatsapp/index.js";

const MAX_BODY_BYTES = 16_384;

type NetlifyGlobal = typeof globalThis & {
  readonly Netlify?: {
    readonly env?: {
      readonly get?: (key: string) => string | undefined;
    };
  };
};

export default async function automationPaidContact(request: Request) {
  if (request.method !== "POST") {
    return Response.json(
      {
        ok: false,
        error: "method_not_allowed",
      },
      {
        status: 405,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const auth = validateAutomationSecret(request);

  if (!auth.ok) {
    return Response.json(
      {
        ok: false,
        error: auth.error,
      },
      {
        status: auth.status,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const body = await readLimitedJsonBody(request);

  if (!body.ok) {
    return Response.json(
      {
        ok: false,
        error: body.error,
      },
      {
        status: body.status,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const contactPhone = readString(body.value, "contactPhone");
  const planCode = parseWhatsAppPaidContactPlanCode(
    readString(body.value, "planCode") ?? readString(body.value, "plan"),
  );
  const providerSubscriptionId = readString(body.value, "providerSubscriptionId");
  const checkoutIntentId =
    readString(body.value, "checkoutIntentId") ??
    readString(body.value, "externalReference") ??
    readString(body.value, "external_reference");
  const activatedAt =
    readString(body.value, "activatedAt") ?? (new Date().toISOString() as ISODateTimeString);
  const salt = readRuntimeEnv("BILLING_CHECKOUT_INTENT_SALT") ?? readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT");

  const intent = await resolveBillingCheckoutIntentForActivation({
    checkoutIntentId,
    providerSubscriptionId,
    salt,
  });
  const intentPlanCode = parseWhatsAppPaidContactPlanCode(intent?.planCode);
  const resolvedPlanCode = planCode ?? intentPlanCode;

  if (!resolvedPlanCode || (!contactPhone && !intent)) {
    return Response.json(
      {
        ok: false,
        error: "missing_required_contact_or_checkout_intent",
      },
      {
        status: 400,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const record =
    intent && !contactPhone
      ? await activateWhatsAppPaidContactHash({
          contactHash: intent.contactHash,
          planCode: resolvedPlanCode,
          activatedAt: activatedAt as ISODateTimeString,
          provider: "mercado_pago",
          providerSubscriptionId,
          source: "checkout_intent",
          trialStoreSalt: readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT"),
        })
      : await activateWhatsAppPaidContact({
          contactPhone: contactPhone as string,
          planCode: resolvedPlanCode,
          activatedAt: activatedAt as ISODateTimeString,
          provider: "mercado_pago",
          providerSubscriptionId,
          source: "n8n_webhook",
          trialStoreSalt: readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT"),
        });

  if (intent) {
    await markBillingCheckoutIntentActivated({
      intentId: intent.intentId,
      activatedAt: activatedAt as ISODateTimeString,
    });
  }

  return Response.json(
    {
      ok: true,
      status: "paid_contact_activated",
      planCode: record.planCode,
      activationSource: intent ? "checkout_intent" : "direct_contact",
      contactHashPrefix: record.contactHash.slice(0, 12),
      providerSubscriptionHashPresent: Boolean(record.providerSubscriptionHash),
      rawContactLogged: false,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export const config = {
  path: "/api/automation/paid-contact",
  method: ["POST"],
};

function validateAutomationSecret(
  request: Request,
):
  | { readonly ok: true }
  | { readonly ok: false; readonly status: 401 | 503; readonly error: string } {
  const expected = readRuntimeEnv("QUICKVET_AUTOMATION_SECRET");
  const received = request.headers.get("x-quickvet-automation-secret")?.trim();

  if (!expected) {
    return {
      ok: false,
      status: 503,
      error: "automation_secret_not_configured",
    };
  }

  if (!received || !safeEquals(received, expected)) {
    return {
      ok: false,
      status: 401,
      error: "unauthorized",
    };
  }

  return { ok: true };
}

async function readLimitedJsonBody(
  request: Request,
): Promise<
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly status: 400 | 413; readonly error: string }
> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "payload_too_large",
    };
  }

  const text = await request.text();

  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "payload_too_large",
    };
  }

  try {
    const value = JSON.parse(text) as unknown;

    if (isRecord(value)) {
      return {
        ok: true,
        value,
      };
    }
  } catch {
    // Fall through to invalid_json.
  }

  return {
    ok: false,
    status: 400,
    error: "invalid_json",
  };
}

function readString(value: Record<string, unknown>, key: string): string | undefined {
  const candidate = value[key];

  return typeof candidate === "string" && candidate.trim() ? candidate.trim() : undefined;
}

function readRuntimeEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as NetlifyGlobal).Netlify?.env?.get?.(key)?.trim();
  const processEnv = process.env[key]?.trim();

  return netlifyEnv || processEnv;
}

function safeEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
