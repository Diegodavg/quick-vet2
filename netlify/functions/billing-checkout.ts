import { normalizeCheckoutPlanSlug } from "../../src/modules/billing/index.js";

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
  const planSlug = normalizeCheckoutPlanSlug(requestUrl.searchParams.get("plan"));

  if (!planSlug) {
    return Response.json(
      {
        ok: false,
        status: "unsupported_plan",
      },
      {
        status: 400,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  return Response.redirect(new URL(`/assinar/${planSlug}`, requestUrl.origin), 302);
}

export const config = {
  path: "/api/billing/checkout",
  method: ["GET"],
};
