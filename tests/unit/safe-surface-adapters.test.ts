import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_ADAPTER_BOUNDARY,
  planProviderFreeSafeSurfaceAdapter,
} from "../../src/modules/core/safe-surface-adapters.js";
import {
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import type {
  ISODateTimeString,
  OrganizationId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_adapter_fixture_a" as OrganizationId;
const NOW = "2026-05-20T18:45:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-adapter-correlation-fixture-001");

describe("provider-free safe surface adapters", () => {
  test("keeps adapter plans provider-free and non-executing", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_ADAPTER_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      payloadAccepted: false,
      payloadPersisted: false,
      responseBodyCreated: false,
      deterministicOnly: true,
    });
  });

  test("allows fake repository planning only from a repository-safe decision", () => {
    const decision = repositorySafeDecision();
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "store_admin_snapshot",
      decision,
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_repository_contract");
    assert.equal(plan.expectedConsumer, "repository");
    assert.equal(plan.surface, "admin_dashboard_snapshot");
    assert.equal(plan.payloadAccepted, false);
    assert.equal(plan.payloadPersisted, false);
    assert.equal(plan.repositoryWriteExecuted, false);
    assert.equal(plan.databaseQueryPerformed, false);
    assert.equal(plan.metadataRedacted.outcome, "allow_repository_contract");
  });

  test("allows fake endpoint planning only from an endpoint-safe decision", () => {
    const decision = endpointSafeDecision();
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_endpoint",
      operation: "return_safe_projection",
      decision,
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_endpoint_contract");
    assert.equal(plan.expectedConsumer, "endpoint");
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.responseBodyCreated, false);
    assert.equal(plan.routeHandlerExecuted, false);
    assert.equal(plan.externalApiCalled, false);
  });

  test("denies repository planning for endpoint-only decisions", () => {
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "store_safe_projection",
      decision: endpointSafeDecision(),
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_wrong_consumer");
    assert.equal(plan.payloadAccepted, false);
    assert.equal(plan.payloadPersisted, false);
  });

  test("denies repository adapter when asked to run endpoint operations", () => {
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "return_safe_status",
      decision: repositorySafeDecision(),
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_wrong_operation");
    assert.equal(plan.repositoryWriteExecuted, false);
    assert.equal(plan.routeHandlerExecuted, false);
  });

  test("denies endpoint adapter when asked to run repository operations", () => {
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_endpoint",
      operation: "append_audit_event",
      decision: endpointSafeDecision(),
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_wrong_operation");
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.responseBodyCreated, false);
  });

  test("denies adapter planning when the safe surface decision invariants were tampered", () => {
    const tamperedDecision = {
      ...repositorySafeDecision(),
      version: "safe_surface_contract_v0",
      providerBacked: true,
      correlationId: undefined,
    };
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "store_admin_snapshot",
      decision: tamperedDecision as ReturnType<typeof repositorySafeDecision>,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_invalid_decision");
    assert.equal(plan.providerBacked, false);
    assert.equal(plan.repositoryWriteExecuted, false);
    assert.ok(plan.requiredActions.includes("Re-evaluate the safe surface with the current contract version."));
    assert.ok(plan.requiredActions.includes("Allowed adapter plans require server-generated correlation id."));
    assert.ok(plan.requiredActions.includes("Safe surface decisions must remain provider-free and real-data-free."));
  });

  test("denies endpoint planning for denied surface decisions without echoing raw payload", () => {
    const unsafeValue = "synthetic raw clinical narrative fixture";
    const deniedDecision = evaluateSafeSurfaceContract({
      surface: "rag_safe_surface_projection",
      consumer: "endpoint",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      evaluatedAt: NOW,
      payload: {
        sanitizedQuestion: unsafeValue,
        rawClinicalContentIncluded: true,
      },
    });
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_endpoint",
      operation: "return_safe_projection",
      decision: deniedDecision,
    });
    const serialized = JSON.stringify(plan);

    assert.equal(deniedDecision.allowed, false);
    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_surface_contract");
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.responseBodyCreated, false);
    assert.equal(serialized.includes(unsafeValue), false);
  });

  test("denies adapter planning when no safe surface decision is provided", () => {
    const plan = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "append_audit_event",
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_missing_safe_surface");
    assert.equal(plan.payloadAccepted, false);
    assert.equal(plan.metadataRedacted.outcome, "deny_missing_safe_surface");
  });
});

function repositorySafeDecision() {
  const snapshot = buildAdminDashboardSnapshot({
    organizationId: ORG_A,
    generatedAt: NOW,
    counts: {
      totalMembers: 2,
    },
  });

  return evaluateSafeSurfaceContract({
    surface: "admin_dashboard_snapshot",
    consumer: "repository",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload: snapshot as unknown as Readonly<Record<string, unknown>>,
  });
}

function endpointSafeDecision() {
  return evaluateSafeSurfaceContract({
    surface: "future_export_manifest",
    consumer: "endpoint",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload: {
      status: "future_gated_redacted_contract",
      redactedByDefault: true,
      tenantScoped: true,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
    },
  });
}
