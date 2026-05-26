import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultWhatsAppRuntimeAccessBridge,
  buildDefaultWhatsAppTrialUsageRepositoryWriteRequest,
  buildWhatsAppAccessPacket,
  buildWhatsAppRuntimeAccessBridge,
  decideOfficialWhatsAppPilotContactAccess,
  decideWhatsAppTrialUsage,
  evaluateWhatsAppTrialUsageRepositoryContract,
  planWhatsAppTenantAccessRepositoryRead,
  resolveOfficialWhatsAppRuntimeConfig,
  resolveWhatsAppContact,
  WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";
import type {
  OfficialWhatsAppRuntimeSafeStatus,
  WhatsAppContactCandidate,
  WhatsAppRuntimeAccessBridgeInput,
} from "../../src/modules/whatsapp/index.js";

const ORG_ID = "org_runtime_access_bridge_test" as OrganizationId;
const USER_ID = "user_runtime_access_bridge_test" as UserId;
const OCCURRED_AT = "2026-05-26T22:00:00.000Z" as ISODateTimeString;
const RAW_PHONE = "+55 (44) 99909-1148";
const RAW_CLINICAL_TEXT = "animal com dor intensa e vomito";
const RAW_PROVIDER_PAYLOAD = "{\"messages\":[{\"from\":\"5544999091148\"}]}";
const RAW_PAYMENT = "mercado-pago-provider-payload";

describe("WhatsApp runtime access bridge", () => {
  test("returns a controlled pilot ready counted dry-run without broad customer readiness", () => {
    const bridge = buildDefaultWhatsAppRuntimeAccessBridge({
      officialStatus: readyOfficialStatus({ sendEnabled: true }),
    });
    const serialized = JSON.stringify(bridge);

    assert.equal(bridge.version, WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION);
    assert.equal(bridge.status, "dry_run_ready_counted");
    assert.equal(bridge.tenantDryRunReady, true);
    assert.equal(bridge.controlledPilotReady, true);
    assert.equal(bridge.realCustomerReady, false);
    assert.equal(bridge.safeSummary.realCustomerReady, false);
    assert.equal(bridge.safeSummary.rawContactLogged, false);
    assert.equal(serialized.includes("90000"), false);
  });

  test("keeps tenant dry-run ready but blocks live pilot when sending is disabled", () => {
    const bridge = buildDefaultWhatsAppRuntimeAccessBridge({
      officialStatus: readyOfficialStatus({ sendEnabled: false }),
    });

    assert.equal(bridge.status, "dry_run_ready_send_disabled");
    assert.equal(bridge.tenantDryRunReady, true);
    assert.equal(bridge.controlledPilotReady, false);
    assert.ok(
      bridge.requiredActions.some((action) =>
        action.includes("WHATSAPP_SEND_ENABLED"),
      ),
    );
  });

  test("blocks provider config before claiming runtime readiness", () => {
    const bridge = buildDefaultWhatsAppRuntimeAccessBridge({
      officialStatus: resolveOfficialWhatsAppRuntimeConfig({}).safeStatus,
    });

    assert.equal(bridge.status, "blocked_provider_config");
    assert.equal(bridge.tenantDryRunReady, false);
    assert.equal(bridge.controlledPilotReady, false);
    assert.equal(bridge.safeSummary.providerProductionReady, false);
    assert.ok(bridge.requiredActions.some((action) => action.includes("configuration")));
  });

  test("reports non-counted usage as dry-run ready without creating real customer readiness", () => {
    const bridge = buildDefaultWhatsAppRuntimeAccessBridge({
      officialStatus: readyOfficialStatus({ sendEnabled: true }),
      usageKind: "ASSISTANT_REPLY",
    });

    assert.equal(bridge.status, "dry_run_ready_non_counted");
    assert.equal(bridge.tenantDryRunReady, true);
    assert.equal(bridge.controlledPilotReady, true);
    assert.equal(bridge.projections.repository.decision, "usage_repository_skipped");
    assert.equal(bridge.safeSummary.usageCounted, false);
    assert.equal(bridge.realCustomerReady, false);
  });

  test("blocks tenant access repository failures before access or usage readiness is promoted", () => {
    const input = readyBridgeInput();
    const bridge = buildWhatsAppRuntimeAccessBridge({
      ...input,
      tenantAccessPlan: planWhatsAppTenantAccessRepositoryRead({
        lookup: {
          kind: "phone_lookup_hash",
          value: "",
        },
        receivedAt: OCCURRED_AT,
        correlationId: "correlation_runtime_access_bridge",
        idempotencyKeyHash: "qvhash_v1_idempotency_runtime_access_bridge",
        providerMessageIdHash: "qvhash_v1_provider_runtime_access_bridge",
        requestedCapability: "triage",
        includeContactCandidates: true,
        includeBillingSnapshot: true,
        includeClinicalProfile: true,
      }),
    });

    assert.equal(bridge.status, "blocked_tenant_access_repository");
    assert.equal(bridge.tenantDryRunReady, false);
    assert.ok(bridge.requiredActions.some((action) => action.includes("lookup")));
  });

  test("blocks usage repository must-ask states and never echoes unsafe evidence", () => {
    const input = readyBridgeInput();
    const bridge = buildWhatsAppRuntimeAccessBridge({
      ...input,
      usageRepositoryResult: evaluateWhatsAppTrialUsageRepositoryContract({
        ...buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(input.usageDecision),
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
        localEvidence: [
          RAW_PHONE,
          RAW_CLINICAL_TEXT,
          RAW_PROVIDER_PAYLOAD,
          RAW_PAYMENT,
        ],
      }),
    });
    const serialized = JSON.stringify(bridge);

    assert.equal(bridge.status, "blocked_user_approval_required");
    assert.equal(bridge.mustAskUserNow, true);
    assert.equal(bridge.canContinueLocally, false);
    for (const unsafe of [
      RAW_PHONE,
      RAW_CLINICAL_TEXT,
      RAW_PROVIDER_PAYLOAD,
      RAW_PAYMENT,
    ]) {
      assert.equal(serialized.includes(unsafe), false);
    }
  });
});

function readyBridgeInput(): WhatsAppRuntimeAccessBridgeInput {
  const tenantAccessPlan = planWhatsAppTenantAccessRepositoryRead({
    lookup: {
      kind: "phone_lookup_hash",
      value: "qvhash_v1_phone_lookup_runtime_access_bridge",
    },
    receivedAt: OCCURRED_AT,
    correlationId: "correlation_runtime_access_bridge",
    idempotencyKeyHash: "qvhash_v1_idempotency_runtime_access_bridge",
    providerMessageIdHash: "qvhash_v1_provider_runtime_access_bridge",
    requestedCapability: "triage",
    includeContactCandidates: true,
    includeBillingSnapshot: true,
    includeClinicalProfile: true,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    writeRequested: false,
    externalRuntimeRequested: false,
  });
  const accessPacket = buildWhatsAppAccessPacket({
    replyable: true,
    pilotContactAccess: decideOfficialWhatsAppPilotContactAccess({
      contactPhone: RAW_PHONE,
      allowedContacts: "5500000000000",
    }),
    contactResolution: resolveWhatsAppContact({
      contactPhone: RAW_PHONE,
      candidates: [veterinarianCandidate()],
    }),
    billingAccess: billingAccess(),
    requestedCapability: "triage",
    referral: {
      requiresImmediateReferral: false,
      source: "unknown",
      flags: [],
    },
  });
  const usageDecision = decideWhatsAppTrialUsage({
    organizationId: ORG_ID,
    trialAccountId: "trial_account_runtime_access_bridge",
    actorUserId: USER_ID,
    idempotencyKeyHash: "qvhash_v1_idempotency_runtime_access_bridge",
    providerMessageIdHash: "qvhash_v1_provider_runtime_access_bridge",
    accessPacket,
    usageKind: "USER_TEXT",
    direction: "inbound",
    mediaKind: "text",
    isUserInitiated: true,
    isDuplicateDelivery: false,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    currentCount: 2,
    messageLimit: 30,
  });
  const usageRepositoryResult = evaluateWhatsAppTrialUsageRepositoryContract({
    ...buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(usageDecision),
    occurredAt: OCCURRED_AT,
    organizationId: ORG_ID,
    trialAccountId: "trial_account_runtime_access_bridge",
    actorUserId: USER_ID,
    correlationId: "correlation_runtime_access_bridge",
    idempotencyKeyHash: "qvhash_v1_idempotency_runtime_access_bridge",
    providerMessageIdHash: "qvhash_v1_provider_runtime_access_bridge",
  });

  return {
    officialStatus: readyOfficialStatus({ sendEnabled: true }),
    tenantAccessPlan,
    accessPacket,
    usageDecision,
    usageRepositoryResult,
  };
}

function readyOfficialStatus(input: {
  readonly sendEnabled: boolean;
}): OfficialWhatsAppRuntimeSafeStatus {
  return resolveOfficialWhatsAppRuntimeConfig({
    WHATSAPP_ACCESS_TOKEN: "synthetic-access-token",
    WHATSAPP_APP_SECRET: "synthetic-app-secret",
    WHATSAPP_BUSINESS_ACCOUNT_ID: "synthetic-business-account-id",
    WHATSAPP_PHONE_NUMBER_ID: "synthetic-phone-number-id",
    WHATSAPP_PUBLIC_WEBHOOK_URL:
      "https://quick-vet-2.netlify.app/api/whatsapp/official/webhook",
    WHATSAPP_SEND_ENABLED: input.sendEnabled ? "true" : "false",
    WHATSAPP_VERIFY_TOKEN: "synthetic-verify-token",
    WHATSAPP_PILOT_ALLOWED_CONTACTS: "5544999091148",
  }).safeStatus;
}

function veterinarianCandidate(): WhatsAppContactCandidate {
  return {
    contactId: "contact_runtime_access_bridge",
    phoneNumber: RAW_PHONE,
    organizationId: ORG_ID,
    userId: USER_ID,
    contactKind: "professional_user",
    organizationStatus: "active",
    membershipRole: "clinician",
    membershipStatus: "active",
    clinicalProfile: {
      type: "veterinarian",
      validationStatus: "approved",
      accessMode: "professional",
    },
  };
}

function billingAccess(): BillingClinicalAccessDecision {
  return {
    allowed: true,
    reason: "trial_active",
    subscriptionStatus: "trialing",
    trialStatus: "active",
    preserveHistory: true,
    allowBillingAccess: true,
    canViewHistory: true,
    canManageBilling: true,
    blockClinicalInteractions: false,
    requiredActions: [],
    limitations: [],
    auditSafeMetadata: {},
  };
}
