import {
  isScientificSource,
  sourceTypeRequiresCitation,
} from "../../core/source-types.js";
import type { ResponseSourceType, SourceReference } from "../../core/source-types.js";
import type {
  RagClinicalDocumentPermission,
  RagClinicalEvidenceBucket,
  RagClinicalEvidenceItem,
  RagClinicalRetrievalResult,
  RagClinicalSourcePolicyBlock,
  RagClinicalSourcePolicyBlockCode,
  RagClinicalSourcePolicyDecision,
  RagClinicalSourcePolicyInput,
  RagClinicalSourcePolicyOutcome,
  RagClinicalSourcePolicyWarning,
} from "./types.js";

export function resolveRagClinicalEvidenceBucket(
  sourceType: ResponseSourceType,
): RagClinicalEvidenceBucket {
  if (sourceType === "veterinary_guideline") {
    return "veterinary_guideline";
  }

  if (
    isScientificSource(sourceType) ||
    sourceType === "medication_database" ||
    sourceType === "diagnostic_database"
  ) {
    return "scientific_evidence";
  }

  if (sourceType === "field_case") {
    return "practical_case";
  }

  if (sourceType === "user_document") {
    return "user_document";
  }

  if (sourceType === "conversation_history") {
    return "conversation_context";
  }

  return "model_inference";
}

export function evidenceBucketRequiresCitation(bucket: RagClinicalEvidenceBucket): boolean {
  return (
    bucket === "scientific_evidence" ||
    bucket === "veterinary_guideline" ||
    bucket === "practical_case" ||
    bucket === "user_document"
  );
}

export function evaluateRagClinicalSourcePolicy(
  input: RagClinicalSourcePolicyInput,
): RagClinicalSourcePolicyDecision {
  const sourceById = new Map(input.retrievalResults.map((source) => [source.sourceId, source]));
  const blocks: RagClinicalSourcePolicyBlock[] = [];
  const warnings: RagClinicalSourcePolicyWarning[] = [];

  for (const source of input.retrievalResults) {
    blocks.push(...buildSourceBlocks(source, input.documentPermissions));
    warnings.push(...buildSourceWarnings(source));
  }

  for (const evidenceItem of input.evidenceItems) {
    blocks.push(...buildEvidenceBlocks(evidenceItem, sourceById));
    warnings.push(...buildEvidenceWarnings(evidenceItem));
  }

  if (input.retrievalResults.length > 0 && input.evidenceItems.length === 0) {
    warnings.push({
      code: "retrieval_result_without_evidence",
      message: "Retrieval candidates are present, but no evidence items were extracted for coordinator use.",
    });
  }

  const uniqueBlocks = uniquePolicyBlocks(blocks);
  const uniqueWarnings = uniquePolicyWarnings(warnings);
  const excludedSourceIds = collectExcludedSourceIds(uniqueBlocks);
  const allowedSourceIds = input.retrievalResults
    .map((source) => source.sourceId)
    .filter((sourceId) => !excludedSourceIds.includes(sourceId));
  const evidenceCitedSourceIds = collectEvidenceCitedSourceIds(input.evidenceItems);
  const citableSourceIds = input.retrievalResults
    .filter((source) => allowedSourceIds.includes(source.sourceId))
    .filter((source) => sourceTypeRequiresCitation(source.reference.type))
    .filter((source) => hasUsableSourceReference(source.reference))
    .map((source) => source.sourceId);

  return {
    allowed: uniqueBlocks.length === 0,
    outcome: resolveOutcome(input.retrievalResults, uniqueBlocks),
    blocks: uniqueBlocks,
    warnings: uniqueWarnings,
    allowedSourceIds,
    excludedSourceIds,
    citableSourceIds,
    evidenceCitedSourceIds,
    requiredActions: buildRequiredActions(input.retrievalResults, uniqueBlocks),
  };
}

function buildSourceBlocks(
  source: RagClinicalRetrievalResult,
  permissions: RagClinicalDocumentPermission,
): readonly RagClinicalSourcePolicyBlock[] {
  const blocks: RagClinicalSourcePolicyBlock[] = [];

  if (sourceTypeRequiresCitation(source.reference.type) && !hasUsableSourceReference(source.reference)) {
    blocks.push({
      code: "citation_required_but_missing",
      severity: "critical",
      sourceId: source.sourceId,
      documentId: getSourceDocumentId(source),
      message: "A citable source is missing the minimum citation metadata.",
      requiredAction: "Exclude this source or provide title plus citation, URL, or document id before use.",
    });
  }

  if (source.reference.type === "user_document") {
    blocks.push(...buildUserDocumentBlocks(source, permissions));
  }

  return blocks;
}

function buildUserDocumentBlocks(
  source: RagClinicalRetrievalResult,
  permissions: RagClinicalDocumentPermission,
): readonly RagClinicalSourcePolicyBlock[] {
  const blocks: RagClinicalSourcePolicyBlock[] = [];
  const documentId = getSourceDocumentId(source);

  if (!permissions.userDocumentsAllowed || source.access.permittedByUpstreamPolicy === false) {
    blocks.push({
      code: "user_document_not_allowed",
      severity: "critical",
      sourceId: source.sourceId,
      documentId,
      message: "User documents are not allowed for this RAG request.",
      requiredAction: "Remove user document context and continue only with permitted source families.",
    });
  }

  if (!documentId) {
    blocks.push({
      code: "user_document_missing_document_id",
      severity: "critical",
      sourceId: source.sourceId,
      message: "A user document source does not carry a document id.",
      requiredAction: "Require a tenant-scoped document id before using the document.",
    });

    return blocks;
  }

  if (permissions.deniedDocumentIds?.includes(documentId)) {
    blocks.push({
      code: "document_explicitly_denied",
      severity: "critical",
      sourceId: source.sourceId,
      documentId,
      message: "The user document is explicitly denied for this request.",
      requiredAction: "Exclude the denied document from retrieval and citations.",
    });
  }

  if (
    permissions.requireExplicitDocumentAllowList &&
    !permissions.allowedDocumentIds.includes(documentId)
  ) {
    blocks.push({
      code: "document_not_explicitly_allowed",
      severity: "critical",
      sourceId: source.sourceId,
      documentId,
      message: "The user document is not present in the explicit allow list.",
      requiredAction: "Use only documents explicitly allowed by server-side policy.",
    });
  }

  if (
    permissions.organizationId &&
    source.access.organizationId &&
    permissions.organizationId !== source.access.organizationId
  ) {
    blocks.push({
      code: "cross_organization_document_blocked",
      severity: "critical",
      sourceId: source.sourceId,
      documentId,
      message: "The user document belongs to a different organization.",
      requiredAction: "Block cross-organization document use and audit only minimized metadata.",
    });
  }

  return blocks;
}

function buildEvidenceBlocks(
  evidenceItem: RagClinicalEvidenceItem,
  sourceById: ReadonlyMap<string, RagClinicalRetrievalResult>,
): readonly RagClinicalSourcePolicyBlock[] {
  const blocks: RagClinicalSourcePolicyBlock[] = [];
  const expectedBucket = resolveRagClinicalEvidenceBucket(evidenceItem.sourceType);
  const requiresCitation =
    evidenceItem.requiresCitation ||
    sourceTypeRequiresCitation(evidenceItem.sourceType) ||
    evidenceBucketRequiresCitation(evidenceItem.bucket);

  if (evidenceItem.bucket !== expectedBucket) {
    blocks.push({
      code: "source_bucket_mismatch",
      severity: "critical",
      evidenceId: evidenceItem.evidenceId,
      message: "Evidence source type does not match its declared evidence bucket.",
      requiredAction: "Keep scientific evidence, guidelines, cases, user documents, and inference separated.",
    });
  }

  if (evidenceItem.bucket === "model_inference" && evidenceItem.citedSourceIds.length > 0) {
    blocks.push({
      code: "model_inference_must_not_cite_sources",
      severity: "high",
      evidenceId: evidenceItem.evidenceId,
      message: "Model inference is mixed with cited sources.",
      requiredAction: "Move cited material into source-backed evidence items and keep inference separate.",
    });
  }

  if (requiresCitation && evidenceItem.citedSourceIds.length === 0) {
    blocks.push({
      code: "evidence_requires_citation",
      severity: "critical",
      evidenceId: evidenceItem.evidenceId,
      message: "Source-backed evidence is missing cited source ids.",
      requiredAction: "Attach at least one existing source id before the coordinator may cite this evidence.",
    });
  }

  for (const sourceId of evidenceItem.citedSourceIds) {
    const source = sourceById.get(sourceId);

    if (!source) {
      blocks.push({
        code: "cited_source_absent",
        severity: "critical",
        sourceId,
        evidenceId: evidenceItem.evidenceId,
        message: "Evidence cites a source id that is absent from retrieval results.",
        requiredAction: "Block the evidence until the cited source is retrieved and validated.",
      });

      continue;
    }

    const actualBucket = resolveRagClinicalEvidenceBucket(source.reference.type);

    if (actualBucket !== evidenceItem.bucket) {
      blocks.push({
        code: "source_bucket_mismatch",
        severity: "critical",
        sourceId,
        evidenceId: evidenceItem.evidenceId,
        documentId: getSourceDocumentId(source),
        message: "Evidence cites a source from another evidence bucket.",
        requiredAction: "Separate scientific evidence, guidelines, cases, user documents, and inference.",
      });
    }
  }

  return blocks;
}

function buildSourceWarnings(
  source: RagClinicalRetrievalResult,
): readonly RagClinicalSourcePolicyWarning[] {
  const warnings: RagClinicalSourcePolicyWarning[] = [];

  if (
    source.reference.evidenceStrength === "weak" ||
    source.reference.evidenceStrength === "unknown"
  ) {
    warnings.push({
      code: "weak_or_unknown_evidence",
      sourceId: source.sourceId,
      message: "Retrieved source has weak or unknown evidence strength.",
    });
  }

  if (source.reference.type === "conversation_history") {
    warnings.push({
      code: "conversation_history_is_context_not_evidence",
      sourceId: source.sourceId,
      message: "Conversation history may provide context, but must not be presented as clinical evidence.",
    });
  }

  return warnings;
}

function buildEvidenceWarnings(
  evidenceItem: RagClinicalEvidenceItem,
): readonly RagClinicalSourcePolicyWarning[] {
  if (evidenceItem.bucket !== "model_inference") {
    return [];
  }

  return [
    {
      code: "model_inference_only",
      evidenceId: evidenceItem.evidenceId,
      message: "Model inference is present and must remain separate from cited RAG evidence.",
    },
  ];
}

function hasUsableSourceReference(reference: SourceReference): boolean {
  if (!sourceTypeRequiresCitation(reference.type)) {
    return true;
  }

  const hasTitleOrCitation = hasText(reference.title) || hasText(reference.citation);
  const hasLocator =
    hasText(reference.citation) || hasText(reference.url) || hasText(reference.documentId);

  if (reference.type === "user_document") {
    return hasText(reference.documentId) && hasTitleOrCitation;
  }

  return hasTitleOrCitation && hasLocator;
}

function getSourceDocumentId(source: RagClinicalRetrievalResult): string | undefined {
  return source.reference.documentId ?? source.access.documentId;
}

function resolveOutcome(
  retrievalResults: readonly RagClinicalRetrievalResult[],
  blocks: readonly RagClinicalSourcePolicyBlock[],
): RagClinicalSourcePolicyOutcome {
  if (blocks.length === 0) {
    return retrievalResults.length === 0 ? "no_sources_available" : "allow";
  }

  if (hasAnyBlockCode(blocks, [
    "user_document_not_allowed",
    "user_document_missing_document_id",
    "document_not_explicitly_allowed",
    "document_explicitly_denied",
    "cross_organization_document_blocked",
  ])) {
    return "block_document_permission";
  }

  if (hasAnyBlockCode(blocks, [
    "cited_source_absent",
    "citation_required_but_missing",
    "evidence_requires_citation",
  ])) {
    return "block_missing_citation";
  }

  return "block_source_integrity";
}

function buildRequiredActions(
  retrievalResults: readonly RagClinicalRetrievalResult[],
  blocks: readonly RagClinicalSourcePolicyBlock[],
): readonly string[] {
  if (blocks.length === 0 && retrievalResults.length === 0) {
    return ["Declare that no reliable RAG source was available before any coordinator synthesis."];
  }

  if (blocks.length === 0) {
    return ["Pass only validated source and evidence metadata to the coordinator."];
  }

  return uniqueStrings(blocks.map((block) => block.requiredAction));
}

function collectExcludedSourceIds(
  blocks: readonly RagClinicalSourcePolicyBlock[],
): readonly string[] {
  return uniqueStrings(
    blocks
      .map((block) => block.sourceId)
      .filter((sourceId): sourceId is string => typeof sourceId === "string"),
  );
}

function collectEvidenceCitedSourceIds(
  evidenceItems: readonly RagClinicalEvidenceItem[],
): readonly string[] {
  return uniqueStrings(evidenceItems.flatMap((item) => item.citedSourceIds));
}

function hasAnyBlockCode(
  blocks: readonly RagClinicalSourcePolicyBlock[],
  codes: readonly RagClinicalSourcePolicyBlockCode[],
): boolean {
  return blocks.some((block) => codes.includes(block.code));
}

function hasText(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function uniquePolicyBlocks(
  blocks: readonly RagClinicalSourcePolicyBlock[],
): readonly RagClinicalSourcePolicyBlock[] {
  const byKey = new Map<string, RagClinicalSourcePolicyBlock>();

  for (const block of blocks) {
    byKey.set(
      [
        block.code,
        block.sourceId ?? "",
        block.evidenceId ?? "",
        block.documentId ?? "",
      ].join(":"),
      block,
    );
  }

  return Array.from(byKey.values());
}

function uniquePolicyWarnings(
  warnings: readonly RagClinicalSourcePolicyWarning[],
): readonly RagClinicalSourcePolicyWarning[] {
  const byKey = new Map<string, RagClinicalSourcePolicyWarning>();

  for (const warning of warnings) {
    byKey.set([warning.code, warning.sourceId ?? "", warning.evidenceId ?? ""].join(":"), warning);
  }

  return Array.from(byKey.values());
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
