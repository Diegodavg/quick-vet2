import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildCommercialReadinessSnapshot,
  buildDefaultCommercialReadinessSnapshot,
} from "../../src/modules/commercial/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/types.js";

const BLOCKED_ACCESS: BillingClinicalAccessDecision = {
  allowed: false,
  reason: "subscription_canceled",
  trialStatus: "expired_by_messages",
  subscriptionStatus: "canceled",
  preserveHistory: true,
  allowBillingAccess: true,
  canViewHistory: true,
  canManageBilling: true,
  blockClinicalInteractions: true,
  requiredActions: ["Activate a paid subscription."],
  limitations: ["Canceled subscription denies new clinical interactions."],
  auditSafeMetadata: {},
};

const ALLOWED_ACCESS: BillingClinicalAccessDecision = {
  ...BLOCKED_ACCESS,
  allowed: true,
  reason: "subscription_active",
  subscriptionStatus: "active",
  trialStatus: "converted",
  blockClinicalInteractions: false,
  requiredActions: [],
  limitations: [],
};

describe("commercial readiness runtime", () => {
  test("allows closed beta while public subscription sale remains blocked", () => {
    const snapshot = buildDefaultCommercialReadinessSnapshot();

    assert.equal(snapshot.canSellClosedBeta, true);
    assert.equal(snapshot.canSellPublicSubscription, false);
    assert.equal(snapshot.recommendedSalesMotion, "closed_beta_manual");
    assert.equal(snapshot.billingAccessDecision.allowBillingAccess, true);
    assert.equal(snapshot.billingAccessDecision.blockClinicalInteractions, true);
    assert.ok(snapshot.blockedPublicSaleReasons.some((reason) => reason.includes("Mercado Pago")));
    assert.ok(snapshot.nextActions.some((action) => action.includes("beta fechado")));
    assert.equal(JSON.stringify(snapshot).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("allows public subscription only when every required runtime gate is ready", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: true,
      whatsappSendEnabled: true,
      landingPublished: true,
      authRuntimeReady: true,
      organizationRuntimeReady: true,
      trialRuntimeReady: true,
      billingRuntimeReady: true,
      persistenceRuntimeReady: true,
      auditRuntimeReady: true,
      legalClinicalApproved: true,
      billingAccessDecision: ALLOWED_ACCESS,
    });

    assert.equal(snapshot.canSellClosedBeta, true);
    assert.equal(snapshot.canSellPublicSubscription, true);
    assert.equal(snapshot.recommendedSalesMotion, "public_subscription_ready");
    assert.deepEqual(snapshot.blockedPublicSaleReasons, []);
    assert.equal(snapshot.billingAccessDecision.allowed, true);
  });

  test("blocks any selling when WhatsApp pilot is not ready", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: false,
      whatsappSendEnabled: false,
      landingPublished: true,
      authRuntimeReady: false,
      organizationRuntimeReady: false,
      trialRuntimeReady: false,
      billingRuntimeReady: false,
      persistenceRuntimeReady: false,
      auditRuntimeReady: false,
      legalClinicalApproved: false,
      billingAccessDecision: BLOCKED_ACCESS,
    });

    assert.equal(snapshot.canSellClosedBeta, false);
    assert.equal(snapshot.canSellPublicSubscription, false);
    assert.equal(snapshot.recommendedSalesMotion, "public_subscription_blocked");
    assert.ok(snapshot.summary.includes("Ainda nao vender"));
  });
});
