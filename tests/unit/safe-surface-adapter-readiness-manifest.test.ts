import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminAuditExportContract,
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import {
  createProviderFreeSafeSurfaceAdapterReadinessManifest,
  PROVIDER_FREE_SAFE_SURFACE_ADAPTER_READINESS_MANIFEST_BOUNDARY,
} from "../../src/modules/core/safe-surface-adapter-readiness-manifest.js";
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
  describeProviderFreeSafeSurfaceRepositoryEndpointMethod,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import type {
  SafeSurfaceRepositoryEndpointMethodDescriptorName,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import {
  registerProviderFreeSafeSurfaceRepositoryEndpointMethods,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-registry.js";
import type {
  SafeSurfaceRepositoryEndpointMethodRegistryContract,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-registry.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointInterface,
} from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointShell,
} from "../../src/modules/core/safe-surface-repository-endpoint-shell.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_adapter_readiness_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_adapter_readiness_fixture_a" as UserId;
const NOW = "2026-05-21T03:34:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-adapter-readiness-correlation-001");

describe("safe surface adapter readiness manifest", () => {
  test("keeps adapter readiness manifest provider-free non-callable and payload-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_ADAPTER_READINESS_MANIFEST_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      providerFreeAdapterReadinessManifestAvailable: true,
      providerConfigurationAccepted: false,
      adapterRuntimeEnabled: false,
      adapterCallable: false,
      futureMethodsExposed: false,
      repositoryMethodExposed: false,
      endpointMethodExposed: false,
      methodCallable: false,
      handlerBound: false,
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

  test("allows repository adapter readiness only from an approved repository method registry", () => {
    const contract = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_repository_adapter_readiness_manifest",
      methodRegistry: buildRepositoryMethodRegistry(),
      expectedSurface: "admin_dashboard_snapshot",
      requiredOperations: ["store_admin_snapshot", "append_audit_event"],
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_adapter_readiness_manifest");
    assert.equal(contract.expectedRegistry, "provider_free_repository_method_registry");
    assert.equal(contract.surface, "admin_dashboard_snapshot");
    assert.deepEqual(contract.readyOperations, ["store_admin_snapshot", "append_audit_event"]);
    assert.equal(contract.readyOperationCount, 2);
    assert.equal(contract.registryVerified, true);
    assert.equal(contract.adapterReadinessManifestReady, true);
    assert.equal(contract.providerConfigurationAccepted, false);
    assert.equal(contract.adapterRuntimeEnabled, false);
    assert.equal(contract.adapterCallable, false);
    assert.equal(contract.payloadAccepted, false);
    assert.equal(contract.repositoryWriteExecuted, false);
  });

  test("allows endpoint adapter readiness only from an approved endpoint method registry", () => {
    const contract = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_endpoint_adapter_readiness_manifest",
      methodRegistry: buildEndpointMethodRegistry(),
      expectedSurface: "future_export_manifest",
      requiredOperations: ["plan_export_manifest", "return_safe_status"],
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_adapter_readiness_manifest");
    assert.equal(contract.expectedRegistry, "provider_free_endpoint_method_registry");
    assert.equal(contract.surface, "future_export_manifest");
    assert.deepEqual(contract.readyOperations, ["plan_export_manifest", "return_safe_status"]);
    assert.equal(contract.endpointMethodExposed, false);
    assert.equal(contract.methodCallable, false);
    assert.equal(contract.handlerBound, false);
    assert.equal(contract.routeHandlerExecuted, false);
    assert.equal(contract.responseBodyCreated, false);
  });

  test("allows every provider-free operation family through matching adapter readiness manifests", () => {
    const repositoryManifest = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_repository_adapter_readiness_manifest",
      methodRegistry: buildRepositoryMethodRegistry([
        ["append_audit_event_descriptor", "append_audit_event"],
        ["store_admin_snapshot_descriptor", "store_admin_snapshot"],
        ["store_safe_projection_descriptor", "store_safe_projection"],
      ]),
      requiredOperations: ["append_audit_event", "store_admin_snapshot", "store_safe_projection"],
    });
    const endpointManifest = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_endpoint_adapter_readiness_manifest",
      methodRegistry: buildEndpointMethodRegistry([
        ["plan_export_manifest_descriptor", "plan_export_manifest"],
        ["return_safe_projection_descriptor", "return_safe_projection"],
        ["return_safe_status_descriptor", "return_safe_status"],
      ]),
      requiredOperations: ["plan_export_manifest", "return_safe_projection", "return_safe_status"],
    });

    assert.equal(repositoryManifest.outcome, "allow_provider_free_adapter_readiness_manifest");
    assert.equal(endpointManifest.outcome, "allow_provider_free_adapter_readiness_manifest");
  });

  test("denies missing denied registry and provider configuration before adapter readiness", () => {
    const deniedRegistry = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [],
    });

    assert.equal(
      createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_repository_adapter_readiness_manifest",
      }).outcome,
      "deny_missing_method_registry",
    );

    assert.equal(
      createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_repository_adapter_readiness_manifest",
        methodRegistry: deniedRegistry,
      }).outcome,
      "deny_method_registry",
    );

    const providerAttempt = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_repository_adapter_readiness_manifest",
      methodRegistry: buildRepositoryMethodRegistry(),
      providerConfigurationRequested: true,
    });

    assert.equal(providerAttempt.allowed, false);
    assert.equal(providerAttempt.outcome, "deny_provider_configuration");
    assert.equal(providerAttempt.providerConfigurationAccepted, false);
    assert.equal(providerAttempt.providerBacked, false);
  });

  test("denies wrong manifest surface and missing required operation", () => {
    const repositoryRegistry = buildRepositoryMethodRegistry();

    assert.equal(
      createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_endpoint_adapter_readiness_manifest",
        methodRegistry: repositoryRegistry,
      }).outcome,
      "deny_wrong_manifest",
    );

    assert.equal(
      createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_repository_adapter_readiness_manifest",
        methodRegistry: repositoryRegistry,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_repository_adapter_readiness_manifest",
        methodRegistry: repositoryRegistry,
        requiredOperations: ["store_safe_projection"],
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged method registries even when allowed is true", () => {
    const forgedRegistry = {
      ...buildRepositoryMethodRegistry(),
      adapterCallable: true,
      methodCallable: true,
      handlerBound: true,
      providerBacked: true,
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const contract = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_repository_adapter_readiness_manifest",
      methodRegistry: forgedRegistry,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_invalid_method_registry");
    assert.equal(contract.adapterReadinessManifestReady, false);
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint method registries must not expose methods, become callable, bind handlers, accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint method registries must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale wrong-outcome not-ready missing-scope and mismatched counts", () => {
    const staleVersionRegistry = {
      ...buildRepositoryMethodRegistry(),
      version: "safe_surface_repository_endpoint_method_registry_v0",
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const wrongOutcomeRegistry = {
      ...buildRepositoryMethodRegistry(),
      outcome: "deny_wrong_registry",
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const notReadyRegistry = {
      ...buildRepositoryMethodRegistry(),
      descriptorsVerified: false,
      methodRegistryReady: false,
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const missingTenantRegistry = {
      ...buildRepositoryMethodRegistry(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const mismatchedCountRegistry = {
      ...buildRepositoryMethodRegistry(),
      registeredMethodCount: 4,
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;

    for (const methodRegistry of [
      staleVersionRegistry,
      wrongOutcomeRegistry,
      notReadyRegistry,
      missingTenantRegistry,
      mismatchedCountRegistry,
    ]) {
      const contract = createProviderFreeSafeSurfaceAdapterReadinessManifest({
        manifest: "provider_free_repository_adapter_readiness_manifest",
        methodRegistry,
      });

      assert.equal(contract.allowed, false);
      assert.equal(contract.outcome, "deny_invalid_method_registry");
      assert.equal(contract.adapterReadinessManifestReady, false);
    }
  });

  test("does not echo unsafe values from denied or forged method registries", () => {
    const unsafeValue = "https://unsafe.example.test/adapter-readiness-manifest";
    const deniedRegistry = {
      ...buildRepositoryMethodRegistry(),
      allowed: false,
      outcome: "deny_wrong_registry",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceRepositoryEndpointMethodRegistryContract;
    const contract = createProviderFreeSafeSurfaceAdapterReadinessManifest({
      manifest: "provider_free_repository_adapter_readiness_manifest",
      methodRegistry: deniedRegistry,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_method_registry");
    assert.equal(JSON.stringify(contract).includes(unsafeValue), false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
    assert.equal(contract.adapterCallable, false);
  });
});

function buildRepositoryMethodRegistry(
  descriptors: ReadonlyArray<readonly [
    SafeSurfaceRepositoryEndpointMethodDescriptorName,
    SafeSurfaceAdapterOperation,
  ]> = [
    ["store_admin_snapshot_descriptor", "store_admin_snapshot"],
    ["append_audit_event_descriptor", "append_audit_event"],
  ],
): SafeSurfaceRepositoryEndpointMethodRegistryContract {
  return registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
    registry: "provider_free_repository_method_registry",
    methodDescriptors: descriptors.map(([methodDescriptor, operation]) =>
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor,
        shellContract: buildRepositoryShell(operation),
        expectedSurface: "admin_dashboard_snapshot",
        expectedOperation: operation,
      }),
    ),
  });
}

function buildEndpointMethodRegistry(
  descriptors: ReadonlyArray<readonly [
    SafeSurfaceRepositoryEndpointMethodDescriptorName,
    SafeSurfaceAdapterOperation,
  ]> = [
    ["plan_export_manifest_descriptor", "plan_export_manifest"],
    ["return_safe_status_descriptor", "return_safe_status"],
  ],
): SafeSurfaceRepositoryEndpointMethodRegistryContract {
  return registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
    registry: "provider_free_endpoint_method_registry",
    methodDescriptors: descriptors.map(([methodDescriptor, operation]) =>
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_endpoint_method_descriptor",
        methodDescriptor,
        shellContract: buildEndpointShell(operation),
        expectedSurface: "future_export_manifest",
        expectedOperation: operation,
      }),
    ),
  });
}

function buildRepositoryShell(operation: SafeSurfaceAdapterOperation) {
  return bindProviderFreeSafeSurfaceRepositoryEndpointShell({
    shell: "provider_free_repository_shell",
    interfaceContract: bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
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
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointShell(operation: SafeSurfaceAdapterOperation) {
  return bindProviderFreeSafeSurfaceRepositoryEndpointShell({
    shell: "provider_free_endpoint_shell",
    interfaceContract: bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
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
