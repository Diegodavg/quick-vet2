import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_FREE_TENANT_HASH_SALT_READINESS_BOUNDARY,
  TENANT_SCOPED_HASH_PRODUCTION_SALT_MIN_LENGTH,
  evaluateTenantScopedHashSaltReadiness,
} from "../../src/modules/core/tenant-scoped-hash-readiness.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const PROVIDER_FREE_SALT_VERSION = "provider_free_whatsapp_reference_v1";
const PROVIDER_FREE_SALT_MATERIAL = "quick-vet-provider-free-whatsapp-reference-contract";
const PRODUCTION_SALT_VERSION = "tenant_hash_whatsapp_2026_05_v1";
const PRODUCTION_SALT_MATERIAL = "prod-salt-material-2026-05-tenant-hash-reference-64";

describe("tenant-scoped hash salt readiness", () => {
  test("keeps the readiness evaluator provider-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_TENANT_HASH_SALT_READINESS_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      secretManagerRequired: false,
      secretReadPerformed: false,
      networkRequired: false,
      realDataRequired: false,
      deterministicOnly: true,
    });
  });

  test("allows provider-free placeholder salt outside production but marks it non-production-ready", () => {
    const decision = evaluateTenantScopedHashSaltReadiness({
      purpose: "whatsapp_reference",
      runtimeEnvironment: "test",
      saltVersion: PROVIDER_FREE_SALT_VERSION,
      saltMaterial: PROVIDER_FREE_SALT_MATERIAL,
      managedBy: "provider_free_placeholder",
      rotationPolicy: "none",
    });
    const serialized = JSON.stringify(decision);

    assert.equal(decision.allowed, true);
    assert.equal(decision.productionReady, false);
    assert.equal(decision.outcome, "allow_non_production_placeholder");
    assert.equal(decision.placeholderDetected, true);
    assert.equal(decision.saltMaterialIncluded, false);
    assert.equal(serialized.includes(PROVIDER_FREE_SALT_MATERIAL), false);
    assert.equal(serialized.includes("saltMaterial"), true);
  });

  test("denies provider-free placeholder salt in production", () => {
    const decision = evaluateTenantScopedHashSaltReadiness({
      purpose: "whatsapp_reference",
      runtimeEnvironment: "production",
      saltVersion: PROVIDER_FREE_SALT_VERSION,
      saltMaterial: PROVIDER_FREE_SALT_MATERIAL,
      managedBy: "provider_free_placeholder",
      rotationPolicy: "none",
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.productionReady, false);
    assert.equal(decision.outcome, "deny_placeholder_salt");
    assert.equal(decision.placeholderDetected, true);
    assert.equal(JSON.stringify(decision).includes(PROVIDER_FREE_SALT_MATERIAL), false);
  });

  test("fails closed when production salt material is missing or too short", () => {
    assert.equal(
      evaluateTenantScopedHashSaltReadiness({
        purpose: "file_reference",
        runtimeEnvironment: "production",
        saltVersion: PRODUCTION_SALT_VERSION,
        managedBy: "secret_manager",
        rotationPolicy: "manual_planned",
      }).outcome,
      "deny_missing_salt_material",
    );

    assert.equal(
      evaluateTenantScopedHashSaltReadiness({
        purpose: "file_reference",
        runtimeEnvironment: "production",
        saltVersion: PRODUCTION_SALT_VERSION,
        saltMaterial: "short-prod-salt",
        managedBy: "secret_manager",
        rotationPolicy: "manual_planned",
      }).outcome,
      "deny_short_salt_material",
    );
    assert.equal("short-prod-salt".length < TENANT_SCOPED_HASH_PRODUCTION_SALT_MIN_LENGTH, true);
  });

  test("denies production salt without trusted management and rotation policy", () => {
    assert.equal(
      evaluateTenantScopedHashSaltReadiness({
        purpose: "billing_reference",
        runtimeEnvironment: "production",
        saltVersion: PRODUCTION_SALT_VERSION,
        saltMaterial: PRODUCTION_SALT_MATERIAL,
        managedBy: "unknown",
        rotationPolicy: "manual_planned",
      }).outcome,
      "deny_untrusted_secret_manager",
    );

    assert.equal(
      evaluateTenantScopedHashSaltReadiness({
        purpose: "billing_reference",
        runtimeEnvironment: "production",
        saltVersion: PRODUCTION_SALT_VERSION,
        saltMaterial: PRODUCTION_SALT_MATERIAL,
        managedBy: "secret_manager",
        rotationPolicy: "none",
      }).outcome,
      "deny_missing_rotation_policy",
    );
  });

  test("denies production salt when rotation is due", () => {
    const decision = evaluateTenantScopedHashSaltReadiness({
      purpose: "audit_read_cursor",
      runtimeEnvironment: "production",
      saltVersion: PRODUCTION_SALT_VERSION,
      saltMaterial: PRODUCTION_SALT_MATERIAL,
      managedBy: "secret_manager",
      rotationPolicy: "automated",
      nextRotationDueAt: "2026-05-01T00:00:00.000Z" as ISODateTimeString,
      evaluatedAt: "2026-05-20T00:00:00.000Z" as ISODateTimeString,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_rotation_due");
    assert.equal(decision.rotationDue, true);
  });

  test("allows production-ready salt only with reviewed manager rotation and non-placeholder material", () => {
    const decision = evaluateTenantScopedHashSaltReadiness({
      purpose: "rag_clinical_reference",
      runtimeEnvironment: "production",
      saltVersion: PRODUCTION_SALT_VERSION,
      saltMaterial: PRODUCTION_SALT_MATERIAL,
      managedBy: "secret_manager",
      rotationPolicy: "automated",
      lastRotatedAt: "2026-05-01T00:00:00.000Z" as ISODateTimeString,
      nextRotationDueAt: "2026-08-01T00:00:00.000Z" as ISODateTimeString,
      evaluatedAt: "2026-05-20T00:00:00.000Z" as ISODateTimeString,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.productionReady, true);
    assert.equal(decision.outcome, "allow_production_ready");
    assert.equal(decision.placeholderDetected, false);
    assert.equal(decision.rotationDue, false);
    assert.equal(decision.secretReadPerformed, false);
    assert.equal(JSON.stringify(decision).includes(PRODUCTION_SALT_MATERIAL), false);
  });
});
