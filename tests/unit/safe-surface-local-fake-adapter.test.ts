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
  planProviderFreeInMemorySafeSurfacePort,
} from "../../src/modules/core/safe-surface-in-memory-port.js";
import type { SafeSurfaceInMemoryPortPlan } from "../../src/modules/core/safe-surface-in-memory-port.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_ADAPTER_BOUNDARY,
  planProviderFreeLocalSafeSurfaceFakeAdapter,
} from "../../src/modules/core/safe-surface-local-fake-adapter.js";
import {
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import {
  evaluateSafeSurfaceDto,
} from "../../src/modules/core/safe-surface-dtos.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_local_fake_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_local_fake_fixture_a" as UserId;
const NOW = "2026-05-20T22:15:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-local-fake-correlation-001");

describe("safe surface local fake adapter plan", () => {
  test("keeps local fake adapter provider-free and non-executing", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_ADAPTER_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      localFakeRuntimeCreated: false,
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

  test("allows local fake repository planning only from an approved repository port plan", () => {
    const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: buildRepositoryPortPlan(),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_local_fake_adapter_plan");
    assert.equal(plan.expectedPort, "in_memory_repository_port");
    assert.equal(plan.surface, "admin_dashboard_snapshot");
    assert.equal(plan.operation, "store_admin_snapshot");
    assert.equal(plan.payloadAccepted, false);
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.payloadPersisted, false);
    assert.equal(plan.localFakeRuntimeCreated, false);
    assert.equal(plan.inMemoryStorageCreated, false);
    assert.equal(plan.repositoryWriteExecuted, false);
    assert.equal(plan.providerBacked, false);
  });

  test("allows local fake endpoint planning only from an approved endpoint port plan", () => {
    const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_endpoint",
      portPlan: buildEndpointPortPlan(),
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_local_fake_adapter_plan");
    assert.equal(plan.expectedPort, "in_memory_endpoint_port");
    assert.equal(plan.surface, "future_export_manifest");
    assert.equal(plan.operation, "plan_export_manifest");
    assert.equal(plan.responseBodyCreated, false);
    assert.equal(plan.routeHandlerExecuted, false);
    assert.equal(plan.externalApiCalled, false);
  });

  test("allows every provider-free operation family through the matching local fake kind", () => {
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
        planProviderFreeLocalSafeSurfaceFakeAdapter({
          adapter: "local_fake_repository",
          portPlan: buildRepositoryPortPlan(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_local_fake_adapter_plan",
      );
    }

    for (const operation of endpointOperations) {
      assert.equal(
        planProviderFreeLocalSafeSurfaceFakeAdapter({
          adapter: "local_fake_endpoint",
          portPlan: buildEndpointPortPlan(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_local_fake_adapter_plan",
      );
    }
  });

  test("denies missing or denied in-memory port plans before local fake planning", () => {
    const deniedPlan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision: buildDeniedComposedGate("synthetic raw clinical narrative fixture"),
    });

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
      }).outcome,
      "deny_missing_in_memory_port_plan",
    );

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: deniedPlan,
      }).outcome,
      "deny_in_memory_port_plan",
    );
  });

  test("denies wrong port surface and operation", () => {
    const repositoryPlan = buildRepositoryPortPlan();
    const endpointPlan = buildEndpointPortPlan();

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_endpoint",
        portPlan: repositoryPlan,
      }).outcome,
      "deny_wrong_port",
    );

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: endpointPlan,
      }).outcome,
      "deny_wrong_port",
    );

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: repositoryPlan,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: repositoryPlan,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged in-memory port plans even when allowed is true", () => {
    const forgedPlan = {
      ...buildRepositoryPortPlan(),
      inMemoryStorageCreated: true,
      providerBacked: true,
      repositoryWriteExecuted: true,
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: forgedPlan,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_invalid_in_memory_port_plan");
    assert.ok(
      plan.requiredActions.includes(
        "In-memory port plans must not accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      plan.requiredActions.includes(
        "In-memory port plans must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies forged allowed port plans with stale version wrong outcome or missing scope", () => {
    const staleVersionPlan = {
      ...buildRepositoryPortPlan(),
      version: "safe_surface_in_memory_port_plan_v0",
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const wrongOutcomePlan = {
      ...buildRepositoryPortPlan(),
      outcome: "deny_composed_gate",
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const missingSurfacePlan = {
      ...buildRepositoryPortPlan(),
      surface: undefined,
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const missingOperationPlan = {
      ...buildRepositoryPortPlan(),
      operation: undefined,
    } as unknown as SafeSurfaceInMemoryPortPlan;

    for (const forgedPlan of [
      staleVersionPlan,
      wrongOutcomePlan,
      missingSurfacePlan,
      missingOperationPlan,
    ]) {
      const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: forgedPlan,
      });

      assert.equal(plan.allowed, false);
      assert.equal(plan.outcome, "deny_invalid_in_memory_port_plan");
    }
  });

  test("denies approved port plans forged without tenant or correlation metadata", () => {
    const missingTenantPlan = {
      ...buildRepositoryPortPlan(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const missingCorrelationPlan = {
      ...buildRepositoryPortPlan(),
      metadataRedacted: {
        organizationId: ORG_A,
      },
    } as unknown as SafeSurfaceInMemoryPortPlan;

    for (const forgedPlan of [missingTenantPlan, missingCorrelationPlan]) {
      const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
        adapter: "local_fake_repository",
        portPlan: forgedPlan,
      });

      assert.equal(plan.allowed, false);
      assert.equal(plan.outcome, "deny_invalid_in_memory_port_plan");
      assert.ok(
        plan.requiredActions.includes(
          "Allowed in-memory port plans require redacted tenant and correlation metadata.",
        ),
      );
    }
  });

  test("does not echo unsafe values from denied port plans into local fake plan", () => {
    const unsafeValue = "https://unsafe.example.test/private-local-fake-input";
    const deniedPlan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision: buildDeniedComposedGate(unsafeValue),
    });
    const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: deniedPlan,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_in_memory_port_plan");
    assert.equal(JSON.stringify(plan).includes(unsafeValue), false);
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.payloadPersisted, false);
  });

  test("does not echo unsafe required actions from forged denied port plans", () => {
    const unsafeValue = "https://unsafe.example.test/forged-required-action";
    const forgedDeniedPlan = {
      ...buildRepositoryPortPlan(),
      allowed: false,
      outcome: "deny_composed_gate",
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceInMemoryPortPlan;
    const plan = planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: forgedDeniedPlan,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_in_memory_port_plan");
    assert.equal(JSON.stringify(plan).includes(unsafeValue), false);
  });
});

function buildRepositoryPortPlan(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceInMemoryPortPlan {
  return planProviderFreeInMemorySafeSurfacePort({
    port: "in_memory_repository_port",
    gateDecision: buildRepositoryComposedGate(operation),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointPortPlan(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceInMemoryPortPlan {
  return planProviderFreeInMemorySafeSurfacePort({
    port: "in_memory_endpoint_port",
    gateDecision: buildEndpointComposedGate(operation),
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

function buildDeniedComposedGate(unsafeValue: string): SafeSurfaceComposedGateDecision {
  const payload = {
    ...buildAdminDashboardSnapshotFixture(),
    metadataRedacted: {
      supportTicketId: unsafeValue,
    },
  };
  const surfaceDecision = evaluateSafeSurfaceContract({
    surface: "admin_dashboard_snapshot",
    consumer: "repository",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload: buildAdminDashboardSnapshotFixture(),
  });
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_repository",
    operation: "store_admin_snapshot",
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
