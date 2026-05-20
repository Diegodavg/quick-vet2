import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";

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
  readonly uploadId?: FileUploadId;
  readonly objectKey?: string;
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

export interface FileUploadSafeLogSummary {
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
