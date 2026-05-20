import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_FREE_TENANT_SCOPED_HASH_BOUNDARY,
  createTenantScopedReferenceHash,
  evaluateTenantScopedReferenceHash,
} from "../../src/modules/core/tenant-scoped-hash.js";
import type { OrganizationId } from "../../src/modules/core/types.js";

const ORG_A = "org_hash_fixture_a" as OrganizationId;
const ORG_B = "org_hash_fixture_b" as OrganizationId;
const SALT = "provider-free-test-salt-material";
const SALT_VERSION = "test_salt_v1";

describe("tenant-scoped reference hash", () => {
  test("keeps the helper provider-free database-free network-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_TENANT_SCOPED_HASH_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      networkRequired: false,
      realDataRequired: false,
      deterministicOnly: true,
    });
  });

  test("creates stable hashes inside the same tenant kind salt and reference", () => {
    const first = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "provider_message",
      rawReference: "wamid-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });
    const second = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "provider_message",
      rawReference: " wamid-fixture-001 ",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });

    assert.equal(first.value, second.value);
    assert.equal(first.version, "tenant_scoped_hash_v1");
    assert.equal(first.referenceKind, "provider_message");
    assert.equal(first.organizationId, ORG_A);
    assert.equal(first.rawReferenceIncluded, false);
    assert.equal(first.saltMaterialIncluded, false);
    assert.equal(JSON.stringify(first).includes("wamid-fixture-001"), false);
    assert.equal(JSON.stringify(first).includes(SALT), false);
  });

  test("separates tenants namespaces and salt versions", () => {
    const base = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "provider_event",
      rawReference: "evt-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });
    const otherTenant = createTenantScopedReferenceHash({
      organizationId: ORG_B,
      referenceKind: "provider_event",
      rawReference: "evt-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });
    const otherKind = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "idempotency",
      rawReference: "evt-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });
    const otherSalt = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "provider_event",
      rawReference: "evt-fixture-001",
      saltVersion: "test_salt_v2",
      saltMaterial: "provider-free-test-salt-material-v2",
    });

    assert.notEqual(base.value, otherTenant.value);
    assert.notEqual(base.value, otherKind.value);
    assert.notEqual(base.value, otherSalt.value);
  });

  test("creates tenant-scoped hashes for support ticket technical references", () => {
    const first = createTenantScopedReferenceHash({
      organizationId: ORG_A,
      referenceKind: "support_ticket",
      rawReference: "ticket-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });
    const otherTenant = createTenantScopedReferenceHash({
      organizationId: ORG_B,
      referenceKind: "support_ticket",
      rawReference: "ticket-fixture-001",
      saltVersion: SALT_VERSION,
      saltMaterial: SALT,
    });

    assert.match(first.value, /^qvhash_v1_support_ticket_/);
    assert.equal(first.referenceKind, "support_ticket");
    assert.equal(first.rawReferenceIncluded, false);
    assert.equal(JSON.stringify(first).includes("ticket-fixture-001"), false);
    assert.notEqual(first.value, otherTenant.value);
  });

  test("fails closed without tenant kind salt or reference", () => {
    assert.equal(
      evaluateTenantScopedReferenceHash({
        organizationId: "" as OrganizationId,
        referenceKind: "file",
        rawReference: "file-fixture-001",
        saltVersion: SALT_VERSION,
        saltMaterial: SALT,
      }).outcome,
      "deny_missing_tenant",
    );
    assert.equal(
      evaluateTenantScopedReferenceHash({
        organizationId: ORG_A,
        rawReference: "file-fixture-001",
        saltVersion: SALT_VERSION,
        saltMaterial: SALT,
      }).outcome,
      "deny_missing_reference_kind",
    );
    assert.equal(
      evaluateTenantScopedReferenceHash({
        organizationId: ORG_A,
        referenceKind: "file",
        rawReference: "file-fixture-001",
        saltVersion: SALT_VERSION,
      }).outcome,
      "deny_missing_salt",
    );
    assert.equal(
      evaluateTenantScopedReferenceHash({
        organizationId: ORG_A,
        referenceKind: "file",
        rawReference: " ",
        saltVersion: SALT_VERSION,
        saltMaterial: SALT,
      }).outcome,
      "deny_empty_reference",
    );
  });

  test("rejects URLs tokens payloads raw clinical text and large base64-like values", () => {
    for (const rawReference of [
      "https://fixture.example.test/object",
      "Bearer fixture-token",
      "{\"payload\":\"raw provider payload\"}",
      "animal com dor intensa e vomito persistente",
      "a".repeat(140),
    ]) {
      const decision = evaluateTenantScopedReferenceHash({
        organizationId: ORG_A,
        referenceKind: "support_ticket",
        rawReference,
        saltVersion: SALT_VERSION,
        saltMaterial: SALT,
      });

      assert.equal(decision.allowed, false);
      assert.equal(decision.outcome, "deny_unsafe_reference");
    }
  });
});
