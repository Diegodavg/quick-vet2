import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type {
  SafeSurfaceAdapterKind,
  SafeSurfaceAdapterOperation,
} from "./safe-surface-adapters.js";
import type {
  SafeSurfaceConsumer,
  SafeSurfaceName,
} from "./safe-surface-contract.js";
import type { SafeSurfaceComposedGateDecision } from "./safe-surface-composed-gate.js";

export const PROVIDER_FREE_SAFE_SURFACE_IN_MEMORY_PORT_BOUNDARY = {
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
} as const;

export type SafeSurfaceInMemoryPortKind =
  | "in_memory_repository_port"
  | "in_memory_endpoint_port";

export type SafeSurfaceInMemoryPortOutcome =
  | "allow_in_memory_port_plan"
  | "deny_missing_composed_gate"
  | "deny_composed_gate"
  | "deny_invalid_composed_gate"
  | "deny_wrong_consumer"
  | "deny_wrong_adapter"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceInMemoryPortInput {
  readonly port: SafeSurfaceInMemoryPortKind;
  readonly gateDecision?: SafeSurfaceComposedGateDecision;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceInMemoryPortPlan {
  readonly version: "safe_surface_in_memory_port_plan_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceInMemoryPortOutcome;
  readonly port: SafeSurfaceInMemoryPortKind;
  readonly expectedConsumer: SafeSurfaceConsumer;
  readonly expectedAdapter: SafeSurfaceAdapterKind;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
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

export function planProviderFreeInMemorySafeSurfacePort(
  input: SafeSurfaceInMemoryPortInput,
): SafeSurfaceInMemoryPortPlan {
  const expectedConsumer = resolveExpectedConsumer(input.port);
  const expectedAdapter = resolveExpectedAdapter(input.port);

  if (!input.gateDecision) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_missing_composed_gate",
      reasons: ["In-memory port planning requires a composed safe surface gate decision."],
      requiredActions: ["Evaluate DTO, safe surface contract and fake adapter plan before port planning."],
    });
  }

  const invariantActions = findComposedGateInvariantActions(input.gateDecision);
  if (invariantActions.length > 0) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_invalid_composed_gate",
      reasons: ["In-memory port planning requires an untampered composed gate decision."],
      requiredActions: invariantActions,
    });
  }

  if (!input.gateDecision.allowed || input.gateDecision.outcome !== "allow_composed_gate") {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_composed_gate",
      reasons: ["The composed safe surface gate denied this surface before in-memory port planning."],
      requiredActions: input.gateDecision.requiredActions,
    });
  }

  if (input.gateDecision.consumer !== expectedConsumer) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_consumer",
      reasons: ["In-memory port kind does not match the composed gate consumer."],
      requiredActions: ["Use a repository port for repository gates or endpoint port for endpoint gates."],
    });
  }

  if (input.gateDecision.adapter !== expectedAdapter) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_adapter",
      reasons: ["In-memory port kind does not match the composed gate adapter."],
      requiredActions: ["Rebuild the composed gate with the matching fake adapter boundary."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.gateDecision.operation !== input.expectedOperation
  ) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["In-memory port operation does not match the approved composed gate operation."],
      requiredActions: ["Use the operation approved by the composed gate."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.gateDecision.surface !== input.expectedSurface
  ) {
    return buildInMemoryPortPlan(input, {
      expectedConsumer,
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["In-memory port surface does not match the approved composed gate surface."],
      requiredActions: ["Use the surface approved by the composed gate."],
    });
  }

  return buildInMemoryPortPlan(input, {
    expectedConsumer,
    expectedAdapter,
    allowed: true,
    outcome: "allow_in_memory_port_plan",
    reasons: [],
    requiredActions: [
      "Keep this as a provider-free plan until a real repository or endpoint contract is approved.",
    ],
  });
}

function findComposedGateInvariantActions(
  gate: SafeSurfaceComposedGateDecision,
): readonly string[] {
  const actions: string[] = [];

  if (gate.version !== "safe_surface_composed_gate_v1") {
    actions.push("Re-evaluate the composed gate with the current contract version.");
  }

  if (gate.allowed && gate.outcome !== "allow_composed_gate") {
    actions.push("Allowed composed gate decisions must use outcome=allow_composed_gate.");
  }

  if (
    gate.allowed &&
    (!gate.surface || !gate.consumer || !gate.adapter || !gate.operation)
  ) {
    actions.push("Allowed composed gate decisions require surface, consumer, adapter and operation.");
  }

  if (
    gate.payloadAccepted !== false ||
    gate.payloadReturned !== false ||
    gate.payloadPersisted !== false ||
    gate.repositoryWriteExecuted !== false ||
    gate.routeHandlerExecuted !== false ||
    gate.responseBodyCreated !== false
  ) {
    actions.push("Composed gate decisions must not accept, return, persist, write, route or create responses.");
  }

  if (
    gate.providerBacked !== false ||
    gate.databaseQueryPerformed !== false ||
    gate.externalApiCalled !== false ||
    gate.storageProviderCalled !== false ||
    gate.queueJobCreated !== false ||
    gate.realDataRequired !== false
  ) {
    actions.push("Composed gate decisions must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedConsumer(port: SafeSurfaceInMemoryPortKind): SafeSurfaceConsumer {
  return port === "in_memory_repository_port" ? "repository" : "endpoint";
}

function resolveExpectedAdapter(port: SafeSurfaceInMemoryPortKind): SafeSurfaceAdapterKind {
  return port === "in_memory_repository_port" ? "fake_repository" : "fake_endpoint";
}

function buildInMemoryPortPlan(
  input: SafeSurfaceInMemoryPortInput,
  plan: Pick<
    SafeSurfaceInMemoryPortPlan,
    | "expectedConsumer"
    | "expectedAdapter"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceInMemoryPortPlan {
  return {
    version: "safe_surface_in_memory_port_plan_v1",
    allowed: plan.allowed,
    outcome: plan.outcome,
    port: input.port,
    expectedConsumer: plan.expectedConsumer,
    expectedAdapter: plan.expectedAdapter,
    surface: input.gateDecision?.surface,
    operation: input.gateDecision?.operation,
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
    reasons: plan.reasons,
    requiredActions: plan.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: input.gateDecision?.surface ?? "admin_projection",
      action: input.gateDecision?.operation,
      outcome: plan.outcome,
      organizationId: input.gateDecision?.metadataRedacted.organizationId,
      correlationId: input.gateDecision?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.gateDecision?.metadataRedacted.organizationId),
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
