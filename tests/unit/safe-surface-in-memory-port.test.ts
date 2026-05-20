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
import {
  evaluateSafeSurfaceComposedGate,
} from "../../src/modules/core/safe-surface-composed-gate.js";
import type { SafeSurfaceComposedGateDecision } from "../../src/modules/core/safe-surface-composed-gate.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_IN_MEMORY_PORT_BOUNDARY,
  planProviderFreeInMemorySafeSurfacePort,
} from "../../src/modules/core/safe-surface-in-memory-port.js";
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

const ORG_A = "org_safe_surface_port_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_port_fixture_a" as UserId;
const NOW = "2026-05-20T21:20:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-port-correlation-fixture-001");

describe("safe surface in-memory port plan", () => {
  test("keeps in-memory port provider-free and non-persisting", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_IN_MEMORY_PORT_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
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

  test("allows repository port planning only from an approved composed gate", () => {
    const gateDecision = buildRepositoryComposedGate();
    const plan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision,
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_in_memory_port_plan");
    assert.equal(plan.expectedConsumer, "repository");
    assert.equal(plan.expectedAdapter, "fake_repository");
    assert.equal(plan.surface, "admin_dashboard_snapshot");
    assert.equal(plan.operation, "store_admin_snapshot");
    assert.equal(plan.payloadAccepted, false);
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.payloadPersisted, false);
    assert.equal(plan.inMemoryStorageCreated, false);
    assert.equal(plan.repositoryWriteExecuted, false);
    assert.equal(plan.routeHandlerExecuted, false);
    assert.equal(plan.responseBodyCreated, false);
    assert.equal(plan.providerBacked, false);
  });

  test("allows endpoint port planning only from an approved endpoint composed gate", () => {
    const gateDecision = buildEndpointComposedGate();
    const plan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_endpoint_port",
      gateDecision,
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(plan.allowed, true);
    assert.equal(plan.outcome, "allow_in_memory_port_plan");
    assert.equal(plan.expectedConsumer, "endpoint");
    assert.equal(plan.expectedAdapter, "fake_endpoint");
    assert.equal(plan.responseBodyCreated, false);
    assert.equal(plan.routeHandlerExecuted, false);
  });

  test("denies missing or denied composed gate before port planning", () => {
    const deniedGate = evaluateSafeSurfaceComposedGate({
      dtoDecision: evaluateSafeSurfaceDto({
        surface: "admin_dashboard_snapshot",
        payload: {
          ...buildAdminDashboardSnapshotFixture(),
          note: "synthetic raw clinical narrative fixture",
        },
        organizationId: ORG_A,
        correlationId: CORRELATION_ID,
      }),
      surfaceDecision: buildRepositorySurfaceDecision(),
      adapterPlan: buildRepositoryAdapterPlan(),
    });

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
      }).outcome,
      "deny_missing_composed_gate",
    );

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: deniedGate,
      }).outcome,
      "deny_composed_gate",
    );
  });

  test("denies wrong port consumer adapter surface and operation", () => {
    const repositoryGate = buildRepositoryComposedGate();
    const endpointGate = buildEndpointComposedGate();
    const wrongAdapterGate = {
      ...repositoryGate,
      adapter: "fake_endpoint",
    } as unknown as SafeSurfaceComposedGateDecision;

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_endpoint_port",
        gateDecision: repositoryGate,
      }).outcome,
      "deny_wrong_consumer",
    );

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: endpointGate,
      }).outcome,
      "deny_wrong_consumer",
    );

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: wrongAdapterGate,
      }).outcome,
      "deny_wrong_adapter",
    );

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: repositoryGate,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: repositoryGate,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged composed gate decisions even when allowed is true", () => {
    const gateDecision = buildRepositoryComposedGate();
    const forgedGate = {
      ...gateDecision,
      payloadPersisted: true,
      providerBacked: true,
      responseBodyCreated: true,
    } as unknown as SafeSurfaceComposedGateDecision;
    const plan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision: forgedGate,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_invalid_composed_gate");
    assert.ok(
      plan.requiredActions.includes(
        "Composed gate decisions must not accept, return, persist, write, route or create responses.",
      ),
    );
    assert.ok(
      plan.requiredActions.includes(
        "Composed gate decisions must remain provider-free and real-data-free.",
      ),
    );
  });

  test("does not echo unsafe values from denied gate into the port plan", () => {
    const unsafeValue = "https://unsafe.example.test/private-support-ticket";
    const deniedGate = evaluateSafeSurfaceComposedGate({
      dtoDecision: evaluateSafeSurfaceDto({
        surface: "admin_dashboard_snapshot",
        payload: {
          ...buildAdminDashboardSnapshotFixture(),
          metadataRedacted: {
            supportTicketId: unsafeValue,
          },
        },
        organizationId: ORG_A,
        correlationId: CORRELATION_ID,
      }),
      surfaceDecision: buildRepositorySurfaceDecision(),
      adapterPlan: buildRepositoryAdapterPlan(),
    });
    const plan = planProviderFreeInMemorySafeSurfacePort({
      port: "in_memory_repository_port",
      gateDecision: deniedGate,
    });

    assert.equal(plan.allowed, false);
    assert.equal(plan.outcome, "deny_composed_gate");
    assert.equal(JSON.stringify(plan).includes(unsafeValue), false);
    assert.equal(plan.payloadReturned, false);
    assert.equal(plan.payloadPersisted, false);
  });
});

function buildRepositoryComposedGate(): SafeSurfaceComposedGateDecision {
  const surfaceDecision = buildRepositorySurfaceDecision();
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_repository",
    operation: "store_admin_snapshot",
    decision: surfaceDecision,
  });

  return evaluateSafeSurfaceComposedGate({
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: buildAdminDashboardSnapshotFixture(),
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
    expectedSurface: "admin_dashboard_snapshot",
    expectedConsumer: "repository",
    expectedAdapter: "fake_repository",
    expectedOperation: "store_admin_snapshot",
  });
}

function buildEndpointComposedGate(): SafeSurfaceComposedGateDecision {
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
    operation: "plan_export_manifest",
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
    expectedOperation: "plan_export_manifest",
  });
}

function buildRepositorySurfaceDecision() {
  return evaluateSafeSurfaceContract({
    surface: "admin_dashboard_snapshot",
    consumer: "repository",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload: buildAdminDashboardSnapshotFixture(),
  });
}

function buildRepositoryAdapterPlan() {
  return planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_repository",
    operation: "store_admin_snapshot",
    decision: buildRepositorySurfaceDecision(),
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
