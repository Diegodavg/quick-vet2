import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultWhatsAppRuntimeAccessBridge,
  projectWhatsAppRuntimeReadiness,
  resolveOfficialWhatsAppRuntimeConfig,
  WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION,
} from "../../src/modules/whatsapp/index.js";

describe("WhatsApp runtime readiness projection", () => {
  test("projects controlled pilot readiness while keeping public sale blocked", () => {
    const projection = projectWhatsAppRuntimeReadiness(
      buildDefaultWhatsAppRuntimeAccessBridge({
        officialStatus: readyStatus(true),
      }),
    );

    assert.equal(projection.version, WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION);
    assert.equal(projection.status, "controlled_pilot_ready");
    assert.equal(projection.safeSummary.controlledPilotReady, true);
    assert.equal(projection.safeSummary.tenantDryRunReady, true);
    assert.equal(projection.safeSummary.realCustomerReady, false);
    assert.equal(projection.safeSummary.publicSaleBlocked, true);
    assert.equal(projection.publicSaleStatus, "blocked_until_real_persistence_billing_auth_and_approvals");
    assert.ok(projection.metrics.some((metric) => metric.label === "Venda aberta" && metric.value === "Bloqueada"));
    assert.ok(projection.blockers.some((blocker) => blocker.label === "Persistencia real"));
  });

  test("projects tenant dry-run readiness when send gate is disabled", () => {
    const projection = projectWhatsAppRuntimeReadiness(
      buildDefaultWhatsAppRuntimeAccessBridge({
        officialStatus: readyStatus(false),
      }),
    );

    assert.equal(projection.status, "tenant_dry_run_ready");
    assert.equal(projection.safeSummary.controlledPilotReady, false);
    assert.equal(projection.safeSummary.tenantDryRunReady, true);
    assert.ok(projection.blockers.some((blocker) => blocker.label === "Piloto WhatsApp"));
  });

  test("projects blocked status without echoing secrets or raw contact data", () => {
    const projection = projectWhatsAppRuntimeReadiness(
      buildDefaultWhatsAppRuntimeAccessBridge({
        officialStatus: resolveOfficialWhatsAppRuntimeConfig({
          WHATSAPP_ACCESS_TOKEN: "synthetic-secret-token",
          WHATSAPP_PILOT_ALLOWED_CONTACTS: "5544999091148",
        }).safeStatus,
      }),
    );
    const serialized = JSON.stringify(projection);

    assert.equal(projection.status, "blocked");
    assert.equal(projection.safeSummary.controlledPilotReady, false);
    assert.equal(projection.safeSummary.rawContactLogged, false);
    assert.equal(serialized.includes("synthetic-secret-token"), false);
    assert.equal(serialized.includes("5544999091148"), false);
  });
});

function readyStatus(sendEnabled: boolean) {
  return resolveOfficialWhatsAppRuntimeConfig({
    WHATSAPP_ACCESS_TOKEN: "synthetic-access-token",
    WHATSAPP_APP_SECRET: "synthetic-app-secret",
    WHATSAPP_BUSINESS_ACCOUNT_ID: "synthetic-business-account-id",
    WHATSAPP_PHONE_NUMBER_ID: "synthetic-phone-number-id",
    WHATSAPP_PUBLIC_WEBHOOK_URL:
      "https://quick-vet-2.netlify.app/api/whatsapp/official/webhook",
    WHATSAPP_SEND_ENABLED: sendEnabled ? "true" : "false",
    WHATSAPP_VERIFY_TOKEN: "synthetic-verify-token",
    WHATSAPP_PILOT_ALLOWED_CONTACTS: "5544999091148",
  }).safeStatus;
}
