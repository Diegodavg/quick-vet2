import { buildDefaultCommercialReadinessSnapshot } from "../../src/modules/commercial/index.js";

export default function commercialReadiness(request: Request) {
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

  return Response.json(
    {
      ok: true,
      snapshot: buildDefaultCommercialReadinessSnapshot(),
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
  path: "/api/commercial/readiness",
  method: ["GET"],
};
