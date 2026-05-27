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
  WhatsAppIngestionSafeMetadata,
  WhatsAppIngestionSafeMetadataKey,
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
  createWhatsAppIngestionSafeMetadata,
  normalizeWhatsAppInboundEvent,
} from "./inbound-normalizer.js";

export type {
  LocalProviderCallFlags,
  LocalWhatsAppAiSimulationInput,
  LocalWhatsAppAiSimulationResult,
  LocalWhatsAppAiSimulationSummary,
  LocalWhatsAppAiSimulatorVersion,
  LocalWhatsAppBillingState,
} from "./local-whatsapp-ai-simulator.js";

export { runLocalWhatsAppAiSimulation } from "./local-whatsapp-ai-simulator.js";

export type {
  WhatsAppWebhookHttpMethod,
  WhatsAppWebhookRuntimeEnvironment,
  WhatsAppWebhookSafeLogSummary,
  WhatsAppWebhookSafeMetadata,
  WhatsAppWebhookSafeMetadataKey,
  WhatsAppWebhookSecurityDecision,
  WhatsAppWebhookSecurityInput,
  WhatsAppWebhookSecurityMode,
} from "./webhook-security.js";

export {
  createWhatsAppWebhookSafeMetadata,
  decideWhatsAppWebhookAcceptance,
} from "./webhook-security.js";

export type {
  OfficialWhatsAppManagerStatus,
  OfficialWhatsAppNumberActivationCheck,
  OfficialWhatsAppNumberActivationCheckId,
  OfficialWhatsAppNumberActivationCheckStatus,
  OfficialWhatsAppNumberActivationInput,
  OfficialWhatsAppNumberActivationPacket,
  OfficialWhatsAppNumberActivationState,
} from "./official-number-activation.js";

export {
  WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_VERSION,
  buildDefaultOfficialWhatsAppNumberActivationPacket,
  buildOfficialWhatsAppNumberActivationPacket,
} from "./official-number-activation.js";

export type {
  OfficialWhatsAppReplyDiagnosticCheck,
  OfficialWhatsAppReplyDiagnosticCheckId,
  OfficialWhatsAppReplyDiagnosticCheckStatus,
  OfficialWhatsAppReplyDiagnosticInput,
  OfficialWhatsAppReplyDiagnosticPacket,
  OfficialWhatsAppReplyDiagnosticStatus,
} from "./official-reply-diagnostic.js";

export {
  WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_VERSION,
  buildDefaultOfficialWhatsAppReplyDiagnosticPacket,
  buildOfficialWhatsAppReplyDiagnosticPacket,
} from "./official-reply-diagnostic.js";

export type {
  OfficialWhatsAppPreparedTextRequest,
  OfficialWhatsAppPilotContactAccessDecision,
  OfficialWhatsAppPilotContactDecisionReason,
  OfficialWhatsAppRuntimeConfig,
  OfficialWhatsAppRuntimeSafeMetadata,
  OfficialWhatsAppRuntimeSafeStatus,
  OfficialWhatsAppRuntimeStatusKey,
  OfficialWhatsAppSendResult,
  OfficialWhatsAppSignatureDecision,
  OfficialWhatsAppTextMessageInput,
  OfficialWhatsAppTextPayload,
} from "./official-cloud-api.js";

export {
  DEFAULT_WHATSAPP_GRAPH_API_VERSION,
  WHATSAPP_TEXT_BODY_MAX_LENGTH,
  buildOfficialWhatsAppTextPayload,
  decideOfficialWhatsAppPilotContactAccess,
  normalizeOfficialWhatsAppChallenge,
  prepareOfficialWhatsAppTextRequest,
  resolveOfficialWhatsAppRuntimeConfig,
  sendOfficialWhatsAppTextMessage,
  verifyOfficialWhatsAppSignature,
} from "./official-cloud-api.js";

export type {
  OfficialWhatsAppFirstAttendanceReply,
  OfficialWhatsAppFirstAttendanceReplyInput,
  OfficialWhatsAppFirstAttendanceReplySafeSummary,
} from "./official-first-attendance-reply.js";

export {
  OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION,
  buildOfficialWhatsAppFirstAttendanceReply,
} from "./official-first-attendance-reply.js";

export type {
  OfficialWhatsAppCommercialGateDecision,
  OfficialWhatsAppCommercialGateInput,
  OfficialWhatsAppCommercialGateOutcome,
  OfficialWhatsAppCommercialGateReplyMode,
  OfficialWhatsAppTrialUsageInstruction,
} from "./official-commercial-gate.js";

export {
  OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION,
  buildOfficialWhatsAppCommercialGateReply,
  decideOfficialWhatsAppCommercialGate,
} from "./official-commercial-gate.js";

export type {
  WhatsAppContactCandidate,
  WhatsAppContactKind,
  WhatsAppContactResolutionDecision,
  WhatsAppContactResolutionInput,
  WhatsAppContactResolutionStatus,
} from "./contact-resolution.js";

export {
  WHATSAPP_CONTACT_RESOLUTION_VERSION,
  resolveWhatsAppContact,
} from "./contact-resolution.js";

export type {
  WhatsAppAccessPacket,
  WhatsAppAccessPacketInput,
  WhatsAppAccessPacketStatus,
} from "./access-packet.js";

export {
  WHATSAPP_ACCESS_PACKET_VERSION,
  buildWhatsAppAccessPacket,
} from "./access-packet.js";

export type {
  WhatsAppTenantAccessLookupKind,
  WhatsAppTenantAccessRepositoryLookup,
  WhatsAppTenantAccessRepositoryOutputContract,
  WhatsAppTenantAccessRepositoryPlan,
  WhatsAppTenantAccessRepositoryReadRequest,
  WhatsAppTenantAccessRepositoryStatus,
} from "./tenant-access-repository-contract.js";

export {
  WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION,
  planWhatsAppTenantAccessRepositoryRead,
} from "./tenant-access-repository-contract.js";

export type {
  WhatsAppTrialUsageContractDecision,
  WhatsAppTrialUsageContractInput,
  WhatsAppTrialUsageKind,
  WhatsAppTrialUsagePersistenceInstruction,
  WhatsAppTrialUsageStatus,
} from "./trial-usage-contract.js";

export {
  WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION,
  decideWhatsAppTrialUsage,
} from "./trial-usage-contract.js";

export type {
  WhatsAppTrialUsageRepositoryBlocker,
  WhatsAppTrialUsageRepositoryBlockerCode,
  WhatsAppTrialUsageRepositoryContractResult,
  WhatsAppTrialUsageRepositoryDecision,
  WhatsAppTrialUsageRepositoryEventCandidate,
  WhatsAppTrialUsageRepositorySafeSummary,
  WhatsAppTrialUsageRepositorySkipReason,
  WhatsAppTrialUsageRepositoryWriteRequest,
} from "./trial-usage-repository-contract.js";

export {
  WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_BOUNDARY,
  WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION,
  buildDefaultWhatsAppTrialUsageRepositoryWriteRequest,
  evaluateWhatsAppTrialUsageRepositoryContract,
} from "./trial-usage-repository-contract.js";

export type {
  WhatsAppTrialUsageInMemoryAppendResult,
  WhatsAppTrialUsageInMemoryEvent,
  WhatsAppTrialUsageInMemoryRepository,
  WhatsAppTrialUsageInMemoryRepositorySafeSummary,
  WhatsAppTrialUsageInMemoryRepositoryStatus,
  WhatsAppTrialUsageInMemoryState,
} from "./trial-usage-in-memory-repository.js";

export {
  WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION,
  createWhatsAppTrialUsageInMemoryRepository,
} from "./trial-usage-in-memory-repository.js";

export type {
  WhatsAppAiReplyMode,
  WhatsAppAiReplyRuntimeConfig,
  WhatsAppAiReplyRuntimeSafeStatus,
} from "./ai-reply-runtime.js";

export {
  WHATSAPP_AI_REPLY_RUNTIME_VERSION,
  resolveWhatsAppAiReplyRuntimeConfig,
} from "./ai-reply-runtime.js";

export type {
  WhatsAppFreeTrialDecision,
  WhatsAppFreeTrialRecord,
  WhatsAppFreeTrialStatus,
} from "./free-trial-gate.js";

export {
  WHATSAPP_FREE_TRIAL_GATE_VERSION,
  WHATSAPP_FREE_TRIAL_LIMITS,
  consumeWhatsAppFreeTrial,
  createWhatsAppFreeTrialRecord,
  evaluateWhatsAppFreeTrial,
} from "./free-trial-gate.js";

export type {
  WhatsAppMvpAccessDecision,
  WhatsAppPaidContactPlanCode,
  WhatsAppPaidContactRecord,
} from "./mvp-trial-store.js";

export {
  activateWhatsAppPaidContact,
  activateWhatsAppPaidContactHash,
  buildWhatsAppMvpContactHash,
  parsePaidContacts,
  parseWhatsAppPaidContactPlanCode,
  resolveAndConsumeWhatsAppMvpAccess,
} from "./mvp-trial-store.js";

export type {
  WhatsAppRuntimeAccessBridge,
  WhatsAppRuntimeAccessBridgeInput,
  WhatsAppRuntimeAccessBridgeStatus,
} from "./runtime-access-bridge.js";

export {
  WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION,
  buildDefaultWhatsAppRuntimeAccessBridge,
  buildWhatsAppRuntimeAccessBridge,
} from "./runtime-access-bridge.js";

export type {
  WhatsAppRuntimeReadinessProjection,
  WhatsAppRuntimeReadinessProjectionBlocker,
  WhatsAppRuntimeReadinessProjectionMetric,
  WhatsAppRuntimeReadinessProjectionStatus,
  WhatsAppRuntimeReadinessPublicSaleStatus,
  WhatsAppRuntimeReadinessTone,
} from "./runtime-readiness-projection.js";

export {
  WHATSAPP_RUNTIME_READINESS_PROJECTION_VERSION,
  projectWhatsAppRuntimeReadiness,
} from "./runtime-readiness-projection.js";
