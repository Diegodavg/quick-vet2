import type { ISODateTimeString } from "../core/types.js";
import {
  buildMercadoPagoPendingPreapprovalPayload,
  classifyMercadoPagoAccessToken,
  createBillingCheckoutIntent,
  linkBillingCheckoutIntentToProviderSubscription,
  resolveBillingCheckoutPlan,
} from "./index.js";

const MAX_BODY_BYTES = 16_384;
const MERCADO_PAGO_PREAPPROVAL_URL = "https://api.mercadopago.com/preapproval";
const DEFAULT_APP_URL = "https://quick-vet-2.netlify.app";

export type RuntimeEnvReader = (key: string) => string | undefined;

export async function handleBillingPrecheckoutRequest(
  request: Request,
  readRuntimeEnv: RuntimeEnvReader,
): Promise<Response> {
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

  const parsed = await readPrecheckoutBody(request);

  if (!parsed.ok) {
    return Response.json(
      {
        ok: false,
        error: parsed.error,
      },
      {
        status: parsed.status,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const input = parsed.value;
  const planResolution = resolveBillingCheckoutPlan(input.plan);
  const accessToken = readRuntimeEnv("MERCADO_PAGO_ACCESS_TOKEN");

  if (!planResolution) {
    return safeError("unsupported_plan", 400);
  }

  if (!accessToken) {
    return safeError("mercado_pago_token_not_configured", 503);
  }

  if (classifyMercadoPagoAccessToken(accessToken) === "unexpected_shape") {
    return safeError("mercado_pago_access_token_invalid_shape", 503);
  }

  if (!input.acceptedTerms) {
    return safeError("terms_not_accepted", 400);
  }

  const now = new Date().toISOString() as ISODateTimeString;
  let intent;

  try {
    intent = await createBillingCheckoutIntent({
      planSlug: planResolution.planSlug,
      contactPhone: input.whatsappPhone,
      payerEmail: input.email,
      customerName: input.customerName,
      createdAt: now,
      salt: readRuntimeEnv("BILLING_CHECKOUT_INTENT_SALT") ?? readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT"),
    });
  } catch (error) {
    return safeError(getValidationErrorCode(error), 400);
  }

  const appUrl = normalizeAppUrl(readRuntimeEnv("APP_URL") ?? readRuntimeEnv("URL") ?? DEFAULT_APP_URL);
  const preapprovalPlanId = readRuntimeEnv(
    planResolution.planSlug === "starter"
      ? "MERCADO_PAGO_STARTER_PLAN_ID"
      : "MERCADO_PAGO_PRO_PLAN_ID",
  );
  const payload = buildMercadoPagoPendingPreapprovalPayload({
    plan: planResolution.plan,
    payerEmail: input.email,
    externalReference: intent.intentId,
    backUrl: `${appUrl}/app/billing?checkout_intent=${encodeURIComponent(intent.intentId)}`,
    preapprovalPlanId,
  });
  const mercadoPagoResponse = await fetch(MERCADO_PAGO_PREAPPROVAL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const mercadoPagoText = await mercadoPagoResponse.text();
  const mercadoPagoBody = parseJsonRecord(mercadoPagoText);

  if (!mercadoPagoResponse.ok) {
    const providerError =
      mercadoPagoResponse.status === 401 || mercadoPagoResponse.status === 403
        ? "mercado_pago_access_token_rejected"
        : "mercado_pago_preapproval_failed";

    return Response.json(
      {
        ok: false,
        error: providerError,
        providerStatus: mercadoPagoResponse.status,
        safeMetadata: {
          intentId: intent.intentId,
          planSlug: intent.planSlug,
          rawContactLogged: false,
          rawEmailLogged: false,
        },
      },
      {
        status: providerError === "mercado_pago_access_token_rejected" ? 503 : 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const providerSubscriptionId = readString(mercadoPagoBody, "id");
  const redirectUrl =
    readString(mercadoPagoBody, "init_point") ?? readString(mercadoPagoBody, "sandbox_init_point");

  if (!providerSubscriptionId || !redirectUrl) {
    return Response.json(
      {
        ok: false,
        error: "mercado_pago_preapproval_missing_redirect",
        safeMetadata: {
          intentId: intent.intentId,
          planSlug: intent.planSlug,
          rawContactLogged: false,
          rawEmailLogged: false,
        },
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  await linkBillingCheckoutIntentToProviderSubscription({
    intentId: intent.intentId,
    providerSubscriptionId,
    linkedAt: new Date().toISOString() as ISODateTimeString,
    salt: readRuntimeEnv("BILLING_CHECKOUT_INTENT_SALT") ?? readRuntimeEnv("WHATSAPP_TRIAL_STORE_SALT"),
  });

  return Response.redirect(redirectUrl, 303);
}

function safeError(error: string, status: 400 | 503): Response {
  return Response.json(
    {
      ok: false,
      error,
      rawContactLogged: false,
      rawEmailLogged: false,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

async function readPrecheckoutBody(
  request: Request,
): Promise<
  | { readonly ok: true; readonly value: PrecheckoutInput }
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

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const parsed = parseJsonRecord(text);

    if (!parsed) {
      return {
        ok: false,
        status: 400,
        error: "invalid_json",
      };
    }

    return {
      ok: true,
      value: {
        plan: readString(parsed, "plan") ?? "",
        customerName: readString(parsed, "customerName") ?? "",
        email: readString(parsed, "email") ?? "",
        whatsappPhone: readString(parsed, "whatsappPhone") ?? readString(parsed, "contactPhone") ?? "",
        acceptedTerms: readBooleanish(parsed, "acceptedTerms") || readBooleanish(parsed, "terms"),
      },
    };
  }

  const params = new URLSearchParams(text);

  return {
    ok: true,
    value: {
      plan: params.get("plan") ?? "",
      customerName: params.get("customerName") ?? "",
      email: params.get("email") ?? "",
      whatsappPhone: params.get("whatsappPhone") ?? params.get("contactPhone") ?? "",
      acceptedTerms: params.get("acceptedTerms") === "on" || params.get("acceptedTerms") === "true",
    },
  };
}

interface PrecheckoutInput {
  readonly plan: string;
  readonly customerName: string;
  readonly email: string;
  readonly whatsappPhone: string;
  readonly acceptedTerms: boolean;
}

function getValidationErrorCode(error: unknown): string {
  return error instanceof Error ? error.message : "invalid_precheckout_input";
}

function parseJsonRecord(value: string): Record<string, unknown> | undefined {
  try {
    const parsed = JSON.parse(value) as unknown;

    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function readString(value: Record<string, unknown> | undefined, key: string): string | undefined {
  const candidate = value?.[key];

  return typeof candidate === "string" && candidate.trim() ? candidate.trim() : undefined;
}

function readBooleanish(value: Record<string, unknown>, key: string): boolean {
  const candidate = value[key];

  return candidate === true || candidate === "true" || candidate === "on";
}

function normalizeAppUrl(value: string): string {
  return value.trim().replace(/\/+$/u, "") || DEFAULT_APP_URL;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
