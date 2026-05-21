import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminAuditExportContract,
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import {
  planProviderFreeSafeSurfaceAdapter,
} from "../../src/modules/core/safe-surface-adapters.js";
import type { SafeSurfaceAdapterOperation } from "../../src/modules/core/safe-surface-adapters.js";
import {
  evaluateSafeSurfaceComposedGate,
} from "../../src/modules/core/safe-surface-composed-gate.js";
import type { SafeSurfaceComposedGateDecision } from "../../src/modules/core/safe-surface-composed-gate.js";
import {
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import {
  evaluateSafeSurfaceDto,
} from "../../src/modules/core/safe-surface-dtos.js";
import {
  planProviderFreeInMemorySafeSurfacePort,
} from "../../src/modules/core/safe-surface-in-memory-port.js";
import {
  planProviderFreeLocalSafeSurfaceFakeAdapter,
} from "../../src/modules/core/safe-surface-local-fake-adapter.js";
import type { SafeSurfaceLocalFakeAdapterPlan } from "../../src/modules/core/safe-surface-local-fake-adapter.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_RUNTIME_BOUNDARY,
  runProviderFreeLocalSafeSurfaceFakeRuntime,
} from "../../src/modules/core/safe-surface-local-fake-runtime.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_local_runtime_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_local_runtime_fixture_a" as UserId;
const NOW = "2026-05-20T23:45:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-local-runtime-correlation-001");

describe("safe surface local fake runtime dry run", () => {
  test("keeps runtime provider-free payload-free and storage-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_RUNTIME_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      localFakeRuntimeAvailable: true,
      inMemoryStorageCreated: false,
      payloadAccepted: false,
      payloadReturned: false,
      payloadPersisted: false,
      repositoryWriteExecuted: false,
      routeHandlerExecuted: false,
      responseBodyCreated: false,
      deterministicOnly: true,
    });
  });

  test("allows repository dry run only from an approved local fake repository plan", () => {
    const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_repository_runtime",
      adapterPlan: buildRepositoryLocalFakeAdapterPlan(),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(result.allowed, true);
    assert.equal(result.outcome, "allow_local_fake_runtime_dry_run");
    assert.equal(result.runtime, "local_fake_repository_runtime");
    assert.equal(result.expectedAdapter, "local_fake_repository");
    assert.equal(result.surface, "admin_dashboard_snapshot");
    assert.equal(result.operation, "store_admin_snapshot");
    assert.equal(result.dryRunExecuted, true);
    assert.equal(
      result.dryRunReceipt,
      "safe_surface_local_fake_runtime_v1:local_fake_repository_runtime:admin_dashboard_snapshot:store_admin_snapshot:dry_run",
    );
    assert.equal(result.payloadAccepted, false);
    assert.equal(result.payloadReturned, false);
    assert.equal(result.payloadPersisted, false);
    assert.equal(result.inMemoryStorageCreated, false);
    assert.equal(result.repositoryWriteExecuted, false);
    assert.equal(result.providerBacked, false);
    assert.equal(result.databaseQueryPerformed, false);
  });

  test("allows endpoint dry run only from an approved local fake endpoint plan", () => {
    const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_endpoint_runtime",
      adapterPlan: buildEndpointLocalFakeAdapterPlan(),
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(result.allowed, true);
    assert.equal(result.outcome, "allow_local_fake_runtime_dry_run");
    assert.equal(result.expectedAdapter, "local_fake_endpoint");
    assert.equal(result.surface, "future_export_manifest");
    assert.equal(result.operation, "plan_export_manifest");
    assert.equal(result.dryRunExecuted, true);
    assert.equal(result.routeHandlerExecuted, false);
    assert.equal(result.responseBodyCreated, false);
    assert.equal(result.externalApiCalled, false);
  });

  test("allows every provider-free operation family through the matching runtime", () => {
    const repositoryOperations: readonly SafeSurfaceAdapterOperation[] = [
      "append_audit_event",
      "store_admin_snapshot",
      "store_safe_projection",
    ];
    const endpointOperations: readonly SafeSurfaceAdapterOperation[] = [
      "plan_export_manifest",
      "return_safe_projection",
      "return_safe_status",
    ];

    for (const operation of repositoryOperations) {
      assert.equal(
        runProviderFreeLocalSafeSurfaceFakeRuntime({
          runtime: "local_fake_repository_runtime",
          adapterPlan: buildRepositoryLocalFakeAdapterPlan(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_local_fake_runtime_dry_run",
      );
    }

    for (const operation of endpointOperations) {
      assert.equal(
        runProviderFreeLocalSafeSurfaceFakeRuntime({
          runtime: "local_fake_endpoint_runtime",
          adapterPlan: buildEndpointLocalFakeAdapterPlan(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_local_fake_runtime_dry_run",
      );
    }
  });

  test("denies missing or denied local fake adapter plans before dry run", () => {
    const deniedPlan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: undefined,
    });

    assert.equal(
      runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
      }).outcome,
      "deny_missing_local_fake_adapter_plan",
    );

    const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_repository_runtime",
      adapterPlan: deniedPlan,
    });

    assert.equal(result.allowed, false);
    assert.equal(result.outcome, "deny_local_fake_adapter_plan");
    assert.equal(result.dryRunExecuted, false);
    assert.equal(result.dryRunReceipt, undefined);
  });

  test("denies wrong runtime surface and operation", () => {
    const repositoryPlan = buildRepositoryLocalFakeAdapterPlan();
    const endpointPlan = buildEndpointLocalFakeAdapterPlan();

    assert.equal(
      runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_endpoint_runtime",
        adapterPlan: repositoryPlan,
      }).outcome,
      "deny_wrong_runtime",
    );

    assert.equal(
      runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
        adapterPlan: endpointPlan,
      }).outcome,
      "deny_wrong_runtime",
    );

    assert.equal(
      runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
        adapterPlan: repositoryPlan,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
        adapterPlan: repositoryPlan,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged local fake adapter plans even when allowed is true", () => {
    const forgedPlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      localFakeRuntimeCreated: true,
      inMemoryStorageCreated: true,
      providerBacked: true,
      repositoryWriteExecuted: true,
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_repository_runtime",
      adapterPlan: forgedPlan,
    });

    assert.equal(result.allowed, false);
    assert.equal(result.outcome, "deny_invalid_local_fake_adapter_plan");
    assert.equal(result.dryRunExecuted, false);
    assert.ok(
      result.requiredActions.includes(
        "Local fake adapter plans must not accept, return, persist, create runtime, store, write, route or create responses.",
      ),
    );
    assert.ok(
      result.requiredActions.includes(
        "Local fake adapter plans must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale allowed plans wrong outcomes and missing scope", () => {
    const staleVersionPlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      version: "safe_surface_local_fake_adapter_plan_v0",
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const wrongOutcomePlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      outcome: "deny_in_memory_port_plan",
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const missingSurfacePlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      surface: undefined,
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const missingOperationPlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      operation: undefined,
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const missingTenantPlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;

    for (const forgedPlan of [
      staleVersionPlan,
      wrongOutcomePlan,
      missingSurfacePlan,
      missingOperationPlan,
      missingTenantPlan,
    ]) {
      const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
        adapterPlan: forgedPlan,
      });

      assert.equal(result.allowed, false);
      assert.equal(result.outcome, "deny_invalid_local_fake_adapter_plan");
      assert.equal(result.dryRunExecuted, false);
    }
  });

  test("does not echo unsafe values from denied or forged adapter plans", () => {
    const unsafeValue = "https://unsafe.example.test/local-fake-runtime";
    const deniedPlan = {
      ...buildRepositoryLocalFakeAdapterPlan(),
      allowed: false,
      outcome: "deny_in_memory_port_plan",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceLocalFakeAdapterPlan;
    const result = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_repository_runtime",
      adapterPlan: deniedPlan,
    });

    assert.equal(result.allowed, false);
    assert.equal(result.outcome, "deny_local_fake_adapter_plan");
    assert.equal(JSON.stringify(result).includes(unsafeValue), false);
    assert.equal(result.payloadReturned, false);
    assert.equal(result.payloadPersisted, false);
  });
});

function buildRepositoryLocalFakeAdapterPlan(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceLocalFakeAdapterPlan {
  return planProviderFreeLocalSafeSurfaceFakeAdapter({
    adapter: "local_fake_repository",
    portPlan: planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision: buildRepositoryComposedGate(operation),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: operation,
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointLocalFakeAdapterPlan(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceLocalFakeAdapterPlan {
  return planProviderFreeLocalSafeSurfaceFakeAdapter({
    adapter: "local_fake_endpoint",
    portPlan: planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_endpoint_port",
      gateDecision: buildEndpointComposedGate(operation),
      expectedSurface: "future_export_manifest",
      expectedOperation: operation,
    }),
    expectedSurface: "future_export_manifest",
    expectedOperation: operation,
  });
}

function buildRepositoryComposedGate(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceComposedGateDecision {
  const payload = buildAdminDashboardSnapshotFixture();
  const surfaceDecision = evaluateSafeSurfaceContract({
    surface: "admin_dashboard_snapshot",
    consumer: "repository",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload,
  });
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_repository",
    operation,
    decision: surfaceDecision,
  });

  return evaluateSafeSurfaceComposedGate({
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
    expectedSurface: "admin_dashboard_snapshot",
    expectedConsumer: "repository",
    expectedAdapter: "fake_repository",
    expectedOperation: operation,
  });
}

function buildEndpointComposedGate(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceComposedGateDecision {
  const payload = buildAdminAuditExportContract({
    organizationId: ORG_A,
    requestedByUserId: USER_A,
    requestedAt: NOW,
    action: "audit.events.export_request",
    format: "jsonl",
    correlationId: CORRELATION_ID,
  }) as unknown as Readonly<Record<string, unknown>>;
  const surfaceDecision = evaluateSafeSurfaceContract({
    surface: "future_export_manifest",
    consumer: "endpoint",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload,
  });
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_endpoint",
    operation,
    decision: surfaceDecision,
  });

  return evaluateSafeSurfaceComposedGate({
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "future_export_manifest",
      payload,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
    expectedSurface: "future_export_manifest",
    expectedConsumer: "endpoint",
    expectedAdapter: "fake_endpoint",
    expectedOperation: operation,
  });
}

function buildAdminDashboardSnapshotFixture(): Readonly<Record<string, unknown>> {
  return buildAdminDashboardSnapshot({
    organizationId: ORG_A,
    generatedAt: NOW,
    counts: {
      totalMembers: 2,
      auditEvents: 4,
    },
  }) as unknown as Readonly<Record<string, unknown>>;
}
