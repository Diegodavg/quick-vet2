import { normalizeCheckoutPlanSlug } from "../../../../modules/billing/index.js";

export function GET(request: Request) {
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
