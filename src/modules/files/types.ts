import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { SafeMetadata } from "../core/safe-metadata.js";
import type { TenantScopedReferenceHash } from "../core/tenant-scoped-hash.js";

export type FileUploadId = Brand<string, "FileUploadId">;

export type FileUploadMediaKind = "text" | "pdf" | "image" | "audio";

export type FileUploadSource = "web_app" | "whatsapp" | "internal_api";

export type FileUploadSensitivity =
  | "clinical_sensitive"
  | "clinical_highly_sensitive"
  | "unknown_sensitive";

export type FileUploadDecisionOutcome = "accept" | "quarantine" | "reject";

export type FileUploadLifecycleStatus =
  | "quarantined"
  | "processing_blocked"
  | "rejected";

export type FileLifecycleStatus =
  | FileUploadLifecycleStatus
  | "available"
  | "processing"
  | "expired"
  | "deleted";

export type FileUploadDecisionReason =
  | "accepted_clinical_upload"
  | "missing_organization"
  | "missing_actor_user"
  | "missing_sensitive_data_consent"
  | "executable_or_active_content"
  | "unsupported_or_unknown_media_type"
  | "missing_or_invalid_size"
  | "file_too_large"
  | "declared_media_mismatch"
  | "mime_extension_mismatch"
  | "mime_type_missing_or_unknown"
  | "requires_security_scan";

export interface FileUploadConsentSnapshot {
  readonly sensitiveDataProcessingAccepted: boolean;
  readonly clinicalDisclaimerAccepted?: boolean;
  readonly acceptedAt?: ISODateTimeString;
  readonly consentVersion?: string;
}

export interface FileUploadUnsafeContentProbe {
  readonly rawBytes?: Uint8Array;
  readonly rawText?: string;
  readonly base64Content?: string;
  readonly externalUrl?: string;
  readonly accessToken?: string;
}

export interface FileUploadPolicyInput {
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly uploadId?: FileUploadId;
  readonly source: FileUploadSource;
  readonly receivedAt?: ISODateTimeString;
  readonly declaredMediaKind?: FileUploadMediaKind;
  readonly declaredMimeType?: string;
  readonly originalFileName?: string;
  readonly sizeBytes?: number;
  readonly checksumSha256?: string;
  readonly consent?: FileUploadConsentSnapshot;
  readonly unsafeContentProbe?: FileUploadUnsafeContentProbe;
}

export interface FileUploadFutureStorageReference {
  readonly kind: "future_storage_object";
  readonly providerResolved: false;
  readonly providerConfigured: false;
  readonly organizationId: OrganizationId;
  readonly uploadIdHash?: TenantScopedReferenceHash["value"];
  readonly objectKeyHash?: TenantScopedReferenceHash["value"];
  readonly objectKeyTemplate: "organizations/{organizationId}/clinical-uploads/{uploadId}";
  readonly permanentPublicUrlAllowed: false;
  readonly signedUrlRequired: true;
  readonly storesOriginalFileName: false;
}

export interface FileUploadSafeLogStorageSummary {
  readonly futureStorageReferencePlanned: boolean;
  readonly providerConfigured: false;
  readonly permanentPublicUrlAllowed: false;
  readonly signedUrlRequired: true;
  readonly originalFileNameStored: false;
}

export type FileUploadSafeMetadataKey =
  | "organizationIdPresent"
  | "actorUserIdPresent"
  | "uploadIdPresent"
  | "source"
  | "declaredMediaKind"
  | "resolvedMediaKind"
  | "normalizedMimeType"
  | "normalizedExtension"
  | "sizeBytes"
  | "checksumSha256Present"
  | "originalFileNamePresent"
  | "rawContentPresent"
  | "base64ContentPresent"
  | "externalUrlPresent"
  | "tokenPresent"
  | "sensitivity"
  | "outcome"
  | "initialLifecycleStatus"
  | "clinicalProcessingAllowed"
  | "securityScanRequired"
  | "reasonCodeCount"
  | "futureStorageReferencePlanned"
  | "providerConfigured"
  | "permanentPublicUrlAllowed"
  | "signedUrlRequired"
  | "originalFileNameStored";

export type FileUploadSafeMetadata = SafeMetadata<FileUploadSafeMetadataKey>;

export interface FileUploadSafeLogSummary {
  readonly metadataRedacted: FileUploadSafeMetadata;
  readonly organizationIdPresent: boolean;
  readonly actorUserIdPresent: boolean;
  readonly uploadIdPresent: boolean;
  readonly source: FileUploadSource;
  readonly declaredMediaKind?: FileUploadMediaKind;
  readonly resolvedMediaKind?: FileUploadMediaKind;
  readonly normalizedMimeType?: string;
  readonly normalizedExtension?: string;
  readonly sizeBytes?: number;
  readonly checksumSha256Present: boolean;
  readonly originalFileNamePresent: boolean;
  readonly rawContentPresent: boolean;
  readonly base64ContentPresent: boolean;
  readonly externalUrlPresent: boolean;
  readonly tokenPresent: boolean;
  readonly sensitivity: FileUploadSensitivity;
  readonly outcome: FileUploadDecisionOutcome;
  readonly initialLifecycleStatus: FileUploadLifecycleStatus;
  readonly clinicalProcessingAllowed: false;
  readonly securityScanRequired: boolean;
  readonly reasonCodes: readonly FileUploadDecisionReason[];
  readonly storage: FileUploadSafeLogStorageSummary;
  readonly uploadIdHash?: TenantScopedReferenceHash["value"];
}

export interface FileUploadPolicyDecision {
  readonly outcome: FileUploadDecisionOutcome;
  readonly accepted: boolean;
  readonly quarantined: boolean;
  readonly rejected: boolean;
  readonly mediaKind?: FileUploadMediaKind;
  readonly sensitivity: FileUploadSensitivity;
  readonly initialLifecycleStatus: FileUploadLifecycleStatus;
  readonly clinicalProcessingAllowed: false;
  readonly securityScanRequired: boolean;
  readonly maxSizeBytes?: number;
  readonly reasons: readonly FileUploadDecisionReason[];
  readonly requiredActions: readonly string[];
  readonly warnings: readonly string[];
  readonly storageReference?: FileUploadFutureStorageReference;
  readonly safeLog: FileUploadSafeLogSummary;
}

export type FileAccessAction = "metadata_read" | "download" | "delete";

export type FileAccessDecisionOutcome = "allow" | "deny";

export type FileAccessReasonCode =
  | "same_tenant_access_allowed"
  | "missing_actor_user"
  | "missing_actor_organization"
  | "missing_file_snapshot"
  | "missing_file_organization"
  | "cross_tenant_blocked"
  | "download_lifecycle_blocked";

export interface FileAccessActorSnapshot {
  readonly userId?: UserId;
  readonly organizationId?: OrganizationId;
}

export interface FileAccessOwnerSnapshot {
  readonly userId?: UserId;
}

export interface FileAccessFileSnapshot {
  readonly fileId: FileUploadId;
  readonly organizationId?: OrganizationId;
  readonly owner?: FileAccessOwnerSnapshot;
  readonly lifecycle: FileLifecycleStatus;
  readonly sensitivity: FileUploadSensitivity;
  readonly mediaKind?: FileUploadMediaKind;
  readonly objectKey?: string;
  readonly originalFileName?: string;
  readonly currentUrl?: string;
  readonly accessToken?: string;
  readonly rawContentPreview?: string;
  readonly checksumSha256?: string;
}

export interface FileTemporaryDownloadUrlContract {
  readonly kind: "future_temporary_download_url";
  readonly providerResolved: false;
  readonly providerConfigured: false;
  readonly providerCallPerformed: false;
  readonly urlReturned: false;
  readonly tokenReturned: false;
  readonly downloadMethod: "GET";
  readonly expiresInSeconds: number;
  readonly maxExpiresInSeconds: number;
  readonly signedUrlRequired: true;
  readonly permanentPublicUrlAllowed: false;
}

export interface FileAccessSafeLogUrlSummary {
  readonly temporaryUrlPlanned: boolean;
  readonly providerConfigured: false;
  readonly providerCallPerformed: false;
  readonly urlReturned: false;
  readonly tokenReturned: false;
  readonly permanentPublicUrlAllowed: false;
}

export type FileAccessSafeMetadataKey =
  | "action"
  | "outcome"
  | "actorUserIdPresent"
  | "actorOrganizationIdPresent"
  | "fileIdPresent"
  | "fileOrganizationIdPresent"
  | "ownerUserIdPresent"
  | "lifecycle"
  | "sensitivity"
  | "sameTenant"
  | "crossTenantAttempt"
  | "reasonCodeCount"
  | "objectKeyPresent"
  | "originalFileNamePresent"
  | "urlPresent"
  | "tokenPresent"
  | "rawContentPresent"
  | "temporaryUrlPlanned"
  | "providerConfigured"
  | "providerCallPerformed"
  | "urlReturned"
  | "tokenReturned"
  | "permanentPublicUrlAllowed";

export type FileAccessSafeMetadata = SafeMetadata<FileAccessSafeMetadataKey>;

export interface FileAccessSafeLogSummary {
  readonly metadataRedacted: FileAccessSafeMetadata;
  readonly action: FileAccessAction;
  readonly outcome: FileAccessDecisionOutcome;
  readonly actorUserIdPresent: boolean;
  readonly actorOrganizationIdPresent: boolean;
  readonly fileIdPresent: boolean;
  readonly fileOrganizationIdPresent: boolean;
  readonly ownerUserIdPresent: boolean;
  readonly lifecycle?: FileLifecycleStatus;
  readonly sensitivity?: FileUploadSensitivity;
  readonly sameTenant: boolean;
  readonly crossTenantAttempt: boolean;
  readonly reasonCodes: readonly FileAccessReasonCode[];
  readonly fileIdHash?: TenantScopedReferenceHash["value"];
  readonly objectKeyHash?: TenantScopedReferenceHash["value"];
  readonly objectKeyPresent: boolean;
  readonly originalFileNamePresent: boolean;
  readonly urlPresent: boolean;
  readonly tokenPresent: boolean;
  readonly rawContentPresent: boolean;
  readonly temporaryUrl: FileAccessSafeLogUrlSummary;
}

export interface FileAccessPolicyInput {
  readonly action: FileAccessAction;
  readonly actor?: FileAccessActorSnapshot;
  readonly file?: FileAccessFileSnapshot;
  readonly requestedAt?: ISODateTimeString;
  readonly temporaryUrlExpiresInSeconds?: number;
}

export interface FileAccessPolicyDecision {
  readonly outcome: FileAccessDecisionOutcome;
  readonly allowed: boolean;
  readonly denied: boolean;
  readonly action: FileAccessAction;
  readonly reasons: readonly FileAccessReasonCode[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly temporaryUrlContract?: FileTemporaryDownloadUrlContract;
  readonly safeLog: FileAccessSafeLogSummary;
}

export type FileDeletionDerivativeKind =
  | "raw"
  | "thumbnails"
  | "ocr"
  | "transcription"
  | "chunks"
  | "embeddings"
  | "jobs"
  | "caches";

export interface FileDeletionPlanItem {
  readonly kind: FileDeletionDerivativeKind;
  readonly futureProviderDeletionRequired: true;
  readonly deletionPerformed: false;
}

export interface FileDeletionPlan {
  readonly kind: "provider_free_file_deletion_plan";
  readonly providerConfigured: false;
  readonly providerCallPerformed: false;
  readonly destructiveOperationPerformed: false;
  readonly derivatives: readonly FileDeletionPlanItem[];
}

export interface FileDeletionPlanInput {
  readonly actor?: FileAccessActorSnapshot;
  readonly file?: FileAccessFileSnapshot;
  readonly requestedAt?: ISODateTimeString;
}

export interface FileDeletionPlanDecision {
  readonly outcome: FileAccessDecisionOutcome;
  readonly allowed: boolean;
  readonly denied: boolean;
  readonly accessDecision: FileAccessPolicyDecision;
  readonly plan?: FileDeletionPlan;
  readonly safeLog: FileAccessSafeLogSummary;
}
