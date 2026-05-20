import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  SubscriptionStatus,
  UserId,
} from "../core/types.js";
import type { SafeMetadata } from "../core/safe-metadata.js";
import type { TenantScopedReferenceHash } from "../core/tenant-scoped-hash.js";
import type { MembershipRole } from "../organizations/types.js";
import type {
  ClinicalAccessMode,
  ClinicalProfileType,
  ProfileValidationStatus,
} from "../users/types.js";

export type WhatsAppProviderType =
  | "official_cloud_api"
  | "evolution_cloud_api"
  | "evolution_baileys_lab";

export type WhatsAppProviderTrustLevel =
  | "production_official"
  | "managed_middleware"
  | "lab_only";

export type WhatsAppInboundEventType =
  | "text"
  | "audio"
  | "image"
  | "pdf"
  | "document"
  | "exam"
  | "report"
  | "status";

export type WhatsAppMediaEventType = Exclude<WhatsAppInboundEventType, "text" | "status">;

export type WhatsAppIdempotencyKey = Brand<string, "WhatsAppIdempotencyKey">;

export type WhatsAppHeaderValue = string | readonly string[] | undefined;

export type WhatsAppHeaders = Readonly<Record<string, WhatsAppHeaderValue>>;

export type WhatsAppDeliveryStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "deleted"
  | "unknown";

export type WhatsAppRecoverableErrorCode =
  | "provider_not_supported"
  | "webhook_rejected"
  | "missing_required_id"
  | "unsupported_event_type"
  | "malformed_payload"
  | "duplicate_event"
  | "media_metadata_missing"
  | "gate_blocked"
  | "external_provider_unavailable"
  | "contract_not_implemented";

export interface WhatsAppProviderWebhookEnvelope {
  readonly provider: WhatsAppProviderType;
  readonly receivedAt: ISODateTimeString;
  readonly payload: unknown;
  readonly headers?: WhatsAppHeaders;
  readonly providerEventId?: string;
  readonly providerMessageId?: string;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
  readonly sourceIp?: string;
}

export interface WhatsAppContactSnapshot {
  readonly providerContactId?: string;
  readonly userId?: UserId;
  readonly phoneNumber?: string;
  readonly phoneNumberHash?: string;
  readonly displayName?: string;
}

export interface WhatsAppTextContent {
  readonly kind: "text";
  readonly text: string;
  readonly characterCount: number;
}

export interface WhatsAppMediaMetadata {
  readonly eventType: WhatsAppMediaEventType;
  readonly providerMediaId?: string;
  readonly fileName?: string;
  readonly mimeType?: string;
  readonly sizeBytes?: number;
  readonly sha256?: string;
  readonly pageCount?: number;
  readonly durationMs?: number;
}

export type WhatsAppMediaContentRefKind =
  | "provider_media_id"
  | "external_url"
  | "storage_object"
  | "deferred";

export interface WhatsAppMediaContentRef {
  readonly kind: WhatsAppMediaContentRefKind;
  readonly providerMediaId?: string;
  readonly externalUrl?: string;
  readonly storageObjectKey?: string;
  readonly expiresAt?: ISODateTimeString;
}

export interface WhatsAppStatusUpdate {
  readonly status: WhatsAppDeliveryStatus;
  readonly targetMessageId: string;
  readonly occurredAt?: ISODateTimeString;
  readonly reason?: string;
}

export interface WhatsAppSubscriptionGateSnapshot {
  readonly status?: SubscriptionStatus;
  readonly activeUntil?: ISODateTimeString;
}

export interface WhatsAppProfileGateSnapshot {
  readonly type?: ClinicalProfileType;
  readonly validationStatus?: ProfileValidationStatus;
  readonly accessMode?: ClinicalAccessMode;
  readonly membershipRole?: MembershipRole;
}

export type WhatsAppIngressGateName = "trial" | "subscription" | "profile";

export type WhatsAppIngressGateState = "allowed" | "blocked" | "pending" | "unknown";

export interface WhatsAppIngressGateDecision {
  readonly name: WhatsAppIngressGateName;
  readonly state: WhatsAppIngressGateState;
  readonly allowed: boolean;
  readonly recoverable: boolean;
  readonly evaluatedBy: "whatsapp_contract" | "external_module_pending";
  readonly reason?: string;
  readonly requiredActions: readonly string[];
}

export interface WhatsAppIngressGates {
  readonly trial: WhatsAppIngressGateDecision;
  readonly subscription: WhatsAppIngressGateDecision;
  readonly profile: WhatsAppIngressGateDecision;
  readonly clinicalProcessingAllowed: boolean;
  readonly pendingExternalChecks: readonly WhatsAppIngressGateName[];
  readonly requiredActions: readonly string[];
}

export interface WhatsAppInboundRiskFlags {
  readonly containsSensitiveClinicalData: boolean;
  readonly containsMedia: boolean;
  readonly rawContentLoggingAllowed: false;
  readonly requiresClinicalSafetyReview: boolean;
}

export interface WhatsAppAuditSafeContentSummary {
  readonly hasText: boolean;
  readonly textCharacterCount?: number;
  readonly hasMedia: boolean;
  readonly mediaEventType?: WhatsAppMediaEventType;
  readonly mediaMimeType?: string;
  readonly mediaSizeBytes?: number;
  readonly fileNamePresent?: boolean;
  readonly providerMediaIdPresent?: boolean;
  readonly sha256Present?: boolean;
  readonly status?: WhatsAppDeliveryStatus;
}

export type WhatsAppIngestionSafeMetadataKey =
  | "provider"
  | "eventType"
  | "idempotencyKeyPresent"
  | "providerEventIdPresent"
  | "providerMessageIdPresent"
  | "organizationIdPresent"
  | "receivedAt"
  | "hasText"
  | "textCharacterCount"
  | "hasMedia"
  | "mediaEventType"
  | "mediaMimeType"
  | "mediaSizeBytes"
  | "fileNamePresent"
  | "providerMediaIdPresent"
  | "sha256Present"
  | "status"
  | "trialGateState"
  | "subscriptionGateState"
  | "profileGateState"
  | "warningCount";

export type WhatsAppIngestionSafeMetadata =
  SafeMetadata<WhatsAppIngestionSafeMetadataKey>;

export interface WhatsAppAuditSafeLogSummary {
  readonly metadataRedacted: WhatsAppIngestionSafeMetadata;
  readonly provider: WhatsAppProviderType;
  readonly eventType?: WhatsAppInboundEventType;
  readonly idempotencyKeyHash?: TenantScopedReferenceHash["value"];
  readonly providerEventIdHash?: TenantScopedReferenceHash["value"];
  readonly providerMessageIdHash?: TenantScopedReferenceHash["value"];
  readonly organizationId?: OrganizationId;
  readonly receivedAt: ISODateTimeString;
  readonly content: WhatsAppAuditSafeContentSummary;
  readonly gateStates?: Readonly<Record<WhatsAppIngressGateName, WhatsAppIngressGateState>>;
  readonly warnings: readonly string[];
}

export interface WhatsAppInboundEvent {
  readonly idempotencyKey: WhatsAppIdempotencyKey;
  readonly provider: WhatsAppProviderType;
  readonly providerEventId: string;
  readonly providerMessageId: string;
  readonly eventType: WhatsAppInboundEventType;
  readonly direction: "inbound";
  readonly receivedAt: ISODateTimeString;
  readonly occurredAt?: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly correlationId?: string;
  readonly actor?: WhatsAppContactSnapshot;
  readonly content?: WhatsAppTextContent;
  readonly media?: WhatsAppMediaMetadata;
  readonly mediaContentRef?: WhatsAppMediaContentRef;
  readonly status?: WhatsAppStatusUpdate;
  readonly gates: WhatsAppIngressGates;
  readonly risk: WhatsAppInboundRiskFlags;
  readonly auditSafeLog: WhatsAppAuditSafeLogSummary;
}

export interface WhatsAppContractError {
  readonly code: WhatsAppRecoverableErrorCode;
  readonly message: string;
  readonly provider?: WhatsAppProviderType;
  readonly recoverable: boolean;
  readonly retryable: boolean;
  readonly requiredActions: readonly string[];
  readonly safeDetails?: Readonly<Record<string, string | number | boolean>>;
}

export interface WhatsAppNormalizationSuccess {
  readonly ok: true;
  readonly event: WhatsAppInboundEvent;
  readonly warnings: readonly string[];
}

export interface WhatsAppNormalizationFailure {
  readonly ok: false;
  readonly error: WhatsAppContractError;
  readonly safeLog: WhatsAppAuditSafeLogSummary;
}

export type WhatsAppNormalizationResult =
  | WhatsAppNormalizationSuccess
  | WhatsAppNormalizationFailure;
