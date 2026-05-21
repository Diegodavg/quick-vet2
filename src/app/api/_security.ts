import { NextResponse, type NextRequest } from "next/server";

import {
  evaluateDemoEndpointAccess,
  evaluateJsonContentType,
  evaluateRateLimitBucket,
  type RateLimitBucket,
  type SecurityCoreDecision,
} from "./_security-core";

type SecurityDecision =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly response: NextResponse;
    };

const rateLimitStore = new Map<string, RateLimitBucket>();

export function requireDemoEndpointAccess(
  request: NextRequest,
  env: Readonly<Record<string, string | undefined>> = process.env,
): SecurityDecision {
  return toNextDecision(
    evaluateDemoEndpointAccess({
      env,
      providedToken: request.headers.get("x-quick-vet-demo-token"),
    }),
  );
}

export function enforceJsonContentType(request: NextRequest): SecurityDecision {
  return toNextDecision(evaluateJsonContentType(request.headers.get("content-type")));
}

export function enforceRateLimit(input: {
  readonly request: NextRequest;
  readonly bucket: string;
  readonly limit: number;
  readonly windowMs: number;
  readonly now?: number;
}): SecurityDecision {
  const now = input.now ?? Date.now();
  const key = `${input.bucket}:${readClientKey(input.request)}`;

  return toNextDecision(
    evaluateRateLimitBucket({
      key,
      limit: input.limit,
      now,
      store: rateLimitStore,
      windowMs: input.windowMs,
    }),
  );
}

export async function readLimitedTextBody(
  request: NextRequest,
  maxBytes: number,
): Promise<
  | { readonly ok: true; readonly body: string }
  | {
      readonly ok: false;
      readonly response: NextResponse;
    }
> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return {
      ok: false,
      response: payloadTooLargeResponse(maxBytes),
    };
  }

  const body = await request.text();
  const actualBytes = Buffer.byteLength(body, "utf8");

  if (actualBytes > maxBytes) {
    return {
      ok: false,
      response: payloadTooLargeResponse(maxBytes),
    };
  }

  return { ok: true, body };
}

export async function readLimitedJsonBody(
  request: NextRequest,
  maxBytes: number,
): Promise<
  | { readonly ok: true; readonly value: unknown }
  | {
      readonly ok: false;
      readonly response: NextResponse;
    }
> {
  const contentType = enforceJsonContentType(request);

  if (!contentType.allowed) {
    return {
      ok: false,
      response: contentType.response,
    };
  }

  const body = await readLimitedTextBody(request, maxBytes);

  if (!body.ok) {
    return body;
  }

  try {
    return {
      ok: true,
      value: JSON.parse(body.body) as unknown,
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: "invalid_json_body",
        },
        { status: 400 },
      ),
    };
  }
}

function payloadTooLargeResponse(maxBytes: number): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: "payload_too_large",
      maxBytes,
    },
    { status: 413 },
  );
}

function readClientKey(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();

  return forwardedFor || realIp || "local";
}

function toNextDecision(decision: SecurityCoreDecision): SecurityDecision {
  if (decision.allowed) {
    return { allowed: true };
  }

  const body: Record<string, string | number | boolean> = {
    ok: false,
    error: decision.error,
  };

  if (decision.message) {
    body.message = decision.message;
  }

  if (decision.retryAfterSeconds !== undefined) {
    body.retryAfterSeconds = decision.retryAfterSeconds;
  }

  return {
    allowed: false,
    response: NextResponse.json(body, {
      headers: decision.headers,
      status: decision.status,
    }),
  };
}
