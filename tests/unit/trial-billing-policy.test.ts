import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  classifyMessageConsumption,
  decideTrialClinicalAccess,
  evaluateTrial,
  recordTrialConsumption,
} from "../../src/modules/core/trial-policy.js";
import type { ISODateTimeString, OrganizationId } from "../../src/modules/core/types.js";
import {
  PROVIDER_FREE_BILLING_BOUNDARY,
  applyBillingProviderEvent,
  buildBillingIdempotencyKey,
  createBillingAuditSafeMetadata,
  createBillingTrialSnapshot,
  createProviderEventId,
  createProviderSubscriptionId,
  decideBillingClinicalAccess,
  evaluateBillingTrial,
} from "../../src/modules/billing/billing-policy.js";
import type {
  BillingPlanCode,
  BillingProviderEvent,
  BillingSubscriptionSnapshot,
} from "../../src/modules/billing/types.js";

const ORGANIZATION_ID = "org_synthetic_trial_billing" as OrganizationId;
const PLAN_CODE = "professional_monthly" as BillingPlanCode;
const STARTED_AT = "2026-05-01T12:00:00.000Z" as ISODateTimeString;
const BEFORE_DAY_LIMIT = "2026-05-02T12:00:00.000Z" as ISODateTimeString;
const AFTER_DAY_LIMIT = "2026-05-08T12:00:00.000Z" as ISODateTimeString;
const EVENT_AT = "2026-05-03T15:00:00.000Z" as ISODateTimeString;

describe("trial and billing policies", () => {
  test("expires trial by the first reached limit: days or counted messages", () => {
    const expiredByDays = evaluateTrial(
      {
        startedAt: STARTED_AT,
        countedMessages: 1,
        limits: {
          maxDays: 7,
          maxCountedMessages: 30,
        },
      },
      new Date(AFTER_DAY_LIMIT),
    );

    assert.equal(expiredByDays.active, false);
    assert.equal(expiredByDays.reason, "expired_by_days");
    assert.equal(expiredByDays.countedMessagesRemaining, 29);

    const expiredByMessages = evaluateTrial(
      {
        startedAt: STARTED_AT,
        countedMessages: 30,
        limits: {
          maxDays: 7,
          maxCountedMessages: 30,
        },
      },
      new Date(BEFORE_DAY_LIMIT),
    );

    assert.equal(expiredByMessages.active, false);
    assert.equal(expiredByMessages.reason, "expired_by_messages");
    assert.equal(expiredByMessages.countedMessagesRemaining, 0);

    const billingTrial = createBillingTrialSnapshot({
      organizationId: ORGANIZATION_ID,
      startedAt: STARTED_AT,
      countedMessages: 30,
      limits: {
        maxDays: 7,
        maxCountedMessages: 30,
      },
    });
    const billingEvaluation = evaluateBillingTrial(billingTrial, BEFORE_DAY_LIMIT);

    assert.equal(billingEvaluation.active, false);
    assert.equal(billingEvaluation.status, "expired_by_messages");
    assert.equal(billingEvaluation.countedMessagesRemaining, 0);
  });

  test("does not count assistant responses against trial allowance by default", () => {
    const decision = classifyMessageConsumption({
      direction: "outbound",
      mediaKind: "text",
      isUserInitiated: false,
      isClinicalOrOperationalRequest: true,
      isAssistantResponse: true,
    });

    assert.equal(decision.shouldCount, false);
    assert.equal(decision.category, "free_assistant_response");

    const snapshot = {
      startedAt: STARTED_AT,
      countedMessages: 12,
    };

    assert.deepEqual(recordTrialConsumption(snapshot, decision), snapshot);
  });

  test("blocks clinical interactions after expired trial while preserving history and billing access", () => {
    const coreDecision = decideTrialClinicalAccess(
      {
        startedAt: STARTED_AT,
        countedMessages: 30,
      },
      "trialing",
      new Date(BEFORE_DAY_LIMIT),
    );

    assert.equal(coreDecision.allowed, false);
    assert.equal(coreDecision.reason, "trial_expired_by_messages");
    assert.equal(coreDecision.preserveHistory, true);
    assert.equal(coreDecision.allowBillingAccess, true);
    assert.equal(coreDecision.blockClinicalInteractions, true);

    const billingDecision = decideBillingClinicalAccess({
      trial: createBillingTrialSnapshot({
        organizationId: ORGANIZATION_ID,
        startedAt: STARTED_AT,
        countedMessages: 30,
      }),
      now: BEFORE_DAY_LIMIT,
    });

    assert.equal(billingDecision.allowed, false);
    assert.equal(billingDecision.reason, "trial_expired_by_messages");
    assert.equal(billingDecision.preserveHistory, true);
    assert.equal(billingDecision.allowBillingAccess, true);
    assert.equal(billingDecision.canViewHistory, true);
    assert.equal(billingDecision.canManageBilling, true);
    assert.equal(billingDecision.blockClinicalInteractions, true);
  });

  test("allows clinical access when active subscription overrides expired trial", () => {
    const coreDecision = decideTrialClinicalAccess(
      {
        startedAt: STARTED_AT,
        countedMessages: 30,
      },
      "active",
      new Date(BEFORE_DAY_LIMIT),
    );

    assert.equal(coreDecision.allowed, true);
    assert.equal(coreDecision.reason, "paid_subscription_active");
    assert.equal(coreDecision.blockClinicalInteractions, false);

    const billingDecision = decideBillingClinicalAccess({
      subscription: buildSubscription({ status: "active" }),
      trial: createBillingTrialSnapshot({
        organizationId: ORGANIZATION_ID,
        startedAt: STARTED_AT,
        countedMessages: 30,
      }),
      now: BEFORE_DAY_LIMIT,
    });

    assert.equal(billingDecision.allowed, true);
    assert.equal(billingDecision.reason, "subscription_active");
    assert.equal(billingDecision.subscriptionStatus, "active");
    assert.equal(billingDecision.blockClinicalInteractions, false);
  });

  test("ignores duplicate billing idempotency keys without mutating subscription or trial state", () => {
    assert.deepEqual(PROVIDER_FREE_BILLING_BOUNDARY, {
      mercadoPagoSdk: false,
      mercadoPagoApi: false,
      credentialsRequired: false,
      databaseRequired: false,
      deterministicOnly: true,
    });

    const subscription = buildSubscription({
      status: "past_due",
      pastDueAt: STARTED_AT,
    });
    const trial = createBillingTrialSnapshot({
      organizationId: ORGANIZATION_ID,
      startedAt: STARTED_AT,
      countedMessages: 4,
    });
    const event = buildProviderEvent({
      action: "payment_approved",
      providerSubscriptionId: createProviderSubscriptionId("sub synthetic 001"),
    });

    const application = applyBillingProviderEvent({
      subscription,
      trial,
      event,
      processedIdempotencyKeys: [event.idempotencyKey],
      now: EVENT_AT,
    });

    assert.equal(application.accepted, false);
    assert.equal(application.outcome, "duplicate_ignored");
    assert.equal(application.idempotency.status, "duplicate");
    assert.strictEqual(application.nextSubscription, subscription);
    assert.strictEqual(application.nextTrial, trial);
    assert.deepEqual(application.nextSubscription, application.previousSubscription);
    assert.deepEqual(application.nextTrial, application.previousTrial);
    assert.equal(application.nextSubscription.status, "past_due");
    assert.equal(application.nextTrial.status, "active");
  });

  test("redacts unsafe billing metadata keys and keeps only safe scalar metadata", () => {
    const metadata = createBillingAuditSafeMetadata({
      billing_event: "synthetic-payment-approved",
      retry_count: 1,
      provider_free: true,
      null_marker: null,
      outcome: "https://fixture.example.test/checkout",
      authorization: "fixture-authorization",
      card_last_digits: "0000",
      clinical_note: "synthetic clinical text",
      document_id: "fixture-document",
      email: "synthetic@example.test",
      image_url: "https://example.test/image",
      message_payload: "synthetic raw message",
      phone_number: "+5500000000000",
      raw_provider_payload: "synthetic raw payload",
      secret_token: "fixture-token",
      nested: {
        unsafe: true,
      },
      invalid_number: Number.POSITIVE_INFINITY,
    });

    assert.deepEqual(metadata, {
      billing_event: "synthetic-payment-approved",
      retry_count: 1,
      provider_free: true,
      null_marker: null,
      outcome: "[redacted:unsafe_string]",
    });
  });
});

function buildSubscription(
  overrides: Partial<BillingSubscriptionSnapshot> = {},
): BillingSubscriptionSnapshot {
  return {
    organizationId: ORGANIZATION_ID,
    provider: "mercado_pago",
    planCode: PLAN_CODE,
    status: "trialing",
    currency: "BRL",
    amountCents: 0,
    auditSafeMetadata: {
      fixture: "synthetic_subscription",
    },
    ...overrides,
  };
}

function buildProviderEvent(
  overrides: Partial<BillingProviderEvent> = {},
): BillingProviderEvent {
  const providerEventId = overrides.providerEventId ?? createProviderEventId("evt synthetic 001");
  const providerSubscriptionId =
    overrides.providerSubscriptionId ?? createProviderSubscriptionId("sub synthetic default");
  const idempotencyKey =
    overrides.idempotencyKey ??
    buildBillingIdempotencyKey({
      provider: "mercado_pago",
      providerEventId,
      providerSubscriptionId,
    });

  return {
    provider: "mercado_pago",
    providerEventId,
    idempotencyKey,
    action: "subscription_updated",
    eventType: "synthetic.billing.event",
    receivedAt: EVENT_AT,
    occurredAt: EVENT_AT,
    organizationId: ORGANIZATION_ID,
    providerSubscriptionId,
    planCode: PLAN_CODE,
    amountCents: 0,
    currency: "BRL",
    auditSafeMetadata: {
      event_source: "synthetic_fixture",
    },
    ...overrides,
  };
}
