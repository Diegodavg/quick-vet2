import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceRepositoryEndpointMethodDescriptorContract,
  SafeSurfaceRepositoryEndpointMethodDescriptorKind,
  SafeSurfaceRepositoryEndpointMethodDescriptorName,
} from "./safe-surface-repository-endpoint-method-descriptor.js";

export const PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_REGISTRY_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  providerFreeMethodRegistryAvailable: true,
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

export type SafeSurfaceRepositoryEndpointMethodRegistryKind =
  | "provider_free_repository_method_registry"
  | "provider_free_endpoint_method_registry";

export type SafeSurfaceRepositoryEndpointMethodRegistryOutcome =
  | "allow_provider_free_method_registry"
  | "deny_empty_method_descriptors"
  | "deny_method_descriptor"
  | "deny_invalid_method_descriptor"
  | "deny_wrong_registry"
  | "deny_duplicate_method_descriptor"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceRepositoryEndpointMethodRegistryInput {
  readonly registry: SafeSurfaceRepositoryEndpointMethodRegistryKind;
  readonly methodDescriptors: readonly SafeSurfaceRepositoryEndpointMethodDescriptorContract[];
  readonly expectedSurface?: SafeSurfaceName;
  readonly requiredOperations?: readonly SafeSurfaceAdapterOperation[];
}

export interface SafeSurfaceRepositoryEndpointMethodRegistryContract {
  readonly version: "safe_surface_repository_endpoint_method_registry_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceRepositoryEndpointMethodRegistryOutcome;
  readonly registry: SafeSurfaceRepositoryEndpointMethodRegistryKind;
  readonly expectedDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorKind;
  readonly surface?: SafeSurfaceName;
  readonly registeredMethodCount: number;
  readonly registeredMethodDescriptors: readonly SafeSurfaceRepositoryEndpointMethodDescriptorName[];
  readonly registeredOperations: readonly SafeSurfaceAdapterOperation[];
  readonly descriptorsVerified: boolean;
  readonly methodRegistryReady: boolean;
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

export function registerProviderFreeSafeSurfaceRepositoryEndpointMethods(
  input: SafeSurfaceRepositoryEndpointMethodRegistryInput,
): SafeSurfaceRepositoryEndpointMethodRegistryContract {
  const expectedDescriptor = resolveExpectedDescriptor(input.registry);
  const descriptors = input.methodDescriptors;

  if (descriptors.length === 0) {
    return buildRepositoryEndpointMethodRegistry(input, {
      expectedDescriptor,
      allowed: false,
      outcome: "deny_empty_method_descriptors",
      reasons: ["Repository/endpoint method registry requires at least one approved method descriptor."],
      requiredActions: ["Describe provider-free repository/endpoint methods before registry aggregation."],
    });
  }

  for (const descriptor of descriptors) {
    const invariantActions = findMethodDescriptorInvariantActions(descriptor);
    if (invariantActions.length > 0) {
      return buildRepositoryEndpointMethodRegistry(input, {
        expectedDescriptor,
        allowed: false,
        outcome: "deny_invalid_method_descriptor",
        reasons: ["Repository/endpoint method registry requires untampered method descriptors."],
        requiredActions: invariantActions,
      });
    }

    if (!descriptor.allowed || descriptor.outcome !== "allow_provider_free_method_descriptor") {
      return buildRepositoryEndpointMethodRegistry(input, {
        expectedDescriptor,
        allowed: false,
        outcome: "deny_method_descriptor",
        reasons: ["A provider-free method descriptor denied this surface before registry aggregation."],
        requiredActions: ["Rebuild every method descriptor from an approved provider-free shell contract."],
      });
    }

    if (descriptor.descriptor !== expectedDescriptor) {
      return buildRepositoryEndpointMethodRegistry(input, {
        expectedDescriptor,
        allowed: false,
        outcome: "deny_wrong_registry",
        reasons: ["Repository/endpoint method registry kind does not match one of the approved method descriptors."],
        requiredActions: ["Use repository registry for repository descriptors or endpoint registry for endpoint descriptors."],
      });
    }

    if (input.expectedSurface !== undefined && descriptor.surface !== input.expectedSurface) {
      return buildRepositoryEndpointMethodRegistry(input, {
        expectedDescriptor,
        allowed: false,
        outcome: "deny_wrong_surface",
        reasons: ["Repository/endpoint method registry surface does not match one of the approved descriptors."],
        requiredActions: ["Aggregate only descriptors from the expected safe surface."],
      });
    }
  }

  const duplicateDescriptor = findDuplicateMethodDescriptor(descriptors);
  if (duplicateDescriptor) {
    return buildRepositoryEndpointMethodRegistry(input, {
      expectedDescriptor,
      allowed: false,
      outcome: "deny_duplicate_method_descriptor",
      reasons: ["Repository/endpoint method registry does not allow duplicate method descriptors."],
      requiredActions: ["Provide each provider-free method descriptor only once per registry."],
    });
  }

  for (const requiredOperation of input.requiredOperations ?? []) {
    if (!descriptors.some((descriptor) => descriptor.methodOperation === requiredOperation)) {
      return buildRepositoryEndpointMethodRegistry(input, {
        expectedDescriptor,
        allowed: false,
        outcome: "deny_wrong_operation",
        reasons: ["Repository/endpoint method registry is missing a required provider-free operation."],
        requiredActions: ["Add the approved method descriptor for every required operation."],
      });
    }
  }

  return buildRepositoryEndpointMethodRegistry(input, {
    expectedDescriptor,
    allowed: true,
    outcome: "allow_provider_free_method_registry",
    reasons: [],
    requiredActions: [
      "Keep this registry non-callable until repository or endpoint methods are separately approved.",
    ],
  });
}

function findMethodDescriptorInvariantActions(
  descriptor: SafeSurfaceRepositoryEndpointMethodDescriptorContract,
): readonly string[] {
  const actions: string[] = [];

  if (descriptor.version !== "safe_surface_repository_endpoint_method_descriptor_v1") {
    actions.push("Rebuild the repository/endpoint method descriptor with the current contract version.");
  }

  if (descriptor.allowed && descriptor.outcome !== "allow_provider_free_method_descriptor") {
    actions.push("Allowed repository/endpoint method descriptors must use outcome=allow_provider_free_method_descriptor.");
  }

  if (descriptor.allowed && (!descriptor.surface || !descriptor.operation)) {
    actions.push("Allowed repository/endpoint method descriptors require surface and operation.");
  }

  if (descriptor.allowed && descriptor.operation !== descriptor.methodOperation) {
    actions.push("Allowed repository/endpoint method descriptors require operation to match methodOperation.");
  }

  if (descriptor.allowed && (!descriptor.shellVerified || !descriptor.methodDescriptorReady)) {
    actions.push("Allowed repository/endpoint method descriptors require verified shell and ready descriptor.");
  }

  if (
    descriptor.allowed &&
    (!descriptor.metadataRedacted.organizationId || !descriptor.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed repository/endpoint method descriptors require redacted tenant and correlation metadata.");
  }

  if (
    descriptor.futureMethodsExposed !== false ||
    descriptor.repositoryMethodExposed !== false ||
    descriptor.endpointMethodExposed !== false ||
    descriptor.methodCallable !== false ||
    descriptor.handlerBound !== false ||
    descriptor.payloadAccepted !== false ||
    descriptor.payloadReturned !== false ||
    descriptor.payloadPersisted !== false ||
    descriptor.inMemoryStorageCreated !== false ||
    descriptor.repositoryWriteExecuted !== false ||
    descriptor.routeHandlerExecuted !== false ||
    descriptor.responseBodyCreated !== false
  ) {
    actions.push("Repository/endpoint method descriptors must not expose methods, become callable, bind handlers, accept, return, persist, store, write, route or create responses.");
  }

  if (
    descriptor.providerBacked !== false ||
    descriptor.databaseQueryPerformed !== false ||
    descriptor.externalApiCalled !== false ||
    descriptor.storageProviderCalled !== false ||
    descriptor.queueJobCreated !== false ||
    descriptor.realDataRequired !== false
  ) {
    actions.push("Repository/endpoint method descriptors must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedDescriptor(
  registry: SafeSurfaceRepositoryEndpointMethodRegistryKind,
): SafeSurfaceRepositoryEndpointMethodDescriptorKind {
  return registry === "provider_free_repository_method_registry"
    ? "provider_free_repository_method_descriptor"
    : "provider_free_endpoint_method_descriptor";
}

function findDuplicateMethodDescriptor(
  descriptors: readonly SafeSurfaceRepositoryEndpointMethodDescriptorContract[],
): SafeSurfaceRepositoryEndpointMethodDescriptorName | undefined {
  const seen = new Set<SafeSurfaceRepositoryEndpointMethodDescriptorName>();

  for (const descriptor of descriptors) {
    if (seen.has(descriptor.methodDescriptor)) {
      return descriptor.methodDescriptor;
    }
    seen.add(descriptor.methodDescriptor);
  }

  return undefined;
}

function buildRepositoryEndpointMethodRegistry(
  input: SafeSurfaceRepositoryEndpointMethodRegistryInput,
  registryContract: Pick<
    SafeSurfaceRepositoryEndpointMethodRegistryContract,
    | "expectedDescriptor"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceRepositoryEndpointMethodRegistryContract {
  const firstDescriptor = input.methodDescriptors[0];
  const methodDescriptors = input.methodDescriptors.map((descriptor) => descriptor.methodDescriptor);
  const operations = input.methodDescriptors.map((descriptor) => descriptor.methodOperation);

  return {
    version: "safe_surface_repository_endpoint_method_registry_v1",
    allowed: registryContract.allowed,
    outcome: registryContract.outcome,
    registry: input.registry,
    expectedDescriptor: registryContract.expectedDescriptor,
    surface: firstDescriptor?.surface,
    registeredMethodCount: input.methodDescriptors.length,
    registeredMethodDescriptors: methodDescriptors,
    registeredOperations: operations,
    descriptorsVerified: registryContract.allowed,
    methodRegistryReady: registryContract.allowed,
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
    reasons: registryContract.reasons,
    requiredActions: registryContract.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: firstDescriptor?.surface ?? "admin_projection",
      action: firstDescriptor?.operation,
      outcome: registryContract.outcome,
      organizationId: firstDescriptor?.metadataRedacted.organizationId,
      correlationId: firstDescriptor?.metadataRedacted.correlationId,
      tenantScoped: Boolean(firstDescriptor?.metadataRedacted.organizationId),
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
