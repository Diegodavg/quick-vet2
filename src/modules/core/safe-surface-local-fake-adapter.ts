import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceInMemoryPortKind,
  SafeSurfaceInMemoryPortPlan,
} from "./safe-surface-in-memory-port.js";

export const PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_ADAPTER_BOUNDARY = {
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
} as const;

export type SafeSurfaceLocalFakeAdapterKind =
  | "local_fake_repository"
  | "local_fake_endpoint";

export type SafeSurfaceLocalFakeAdapterOutcome =
  | "allow_local_fake_adapter_plan"
  | "deny_missing_in_memory_port_plan"
  | "deny_in_memory_port_plan"
  | "deny_invalid_in_memory_port_plan"
  | "deny_wrong_port"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceLocalFakeAdapterInput {
  readonly adapter: SafeSurfaceLocalFakeAdapterKind;
  readonly portPlan?: SafeSurfaceInMemoryPortPlan;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceLocalFakeAdapterPlan {
  readonly version: "safe_surface_local_fake_adapter_plan_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceLocalFakeAdapterOutcome;
  readonly adapter: SafeSurfaceLocalFakeAdapterKind;
  readonly expectedPort: SafeSurfaceInMemoryPortKind;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly payloadAccepted: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
  readonly localFakeRuntimeCreated: false;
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

export function planProviderFreeLocalSafeSurfaceFakeAdapter(
  input: SafeSurfaceLocalFakeAdapterInput,
): SafeSurfaceLocalFakeAdapterPlan {
  const expectedPort = resolveExpectedPort(input.adapter);

  if (!input.portPlan) {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_missing_in_memory_port_plan",
      reasons: ["Local fake adapter planning requires an approved in-memory port plan."],
      requiredActions: ["Plan an in-memory safe surface port before local fake adapter planning."],
    });
  }

  const invariantActions = findInMemoryPortInvariantActions(input.portPlan);
  if (invariantActions.length > 0) {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_invalid_in_memory_port_plan",
      reasons: ["Local fake adapter planning requires an untampered in-memory port plan."],
      requiredActions: invariantActions,
    });
  }

  if (!input.portPlan.allowed || input.portPlan.outcome !== "allow_in_memory_port_plan") {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_in_memory_port_plan",
      reasons: ["The in-memory port plan denied this surface before local fake adapter planning."],
      requiredActions: ["Rebuild the in-memory port plan from an approved composed gate."],
    });
  }

  if (input.portPlan.port !== expectedPort) {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_wrong_port",
      reasons: ["Local fake adapter kind does not match the approved in-memory port."],
      requiredActions: ["Use a repository fake for repository ports or endpoint fake for endpoint ports."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.portPlan.operation !== input.expectedOperation
  ) {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Local fake adapter operation does not match the approved in-memory port operation."],
      requiredActions: ["Use the operation approved by the in-memory port plan."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.portPlan.surface !== input.expectedSurface
  ) {
    return buildLocalFakeAdapterPlan(input, {
      expectedPort,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Local fake adapter surface does not match the approved in-memory port surface."],
      requiredActions: ["Use the surface approved by the in-memory port plan."],
    });
  }

  return buildLocalFakeAdapterPlan(input, {
    expectedPort,
    allowed: true,
    outcome: "allow_local_fake_adapter_plan",
    reasons: [],
    requiredActions: [
      "Keep this as a provider-free plan until a real local fake implementation is approved.",
    ],
  });
}

function findInMemoryPortInvariantActions(
  plan: SafeSurfaceInMemoryPortPlan,
): readonly string[] {
  const actions: string[] = [];

  if (plan.version !== "safe_surface_in_memory_port_plan_v1") {
    actions.push("Re-plan the in-memory port with the current contract version.");
  }

  if (plan.allowed && plan.outcome !== "allow_in_memory_port_plan") {
    actions.push("Allowed in-memory port plans must use outcome=allow_in_memory_port_plan.");
  }

  if (plan.allowed && (!plan.surface || !plan.operation)) {
    actions.push("Allowed in-memory port plans require surface and operation.");
  }

  if (
    plan.allowed &&
    (!plan.metadataRedacted.organizationId || !plan.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed in-memory port plans require redacted tenant and correlation metadata.");
  }

  if (
    plan.payloadAccepted !== false ||
    plan.payloadReturned !== false ||
    plan.payloadPersisted !== false ||
    plan.inMemoryStorageCreated !== false ||
    plan.repositoryWriteExecuted !== false ||
    plan.routeHandlerExecuted !== false ||
    plan.responseBodyCreated !== false
  ) {
    actions.push("In-memory port plans must not accept, return, persist, store, write, route or create responses.");
  }

  if (
    plan.providerBacked !== false ||
    plan.databaseQueryPerformed !== false ||
    plan.externalApiCalled !== false ||
    plan.storageProviderCalled !== false ||
    plan.queueJobCreated !== false ||
    plan.realDataRequired !== false
  ) {
    actions.push("In-memory port plans must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedPort(
  adapter: SafeSurfaceLocalFakeAdapterKind,
): SafeSurfaceInMemoryPortKind {
  return adapter === "local_fake_repository"
    ? "in_memory_repository_port"
    : "in_memory_endpoint_port";
}

function buildLocalFakeAdapterPlan(
  input: SafeSurfaceLocalFakeAdapterInput,
  plan: Pick<
    SafeSurfaceLocalFakeAdapterPlan,
    | "expectedPort"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceLocalFakeAdapterPlan {
  return {
    version: "safe_surface_local_fake_adapter_plan_v1",
    allowed: plan.allowed,
    outcome: plan.outcome,
    adapter: input.adapter,
    expectedPort: plan.expectedPort,
    surface: input.portPlan?.surface,
    operation: input.portPlan?.operation,
    payloadAccepted: false,
    payloadReturned: false,
    payloadPersisted: false,
    localFakeRuntimeCreated: false,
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
    reasons: plan.reasons,
    requiredActions: plan.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: input.portPlan?.surface ?? "admin_projection",
      action: input.portPlan?.operation,
      outcome: plan.outcome,
      organizationId: input.portPlan?.metadataRedacted.organizationId,
      correlationId: input.portPlan?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.portPlan?.metadataRedacted.organizationId),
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
