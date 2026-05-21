export type SecurityCoreDecision =
  | { readonly allowed: true }
  | {
      readonly allowed: false;
      readonly status: number;
      readonly error: string;
      readonly message?: string;
      readonly retryAfterSeconds?: number;
      readonly headers?: Readonly<Record<string, string>>;
    };

export type RateLimitBucket = {
  count: number;
  resetAt: number;
};

export function evaluateDemoEndpointAccess(input: {
  readonly providedToken?: string | null;
  readonly env: Readonly<Record<string, string | undefined>>;
}): SecurityCoreDecision {
  if (!isProductionLikeRuntime(input.env)) {
    return { allowed: true };
  }

  const expectedToken = input.env.QUICK_VET_DEMO_API_TOKEN?.trim();

  if (!expectedToken) {
    return {
      allowed: false,
      status: 403,
      error: "demo_endpoint_disabled_without_auth",
      message:
        "Demo API endpoints require real auth or QUICK_VET_DEMO_API_TOKEN in production-like runtimes.",
    };
  }

  if (input.providedToken?.trim() !== expectedToken) {
    return {
      allowed: false,
      status: 401,
      error: "demo_endpoint_token_required",
    };
  }

  return { allowed: true };
}

export function evaluateJsonContentType(contentType: string | null | undefined): SecurityCoreDecision {
  if ((contentType?.toLowerCase() ?? "").includes("application/json")) {
    return { allowed: true };
  }

  return {
    allowed: false,
    status: 415,
    error: "unsupported_content_type",
  };
}

export function evaluateRateLimitBucket(input: {
  readonly store: Map<string, RateLimitBucket>;
  readonly key: string;
  readonly limit: number;
  readonly windowMs: number;
  readonly now: number;
}): SecurityCoreDecision {
  const current = input.store.get(input.key);

  if (!current || current.resetAt <= input.now) {
    input.store.set(input.key, {
      count: 1,
      resetAt: input.now + input.windowMs,
    });

    return { allowed: true };
  }

  if (current.count >= input.limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - input.now) / 1000));

    return {
      allowed: false,
      status: 429,
      error: "rate_limit_exceeded",
      retryAfterSeconds,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    };
  }

  current.count += 1;
  input.store.set(input.key, current);

  return { allowed: true };
}

export function isProductionLikeRuntime(env: Readonly<Record<string, string | undefined>>): boolean {
  const nodeEnv = env.NODE_ENV?.trim().toLowerCase();
  const appEnv = env.APP_ENV?.trim().toLowerCase();

  return (
    nodeEnv === "production" ||
    appEnv === "production" ||
    appEnv === "staging" ||
    appEnv === "preview" ||
    env.VERCEL === "1" ||
    env.NETLIFY === "true"
  );
}
