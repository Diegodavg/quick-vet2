import type { OrganizationId } from "../core/types.js";
import { createSafeMetadata } from "../core/safe-metadata.js";
import type { SafeMetadataProfile } from "../core/safe-metadata.js";
import { createTenantScopedFingerprint } from "../core/tenant-scoped-hash.js";
import type { TenantScopedReferenceKind } from "../core/tenant-scoped-hash.js";
import type {
  FileAccessPolicyDecision,
  FileAccessPolicyInput,
  FileAccessReasonCode,
  FileAccessSafeMetadata,
  FileAccessSafeMetadataKey,
  FileAccessSafeLogSummary,
  FileDeletionDerivativeKind,
  FileDeletionPlan,
  FileDeletionPlanDecision,
  FileDeletionPlanInput,
  FileLifecycleStatus,
  FileTemporaryDownloadUrlContract,
  FileUploadDecisionOutcome,
  FileUploadDecisionReason,
  FileUploadFutureStorageReference,
  FileUploadId,
  FileUploadMediaKind,
  FileUploadPolicyDecision,
  FileUploadPolicyInput,
  FileUploadSafeMetadata,
  FileUploadSafeMetadataKey,
  FileUploadSafeLogSummary,
  FileUploadSensitivity,
} from "./types.js";

export const PROVIDER_FREE_FILE_UPLOAD_BOUNDARY = {
  storageProviderRequired: false,
  networkRequired: false,
  externalApiRequired: false,
  realClinicalDataRequired: false,
  rawContentLoggingAllowed: false,
  deterministicOnly: true,
} as const;

export const PROVIDER_FREE_FILE_ACCESS_BOUNDARY = {
  storageProviderRequired: false,
  networkRequired: false,
  externalApiRequired: false,
  realDeletionAllowed: false,
  realClinicalDataRequired: false,
  rawContentLoggingAllowed: false,
  permanentPublicUrlAllowed: false,
  deterministicOnly: true,
} as const;

export const FILE_UPLOAD_SIZE_LIMITS_BYTES = {
  text: 1 * 1024 * 1024,
  pdf: 25 * 1024 * 1024,
  image: 15 * 1024 * 1024,
  audio: 25 * 1024 * 1024,
} as const satisfies Record<FileUploadMediaKind, number>;

export const FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS = 15 * 60;
export const FILE_REFERENCE_SALT_VERSION = "provider_free_file_reference_v1";
export const FILE_REFERENCE_PROVIDER_FREE_SALT =
  "quick-vet-provider-free-file-reference-contract";

export const FILE_DELETION_DERIVATIVE_KINDS = [
  "raw",
  "thumbnails",
  "ocr",
  "transcription",
  "chunks",
  "embeddings",
  "jobs",
  "caches",
] as const satisfies readonly FileDeletionDerivativeKind[];

const MIME_KIND_MAP = {
  "text/plain": "text",
  "text/markdown": "text",
  "application/pdf": "pdf",
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/heic": "image",
  "image/heif": "image",
  "image/tiff": "image",
  "audio/aac": "audio",
  "audio/flac": "audio",
  "audio/m4a": "audio",
  "audio/mp4": "audio",
  "audio/mpeg": "audio",
  "audio/ogg": "audio",
  "audio/wav": "audio",
  "audio/webm": "audio",
  "audio/x-m4a": "audio",
  "audio/x-wav": "audio",
} as const satisfies Record<string, FileUploadMediaKind>;

const EXTENSION_KIND_MAP = {
  txt: "text",
  md: "text",
  pdf: "pdf",
  jpg: "image",
  jpeg: "image",
  png: "image",
  webp: "image",
  heic: "image",
  heif: "image",
  tif: "image",
  tiff: "image",
  aac: "audio",
  flac: "audio",
  m4a: "audio",
  mp3: "audio",
  oga: "audio",
  ogg: "audio",
  opus: "audio",
  wav: "audio",
  webm: "audio",
} as const satisfies Record<string, FileUploadMediaKind>;

const EXECUTABLE_MIME_TYPES = new Set([
  "application/javascript",
  "application/octet-stream",
  "application/vnd.android.package-archive",
  "application/vnd.microsoft.portable-executable",
  "application/x-bat",
  "application/x-dosexec",
  "application/x-executable",
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-msi",
  "application/x-sh",
  "application/x-shellscript",
  "image/svg+xml",
  "text/html",
]);

const EXECUTABLE_EXTENSIONS = new Set([
  "app",
  "apk",
  "bat",
  "bin",
  "cmd",
  "com",
  "cpl",
  "dll",
  "dmg",
  "exe",
  "hta",
  "jar",
  "js",
  "jse",
  "mjs",
  "msi",
  "pif",
  "ps1",
  "scr",
  "sh",
  "svg",
  "vbe",
  "vbs",
  "wsf",
]);

const DOWNLOAD_BLOCKED_LIFECYCLES = new Set<FileLifecycleStatus>([
  "rejected",
  "deleted",
  "expired",
]);

const FILE_UPLOAD_SAFE_METADATA_ALLOWED_KEYS = [
  "organizationIdPresent",
  "actorUserIdPresent",
  "uploadIdPresent",
  "source",
  "declaredMediaKind",
  "resolvedMediaKind",
  "normalizedMimeType",
  "normalizedExtension",
  "sizeBytes",
  "checksumSha256Present",
  "originalFileNamePresent",
  "rawContentPresent",
  "base64ContentPresent",
  "externalUrlPresent",
  "tokenPresent",
  "sensitivity",
  "outcome",
  "initialLifecycleStatus",
  "clinicalProcessingAllowed",
  "securityScanRequired",
  "reasonCodeCount",
  "futureStorageReferencePlanned",
  "providerConfigured",
  "permanentPublicUrlAllowed",
  "signedUrlRequired",
  "originalFileNameStored",
] as const satisfies readonly FileUploadSafeMetadataKey[];

const FILE_UPLOAD_SAFE_METADATA_PROFILE = {
  profileName: "files_intake_safe",
  allowedKeys: FILE_UPLOAD_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<FileUploadSafeMetadataKey>;

const FILE_ACCESS_SAFE_METADATA_ALLOWED_KEYS = [
  "action",
  "outcome",
  "actorUserIdPresent",
  "actorOrganizationIdPresent",
  "fileIdPresent",
  "fileOrganizationIdPresent",
  "ownerUserIdPresent",
  "lifecycle",
  "sensitivity",
  "sameTenant",
  "crossTenantAttempt",
  "reasonCodeCount",
  "objectKeyPresent",
  "originalFileNamePresent",
  "urlPresent",
  "tokenPresent",
  "rawContentPresent",
  "temporaryUrlPlanned",
  "providerConfigured",
  "providerCallPerformed",
  "urlReturned",
  "tokenReturned",
  "permanentPublicUrlAllowed",
] as const satisfies readonly FileAccessSafeMetadataKey[];

const FILE_ACCESS_SAFE_METADATA_PROFILE = {
  profileName: "file_access_safe",
  allowedKeys: FILE_ACCESS_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<FileAccessSafeMetadataKey>;

export function createFileUploadId(value: string): FileUploadId {
  return value as FileUploadId;
}

export function createFileUploadSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): FileUploadSafeMetadata {
  return createSafeMetadata(metadata, FILE_UPLOAD_SAFE_METADATA_PROFILE);
}

export function createFileAccessSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): FileAccessSafeMetadata {
  return createSafeMetadata(metadata, FILE_ACCESS_SAFE_METADATA_PROFILE);
}

export function decideClinicalFileUpload(
  input: FileUploadPolicyInput,
): FileUploadPolicyDecision {
  const normalizedMimeType = normalizeMimeType(input.declaredMimeType);
  const normalizedExtension = extractExtension(input.originalFileName);
  const mimeKind = getMediaKindForMime(normalizedMimeType);
  const extensionKind = getMediaKindForExtension(normalizedExtension);
  const mediaKind = mimeKind ?? extensionKind;
  const sizeBytes = input.sizeBytes;
  const sensitivity = classifyFileUploadSensitivity(mediaKind);
  const rejectReasons: FileUploadDecisionReason[] = [];
  const quarantineReasons: FileUploadDecisionReason[] = [];

  if (!input.organizationId) {
    rejectReasons.push("missing_organization");
  }

  if (!input.actorUserId) {
    rejectReasons.push("missing_actor_user");
  }

  if (input.consent?.sensitiveDataProcessingAccepted !== true) {
    rejectReasons.push("missing_sensitive_data_consent");
  }

  if (isExecutableOrActiveContent(normalizedMimeType, normalizedExtension)) {
    rejectReasons.push("executable_or_active_content");
  }

  if (!mediaKind) {
    rejectReasons.push("unsupported_or_unknown_media_type");
  }

  if (!Number.isSafeInteger(sizeBytes) || sizeBytes === undefined || sizeBytes <= 0) {
    rejectReasons.push("missing_or_invalid_size");
  } else if (mediaKind && sizeBytes > FILE_UPLOAD_SIZE_LIMITS_BYTES[mediaKind]) {
    rejectReasons.push("file_too_large");
  }

  if (mediaKind && input.declaredMediaKind && mimeKind && input.declaredMediaKind !== mimeKind) {
    quarantineReasons.push("declared_media_mismatch");
  }

  if (mediaKind && mimeKind && extensionKind && mimeKind !== extensionKind) {
    quarantineReasons.push("mime_extension_mismatch");
  }

  if (mediaKind && !mimeKind) {
    quarantineReasons.push("mime_type_missing_or_unknown");
  }

  if (mediaKind && rejectReasons.length === 0) {
    quarantineReasons.push("requires_security_scan");
  }

  const outcome = resolveOutcome(rejectReasons, quarantineReasons);
  const reasons =
    outcome === "accept"
      ? (["accepted_clinical_upload"] as const)
      : dedupeReasons(outcome === "reject" ? rejectReasons : quarantineReasons);
  const initialLifecycleStatus = outcome === "reject" ? "rejected" : "quarantined";
  const securityScanRequired = outcome !== "reject";
  const storageReference =
    outcome === "reject" || !input.organizationId
      ? undefined
      : buildFutureStorageReference(input.organizationId, input.uploadId);

  return {
    outcome,
    accepted: outcome === "accept",
    quarantined: outcome === "quarantine",
    rejected: outcome === "reject",
    mediaKind,
    sensitivity,
    initialLifecycleStatus,
    clinicalProcessingAllowed: false,
    securityScanRequired,
    maxSizeBytes: mediaKind ? FILE_UPLOAD_SIZE_LIMITS_BYTES[mediaKind] : undefined,
    reasons,
    requiredActions: buildRequiredActions(reasons, outcome),
    warnings: buildWarnings(outcome),
    storageReference,
    safeLog: buildFileUploadSafeLog({
      input,
      mediaKind,
      normalizedMimeType,
      normalizedExtension,
      outcome,
      initialLifecycleStatus,
      securityScanRequired,
      reasons,
      sensitivity,
      storageReferencePlanned: storageReference !== undefined,
    }),
  };
}

export function decideFileAccess(
  input: FileAccessPolicyInput,
): FileAccessPolicyDecision {
  const reasons: FileAccessReasonCode[] = [];
  const actorOrganizationId = input.actor?.organizationId;
  const fileOrganizationId = input.file?.organizationId;

  if (!input.actor?.userId) {
    reasons.push("missing_actor_user");
  }

  if (!actorOrganizationId) {
    reasons.push("missing_actor_organization");
  }

  if (!input.file) {
    reasons.push("missing_file_snapshot");
  } else {
    if (!fileOrganizationId) {
      reasons.push("missing_file_organization");
    } else if (actorOrganizationId && actorOrganizationId !== fileOrganizationId) {
      reasons.push("cross_tenant_blocked");
    }

    if (
      input.action === "download" &&
      DOWNLOAD_BLOCKED_LIFECYCLES.has(input.file.lifecycle)
    ) {
      reasons.push("download_lifecycle_blocked");
    }
  }

  const allowed = reasons.length === 0;
  const decisionReasons = allowed
    ? (["same_tenant_access_allowed"] as const)
    : dedupeFileAccessReasons(reasons);
  const temporaryUrlContract =
    allowed && input.action === "download"
      ? buildFutureTemporaryDownloadUrlContract(input.temporaryUrlExpiresInSeconds)
      : undefined;

  return {
    outcome: allowed ? "allow" : "deny",
    allowed,
    denied: !allowed,
    action: input.action,
    reasons: decisionReasons,
    limitations: buildFileAccessLimitations(input, allowed),
    requiredActions: buildFileAccessRequiredActions(input, decisionReasons, allowed),
    temporaryUrlContract,
    safeLog: buildFileAccessSafeLog({
      input,
      outcome: allowed ? "allow" : "deny",
      reasons: decisionReasons,
      temporaryUrlPlanned: temporaryUrlContract !== undefined,
    }),
  };
}

export function planProviderFreeFileDeletion(
  input: FileDeletionPlanInput,
): FileDeletionPlanDecision {
  const accessDecision = decideFileAccess({
    actor: input.actor,
    file: input.file,
    requestedAt: input.requestedAt,
    action: "delete",
  });

  if (!accessDecision.allowed) {
    return {
      outcome: "deny",
      allowed: false,
      denied: true,
      accessDecision,
      safeLog: accessDecision.safeLog,
    };
  }

  return {
    outcome: "allow",
    allowed: true,
    denied: false,
    accessDecision,
    plan: buildProviderFreeFileDeletionPlan(),
    safeLog: accessDecision.safeLog,
  };
}

export function classifyFileUploadSensitivity(
  mediaKind?: FileUploadMediaKind,
): FileUploadSensitivity {
  if (!mediaKind) {
    return "unknown_sensitive";
  }

  return mediaKind === "text" ? "clinical_sensitive" : "clinical_highly_sensitive";
}

function buildFutureTemporaryDownloadUrlContract(
  requestedExpiresInSeconds?: number,
): FileTemporaryDownloadUrlContract {
  return {
    kind: "future_temporary_download_url",
    providerResolved: false,
    providerConfigured: false,
    providerCallPerformed: false,
    urlReturned: false,
    tokenReturned: false,
    downloadMethod: "GET",
    expiresInSeconds: normalizeTemporaryUrlExpiresInSeconds(requestedExpiresInSeconds),
    maxExpiresInSeconds: FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS,
    signedUrlRequired: true,
    permanentPublicUrlAllowed: false,
  };
}

function buildProviderFreeFileDeletionPlan(): FileDeletionPlan {
  return {
    kind: "provider_free_file_deletion_plan",
    providerConfigured: false,
    providerCallPerformed: false,
    destructiveOperationPerformed: false,
    derivatives: FILE_DELETION_DERIVATIVE_KINDS.map((kind) => ({
      kind,
      futureProviderDeletionRequired: true as const,
      deletionPerformed: false as const,
    })),
  };
}

function buildFileAccessSafeLog(input: {
  readonly input: FileAccessPolicyInput;
  readonly outcome: FileAccessPolicyDecision["outcome"];
  readonly reasons: readonly FileAccessReasonCode[];
  readonly temporaryUrlPlanned: boolean;
}): FileAccessSafeLogSummary {
  const actorOrganizationId = input.input.actor?.organizationId;
  const fileOrganizationId = input.input.file?.organizationId;
  const sameTenant =
    actorOrganizationId !== undefined &&
    fileOrganizationId !== undefined &&
    actorOrganizationId === fileOrganizationId;
  const crossTenantAttempt =
    actorOrganizationId !== undefined &&
    fileOrganizationId !== undefined &&
    actorOrganizationId !== fileOrganizationId;
  const temporaryUrl = {
    temporaryUrlPlanned: input.temporaryUrlPlanned,
    providerConfigured: false,
    providerCallPerformed: false,
    urlReturned: false,
    tokenReturned: false,
    permanentPublicUrlAllowed: false,
  } as const;
  const metadataRedacted = createFileAccessSafeMetadata({
    action: input.input.action,
    outcome: input.outcome,
    actorUserIdPresent: input.input.actor?.userId !== undefined,
    actorOrganizationIdPresent: actorOrganizationId !== undefined,
    fileIdPresent: input.input.file !== undefined,
    fileOrganizationIdPresent: fileOrganizationId !== undefined,
    ownerUserIdPresent: input.input.file?.owner?.userId !== undefined,
    lifecycle: input.input.file?.lifecycle,
    sensitivity: input.input.file?.sensitivity,
    sameTenant,
    crossTenantAttempt,
    reasonCodeCount: input.reasons.length,
    objectKeyPresent: input.input.file?.objectKey !== undefined,
    originalFileNamePresent: input.input.file?.originalFileName !== undefined,
    urlPresent: input.input.file?.currentUrl !== undefined,
    tokenPresent: input.input.file?.accessToken !== undefined,
    rawContentPresent: input.input.file?.rawContentPreview !== undefined,
    ...temporaryUrl,
  });

  return {
    metadataRedacted,
    action: input.input.action,
    outcome: input.outcome,
    actorUserIdPresent: input.input.actor?.userId !== undefined,
    actorOrganizationIdPresent: actorOrganizationId !== undefined,
    fileIdPresent: input.input.file !== undefined,
    fileOrganizationIdPresent: fileOrganizationId !== undefined,
    ownerUserIdPresent: input.input.file?.owner?.userId !== undefined,
    lifecycle: input.input.file?.lifecycle,
    sensitivity: input.input.file?.sensitivity,
    sameTenant,
    crossTenantAttempt,
    reasonCodes: input.reasons,
    fileIdHash: buildFileReferenceHash({
      organizationId: fileOrganizationId,
      referenceKind: "file",
      value: input.input.file?.fileId,
    }),
    objectKeyHash: buildFileReferenceHash({
      organizationId: fileOrganizationId,
      referenceKind: "storage_object",
      value:
        input.input.file?.objectKey === undefined
          ? undefined
          : {
              objectKey: input.input.file.objectKey,
            },
    }),
    objectKeyPresent: input.input.file?.objectKey !== undefined,
    originalFileNamePresent: input.input.file?.originalFileName !== undefined,
    urlPresent: input.input.file?.currentUrl !== undefined,
    tokenPresent: input.input.file?.accessToken !== undefined,
    rawContentPresent: input.input.file?.rawContentPreview !== undefined,
    temporaryUrl,
  };
}

function buildFileAccessLimitations(
  input: FileAccessPolicyInput,
  allowed: boolean,
): readonly string[] {
  const limitations = [
    "This contract is provider-free and performs no storage, network, URL or token operation.",
  ];

  if (!allowed) {
    return [
      ...limitations,
      "Denied file access must not reveal foreign tenant metadata or storage object details.",
    ];
  }

  if (input.action === "download") {
    return [
      ...limitations,
      "Download access returns a future temporary URL contract only, never a usable URL here.",
    ];
  }

  if (input.action === "delete") {
    return [
      ...limitations,
      "Deletion access returns a future deletion plan only and does not delete any real artifact.",
    ];
  }

  return limitations;
}

function buildFileAccessRequiredActions(
  input: FileAccessPolicyInput,
  reasons: readonly FileAccessReasonCode[],
  allowed: boolean,
): readonly string[] {
  if (allowed && input.action === "download") {
    return [
      "Mint a short-lived signed download URL only inside the future storage provider boundary.",
      "Keep permanent public URLs disabled for clinical files.",
    ];
  }

  if (allowed && input.action === "delete") {
    return [
      "Use the provider-free deletion plan to remove raw and derived artifacts once storage exists.",
      "Audit deletion execution with minimized tenant-scoped metadata.",
    ];
  }

  if (allowed) {
    return ["Read file metadata only through server-resolved tenant scope."];
  }

  const actions = new Map<FileAccessReasonCode, string>([
    ["missing_actor_user", "Resolve an authenticated actor user before file access."],
    ["missing_actor_organization", "Resolve the actor organization before file access."],
    ["missing_file_snapshot", "Load a server-side file snapshot before making an access decision."],
    ["missing_file_organization", "Reject file snapshots that do not carry an organization scope."],
    [
      "cross_tenant_blocked",
      "Block the request and audit the attempt without exposing foreign tenant metadata.",
    ],
    [
      "download_lifecycle_blocked",
      "Do not issue download contracts for rejected, deleted or expired files.",
    ],
  ]);

  return reasons
    .map((reason) => actions.get(reason))
    .filter((action): action is string => action !== undefined);
}

function normalizeTemporaryUrlExpiresInSeconds(
  requestedExpiresInSeconds?: number,
): number {
  if (
    requestedExpiresInSeconds === undefined ||
    !Number.isSafeInteger(requestedExpiresInSeconds) ||
    requestedExpiresInSeconds <= 0
  ) {
    return FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS;
  }

  return Math.min(requestedExpiresInSeconds, FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS);
}

function resolveOutcome(
  rejectReasons: readonly FileUploadDecisionReason[],
  quarantineReasons: readonly FileUploadDecisionReason[],
): FileUploadDecisionOutcome {
  if (rejectReasons.length > 0) {
    return "reject";
  }

  if (
    quarantineReasons.some((reason) => reason !== "requires_security_scan")
  ) {
    return "quarantine";
  }

  return "accept";
}

function buildFutureStorageReference(
  organizationId: OrganizationId,
  uploadId?: FileUploadId,
): FileUploadFutureStorageReference {
  return {
    kind: "future_storage_object",
    providerResolved: false,
    providerConfigured: false,
    organizationId,
    uploadIdHash: buildFileReferenceHash({
      organizationId,
      referenceKind: "file",
      value: uploadId,
    }),
    objectKeyHash: buildFileReferenceHash({
      organizationId,
      referenceKind: "storage_object",
      value: uploadId
        ? {
            objectKeyTemplate: "organizations/{organizationId}/clinical-uploads/{uploadId}",
            uploadId,
          }
        : undefined,
    }),
    objectKeyTemplate: "organizations/{organizationId}/clinical-uploads/{uploadId}",
    permanentPublicUrlAllowed: false,
    signedUrlRequired: true,
    storesOriginalFileName: false,
  };
}

function buildFileUploadSafeLog(input: {
  readonly input: FileUploadPolicyInput;
  readonly mediaKind?: FileUploadMediaKind;
  readonly normalizedMimeType?: string;
  readonly normalizedExtension?: string;
  readonly outcome: FileUploadDecisionOutcome;
  readonly initialLifecycleStatus: FileUploadPolicyDecision["initialLifecycleStatus"];
  readonly securityScanRequired: boolean;
  readonly reasons: readonly FileUploadDecisionReason[];
  readonly sensitivity: FileUploadSensitivity;
  readonly storageReferencePlanned: boolean;
}): FileUploadSafeLogSummary {
  const storage = {
    futureStorageReferencePlanned: input.storageReferencePlanned,
    providerConfigured: false,
    permanentPublicUrlAllowed: false,
    signedUrlRequired: true,
    originalFileNameStored: false,
  } as const;
  const metadataRedacted = createFileUploadSafeMetadata({
    organizationIdPresent: input.input.organizationId !== undefined,
    actorUserIdPresent: input.input.actorUserId !== undefined,
    uploadIdPresent: input.input.uploadId !== undefined,
    source: input.input.source,
    declaredMediaKind: input.input.declaredMediaKind,
    resolvedMediaKind: input.mediaKind,
    normalizedMimeType: input.normalizedMimeType,
    normalizedExtension: input.normalizedExtension,
    sizeBytes: input.input.sizeBytes,
    checksumSha256Present: input.input.checksumSha256 !== undefined,
    originalFileNamePresent: input.input.originalFileName !== undefined,
    rawContentPresent:
      input.input.unsafeContentProbe?.rawBytes !== undefined ||
      input.input.unsafeContentProbe?.rawText !== undefined,
    base64ContentPresent: input.input.unsafeContentProbe?.base64Content !== undefined,
    externalUrlPresent: input.input.unsafeContentProbe?.externalUrl !== undefined,
    tokenPresent: input.input.unsafeContentProbe?.accessToken !== undefined,
    sensitivity: input.sensitivity,
    outcome: input.outcome,
    initialLifecycleStatus: input.initialLifecycleStatus,
    clinicalProcessingAllowed: false,
    securityScanRequired: input.securityScanRequired,
    reasonCodeCount: input.reasons.length,
    ...storage,
  });

  return {
    metadataRedacted,
    organizationIdPresent: input.input.organizationId !== undefined,
    actorUserIdPresent: input.input.actorUserId !== undefined,
    uploadIdPresent: input.input.uploadId !== undefined,
    source: input.input.source,
    declaredMediaKind: input.input.declaredMediaKind,
    resolvedMediaKind: input.mediaKind,
    normalizedMimeType: input.normalizedMimeType,
    normalizedExtension: input.normalizedExtension,
    sizeBytes: input.input.sizeBytes,
    checksumSha256Present: input.input.checksumSha256 !== undefined,
    originalFileNamePresent: input.input.originalFileName !== undefined,
    rawContentPresent:
      input.input.unsafeContentProbe?.rawBytes !== undefined ||
      input.input.unsafeContentProbe?.rawText !== undefined,
    base64ContentPresent: input.input.unsafeContentProbe?.base64Content !== undefined,
    externalUrlPresent: input.input.unsafeContentProbe?.externalUrl !== undefined,
    tokenPresent: input.input.unsafeContentProbe?.accessToken !== undefined,
    sensitivity: input.sensitivity,
    outcome: input.outcome,
    initialLifecycleStatus: input.initialLifecycleStatus,
    clinicalProcessingAllowed: false,
    securityScanRequired: input.securityScanRequired,
    reasonCodes: input.reasons,
    storage,
    uploadIdHash: buildFileReferenceHash({
      organizationId: input.input.organizationId,
      referenceKind: "file",
      value: input.input.uploadId,
    }),
  };
}

function buildFileReferenceHash(input: {
  readonly organizationId?: OrganizationId;
  readonly referenceKind: Extract<TenantScopedReferenceKind, "file" | "storage_object">;
  readonly value?: unknown;
}): string | undefined {
  if (!input.organizationId || input.value === undefined) {
    return undefined;
  }

  return createTenantScopedFingerprint({
    organizationId: input.organizationId,
    referenceKind: input.referenceKind,
    value: input.value,
    saltVersion: FILE_REFERENCE_SALT_VERSION,
    saltMaterial: FILE_REFERENCE_PROVIDER_FREE_SALT,
  }).value;
}

function buildRequiredActions(
  reasons: readonly FileUploadDecisionReason[],
  outcome: FileUploadDecisionOutcome,
): readonly string[] {
  const actions = new Map<FileUploadDecisionReason, string>([
    ["missing_organization", "Attach a tenant organization before accepting a clinical upload."],
    ["missing_actor_user", "Attach an authenticated user before accepting a clinical upload."],
    [
      "missing_sensitive_data_consent",
      "Collect sensitive data processing consent before handling clinical files.",
    ],
    [
      "executable_or_active_content",
      "Reject executables, scripts and active content at the upload boundary.",
    ],
    [
      "unsupported_or_unknown_media_type",
      "Allow only text, PDF, image and audio clinical upload contracts.",
    ],
    ["missing_or_invalid_size", "Measure upload size before applying the file policy."],
    ["file_too_large", "Ask the user to reduce the file size or use an approved offline workflow."],
    [
      "declared_media_mismatch",
      "Quarantine until declared media kind and MIME type are reconciled.",
    ],
    [
      "mime_extension_mismatch",
      "Quarantine until MIME type and extension are verified by a safe scanner.",
    ],
    [
      "mime_type_missing_or_unknown",
      "Quarantine until a trusted MIME type is available.",
    ],
  ]);

  const requiredActions = reasons
    .map((reason) => actions.get(reason))
    .filter((action): action is string => action !== undefined);

  if (outcome === "accept") {
    return [
      "Create the provider-free storage reference only after the server-side upload id is known.",
      "Run malware scanning before clinical processing.",
    ];
  }

  if (outcome === "quarantine") {
    return [
      ...requiredActions,
      "Keep the file out of clinical processing until quarantine is cleared.",
    ];
  }

  return requiredActions;
}

function buildWarnings(outcome: FileUploadDecisionOutcome): readonly string[] {
  if (outcome === "reject") {
    return [
      "Rejected uploads must not create storage objects or provider calls.",
    ];
  }

  return [
    "Storage is intentionally provider-free; no S3, Supabase or signed URL call is made here.",
    "Safe logs expose presence flags and metadata only, never raw content or original names.",
  ];
}

function dedupeReasons(
  reasons: readonly FileUploadDecisionReason[],
): readonly FileUploadDecisionReason[] {
  return [...new Set(reasons)];
}

function dedupeFileAccessReasons(
  reasons: readonly FileAccessReasonCode[],
): readonly FileAccessReasonCode[] {
  return [...new Set(reasons)];
}

function getMediaKindForMime(
  mimeType?: string,
): FileUploadMediaKind | undefined {
  if (!mimeType || !(mimeType in MIME_KIND_MAP)) {
    return undefined;
  }

  return MIME_KIND_MAP[mimeType as keyof typeof MIME_KIND_MAP];
}

function getMediaKindForExtension(
  extension?: string,
): FileUploadMediaKind | undefined {
  if (!extension || !(extension in EXTENSION_KIND_MAP)) {
    return undefined;
  }

  return EXTENSION_KIND_MAP[extension as keyof typeof EXTENSION_KIND_MAP];
}

function isExecutableOrActiveContent(
  mimeType?: string,
  extension?: string,
): boolean {
  return (
    (mimeType !== undefined && EXECUTABLE_MIME_TYPES.has(mimeType)) ||
    (extension !== undefined && EXECUTABLE_EXTENSIONS.has(extension))
  );
}

function normalizeMimeType(mimeType?: string): string | undefined {
  const normalized = mimeType?.split(";")[0]?.trim().toLowerCase();

  if (!normalized) {
    return undefined;
  }

  return /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/.test(
    normalized,
  )
    ? normalized
    : undefined;
}

function extractExtension(fileName?: string): string | undefined {
  const name = fileName?.trim();

  if (!name) {
    return undefined;
  }

  const fileNameOnly = name.split(/[\\/]/).at(-1);
  const dotIndex = fileNameOnly?.lastIndexOf(".") ?? -1;

  if (!fileNameOnly || dotIndex < 0 || dotIndex === fileNameOnly.length - 1) {
    return undefined;
  }

  const extension = fileNameOnly.slice(dotIndex + 1).toLowerCase();

  return /^[a-z0-9]{1,12}$/.test(extension) ? extension : undefined;
}
