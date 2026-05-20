import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type {
  SafeSurfaceAdapterKind,
  SafeSurfaceAdapterOperation,
  SafeSurfaceAdapterPlan,
} from "./safe-surface-adapters.js";
import type {
  SafeSurfaceConsumer,
  SafeSurfaceContractDecision,
  SafeSurfaceName,
} from "./safe-surface-contract.js";
import type { SafeSurfaceDtoDecision } from "./safe-surface-dtos.js";

export const PROVIDER_FREE_SAFE_SURFACE_COMPOSED_GATE_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  payloadAccepted: false,
  payloadReturned: false,
  payloadPersisted: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceComposedGateOutcome =
  | "allow_composed_gate"
  | "deny_missing_dto_decision"
  | "deny_missing_safe_surface_decision"
  | "deny_missing_adapter_plan"
  | "deny_dto_decision"
  | "deny_safe_surface_decision"
  | "deny_adapter_plan"
  | "deny_invalid_decision"
  | "deny_surface_mismatch"
  | "deny_consumer_mismatch"
  | "deny_tenant_mismatch"
  | "deny_correlation_mismatch"
  | "deny_adapter_mismatch";

export interface SafeSurfaceComposedGateInput {
  readonly dtoDecision?: SafeSurfaceDtoDecision;
  readonly surfaceDecision?: SafeSurfaceContractDecision;
  readonly adapterPlan?: SafeSurfaceAdapterPlan;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedConsumer?: SafeSurfaceConsumer;
  readonly expectedAdapter?: SafeSurfaceAdapterKind;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceComposedGateDecision {
  readonly version: "safe_surface_composed_gate_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceComposedGateOutcome;
  readonly surface?: SafeSurfaceName;
  readonly consumer?: SafeSurfaceConsumer;
  readonly adapter?: SafeSurfaceAdapterKind;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly dtoAllowed: boolean;
  readonly surfaceAllowed: boolean;
  readonly adapterAllowed: boolean;
  readonly payloadAccepted: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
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

export function evaluateSafeSurfaceComposedGate(
  input: SafeSurfaceComposedGateInput,
): SafeSurfaceComposedGateDecision {
  if (!input.dtoDecision) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_missing_dto_decision",
      reasons: ["A composed safe surface gate requires an approved DTO decision."],
      requiredActions: ["Evaluate the projected payload with evaluateSafeSurfaceDto first."],
    });
  }

  if (!input.surfaceDecision) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_missing_safe_surface_decision",
      reasons: ["A composed safe surface gate requires an approved safe surface decision."],
      requiredActions: ["Evaluate the DTO payload with evaluateSafeSurfaceContract before adapter planning."],
    });
  }

  if (!input.adapterPlan) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_missing_adapter_plan",
      reasons: ["A composed safe surface gate requires an approved fake adapter plan."],
      requiredActions: ["Plan the provider-free adapter before opening any future port."],
    });
  }

  const composedInput = {
    ...input,
    dtoDecision: input.dtoDecision,
    surfaceDecision: input.surfaceDecision,
    adapterPlan: input.adapterPlan,
  };

  const invalidDecisionActions = findInvalidDecisionActions(composedInput);
  if (invalidDecisionActions.length > 0) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_invalid_decision",
      reasons: ["Composed gate decisions must be untampered, provider-free and non-executing."],
      requiredActions: invalidDecisionActions,
    });
  }

  if (!composedInput.dtoDecision.allowed) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_dto_decision",
      reasons: ["The DTO gate denied the surface before composed planning."],
      requiredActions: composedInput.dtoDecision.requiredActions,
    });
  }

  if (!composedInput.surfaceDecision.allowed) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_safe_surface_decision",
      reasons: ["The safe surface contract denied the surface before composed planning."],
      requiredActions: composedInput.surfaceDecision.requiredActions,
    });
  }

  if (!composedInput.adapterPlan.allowed) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_adapter_plan",
      reasons: ["The fake adapter plan denied the surface before composed planning."],
      requiredActions: composedInput.adapterPlan.requiredActions,
    });
  }

  if (!surfaceMatches(composedInput)) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_surface_mismatch",
      reasons: ["DTO, safe surface and adapter decisions must describe the same surface."],
      requiredActions: ["Rebuild the composed plan from one projected safe surface."],
    });
  }

  if (!consumerMatches(composedInput)) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_consumer_mismatch",
      reasons: ["Safe surface consumer and adapter boundary must match."],
      requiredActions: ["Re-evaluate and re-plan using one repository or endpoint consumer."],
    });
  }

  if (!tenantMatches(composedInput)) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_tenant_mismatch",
      reasons: ["DTO, safe surface and adapter decisions must share the same tenant scope."],
      requiredActions: ["Resolve tenant scope server-side and rebuild all decisions."],
    });
  }

  if (!correlationMatches(composedInput)) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_correlation_mismatch",
      reasons: ["DTO, safe surface and adapter decisions must share the same correlation id."],
      requiredActions: ["Generate one correlation id server-side and rebuild all decisions."],
    });
  }

  if (!adapterMatches(composedInput)) {
    return buildComposedGateDecision(input, {
      allowed: false,
      outcome: "deny_adapter_mismatch",
      reasons: ["Adapter kind or operation does not match the expected composed boundary."],
      requiredActions: ["Use the adapter and operation approved for this composed gate."],
    });
  }

  return buildComposedGateDecision(input, {
    allowed: true,
    outcome: "allow_composed_gate",
    reasons: [],
    requiredActions: [
      "Keep this gate provider-free until a future in-memory port contract is approved.",
    ],
  });
}

function findInvalidDecisionActions(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "dtoDecision" | "surfaceDecision" | "adapterPlan">
  >,
): readonly string[] {
  const actions: string[] = [];

  if (input.dtoDecision.version !== "safe_surface_dto_v1") {
    actions.push("Re-evaluate the DTO with the current DTO contract version.");
  }

  if (!input.dtoDecision.supportedSurface) {
    actions.push("Use a DTO surface with an explicit schema before composed planning.");
  }

  if (
    input.dtoDecision.payloadReturned !== false ||
    input.dtoDecision.payloadPersisted !== false ||
    input.dtoDecision.unknownKeysReturned !== false ||
    input.dtoDecision.requiredKeysReturned !== false
  ) {
    actions.push("DTO decisions must not return payloads, unknown keys or required keys.");
  }

  if (
    input.dtoDecision.providerBacked !== false ||
    input.dtoDecision.databaseQueryPerformed !== false ||
    input.dtoDecision.externalApiCalled !== false ||
    input.dtoDecision.storageProviderCalled !== false ||
    input.dtoDecision.queueJobCreated !== false ||
    input.dtoDecision.realDataRequired !== false
  ) {
    actions.push("DTO decisions must remain provider-free and real-data-free.");
  }

  if (input.surfaceDecision.version !== "safe_surface_contract_v1") {
    actions.push("Re-evaluate the safe surface with the current contract version.");
  }

  if (input.surfaceDecision.allowed && !input.surfaceDecision.organizationId) {
    actions.push("Allowed safe surface decisions require server-resolved organization scope.");
  }

  if (input.surfaceDecision.allowed && !input.surfaceDecision.correlationId) {
    actions.push("Allowed safe surface decisions require server-generated correlation id.");
  }

  if (!surfaceConsumerFlagsAreConsistent(input.surfaceDecision)) {
    actions.push("Safe surface consumer and repository/endpoint flags must be internally consistent.");
  }

  if (
    input.surfaceDecision.payloadReturned !== false ||
    input.surfaceDecision.payloadPersisted !== false ||
    input.surfaceDecision.payloadInspected !== true ||
    input.surfaceDecision.rawContentIncluded !== false
  ) {
    actions.push("Safe surface decisions must inspect without returning, persisting or exposing raw content.");
  }

  if (
    input.surfaceDecision.providerBacked !== false ||
    input.surfaceDecision.databaseQueryPerformed !== false ||
    input.surfaceDecision.externalApiCalled !== false ||
    input.surfaceDecision.storageProviderCalled !== false ||
    input.surfaceDecision.queueJobCreated !== false ||
    input.surfaceDecision.realDataRequired !== false
  ) {
    actions.push("Safe surface decisions must remain provider-free and real-data-free.");
  }

  if (input.adapterPlan.version !== "safe_surface_adapter_plan_v1") {
    actions.push("Re-plan the adapter with the current adapter contract version.");
  }

  if (!adapterBoundaryIsConsistent(input.adapterPlan)) {
    actions.push("Adapter kind, operation and expected consumer must be internally consistent.");
  }

  if (
    input.adapterPlan.payloadAccepted !== false ||
    input.adapterPlan.payloadReturned !== false ||
    input.adapterPlan.payloadPersisted !== false ||
    input.adapterPlan.repositoryWriteExecuted !== false ||
    input.adapterPlan.routeHandlerExecuted !== false ||
    input.adapterPlan.responseBodyCreated !== false
  ) {
    actions.push("Adapter plans must not accept, return, persist, write, route or create responses.");
  }

  if (
    input.adapterPlan.providerBacked !== false ||
    input.adapterPlan.databaseQueryPerformed !== false ||
    input.adapterPlan.externalApiCalled !== false ||
    input.adapterPlan.storageProviderCalled !== false ||
    input.adapterPlan.queueJobCreated !== false ||
    input.adapterPlan.realDataRequired !== false
  ) {
    actions.push("Adapter plans must remain provider-free and real-data-free.");
  }

  return actions;
}

function surfaceMatches(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "dtoDecision" | "surfaceDecision" | "adapterPlan">
  > & Pick<SafeSurfaceComposedGateInput, "expectedSurface">,
): boolean {
  const surface = input.dtoDecision.surface;

  return (
    input.surfaceDecision.surface === surface &&
    input.adapterPlan.surface === surface &&
    (input.expectedSurface === undefined || input.expectedSurface === surface)
  );
}

function consumerMatches(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "surfaceDecision" | "adapterPlan">
  > & Pick<SafeSurfaceComposedGateInput, "expectedConsumer">,
): boolean {
  const consumer = input.surfaceDecision.consumer;

  return (
    input.adapterPlan.expectedConsumer === consumer &&
    (input.expectedConsumer === undefined || input.expectedConsumer === consumer)
  );
}

function tenantMatches(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "dtoDecision" | "surfaceDecision" | "adapterPlan">
  >,
): boolean {
  const dtoTenant = input.dtoDecision.metadataRedacted.organizationId;
  const surfaceTenant = input.surfaceDecision.organizationId;
  const adapterTenant = input.adapterPlan.metadataRedacted.organizationId;

  return Boolean(dtoTenant && surfaceTenant && adapterTenant) &&
    dtoTenant === surfaceTenant &&
    adapterTenant === surfaceTenant;
}

function correlationMatches(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "dtoDecision" | "surfaceDecision" | "adapterPlan">
  >,
): boolean {
  const dtoCorrelation = input.dtoDecision.metadataRedacted.correlationId;
  const surfaceCorrelation = input.surfaceDecision.correlationId;
  const adapterCorrelation = input.adapterPlan.metadataRedacted.correlationId;

  return Boolean(dtoCorrelation && surfaceCorrelation && adapterCorrelation) &&
    dtoCorrelation === surfaceCorrelation &&
    adapterCorrelation === surfaceCorrelation;
}

function adapterMatches(
  input: Required<
    Pick<SafeSurfaceComposedGateInput, "adapterPlan">
  > & Pick<SafeSurfaceComposedGateInput, "expectedAdapter" | "expectedOperation">,
): boolean {
  return (
    (input.expectedAdapter === undefined || input.adapterPlan.adapter === input.expectedAdapter) &&
    (input.expectedOperation === undefined || input.adapterPlan.operation === input.expectedOperation)
  );
}

function surfaceConsumerFlagsAreConsistent(
  decision: SafeSurfaceContractDecision,
): boolean {
  if (decision.consumer === "repository") {
    return decision.safeForRepository === decision.allowed && decision.safeForEndpoint === false;
  }

  if (decision.consumer === "endpoint") {
    return decision.safeForEndpoint === decision.allowed && decision.safeForRepository === false;
  }

  return decision.safeForEndpoint === false && decision.safeForRepository === false;
}

function adapterBoundaryIsConsistent(plan: SafeSurfaceAdapterPlan): boolean {
  const expectedConsumer = plan.adapter === "fake_repository" ? "repository" : "endpoint";
  const operationConsumer =
    plan.operation === "append_audit_event" ||
    plan.operation === "store_admin_snapshot" ||
    plan.operation === "store_safe_projection"
      ? "repository"
      : "endpoint";

  return plan.expectedConsumer === expectedConsumer && operationConsumer === expectedConsumer;
}

function buildComposedGateDecision(
  input: SafeSurfaceComposedGateInput,
  decision: Pick<
    SafeSurfaceComposedGateDecision,
    "allowed" | "outcome" | "reasons" | "requiredActions"
  >,
): SafeSurfaceComposedGateDecision {
  const surface = input.dtoDecision?.surface ?? input.surfaceDecision?.surface ?? input.adapterPlan?.surface;
  const consumer = input.surfaceDecision?.consumer ?? input.adapterPlan?.expectedConsumer;

  return {
    version: "safe_surface_composed_gate_v1",
    allowed: decision.allowed,
    outcome: decision.outcome,
    surface,
    consumer,
    adapter: input.adapterPlan?.adapter,
    operation: input.adapterPlan?.operation,
    dtoAllowed: input.dtoDecision?.allowed ?? false,
    surfaceAllowed: input.surfaceDecision?.allowed ?? false,
    adapterAllowed: input.adapterPlan?.allowed ?? false,
    payloadAccepted: false,
    payloadReturned: false,
    payloadPersisted: false,
    repositoryWriteExecuted: false,
    routeHandlerExecuted: false,
    responseBodyCreated: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    reasons: decision.reasons,
    requiredActions: decision.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: surface ?? "admin_projection",
      action: input.adapterPlan?.operation,
      outcome: decision.outcome,
      organizationId: input.surfaceDecision?.organizationId,
      correlationId: input.surfaceDecision?.correlationId,
      tenantScoped: Boolean(input.surfaceDecision?.organizationId),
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
