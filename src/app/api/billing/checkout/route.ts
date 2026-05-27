import { resolveMercadoPagoCheckoutRedirect } from "../../../../modules/billing/index.js";

export function GET(request: Request) {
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

function readRuntimeEnv(key: string): string | undefined {
  return process.env[key]?.trim();
}
