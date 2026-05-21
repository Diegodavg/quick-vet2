import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceRepositoryEndpointMethodRegistryContract,
  SafeSurfaceRepositoryEndpointMethodRegistryKind,
} from "./safe-surface-repository-endpoint-method-registry.js";

export const PROVIDER_FREE_SAFE_SURFACE_ADAPTER_READINESS_MANIFEST_BOUNDARY = {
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
} as const;

export type SafeSurfaceAdapterReadinessManifestKind =
  | "provider_free_repository_adapter_readiness_manifest"
  | "provider_free_endpoint_adapter_readiness_manifest";

export type SafeSurfaceAdapterReadinessManifestOutcome =
  | "allow_provider_free_adapter_readiness_manifest"
  | "deny_missing_method_registry"
  | "deny_method_registry"
  | "deny_invalid_method_registry"
  | "deny_wrong_manifest"
  | "deny_wrong_surface"
  | "deny_wrong_operation"
  | "deny_provider_configuration";

export interface SafeSurfaceAdapterReadinessManifestInput {
  readonly manifest: SafeSurfaceAdapterReadinessManifestKind;
  readonly methodRegistry?: SafeSurfaceRepositoryEndpointMethodRegistryContract;
  readonly expectedSurface?: SafeSurfaceName;
  readonly requiredOperations?: readonly SafeSurfaceAdapterOperation[];
  readonly providerConfigurationRequested?: boolean;
}

export interface SafeSurfaceAdapterReadinessManifestContract {
  readonly version: "safe_surface_adapter_readiness_manifest_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceAdapterReadinessManifestOutcome;
  readonly manifest: SafeSurfaceAdapterReadinessManifestKind;
  readonly expectedRegistry: SafeSurfaceRepositoryEndpointMethodRegistryKind;
  readonly surface?: SafeSurfaceName;
  readonly readyOperationCount: number;
  readonly readyOperations: readonly SafeSurfaceAdapterOperation[];
  readonly registryVerified: boolean;
  readonly adapterReadinessManifestReady: boolean;
  readonly providerConfigurationAccepted: false;
  readonly adapterRuntimeEnabled: false;
  readonly adapterCallable: false;
  readonly futureMethodsExposed: false;
  readonly repositoryMethodExposed: false;
  readonly endpointMethodExposed: false;
  readonly methodCallable: false;
  readonly handlerBound: false;
  readonly payloadAccepted: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
  readonly inMemoryStorageCreated: false;
  readonly repositoryWriteExecuted: false;
  readonly routeHandlerExecuted: false;
  readonly responseBodyCreated: false;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly storageProviderCalled: false;
  readonly queueJobCreated: false;
  readonly realDataRequired: false;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export function createProviderFreeSafeSurfaceAdapterReadinessManifest(
  input: SafeSurfaceAdapterReadinessManifestInput,
): SafeSurfaceAdapterReadinessManifestContract {
  const expectedRegistry = resolveExpectedRegistry(input.manifest);

  if (input.providerConfigurationRequested === true) {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_provider_configuration",
      reasons: ["Provider-backed adapter configuration is outside the provider-free readiness manifest scope."],
      requiredActions: ["Create a separate provider integration readiness gate before configuring providers."],
    });
  }

  if (!input.methodRegistry) {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_missing_method_registry",
      reasons: ["Adapter readiness manifest requires an approved provider-free method registry."],
      requiredActions: ["Register provider-free repository/endpoint methods before adapter readiness."],
    });
  }

  const invariantActions = findMethodRegistryInvariantActions(input.methodRegistry);
  if (invariantActions.length > 0) {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_invalid_method_registry",
      reasons: ["Adapter readiness manifest requires an untampered method registry."],
      requiredActions: invariantActions,
    });
  }

  if (!input.methodRegistry.allowed || input.methodRegistry.outcome !== "allow_provider_free_method_registry") {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_method_registry",
      reasons: ["The provider-free method registry denied this surface before adapter readiness."],
      requiredActions: ["Rebuild the method registry from approved provider-free method descriptors."],
    });
  }

  if (input.methodRegistry.registry !== expectedRegistry) {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_wrong_manifest",
      reasons: ["Adapter readiness manifest kind does not match the approved method registry."],
      requiredActions: ["Use repository readiness manifests for repository registries or endpoint readiness manifests for endpoint registries."],
    });
  }

  if (input.expectedSurface !== undefined && input.methodRegistry.surface !== input.expectedSurface) {
    return buildAdapterReadinessManifest(input, {
      expectedRegistry,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Adapter readiness manifest surface does not match the approved method registry surface."],
      requiredActions: ["Use the safe surface approved by the provider-free method registry."],
    });
  }

  for (const requiredOperation of input.requiredOperations ?? []) {
    if (!input.methodRegistry.registeredOperations.includes(requiredOperation)) {
      return buildAdapterReadinessManifest(input, {
        expectedRegistry,
        allowed: false,
        outcome: "deny_wrong_operation",
        reasons: ["Adapter readiness manifest is missing a required provider-free operation."],
        requiredActions: ["Register every required provider-free operation before adapter readiness."],
      });
    }
  }

  return buildAdapterReadinessManifest(input, {
    expectedRegistry,
    allowed: true,
    outcome: "allow_provider_free_adapter_readiness_manifest",
    reasons: [],
    requiredActions: [
      "Keep this readiness manifest provider-free until adapter implementations are separately approved.",
    ],
  });
}

function findMethodRegistryInvariantActions(
  registry: SafeSurfaceRepositoryEndpointMethodRegistryContract,
): readonly string[] {
  const actions: string[] = [];

  if (registry.version !== "safe_surface_repository_endpoint_method_registry_v1") {
    actions.push("Rebuild the repository/endpoint method registry with the current contract version.");
  }

  if (registry.allowed && registry.outcome !== "allow_provider_free_method_registry") {
    actions.push("Allowed repository/endpoint method registries must use outcome=allow_provider_free_method_registry.");
  }

  if (registry.allowed && (!registry.surface || registry.registeredMethodCount < 1)) {
    actions.push("Allowed repository/endpoint method registries require surface and at least one method descriptor.");
  }

  if (registry.allowed && registry.registeredOperations.length !== registry.registeredMethodCount) {
    actions.push("Allowed repository/endpoint method registries require operation count to match descriptor count.");
  }

  if (registry.allowed && (!registry.descriptorsVerified || !registry.methodRegistryReady)) {
    actions.push("Allowed repository/endpoint method registries require verified descriptors and ready registry.");
  }

  if (
    registry.allowed &&
    (!registry.metadataRedacted.organizationId || !registry.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed repository/endpoint method registries require redacted tenant and correlation metadata.");
  }

  if (
    registry.futureMethodsExposed !== false ||
    registry.repositoryMethodExposed !== false ||
    registry.endpointMethodExposed !== false ||
    registry.methodCallable !== false ||
    registry.handlerBound !== false ||
    registry.payloadAccepted !== false ||
    registry.payloadReturned !== false ||
    registry.payloadPersisted !== false ||
    registry.inMemoryStorageCreated !== false ||
    registry.repositoryWriteExecuted !== false ||
    registry.routeHandlerExecuted !== false ||
    registry.responseBodyCreated !== false
  ) {
    actions.push("Repository/endpoint method registries must not expose methods, become callable, bind handlers, accept, return, persist, store, write, route or create responses.");
  }

  if (
    registry.providerBacked !== false ||
    registry.databaseQueryPerformed !== false ||
    registry.externalApiCalled !== false ||
    registry.storageProviderCalled !== false ||
    registry.queueJobCreated !== false ||
    registry.realDataRequired !== false
  ) {
    actions.push("Repository/endpoint method registries must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedRegistry(
  manifest: SafeSurfaceAdapterReadinessManifestKind,
): SafeSurfaceRepositoryEndpointMethodRegistryKind {
  return manifest === "provider_free_repository_adapter_readiness_manifest"
    ? "provider_free_repository_method_registry"
    : "provider_free_endpoint_method_registry";
}

function buildAdapterReadinessManifest(
  input: SafeSurfaceAdapterReadinessManifestInput,
  manifestContract: Pick<
    SafeSurfaceAdapterReadinessManifestContract,
    | "expectedRegistry"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceAdapterReadinessManifestContract {
  const registry = input.methodRegistry;

  return {
    version: "safe_surface_adapter_readiness_manifest_v1",
    allowed: manifestContract.allowed,
    outcome: manifestContract.outcome,
    manifest: input.manifest,
    expectedRegistry: manifestContract.expectedRegistry,
    surface: registry?.surface,
    readyOperationCount: registry?.registeredOperations.length ?? 0,
    readyOperations: registry?.registeredOperations ?? [],
    registryVerified: manifestContract.allowed,
    adapterReadinessManifestReady: manifestContract.allowed,
    providerConfigurationAccepted: false,
    adapterRuntimeEnabled: false,
    adapterCallable: false,
    futureMethodsExposed: false,
    repositoryMethodExposed: false,
    endpointMethodExposed: false,
    methodCallable: false,
    handlerBound: false,
    payloadAccepted: false,
    payloadReturned: false,
    payloadPersisted: false,
    inMemoryStorageCreated: false,
    repositoryWriteExecuted: false,
    routeHandlerExecuted: false,
    responseBodyCreated: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    reasons: manifestContract.reasons,
    requiredActions: manifestContract.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: registry?.surface ?? "admin_projection",
      action: registry?.registeredOperations[0],
      outcome: manifestContract.outcome,
      organizationId: registry?.metadataRedacted.organizationId,
      correlationId: registry?.metadataRedacted.correlationId,
      tenantScoped: Boolean(registry?.metadataRedacted.organizationId),
      redactedByDefault: true,
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      rawPayloadIncluded: false,
      promptIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      crossTenantDataIncluded: false,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
    }),
  };
}
