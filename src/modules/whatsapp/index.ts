export type {
  WhatsAppAuditSafeContentSummary,
  WhatsAppAuditSafeLogSummary,
  WhatsAppContactSnapshot,
  WhatsAppContractError,
  WhatsAppDeliveryStatus,
  WhatsAppHeaderValue,
  WhatsAppHeaders,
  WhatsAppIdempotencyKey,
  WhatsAppInboundEvent,
  WhatsAppInboundEventType,
  WhatsAppInboundRiskFlags,
  WhatsAppIngressGateDecision,
  WhatsAppIngressGateName,
  WhatsAppIngressGateState,
  WhatsAppIngressGates,
  WhatsAppMediaContentRef,
  WhatsAppMediaContentRefKind,
  WhatsAppMediaEventType,
  WhatsAppMediaMetadata,
  WhatsAppNormalizationFailure,
  WhatsAppNormalizationResult,
  WhatsAppNormalizationSuccess,
  WhatsAppProfileGateSnapshot,
  WhatsAppProviderTrustLevel,
  WhatsAppProviderType,
  WhatsAppProviderWebhookEnvelope,
  WhatsAppRecoverableErrorCode,
  WhatsAppStatusUpdate,
  WhatsAppSubscriptionGateSnapshot,
  WhatsAppTextContent,
} from "./types.js";

export type {
  WhatsAppGateDecisionInput,
  WhatsAppProviderAdapter,
  WhatsAppProviderProfile,
} from "./provider-adapter.js";

export {
  WHATSAPP_PROVIDER_PROFILES,
  buildGateDecision,
  buildWhatsAppContractError,
  buildWhatsAppIdempotencyKey,
  buildWhatsAppIngressGates,
  getWhatsAppProviderProfile,
  isKnownWhatsAppProvider,
} from "./provider-adapter.js";

export {
  buildAuditSafeLogSummary,
  normalizeWhatsAppInboundEvent,
} from "./inbound-normalizer.js";

export type {
  WhatsAppWebhookHttpMethod,
  WhatsAppWebhookRuntimeEnvironment,
  WhatsAppWebhookSecurityDecision,
  WhatsAppWebhookSecurityInput,
  WhatsAppWebhookSecurityMode,
} from "./webhook-security.js";

export { decideWhatsAppWebhookAcceptance } from "./webhook-security.js";
