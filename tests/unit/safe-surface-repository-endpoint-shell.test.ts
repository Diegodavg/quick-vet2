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
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointInterface,
} from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import type { SafeSurfaceRepositoryEndpointInterfaceContract } from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointShell,
  PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_SHELL_BOUNDARY,
} from "../../src/modules/core/safe-surface-repository-endpoint-shell.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_shell_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_shell_fixture_a" as UserId;
const NOW = "2026-05-21T01:52:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-shell-correlation-001");

describe("safe surface repository endpoint shells", () => {
  test("keeps repository endpoint shells provider-free method-free and payload-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_SHELL_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      providerFreeShellAvailable: true,
      futureMethodsExposed: false,
      repositoryMethodExposed: false,
      endpointMethodExposed: false,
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

  test("allows repository shell binding only from an approved repository interface", () => {
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_repository_shell",
      interfaceContract: buildRepositoryInterfaceContract(),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_shell_contract");
    assert.equal(contract.expectedInterface, "provider_free_repository_interface");
    assert.equal(contract.surface, "admin_dashboard_snapshot");
    assert.equal(contract.operation, "store_admin_snapshot");
    assert.equal(contract.interfaceVerified, true);
    assert.equal(contract.shellContractReady, true);
    assert.equal(contract.futureMethodsExposed, false);
    assert.equal(contract.repositoryMethodExposed, false);
    assert.equal(contract.payloadAccepted, false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
    assert.equal(contract.repositoryWriteExecuted, false);
    assert.equal(contract.providerBacked, false);
  });

  test("allows endpoint shell binding only from an approved endpoint interface", () => {
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_endpoint_shell",
      interfaceContract: buildEndpointInterfaceContract(),
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_shell_contract");
    assert.equal(contract.expectedInterface, "provider_free_endpoint_interface");
    assert.equal(contract.surface, "future_export_manifest");
    assert.equal(contract.operation, "plan_export_manifest");
    assert.equal(contract.interfaceVerified, true);
    assert.equal(contract.endpointMethodExposed, false);
    assert.equal(contract.routeHandlerExecuted, false);
    assert.equal(contract.responseBodyCreated, false);
    assert.equal(contract.externalApiCalled, false);
  });

  test("allows every provider-free operation family through the matching shell", () => {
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
        bindProviderFreeSafeSurfaceRepositoryEndpointShell({
          shell: "provider_free_repository_shell",
          interfaceContract: buildRepositoryInterfaceContract(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_shell_contract",
      );
    }

    for (const operation of endpointOperations) {
      assert.equal(
        bindProviderFreeSafeSurfaceRepositoryEndpointShell({
          shell: "provider_free_endpoint_shell",
          interfaceContract: buildEndpointInterfaceContract(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_shell_contract",
      );
    }
  });

  test("denies missing or denied interface contracts before shell binding", () => {
    const deniedInterface = bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: undefined,
    });

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_repository_shell",
      }).outcome,
      "deny_missing_interface_contract",
    );

    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_repository_shell",
      interfaceContract: deniedInterface,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_interface_contract");
    assert.equal(contract.interfaceVerified, false);
    assert.equal(contract.shellContractReady, false);
  });

  test("denies wrong shell surface and operation", () => {
    const repositoryInterface = buildRepositoryInterfaceContract();
    const endpointInterface = buildEndpointInterfaceContract();

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_endpoint_shell",
        interfaceContract: repositoryInterface,
      }).outcome,
      "deny_wrong_shell",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_repository_shell",
        interfaceContract: endpointInterface,
      }).outcome,
      "deny_wrong_shell",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_repository_shell",
        interfaceContract: repositoryInterface,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_repository_shell",
        interfaceContract: repositoryInterface,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged interface contracts even when allowed is true", () => {
    const forgedInterface = {
      ...buildRepositoryInterfaceContract(),
      inMemoryStorageCreated: true,
      providerBacked: true,
      repositoryWriteExecuted: true,
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_repository_shell",
      interfaceContract: forgedInterface,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_invalid_interface_contract");
    assert.equal(contract.interfaceVerified, false);
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint interfaces must not accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint interfaces must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale wrong-outcome not-ready and missing-scope interface contracts", () => {
    const staleVersionInterface = {
      ...buildRepositoryInterfaceContract(),
      version: "safe_surface_repository_endpoint_interface_v0",
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;
    const wrongOutcomeInterface = {
      ...buildRepositoryInterfaceContract(),
      outcome: "deny_wrong_interface",
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;
    const notReadyInterface = {
      ...buildRepositoryInterfaceContract(),
      dryRunVerified: false,
      interfaceContractReady: false,
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;
    const missingTenantInterface = {
      ...buildRepositoryInterfaceContract(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;

    for (const interfaceContract of [
      staleVersionInterface,
      wrongOutcomeInterface,
      notReadyInterface,
      missingTenantInterface,
    ]) {
      const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
        shell: "provider_free_repository_shell",
        interfaceContract,
      });

      assert.equal(contract.allowed, false);
      assert.equal(contract.outcome, "deny_invalid_interface_contract");
      assert.equal(contract.shellContractReady, false);
    }
  });

  test("does not echo unsafe values from denied or forged interface contracts", () => {
    const unsafeValue = "https://unsafe.example.test/repository-endpoint-shell";
    const deniedInterface = {
      ...buildRepositoryInterfaceContract(),
      allowed: false,
      outcome: "deny_wrong_interface",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceRepositoryEndpointInterfaceContract;
    const contract = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_repository_shell",
      interfaceContract: deniedInterface,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_interface_contract");
    assert.equal(JSON.stringify(contract).includes(unsafeValue), false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
  });
});

function buildRepositoryInterfaceContract(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceRepositoryEndpointInterfaceContract {
  return bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
    interfaceKind: "provider_free_repository_interface",
    dryRun: runProviderFreeLocalSafeSurfaceFakeRuntime({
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
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointInterfaceContract(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceRepositoryEndpointInterfaceContract {
  return bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
    interfaceKind: "provider_free_endpoint_interface",
    dryRun: runProviderFreeLocalSafeSurfaceFakeRuntime({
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
