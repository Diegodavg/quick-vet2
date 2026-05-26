import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  planWhatsAppTenantAccessRepositoryRead,
  WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppTenantAccessRepositoryReadRequest,
  WhatsAppTenantAccessRepositoryStatus,
} from "../../src/modules/whatsapp/index.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const RECEIVED_AT = "2026-05-26T18:45:00.000Z" as ISODateTimeString;

describe("WhatsApp tenant access repository contract", () => {
  test("accepts a read-only provider-free tenant access plan", () => {
    const plan = planWhatsAppTenantAccessRepositoryRead(validRequest());

    assert.equal(plan.version, WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION);
    assert.equal(plan.status, "ready_for_repository_read");
    assert.equal(plan.ready, true);
    assert.equal(plan.providerFree, true);
    assert.equal(plan.readOnly, true);
    assert.equal(plan.externalApiCalled, false);
    assert.equal(plan.databaseCalled, false);
    assert.equal(plan.writesAllowed, false);
    assert.equal(plan.repositoryMethod, "whatsappTenantAccessRepository.resolveAccessContext");
    assert.equal(plan.outputContract.rawPhoneAllowed, false);
    assert.equal(plan.outputContract.rawMessageAllowed, false);
    assert.equal(plan.outputContract.rawProviderPayloadAllowed, false);
    assert.equal(plan.outputContract.paymentDataAllowed, false);
    assert.equal(plan.outputContract.secretAllowed, false);
    assert.equal(plan.safeSummary.lookupKind, "server_normalized_phone");
    assert.equal(plan.safeSummary.lookupValuePresent, true);
    assert.equal(plan.safeSummary.rawLookupValueLogged, false);
    assert.equal(JSON.stringify(plan.safeSummary).includes("5544999091148"), false);
  });

  test("blocks missing lookup correlation and idempotency before repository read", () => {
    assertStatus(
      validRequest({
        lookup: {
          kind: "server_normalized_phone",
          value: "",
        },
      }),
      "blocked_missing_lookup",
    );
    assertStatus(
      validRequest({
        correlationId: undefined,
      }),
      "blocked_missing_correlation",
    );
    assertStatus(
      validRequest({
        idempotencyKeyHash: undefined,
      }),
      "blocked_missing_idempotency",
    );
  });

  test("blocks raw payload clinical text mutation and external runtime requests", () => {
    assertStatus(
      validRequest({
        rawProviderPayloadPresent: true,
      }),
      "blocked_raw_payload",
    );
    assertStatus(
      validRequest({
        rawClinicalTextPresent: true,
      }),
      "blocked_raw_payload",
    );
    assertStatus(
      validRequest({
        writeRequested: true,
      }),
      "blocked_mutation_requested",
    );
    assertStatus(
      validRequest({
        externalRuntimeRequested: true,
      }),
      "blocked_external_runtime_requested",
    );
  });

  test("blocks unsafe lookup values without echoing the value in safe summary", () => {
    const tokenLikeValue = "Bearer synthetic-token-that-should-never-be-accepted";
    const plan = planWhatsAppTenantAccessRepositoryRead(
      validRequest({
        lookup: {
          kind: "provider_contact_id",
          value: tokenLikeValue,
        },
      }),
    );

    assert.equal(plan.status, "blocked_unsafe_lookup_value");
    assert.equal(plan.ready, false);
    assert.equal(JSON.stringify(plan.safeSummary).includes(tokenLikeValue), false);
    assert.ok(
      plan.requiredActions.some((action) => action.includes("unsafe lookup")),
    );
  });

  test("keeps blockers from creating output data or side effects", () => {
    const plan = planWhatsAppTenantAccessRepositoryRead(
      validRequest({
        writeRequested: true,
      }),
    );

    assert.equal(plan.ready, false);
    assert.deepEqual(plan.outputContract.contactCandidates, []);
    assert.equal(plan.outputContract.billingAccess, undefined);
    assert.equal(plan.externalApiCalled, false);
    assert.equal(plan.databaseCalled, false);
    assert.equal(plan.writesAllowed, false);
    assert.ok(plan.limitations.some((item) => item.includes("must not return raw phone")));
  });
});

function assertStatus(
  request: WhatsAppTenantAccessRepositoryReadRequest,
  expected: WhatsAppTenantAccessRepositoryStatus,
): void {
  const plan = planWhatsAppTenantAccessRepositoryRead(request);

  assert.equal(plan.status, expected);
  assert.equal(plan.ready, false);
  assert.ok(plan.requiredActions.length > 0);
}

function validRequest(
  overrides: Partial<WhatsAppTenantAccessRepositoryReadRequest> = {},
): WhatsAppTenantAccessRepositoryReadRequest {
  return {
    lookup: {
      kind: "server_normalized_phone",
      value: "5544999091148",
    },
    receivedAt: RECEIVED_AT,
    correlationId: "correlation_whatsapp_access_repository",
    idempotencyKeyHash: "qvhash_v1_idempotency_synthetic",
    providerMessageIdHash: "qvhash_v1_provider_message_synthetic",
    requestedCapability: "triage",
    includeContactCandidates: true,
    includeBillingSnapshot: true,
    includeClinicalProfile: true,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    writeRequested: false,
    externalRuntimeRequested: false,
    ...overrides,
  };
}
