import { resolveMercadoPagoCheckoutRedirect } from "../../src/modules/billing/index.js";

type NetlifyGlobal = typeof globalThis & {
  readonly Netlify?: {
    readonly env?: {
      readonly get?: (key: string) => string | undefined;
    };
  };
};

export default function billingCheckout(request: Request) {
  if (request.method !== "GET") {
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

  const requestUrl = new URL(request.url);
  const decision = resolveMercadoPagoCheckoutRedirect({
    planSlug: requestUrl.searchParams.get("plan"),
    starterPlanId: readRuntimeEnv("MERCADO_PAGO_STARTER_PLAN_ID"),
    proPlanId: readRuntimeEnv("MERCADO_PAGO_PRO_PLAN_ID"),
  });

  if (!decision.ok || !decision.redirectUrl) {
    return Response.json(
      {
        ok: false,
        status: decision.status,
        missingConfig: decision.missingConfig ?? [],
        safeMetadata: decision.safeMetadata,
      },
      {
        status: decision.status === "unsupported_plan" ? 400 : 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return Response.redirect(decision.redirectUrl, 302);
}

export const config = {
  path: "/api/billing/checkout",
  method: ["GET"],
};

function readRuntimeEnv(key: string): string | undefined {
  const netlifyEnv = (globalThis as NetlifyGlobal).Netlify?.env?.get?.(key)?.trim();
  const processEnv = process.env[key]?.trim();

  return netlifyEnv || processEnv;
}
