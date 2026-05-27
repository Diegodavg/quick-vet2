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
  QUICKVET_STARTER_PLAN_CODE,
  applyBillingProviderEvent,
  INITIAL_BILLING_PLANS,
  buildBillingIdempotencyKey,
  createBillingAuditSafeMetadata,
  createBillingTrialSnapshot,
  createProviderEventId,
  createProviderSubscriptionId,
  decideBillingClinicalAccess,
  evaluateBillingTrial,
  isBillingProviderEventStale,
  isSubscriptionBlockingClinicalAccess,
} from "../../src/modules/billing/billing-policy.js";
import {
  createBillingCheckoutIntent,
  linkBillingCheckoutIntentToProviderSubscription,
  resolveBillingCheckoutIntentForActivation,
} from "../../src/modules/billing/checkout-intent.js";
import {
  buildMercadoPagoPendingPreapprovalPayload,
  buildMercadoPagoPreapprovalPlanPayload,
  buildMercadoPagoProviderEvent,
  classifyMercadoPagoAccessToken,
  resolveMercadoPagoCheckoutRedirect,
} from "../../src/modules/billing/mercado-pago-contracts.js";
import type {
  BillingAuditSafeMetadata,
  BillingPlanCode,
  BillingProviderEvent,
  BillingSubscriptionSnapshot,
} from "../../src/modules/billing/types.js";

const ORGANIZATION_ID = "org_synthetic_trial_billing" as OrganizationId;
const PLAN_CODE = QUICKVET_STARTER_PLAN_CODE as BillingPlanCode;
const STARTED_AT = "2026-05-01T12:00:00.000Z" as ISODateTimeString;
const BEFORE_DAY_LIMIT = "2026-05-02T12:00:00.000Z" as ISODateTimeString;
const AFTER_DAY_LIMIT = "2026-05-08T12:00:00.000Z" as ISODateTimeString;
const EVENT_AT = "2026-05-03T15:00:00.000Z" as ISODateTimeString;

describe("trial and billing policies", () => {
  test("defines QuickVet MVP plans as Starter and Pro monthly prices", () => {
    const starter = INITIAL_BILLING_PLANS.find((plan) => plan.code === "starter_monthly");
    const pro = INITIAL_BILLING_PLANS.find((plan) => plan.code === "pro_monthly");

    assert.ok(starter);
    assert.ok(pro);
    assert.equal(INITIAL_BILLING_PLANS.length, 2);
    assert.equal(starter.displayName, "Starter");
    assert.equal(starter.amountCents, 3990);
    assert.equal(starter.currency, "BRL");
    assert.equal(starter.interval, "monthly");
    assert.equal(starter.active, true);
    assert.equal(pro.displayName, "Pro");
    assert.equal(pro.amountCents, 5990);
    assert.equal(pro.currency, "BRL");
    assert.equal(pro.interval, "monthly");
    assert.equal(pro.active, true);
  });

  test("builds Mercado Pago preapproval plan payloads for Starter and Pro", () => {
    const backUrl = "https://quick-vet-2.netlify.app/app/billing";
    const [starter, pro] = INITIAL_BILLING_PLANS;

    assert.ok(starter);
    assert.ok(pro);

    const starterPayload = buildMercadoPagoPreapprovalPlanPayload({
      plan: starter,
      backUrl,
    });
    const proPayload = buildMercadoPagoPreapprovalPlanPayload({
      plan: pro,
      backUrl,
    });

    assert.equal(starterPayload.reason, "QuickVet Pro Starter - assinatura mensal");
    assert.equal(starterPayload.auto_recurring.frequency, 1);
    assert.equal(starterPayload.auto_recurring.frequency_type, "months");
    assert.equal(starterPayload.auto_recurring.transaction_amount, 39.9);
    assert.equal(starterPayload.auto_recurring.currency_id, "BRL");
    assert.equal(starterPayload.back_url, backUrl);

    assert.equal(proPayload.reason, "QuickVet Pro - assinatura mensal");
    assert.equal(proPayload.auto_recurring.transaction_amount, 59.9);
    assert.equal(proPayload.auto_recurring.currency_id, "BRL");
  });

  test("builds a dynamic pending Mercado Pago preapproval with external reference", () => {
    const pro = INITIAL_BILLING_PLANS.find((plan) => plan.code === "pro_monthly");

    assert.ok(pro);

    const payload = buildMercadoPagoPendingPreapprovalPayload({
      plan: pro,
      payerEmail: "Cliente@Clinica.com.br",
      externalReference: "qv_checkout_intent_fixture",
      backUrl: "https://quick-vet-2.netlify.app/app/billing",
      preapprovalPlanId: "preapproval-plan-pro-fixture",
    });

    assert.equal(payload.reason, "QuickVet Pro - assinatura mensal");
    assert.equal(payload.preapproval_plan_id, "preapproval-plan-pro-fixture");
    assert.equal(payload.external_reference, "qv_checkout_intent_fixture");
    assert.equal(payload.payer_email, "cliente@clinica.com.br");
    assert.equal(payload.status, "pending");
    assert.equal(payload.auto_recurring.transaction_amount, 59.9);
    assert.equal(JSON.stringify(payload).includes("APP_USR"), false);
  });

  test("stores checkout intent as hashes and resolves it by provider subscription", async () => {
    const intent = await createBillingCheckoutIntent({
      planSlug: "pro",
      contactPhone: "+55 44 99909-1148",
      payerEmail: "cliente@clinica.com.br",
      customerName: "Clinica Modelo",
      createdAt: EVENT_AT,
      salt: "unit-test-checkout-intent-salt",
    });

    assert.equal(intent.planCode, "pro_monthly");
    assert.equal(intent.contactLast4, "1148");
    assert.equal(intent.contactHash.includes("999091148"), false);
    assert.equal(intent.payerEmailHash.includes("cliente"), false);
    assert.equal(intent.customerNameHash.includes("Clinica"), false);

    const linked = await linkBillingCheckoutIntentToProviderSubscription({
      intentId: intent.intentId,
      providerSubscriptionId: "preapproval-provider-id-fixture",
      linkedAt: EVENT_AT,
      salt: "unit-test-checkout-intent-salt",
    });
    const resolved = await resolveBillingCheckoutIntentForActivation({
      providerSubscriptionId: "preapproval-provider-id-fixture",
      salt: "unit-test-checkout-intent-salt",
    });

    assert.equal(linked?.status, "provider_subscription_created");
    assert.equal(resolved?.intentId, intent.intentId);
    assert.equal(resolved?.contactHash, intent.contactHash);
  });

  test("resolves Mercado Pago checkout redirects without exposing access tokens", () => {
    const starterDecision = resolveMercadoPagoCheckoutRedirect({
      planSlug: "starter",
      starterPlanId: "starter-plan-id",
      proPlanId: "pro-plan-id",
    });
    const missingDecision = resolveMercadoPagoCheckoutRedirect({
      planSlug: "pro",
      starterPlanId: "starter-plan-id",
    });
    const unsupportedDecision = resolveMercadoPagoCheckoutRedirect({
      planSlug: "enterprise",
      starterPlanId: "starter-plan-id",
      proPlanId: "pro-plan-id",
    });

    assert.equal(starterDecision.ok, true);
    assert.equal(starterDecision.status, "ready");
    assert.equal(starterDecision.planCode, "starter_monthly");
    assert.equal(
      starterDecision.redirectUrl,
      "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=starter-plan-id",
    );
    assert.deepEqual(starterDecision.missingConfig, []);
    assert.equal(starterDecision.safeMetadata.plan_id_configured, true);

    assert.equal(missingDecision.ok, false);
    assert.equal(missingDecision.status, "missing_plan_id");
    assert.deepEqual(missingDecision.missingConfig, ["MERCADO_PAGO_PRO_PLAN_ID"]);
    assert.equal(missingDecision.safeMetadata.plan_id_configured, false);

    assert.equal(unsupportedDecision.ok, false);
    assert.equal(unsupportedDecision.status, "unsupported_plan");
    assert.equal(unsupportedDecision.safeMetadata.plan_supported, false);
    assert.equal(JSON.stringify(starterDecision).includes("APP_USR"), false);
  });

  test("classifies Mercado Pago access token shape before live preapproval calls", () => {
    assert.equal(classifyMercadoPagoAccessToken(undefined), "missing");
    assert.equal(classifyMercadoPagoAccessToken(""), "missing");
    assert.equal(classifyMercadoPagoAccessToken("APP_USR-synthetic-production-token"), "production_access_token");
    assert.equal(classifyMercadoPagoAccessToken("TEST-synthetic-sandbox-token"), "test_access_token");
    assert.equal(classifyMercadoPagoAccessToken("public-key-or-short-token"), "unexpected_shape");
  });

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

  test("keeps Mercado Pago checkout pending as billing-only until approval arrives", () => {
    const subscription = buildSubscription({
      status: "past_due",
      pastDueAt: STARTED_AT,
    });
    const trial = createBillingTrialSnapshot({
      organizationId: ORGANIZATION_ID,
      startedAt: STARTED_AT,
      countedMessages: 30,
    });
    const event = buildMercadoPagoProviderEvent({
      providerEventId: "evt synthetic mercado pago pending 001",
      eventType: "payment",
      receivedAt: EVENT_AT,
      occurredAt: EVENT_AT,
      organizationId: ORGANIZATION_ID,
      providerSubscriptionId: "sub synthetic mercado pago pending 001",
      paymentStatus: "pending",
      planCode: PLAN_CODE,
      amountCents: 0,
      currency: "BRL",
      signaturePresent: true,
      deliveryAttempt: 1,
    });

    const application = applyBillingProviderEvent({
      subscription,
      trial,
      event,
      processedIdempotencyKeys: [],
      now: EVENT_AT,
    });

    assert.equal(event.action, "payment_pending");
    assert.equal(application.accepted, true);
    assert.equal(application.outcome, "pending_subscription");
    assert.equal(application.nextSubscription.status, "pending_subscription");
    assert.equal(application.accessDecision.allowed, false);
    assert.equal(application.accessDecision.reason, "subscription_pending");
    assert.equal(application.accessDecision.allowBillingAccess, true);
    assert.equal(application.accessDecision.canViewHistory, true);
    assert.equal(application.accessDecision.blockClinicalInteractions, true);
    assert.equal(isSubscriptionBlockingClinicalAccess("pending_subscription"), true);
    assertBillingMetadataOmitsRawProviderReferences(application.auditSafeMetadata, event);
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
    assertHashValue(
      application.idempotency.auditSafeMetadata,
      "provider_event_id_hash",
      "qvhash_v1_provider_event_",
    );
    assertHashValue(
      application.idempotency.auditSafeMetadata,
      "idempotency_key_hash",
      "qvhash_v1_idempotency_",
    );
    assertBillingMetadataOmitsRawProviderReferences(application.idempotency.auditSafeMetadata, event);
    assertBillingMetadataOmitsRawProviderReferences(application.auditSafeMetadata, event);
    assert.strictEqual(application.nextSubscription, subscription);
    assert.strictEqual(application.nextTrial, trial);
    assert.deepEqual(application.nextSubscription, application.previousSubscription);
    assert.deepEqual(application.nextTrial, application.previousTrial);
    assert.equal(application.nextSubscription.status, "past_due");
    assert.equal(application.nextTrial.status, "active");
  });

  test("ignores stale Mercado Pago events that occurred before the latest subscription transition", () => {
    const subscription = buildSubscription({
      status: "active",
      lastPaymentApprovedAt: EVENT_AT,
    });
    const trial = {
      ...createBillingTrialSnapshot({
        organizationId: ORGANIZATION_ID,
        startedAt: STARTED_AT,
        countedMessages: 30,
        status: "converted",
      }),
      convertedAt: EVENT_AT,
    };
    const staleRejectedEvent = buildMercadoPagoProviderEvent({
      providerEventId: "evt synthetic mercado pago stale rejected 001",
      eventType: "payment",
      receivedAt: "2026-05-04T10:00:00.000Z" as ISODateTimeString,
      occurredAt: BEFORE_DAY_LIMIT,
      organizationId: ORGANIZATION_ID,
      providerSubscriptionId: "sub synthetic mercado pago stale 001",
      paymentStatus: "rejected",
      planCode: PLAN_CODE,
      amountCents: 0,
      currency: "BRL",
      signaturePresent: true,
      deliveryAttempt: 1,
    });

    assert.equal(
      isBillingProviderEventStale({ subscription, event: staleRejectedEvent }),
      true,
    );

    const application = applyBillingProviderEvent({
      subscription,
      trial,
      event: staleRejectedEvent,
      processedIdempotencyKeys: [],
      now: "2026-05-04T10:00:00.000Z" as ISODateTimeString,
    });

    assert.equal(staleRejectedEvent.action, "payment_rejected");
    assert.equal(application.accepted, false);
    assert.equal(application.outcome, "stale_ignored");
    assert.equal(application.idempotency.status, "ignored");
    assert.equal(application.accessDecision.allowed, true);
    assert.equal(application.accessDecision.reason, "subscription_active");
    assert.strictEqual(application.nextSubscription, subscription);
    assert.strictEqual(application.nextTrial, trial);
    assert.equal(application.nextSubscription.status, "active");
    assert.equal(application.nextTrial.status, "converted");
    assertBillingMetadataOmitsRawProviderReferences(application.auditSafeMetadata, staleRejectedEvent);
    assert.equal(application.auditSafeMetadata.outcome, "stale_event_ignored");
  });

  test("does not mark events without occurredAt as stale based only on delivery time", () => {
    const subscription = buildSubscription({
      status: "active",
      lastPaymentApprovedAt: EVENT_AT,
    });
    const eventWithoutOccurrence = buildProviderEvent({
      action: "subscription_updated",
      receivedAt: "2026-05-01T11:00:00.000Z" as ISODateTimeString,
      occurredAt: undefined,
    });

    assert.equal(
      isBillingProviderEventStale({ subscription, event: eventWithoutOccurrence }),
      false,
    );
  });

  test("uses tenant-scoped hashes for billing audit metadata while preserving internal idempotency", () => {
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
      providerSubscriptionId: createProviderSubscriptionId("sub synthetic 002"),
    });

    const application = applyBillingProviderEvent({
      subscription,
      trial,
      event,
      processedIdempotencyKeys: [],
      now: EVENT_AT,
    });

    assert.equal(application.accepted, true);
    assert.equal(application.idempotency.key, event.idempotencyKey);
    assert.equal(application.idempotency.providerEventId, event.providerEventId);
    assertHashValue(
      application.auditSafeMetadata,
      "provider_event_id_hash",
      "qvhash_v1_provider_event_",
    );
    assertHashValue(
      application.auditSafeMetadata,
      "idempotency_key_hash",
      "qvhash_v1_idempotency_",
    );
    assertHashValue(
      application.nextSubscription.auditSafeMetadata,
      "last_provider_event_id_hash",
      "qvhash_v1_provider_event_",
    );
    assertHashValue(
      application.nextTrial.auditSafeMetadata,
      "converted_by_provider_event_id_hash",
      "qvhash_v1_provider_event_",
    );
    assertBillingMetadataOmitsRawProviderReferences(application.auditSafeMetadata, event);
    assertBillingMetadataOmitsRawProviderReferences(
      application.nextSubscription.auditSafeMetadata,
      event,
    );
    assertBillingMetadataOmitsRawProviderReferences(application.nextTrial.auditSafeMetadata, event);
  });

  test("Mercado Pago contract builds provider-free hash metadata without raw provider ids", () => {
    const event = buildMercadoPagoProviderEvent({
      providerEventId: "evt synthetic mercado pago 001",
      eventType: "payment",
      receivedAt: EVENT_AT,
      occurredAt: EVENT_AT,
      organizationId: ORGANIZATION_ID,
      providerSubscriptionId: "sub synthetic mercado pago 001",
      paymentStatus: "approved",
      planCode: PLAN_CODE,
      amountCents: 0,
      currency: "BRL",
      signaturePresent: true,
      deliveryAttempt: 1,
    });

    assert.equal(event.provider, "mercado_pago");
    assert.equal(event.action, "payment_approved");
    assertHashValue(
      event.auditSafeMetadata,
      "provider_event_id_hash",
      "qvhash_v1_provider_event_",
    );
    assertHashValue(event.auditSafeMetadata, "idempotency_key_hash", "qvhash_v1_idempotency_");
    assertBillingMetadataOmitsRawProviderReferences(event.auditSafeMetadata, event);
  });

  test("redacts unsafe billing metadata keys and keeps only safe scalar metadata", () => {
    const metadata = createBillingAuditSafeMetadata({
      billing_event: "synthetic-payment-approved",
      retry_count: 1,
      provider_free: true,
      null_marker: null,
      outcome: "https://fixture.example.test/checkout",
      provider_event_id: "evt_raw_should_not_appear",
      idempotency_key: "idem_raw_should_not_appear",
      last_provider_event_id: "evt_last_raw_should_not_appear",
      converted_by_provider_event_id: "evt_converted_raw_should_not_appear",
      provider_event_id_hash: "https://fixture.example.test/event-hash",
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
      provider_event_id_hash: "[redacted:unsafe_string]",
    });
    assert.equal("provider_event_id" in metadata, false);
    assert.equal("idempotency_key" in metadata, false);
    assert.equal("last_provider_event_id" in metadata, false);
    assert.equal("converted_by_provider_event_id" in metadata, false);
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

function assertHashValue(
  metadata: BillingAuditSafeMetadata | undefined,
  key: string,
  prefix: string,
): void {
  const value = metadata?.[key];

  if (typeof value !== "string") {
    assert.fail(`Expected ${key} to be a string hash.`);
  }

  assert.match(value, new RegExp(`^${prefix}`));
}

function assertBillingMetadataOmitsRawProviderReferences(
  metadata: BillingAuditSafeMetadata | undefined,
  event: Pick<BillingProviderEvent, "providerEventId" | "idempotencyKey">,
): void {
  const serialized = JSON.stringify(metadata ?? {});

  assert.equal(serialized.includes(event.providerEventId), false);
  assert.equal(serialized.includes(event.idempotencyKey), false);
  assert.equal(serialized.includes("provider_event_id\""), false);
  assert.equal(serialized.includes("idempotency_key\""), false);
  assert.equal(serialized.includes("last_provider_event_id\""), false);
  assert.equal(serialized.includes("converted_by_provider_event_id\""), false);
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
