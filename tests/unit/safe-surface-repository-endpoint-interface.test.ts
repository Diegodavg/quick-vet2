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
import {
  runProviderFreeLocalSafeSurfaceFakeRuntime,
} from "../../src/modules/core/safe-surface-local-fake-runtime.js";
import type { SafeSurfaceLocalFakeRuntimeDryRun } from "../../src/modules/core/safe-surface-local-fake-runtime.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointInterface,
  PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_INTERFACE_BOUNDARY,
} from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_interface_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_interface_fixture_a" as UserId;
const NOW = "2026-05-21T01:18:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-interface-correlation-001");

describe("safe surface repository endpoint interface contract", () => {
  test("keeps repository endpoint interface provider-free payload-free and storage-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_INTERFACE_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      providerFreeInterfaceAvailable: true,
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

  test("allows repository interface binding only from an approved repository dry run", () => {
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: buildRepositoryDryRun(),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_interface_contract");
    assert.equal(contract.expectedRuntime, "local_fake_repository_runtime");
    assert.equal(contract.surface, "admin_dashboard_snapshot");
    assert.equal(contract.operation, "store_admin_snapshot");
    assert.equal(contract.dryRunVerified, true);
    assert.equal(contract.interfaceContractReady, true);
    assert.equal(contract.payloadAccepted, false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
    assert.equal(contract.inMemoryStorageCreated, false);
    assert.equal(contract.repositoryWriteExecuted, false);
    assert.equal(contract.providerBacked, false);
    assert.equal(contract.databaseQueryPerformed, false);
  });

  test("allows endpoint interface binding only from an approved endpoint dry run", () => {
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_endpoint_interface",
      dryRun: buildEndpointDryRun(),
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_interface_contract");
    assert.equal(contract.expectedRuntime, "local_fake_endpoint_runtime");
    assert.equal(contract.surface, "future_export_manifest");
    assert.equal(contract.operation, "plan_export_manifest");
    assert.equal(contract.dryRunVerified, true);
    assert.equal(contract.routeHandlerExecuted, false);
    assert.equal(contract.responseBodyCreated, false);
    assert.equal(contract.externalApiCalled, false);
  });

  test("allows every provider-free operation family through the matching interface", () => {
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
        bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
          interfaceKind: "provider_free_repository_interface",
          dryRun: buildRepositoryDryRun(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_interface_contract",
      );
    }

    for (const operation of endpointOperations) {
      assert.equal(
        bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
          interfaceKind: "provider_free_endpoint_interface",
          dryRun: buildEndpointDryRun(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_interface_contract",
      );
    }
  });

  test("denies missing or denied local fake runtime dry runs before interface binding", () => {
    const deniedDryRun = runProviderFreeLocalSafeSurfaceFakeRuntime({
      runtime: "local_fake_repository_runtime",
      adapterPlan: undefined,
    });

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_repository_interface",
      }).outcome,
      "deny_missing_local_fake_runtime_dry_run",
    );

    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: deniedDryRun,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_local_fake_runtime_dry_run");
    assert.equal(contract.dryRunVerified, false);
    assert.equal(contract.interfaceContractReady, false);
  });

  test("denies wrong interface surface and operation", () => {
    const repositoryDryRun = buildRepositoryDryRun();
    const endpointDryRun = buildEndpointDryRun();

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_endpoint_interface",
        dryRun: repositoryDryRun,
      }).outcome,
      "deny_wrong_interface",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_repository_interface",
        dryRun: endpointDryRun,
      }).outcome,
      "deny_wrong_interface",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_repository_interface",
        dryRun: repositoryDryRun,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_repository_interface",
        dryRun: repositoryDryRun,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged local fake runtime dry runs even when allowed is true", () => {
    const forgedDryRun = {
      ...buildRepositoryDryRun(),
      inMemoryStorageCreated: true,
      providerBacked: true,
      repositoryWriteExecuted: true,
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: forgedDryRun,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_invalid_local_fake_runtime_dry_run");
    assert.equal(contract.dryRunVerified, false);
    assert.ok(
      contract.requiredActions.includes(
        "Local fake runtime dry runs must not accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      contract.requiredActions.includes(
        "Local fake runtime dry runs must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale wrong-outcome missing-scope and forged-receipt dry runs", () => {
    const staleVersionDryRun = {
      ...buildRepositoryDryRun(),
      version: "safe_surface_local_fake_runtime_v0",
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const wrongOutcomeDryRun = {
      ...buildRepositoryDryRun(),
      outcome: "deny_wrong_runtime",
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const notExecutedDryRun = {
      ...buildRepositoryDryRun(),
      dryRunExecuted: false,
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const missingTenantDryRun = {
      ...buildRepositoryDryRun(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const forgedReceiptDryRun = {
      ...buildRepositoryDryRun(),
      dryRunReceipt: "https://unsafe.example.test/receipt",
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;

    for (const dryRun of [
      staleVersionDryRun,
      wrongOutcomeDryRun,
      notExecutedDryRun,
      missingTenantDryRun,
      forgedReceiptDryRun,
    ]) {
      const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
        interfaceKind: "provider_free_repository_interface",
        dryRun,
      });

      assert.equal(contract.allowed, false);
      assert.equal(contract.outcome, "deny_invalid_local_fake_runtime_dry_run");
      assert.equal(contract.interfaceContractReady, false);
    }
  });

  test("does not echo unsafe values from denied or forged dry runs", () => {
    const unsafeValue = "https://unsafe.example.test/repository-endpoint-interface";
    const deniedDryRun = {
      ...buildRepositoryDryRun(),
      allowed: false,
      outcome: "deny_wrong_runtime",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceLocalFakeRuntimeDryRun;
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: deniedDryRun,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_local_fake_runtime_dry_run");
    assert.equal(JSON.stringify(contract).includes(unsafeValue), false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
  });
});

function buildRepositoryDryRun(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceLocalFakeRuntimeDryRun {
  return runProviderFreeLocalSafeSurfaceFakeRuntime({
    runtime: "local_fake_repository_runtime",
    adapterPlan: planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_repository",
      portPlan: planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_repository_port",
        gateDecision: buildRepositoryComposedGate(operation),
        expectedSurface: "admin_dashboard_snapshot",
        expectedOperation: operation,
      }),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: operation,
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointDryRun(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceLocalFakeRuntimeDryRun {
  return runProviderFreeLocalSafeSurfaceFakeRuntime({
    runtime: "local_fake_endpoint_runtime",
    adapterPlan: planProviderFreeLocalSafeSurfaceFakeAdapter({
      adapter: "local_fake_endpoint",
      portPlan: planProviderFreeInMemorySafeSurfacePort({
        port: "in_memory_endpoint_port",
        gateDecision: buildEndpointComposedGate(operation),
        expectedSurface: "future_export_manifest",
        expectedOperation: operation,
      }),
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
