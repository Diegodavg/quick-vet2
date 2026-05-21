import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  evaluateDemoEndpointAccess,
  evaluateJsonContentType,
  evaluateRateLimitBucket,
  isProductionLikeRuntime,
  type RateLimitBucket,
  type SecurityCoreDecision,
} from "../../src/app/api/_security-core.js";

describe("API security core", () => {
  test("detects production-like runtimes", () => {
    assert.equal(isProductionLikeRuntime({ NODE_ENV: "production" }), true);
    assert.equal(isProductionLikeRuntime({ APP_ENV: "preview" }), true);
    assert.equal(isProductionLikeRuntime({ VERCEL: "1" }), true);
    assert.equal(isProductionLikeRuntime({ NETLIFY: "true" }), true);
    assert.equal(isProductionLikeRuntime({ NODE_ENV: "development" }), false);
  });

  test("allows demo endpoints outside production-like runtimes", () => {
    const decision = evaluateDemoEndpointAccess({
      env: {
        NODE_ENV: "development",
      },
    });

    assert.equal(decision.allowed, true);
  });

  test("blocks production-like demo endpoints without configured token", () => {
    const decision = evaluateDemoEndpointAccess({
      env: {
        NODE_ENV: "production",
      },
    });

    const denial = expectDenied(decision);

    assert.equal(denial.status, 403);
    assert.equal(denial.error, "demo_endpoint_disabled_without_auth");
  });

  test("requires matching demo token in production-like runtimes", () => {
    const denied = evaluateDemoEndpointAccess({
      env: {
        NODE_ENV: "production",
        QUICK_VET_DEMO_API_TOKEN: "expected-token",
      },
      providedToken: "wrong-token",
    });

    const denial = expectDenied(denied);

    assert.equal(denial.status, 401);
    assert.equal(denial.error, "demo_endpoint_token_required");

    const allowed = evaluateDemoEndpointAccess({
      env: {
        NODE_ENV: "production",
        QUICK_VET_DEMO_API_TOKEN: "expected-token",
      },
      providedToken: "expected-token",
    });

    assert.equal(allowed.allowed, true);
  });

  test("enforces JSON content type checks", () => {
    assert.equal(evaluateJsonContentType("application/json").allowed, true);
    assert.equal(evaluateJsonContentType("application/json; charset=utf-8").allowed, true);

    const denied = evaluateJsonContentType("text/plain");

    const denial = expectDenied(denied);

    assert.equal(denial.status, 415);
    assert.equal(denial.error, "unsupported_content_type");
  });

  test("enforces rate limit by key", () => {
    const store = new Map<string, RateLimitBucket>();
    const key = "unit-rate:203.0.113.10";

    assert.equal(
      evaluateRateLimitBucket({ key, limit: 2, now: 1_000, store, windowMs: 60_000 }).allowed,
      true,
    );
    assert.equal(
      evaluateRateLimitBucket({ key, limit: 2, now: 1_001, store, windowMs: 60_000 }).allowed,
      true,
    );

    const denied = evaluateRateLimitBucket({
      key,
      limit: 2,
      now: 1_002,
      store,
      windowMs: 60_000,
    });

    const denial = expectDenied(denied);

    assert.equal(denial.status, 429);
    assert.equal(denial.headers?.["Retry-After"], "60");
    assert.equal(denial.error, "rate_limit_exceeded");
    assert.equal(denial.retryAfterSeconds, 60);
  });

  test("resets expired rate limit windows", () => {
    const store = new Map<string, RateLimitBucket>();
    const key = "unit-rate-reset";

    assert.equal(
      evaluateRateLimitBucket({ key, limit: 1, now: 1_000, store, windowMs: 10 }).allowed,
      true,
    );
    assert.equal(
      evaluateRateLimitBucket({ key, limit: 1, now: 1_001, store, windowMs: 10 }).allowed,
      false,
    );
    assert.equal(
      evaluateRateLimitBucket({ key, limit: 1, now: 1_011, store, windowMs: 10 }).allowed,
      true,
    );
  });
});

function expectDenied(
  decision: SecurityCoreDecision,
): Exclude<SecurityCoreDecision, { readonly allowed: true }> {
  if (decision.allowed) {
    assert.fail("Expected security decision to be denied.");
  }

  return decision;
}
