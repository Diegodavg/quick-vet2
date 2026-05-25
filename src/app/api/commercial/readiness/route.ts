import { NextResponse, type NextRequest } from "next/server";

import { buildDefaultCommercialReadinessSnapshot } from "../../../../modules/commercial";
import {
  enforceRateLimit,
  requireDemoEndpointAccess,
} from "../../_security";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const demoAccess = requireDemoEndpointAccess(request);

  if (!demoAccess.allowed) {
    return demoAccess.response;
  }

  const rateLimit = enforceRateLimit({
    request,
    bucket: "commercial-readiness",
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  return NextResponse.json({
    ok: true,
    snapshot: buildDefaultCommercialReadinessSnapshot(),
  });
}
