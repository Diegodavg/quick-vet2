import type {
  WhatsAppContractError,
  WhatsAppIdempotencyKey,
  WhatsAppIngressGateDecision,
  WhatsAppIngressGateName,
  WhatsAppIngressGates,
  WhatsAppNormalizationResult,
  WhatsAppProviderTrustLevel,
  WhatsAppProviderType,
  WhatsAppProviderWebhookEnvelope,
  WhatsAppRecoverableErrorCode,
} from "./types.js";

export interface WhatsAppProviderProfile {
  readonly provider: WhatsAppProviderType;
  readonly trustLevel: WhatsAppProviderTrustLevel;
  readonly productionAllowed: boolean;
  readonly requiresWebhookSignature: boolean;
  readonly supportsOfficialTemplates: boolean;
  readonly warnings: readonly string[];
}

export interface WhatsAppProviderAdapter {
  readonly provider: WhatsAppProviderType;
  readonly profile: WhatsAppProviderProfile;
  normalizeInbound(envelope: WhatsAppProviderWebhookEnvelope): WhatsAppNormalizationResult;
}

export interface WhatsAppGateDecisionInput {
  readonly allowed?: boolean;
  readonly state?: WhatsAppIngressGateDecision["state"];
  readonly reason?: string;
  readonly requiredActions?: readonly string[];
  readonly recoverable?: boolean;
  readonly evaluatedBy?: WhatsAppIngressGateDecision["evaluatedBy"];
}

export const WHATSAPP_PROVIDER_PROFILES: Record<WhatsAppProviderType, WhatsAppProviderProfile> = {
  official_cloud_api: {
    provider: "official_cloud_api",
    trustLevel: "production_official",
    productionAllowed: true,
    requiresWebhookSignature: true,
    supportsOfficialTemplates: true,
    warnings: [
      "Use the official WhatsApp Business Platform contract for production traffic.",
      "Webhook signature validation must be wired before a real route is exposed.",
    ],
  },
  evolution_cloud_api: {
    provider: "evolution_cloud_api",
    trustLevel: "managed_middleware",
    productionAllowed: false,
    requiresWebhookSignature: true,
    supportsOfficialTemplates: false,
    warnings: [
      "Evolution Cloud API is treated as middleware and needs an ADR before production use.",
      "Provider failures must remain recoverable and auditable.",
    ],
  },
  evolution_baileys_lab: {
    provider: "evolution_baileys_lab",
    trustLevel: "lab_only",
    productionAllowed: false,
    requiresWebhookSignature: false,
    supportsOfficialTemplates: false,
    warnings: [
      "Baileys-based ingestion is lab-only and must not be used for production clinical traffic.",
      "Session loss, account blocking, and unsupported WhatsApp behavior are expected risks.",
    ],
  },
};

export function isKnownWhatsAppProvider(value: string): value is WhatsAppProviderType {
  return (
    value === "official_cloud_api" ||
    value === "evolution_cloud_api" ||
    value === "evolution_baileys_lab"
  );
}

export function getWhatsAppProviderProfile(provider: WhatsAppProviderType): WhatsAppProviderProfile {
  return WHATSAPP_PROVIDER_PROFILES[provider];
}

export function buildWhatsAppIdempotencyKey(input: {
  readonly provider: WhatsAppProviderType;
  readonly providerEventId: string;
  readonly providerMessageId: string;
}): WhatsAppIdempotencyKey {
  const eventPart = encodeIdPart(input.providerEventId);
  const messagePart = encodeIdPart(input.providerMessageId);

  return `${input.provider}:event:${eventPart}:message:${messagePart}` as WhatsAppIdempotencyKey;
}

export function buildWhatsAppContractError(input: {
  readonly code: WhatsAppRecoverableErrorCode;
  readonly message: string;
  readonly provider?: WhatsAppProviderType;
  readonly recoverable?: boolean;
  readonly retryable?: boolean;
  readonly requiredActions?: readonly string[];
  readonly safeDetails?: Readonly<Record<string, string | number | boolean>>;
}): WhatsAppContractError {
  return {
    code: input.code,
    message: input.message,
    provider: input.provider,
    recoverable: input.recoverable ?? true,
    retryable: input.retryable ?? false,
    requiredActions: input.requiredActions ?? [],
    safeDetails: input.safeDetails,
  };
}

export function buildWhatsAppIngressGates(input?: {
  readonly trial?: WhatsAppGateDecisionInput;
  readonly subscription?: WhatsAppGateDecisionInput;
  readonly profile?: WhatsAppGateDecisionInput;
}): WhatsAppIngressGates {
  const trial = buildGateDecision("trial", input?.trial);
  const subscription = buildGateDecision("subscription", input?.subscription);
  const profile = buildGateDecision("profile", input?.profile);
  const decisions = [trial, subscription, profile];
  const pendingExternalChecks = decisions
    .filter((decision) => decision.state === "pending" || decision.state === "unknown")
    .map((decision) => decision.name);

  return {
    trial,
    subscription,
    profile,
    clinicalProcessingAllowed: decisions.every((decision) => decision.allowed),
    pendingExternalChecks,
    requiredActions: uniqueStrings(decisions.flatMap((decision) => decision.requiredActions)),
  };
}

export function buildGateDecision(
  name: WhatsAppIngressGateName,
  input?: WhatsAppGateDecisionInput,
): WhatsAppIngressGateDecision {
  const state = input?.state ?? inferGateState(input?.allowed);
  const allowed = input?.allowed ?? state === "allowed";
  const pending = state === "pending" || state === "unknown";

  return {
    name,
    state,
    allowed,
    recoverable: input?.recoverable ?? state !== "blocked",
    evaluatedBy: input?.evaluatedBy ?? (pending ? "external_module_pending" : "whatsapp_contract"),
    reason: input?.reason ?? getDefaultGateReason(name, state),
    requiredActions: input?.requiredActions ?? getDefaultGateActions(name, state),
  };
}

function inferGateState(allowed: boolean | undefined): WhatsAppIngressGateDecision["state"] {
  if (allowed === true) {
    return "allowed";
  }

  if (allowed === false) {
    return "blocked";
  }

  return "pending";
}

function getDefaultGateReason(
  name: WhatsAppIngressGateName,
  state: WhatsAppIngressGateDecision["state"],
): string {
  if (state === "allowed") {
    return `${name} gate already allows WhatsApp ingestion.`;
  }

  if (state === "blocked") {
    return `${name} gate blocks clinical processing for this WhatsApp event.`;
  }

  return `${name} gate must be resolved by its owner module before clinical processing.`;
}

function getDefaultGateActions(
  name: WhatsAppIngressGateName,
  state: WhatsAppIngressGateDecision["state"],
): readonly string[] {
  if (state === "allowed") {
    return [];
  }

  if (state === "blocked") {
    return [`Stop clinical processing until the ${name} gate is open.`];
  }

  return [`Resolve the ${name} gate without calling providers from the WhatsApp module.`];
}

function encodeIdPart(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
