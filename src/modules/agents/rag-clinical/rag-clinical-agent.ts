import { getSourceReliabilityRank } from "../../core/source-types.js";
import type { ResponseProvenance, ResponseSourceType } from "../../core/source-types.js";
import { createSafeMetadata } from "../../core/safe-metadata.js";
import type { SafeMetadataProfile } from "../../core/safe-metadata.js";
import { createTenantScopedFingerprint } from "../../core/tenant-scoped-hash.js";
import type { TenantScopedReferenceKind } from "../../core/tenant-scoped-hash.js";
import type { OrganizationId } from "../../core/types.js";
import { evaluateRagClinicalSourcePolicy, resolveRagClinicalEvidenceBucket } from "./source-policy.js";
import type {
  RagClinicalAgent,
  RagClinicalAgentInput,
  RagClinicalCitation,
  RagClinicalCoordinatorPackage,
  RagClinicalEvidenceBucket,
  RagClinicalEvidenceBundle,
  RagClinicalEvidenceItem,
  RagClinicalExternalProviderCalls,
  RagClinicalGuardrails,
  RagClinicalPackageStatus,
  RagClinicalRetrievalPackage,
  RagClinicalRetrievalResult,
  RagClinicalRetrievalStatus,
  RagClinicalSafeMetadata,
  RagClinicalSafeMetadataKey,
  RagClinicalSafeLog,
  RagClinicalSafeSurface,
  RagClinicalSafeSurfaceProjection,
  RagClinicalSourcePolicyDecision,
} from "./types.js";

export const RAG_CLINICAL_AGENT_VERSION = "phase_5_rag_clinical_contracts";

export const RAG_CLINICAL_NO_EXTERNAL_PROVIDER_CALLS: RagClinicalExternalProviderCalls = {
  openai: false,
  llm: false,
  pubmed: false,
  embeddings: false,
  vectorDb: false,
  database: false,
  storage: false,
  network: false,
  whatsapp: false,
};

export const RAG_CLINICAL_REFERENCE_SALT_VERSION = "provider_free_rag_reference_v1";
export const RAG_CLINICAL_REFERENCE_PROVIDER_FREE_SALT =
  "quick-vet-provider-free-rag-reference-contract";

const EVIDENCE_BUCKETS: readonly RagClinicalEvidenceBucket[] = [
  "scientific_evidence",
  "veterinary_guideline",
  "practical_case",
  "user_document",
  "conversation_context",
  "model_inference",
];

const RAG_CLINICAL_SAFE_METADATA_ALLOWED_KEYS = [
  "agent",
  "status",
  "requestIdHash",
  "requesterProfile",
  "retrievalStatus",
  "retrievalResultCount",
  "allowedSourceCount",
  "excludedSourceCount",
  "evidenceItemCount",
  "citationCount",
  "blockCount",
  "warningCount",
  "sourceHashCount",
  "documentHashCount",
  "evidenceHashCount",
  "primaryBlockCode",
  "primaryWarningCode",
  "rawContentIncluded",
  "scientificEvidenceCount",
  "guidelineCount",
  "practicalCaseCount",
  "userDocumentCount",
  "conversationContextCount",
  "modelInferenceCount",
  "sourcePolicyOutcome",
  "sourcePolicyAllowed",
] as const satisfies readonly RagClinicalSafeMetadataKey[];

const RAG_CLINICAL_SAFE_METADATA_PROFILE = {
  profileName: "rag_source_safe",
  allowedKeys: RAG_CLINICAL_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<RagClinicalSafeMetadataKey>;

export function createRagClinicalAgent(): RagClinicalAgent {
  return {
    id: "rag_clinical",
    version: RAG_CLINICAL_AGENT_VERSION,
    run: runRagClinicalAgent,
  };
}

export function createRagClinicalSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): RagClinicalSafeMetadata {
  return createSafeMetadata(metadata, RAG_CLINICAL_SAFE_METADATA_PROFILE);
}

export function runRagClinicalAgent(
  input: RagClinicalAgentInput,
): RagClinicalCoordinatorPackage {
  const retrievalWasProvided = Array.isArray(input.retrievalResults);
  const retrievalResults = input.retrievalResults ?? [];
  const evidenceCandidates = input.evidenceCandidates ?? [];
  const sourcePolicy = evaluateRagClinicalSourcePolicy({
    query: input.query,
    requester: input.requester,
    documentPermissions: input.documentPermissions,
    retrievalResults,
    evidenceItems: evidenceCandidates,
  });
  const status = resolvePackageStatus(sourcePolicy, retrievalResults, evidenceCandidates);
  const citations = buildCitations(retrievalResults, sourcePolicy);
  const evidence = buildEvidenceBundle(evidenceCandidates);
  const provenance = buildProvenance(citations, evidence);
  const retrieval = buildRetrievalPackage({
    retrievalWasProvided,
    retrievalResults,
    sourcePolicy,
  });

  return {
    agent: "rag_clinical",
    version: RAG_CLINICAL_AGENT_VERSION,
    status,
    query: input.query,
    requester: input.requester,
    retrieval,
    evidence,
    citations,
    provenance,
    sourcePolicy,
    guardrails: buildGuardrails(input.requester.kind),
    safeLog: buildRagClinicalSafeLog({
      requestId: input.query.requestId,
      organizationId: input.documentPermissions.organizationId,
      requesterProfile: input.requester.kind,
      status,
      retrieval,
      evidence,
      citationCount: citations.length,
      sourcePolicy,
    }),
    externalProviderCalls: RAG_CLINICAL_NO_EXTERNAL_PROVIDER_CALLS,
    generatedClinicalFinalText: false,
  };
}

export function projectRagClinicalCoordinatorPackageForSafeSurface(input: {
  readonly coordinatorPackage: RagClinicalCoordinatorPackage;
  readonly organizationId?: OrganizationId;
  readonly surface?: RagClinicalSafeSurface;
}): RagClinicalSafeSurfaceProjection {
  const packageValue = input.coordinatorPackage;
  const organizationId = input.organizationId;
  const requestIdHash = buildRagReferenceHash({
    organizationId,
    referenceKind: "request",
    value: packageValue.query.requestId,
  });
  const sourceIdHashes = buildRagReferenceHashes({
    organizationId,
    referenceKind: "source",
    values: collectSafeLogSourceIds({
      retrieval: packageValue.retrieval,
      sourcePolicy: packageValue.sourcePolicy,
    }),
  });
  const documentIdHashes = buildRagReferenceHashes({
    organizationId,
    referenceKind: "document",
    values: collectSafeLogDocumentIds({
      retrieval: packageValue.retrieval,
      sourcePolicy: packageValue.sourcePolicy,
    }),
  });
  const evidenceIdHashes = buildRagReferenceHashes({
    organizationId,
    referenceKind: "evidence",
    values: collectSafeLogEvidenceIds({
      evidence: packageValue.evidence,
      sourcePolicy: packageValue.sourcePolicy,
    }),
  });

  return {
    agent: "rag_clinical",
    version: packageValue.version,
    surface: input.surface ?? "coordinator_boundary",
    status: packageValue.status,
    organizationScoped: Boolean(organizationId),
    safeForDurableSurface: true,
    sourcePolicyAllowed: packageValue.sourcePolicy.allowed,
    sourcePolicyOutcome: packageValue.sourcePolicy.outcome,
    retrievalStatus: packageValue.retrieval.status,
    retrievalResultCount: packageValue.retrieval.results.length,
    allowedSourceCount: packageValue.sourcePolicy.allowedSourceIds.length,
    excludedSourceCount: packageValue.sourcePolicy.excludedSourceIds.length,
    evidenceItemCount: packageValue.evidence.allItems.length,
    citationCount: packageValue.citations.length,
    requestIdHash,
    sourceIdHashes,
    documentIdHashes,
    evidenceIdHashes,
    blockSignals: packageValue.sourcePolicy.blocks.map((block) => ({
      code: block.code,
      severity: block.severity,
      sourceIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "source",
        value: block.sourceId,
      }),
      evidenceIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "evidence",
        value: block.evidenceId,
      }),
      documentIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "document",
        value: block.documentId,
      }),
    })),
    warningSignals: packageValue.sourcePolicy.warnings.map((warning) => ({
      code: warning.code,
      sourceIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "source",
        value: warning.sourceId,
      }),
      evidenceIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "evidence",
        value: warning.evidenceId,
      }),
    })),
    citationProjections: packageValue.citations.map((citation, index) => ({
      citationIndex: index,
      sourceIdHash: buildRagReferenceHash({
        organizationId,
        referenceKind: "source",
        value: citation.sourceId,
      }),
      sourceType: citation.sourceType,
      bucket: citation.bucket,
      evidenceStrength: citation.evidenceStrength,
      citationLabelPresent: citation.label.trim().length > 0,
      locatorPresent: citationReferenceHasLocator(citation),
      rawReferenceIncluded: false,
    })),
    evidenceCountByBucket: packageValue.evidence.itemCountByBucket,
    provenancePrimarySourceType: packageValue.provenance.primarySourceType,
    provenanceReferenceCount: packageValue.provenance.references.length,
    includesModelInference: packageValue.provenance.includesModelInference,
    queryTextIncluded: false,
    matchedQueryTermsIncluded: false,
    sanitizedExcerptIncluded: false,
    sanitizedFindingIncluded: false,
    citationLabelIncluded: false,
    sourceReferenceIncluded: false,
    rawContentIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  };
}

function buildRagClinicalSafeLog(input: {
  readonly requestId: string;
  readonly organizationId?: OrganizationId;
  readonly requesterProfile: RagClinicalAgentInput["requester"]["kind"];
  readonly status: RagClinicalPackageStatus;
  readonly retrieval: RagClinicalRetrievalPackage;
  readonly evidence: RagClinicalEvidenceBundle;
  readonly citationCount: number;
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): RagClinicalSafeLog {
  const blockCodes = input.sourcePolicy.blocks.map((block) => block.code);
  const warningCodes = input.sourcePolicy.warnings.map((warning) => warning.code);
  const requestIdHash = buildRagReferenceHash({
    organizationId: input.organizationId,
    referenceKind: "request",
    value: input.requestId,
  });
  const sourceIdHashes = buildRagReferenceHashes({
    organizationId: input.organizationId,
    referenceKind: "source",
    values: collectSafeLogSourceIds(input),
  });
  const documentIdHashes = buildRagReferenceHashes({
    organizationId: input.organizationId,
    referenceKind: "document",
    values: collectSafeLogDocumentIds(input),
  });
  const evidenceIdHashes = buildRagReferenceHashes({
    organizationId: input.organizationId,
    referenceKind: "evidence",
    values: collectSafeLogEvidenceIds(input),
  });
  const metadataRedacted = createRagClinicalSafeMetadata({
    agent: "rag_clinical",
    status: input.status,
    requestIdHash,
    requesterProfile: input.requesterProfile,
    retrievalStatus: input.retrieval.status,
    retrievalResultCount: input.retrieval.results.length,
    allowedSourceCount: input.sourcePolicy.allowedSourceIds.length,
    excludedSourceCount: input.sourcePolicy.excludedSourceIds.length,
    evidenceItemCount: input.evidence.allItems.length,
    citationCount: input.citationCount,
    blockCount: blockCodes.length,
    warningCount: warningCodes.length,
    sourceHashCount: sourceIdHashes.length,
    documentHashCount: documentIdHashes.length,
    evidenceHashCount: evidenceIdHashes.length,
    primaryBlockCode: blockCodes[0],
    primaryWarningCode: warningCodes[0],
    rawContentIncluded: false,
    scientificEvidenceCount: input.evidence.scientificEvidence.length,
    guidelineCount: input.evidence.guidelines.length,
    practicalCaseCount: input.evidence.practicalCases.length,
    userDocumentCount: input.evidence.userDocuments.length,
    conversationContextCount: input.evidence.conversationContext.length,
    modelInferenceCount: input.evidence.modelInference.length,
    sourcePolicyOutcome: input.sourcePolicy.outcome,
    sourcePolicyAllowed: input.sourcePolicy.allowed,
  });

  return {
    metadataRedacted,
    agent: "rag_clinical",
    status: input.status,
    requestIdHash,
    sourceIdHashes,
    documentIdHashes,
    evidenceIdHashes,
    requesterProfile: input.requesterProfile,
    retrievalResultCount: input.retrieval.results.length,
    evidenceItemCount: input.evidence.allItems.length,
    citationCount: input.citationCount,
    blockCodes,
    warningCodes,
    rawContentIncluded: false,
  };
}

function citationReferenceHasLocator(citation: RagClinicalCitation): boolean {
  return Boolean(
    citation.reference.citation?.trim() ||
      citation.reference.url?.trim() ||
      citation.reference.documentId?.trim(),
  );
}

function collectSafeLogSourceIds(input: {
  readonly retrieval: RagClinicalRetrievalPackage;
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): readonly string[] {
  return uniqueStrings([
    ...input.retrieval.results.map((source) => source.sourceId),
    ...input.retrieval.allowedSourceIds,
    ...input.retrieval.excludedSourceIds,
    ...input.sourcePolicy.allowedSourceIds,
    ...input.sourcePolicy.excludedSourceIds,
    ...input.sourcePolicy.citableSourceIds,
    ...input.sourcePolicy.evidenceCitedSourceIds,
    ...input.sourcePolicy.blocks
      .map((block) => block.sourceId)
      .filter((sourceId): sourceId is string => sourceId !== undefined),
    ...input.sourcePolicy.warnings
      .map((warning) => warning.sourceId)
      .filter((sourceId): sourceId is string => sourceId !== undefined),
  ]);
}

function collectSafeLogDocumentIds(input: {
  readonly retrieval: RagClinicalRetrievalPackage;
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): readonly string[] {
  return uniqueStrings([
    ...input.retrieval.results
      .flatMap((source) => [source.reference.documentId, source.access.documentId])
      .filter((documentId): documentId is string => documentId !== undefined),
    ...input.sourcePolicy.blocks
      .map((block) => block.documentId)
      .filter((documentId): documentId is string => documentId !== undefined),
  ]);
}

function collectSafeLogEvidenceIds(input: {
  readonly evidence: RagClinicalEvidenceBundle;
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): readonly string[] {
  return uniqueStrings([
    ...input.evidence.allItems.map((item) => item.evidenceId),
    ...input.sourcePolicy.blocks
      .map((block) => block.evidenceId)
      .filter((evidenceId): evidenceId is string => evidenceId !== undefined),
    ...input.sourcePolicy.warnings
      .map((warning) => warning.evidenceId)
      .filter((evidenceId): evidenceId is string => evidenceId !== undefined),
  ]);
}

function buildRagReferenceHashes(input: {
  readonly organizationId?: OrganizationId;
  readonly referenceKind: Extract<
    TenantScopedReferenceKind,
    "document" | "evidence" | "request" | "source"
  >;
  readonly values: readonly string[];
}): readonly string[] {
  return input.values
    .map((value) =>
      buildRagReferenceHash({
        organizationId: input.organizationId,
        referenceKind: input.referenceKind,
        value,
      }),
    )
    .filter((value): value is string => value !== undefined);
}

function buildRagReferenceHash(input: {
  readonly organizationId?: OrganizationId;
  readonly referenceKind: Extract<
    TenantScopedReferenceKind,
    "document" | "evidence" | "request" | "source"
  >;
  readonly value?: unknown;
}): string | undefined {
  if (!input.organizationId || input.value === undefined) {
    return undefined;
  }

  return createTenantScopedFingerprint({
    organizationId: input.organizationId,
    referenceKind: input.referenceKind,
    value: input.value,
    saltVersion: RAG_CLINICAL_REFERENCE_SALT_VERSION,
    saltMaterial: RAG_CLINICAL_REFERENCE_PROVIDER_FREE_SALT,
  }).value;
}

function resolvePackageStatus(
  sourcePolicy: RagClinicalSourcePolicyDecision,
  retrievalResults: readonly RagClinicalRetrievalResult[],
  evidenceItems: readonly RagClinicalEvidenceItem[],
): RagClinicalPackageStatus {
  if (!sourcePolicy.allowed) {
    return "blocked_by_source_policy";
  }

  if (retrievalResults.length === 0) {
    return "no_sources_available";
  }

  if (evidenceItems.length === 0) {
    return "needs_evidence_extraction";
  }

  return "ready_for_coordinator";
}

function buildRetrievalPackage(input: {
  readonly retrievalWasProvided: boolean;
  readonly retrievalResults: readonly RagClinicalRetrievalResult[];
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): RagClinicalRetrievalPackage {
  return {
    status: resolveRetrievalStatus(input),
    retrievalExecutedHere: false,
    upstreamProviderExpected: true,
    results: input.retrievalResults,
    allowedSourceIds: input.sourcePolicy.allowedSourceIds,
    excludedSourceIds: input.sourcePolicy.excludedSourceIds,
  };
}

function resolveRetrievalStatus(input: {
  readonly retrievalWasProvided: boolean;
  readonly retrievalResults: readonly RagClinicalRetrievalResult[];
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
}): RagClinicalRetrievalStatus {
  if (!input.retrievalWasProvided) {
    return "not_executed_provider_free";
  }

  if (!input.sourcePolicy.allowed) {
    return "blocked_by_source_policy";
  }

  return input.retrievalResults.length === 0 ? "empty" : "provided_by_upstream_contract";
}

function buildEvidenceBundle(
  evidenceItems: readonly RagClinicalEvidenceItem[],
): RagClinicalEvidenceBundle {
  return {
    scientificEvidence: byBucket(evidenceItems, "scientific_evidence"),
    guidelines: byBucket(evidenceItems, "veterinary_guideline"),
    practicalCases: byBucket(evidenceItems, "practical_case"),
    userDocuments: byBucket(evidenceItems, "user_document"),
    conversationContext: byBucket(evidenceItems, "conversation_context"),
    modelInference: byBucket(evidenceItems, "model_inference"),
    allItems: evidenceItems,
    itemCountByBucket: countItemsByBucket(evidenceItems),
  };
}

function byBucket(
  evidenceItems: readonly RagClinicalEvidenceItem[],
  bucket: RagClinicalEvidenceBucket,
): readonly RagClinicalEvidenceItem[] {
  return evidenceItems.filter((item) => item.bucket === bucket);
}

function countItemsByBucket(
  evidenceItems: readonly RagClinicalEvidenceItem[],
): Readonly<Record<RagClinicalEvidenceBucket, number>> {
  const counts = Object.fromEntries(EVIDENCE_BUCKETS.map((bucket) => [bucket, 0])) as Record<
    RagClinicalEvidenceBucket,
    number
  >;

  for (const item of evidenceItems) {
    counts[item.bucket] += 1;
  }

  return counts;
}

function buildCitations(
  retrievalResults: readonly RagClinicalRetrievalResult[],
  sourcePolicy: RagClinicalSourcePolicyDecision,
): readonly RagClinicalCitation[] {
  const sourceById = new Map(retrievalResults.map((source) => [source.sourceId, source]));
  const citedSourceIds =
    sourcePolicy.evidenceCitedSourceIds.length > 0
      ? sourcePolicy.evidenceCitedSourceIds
      : sourcePolicy.citableSourceIds;
  const citationSourceIds = uniqueStrings(
    citedSourceIds.filter((sourceId) => sourcePolicy.citableSourceIds.includes(sourceId)),
  );

  return citationSourceIds.flatMap((sourceId) => {
    const source = sourceById.get(sourceId);

    if (!source) {
      return [];
    }

    return [
      {
        citationId: `citation:${source.sourceId}`,
        sourceId: source.sourceId,
        sourceType: source.reference.type,
        bucket: resolveRagClinicalEvidenceBucket(source.reference.type),
        label: buildCitationLabel(source),
        reference: source.reference,
        evidenceStrength: source.reference.evidenceStrength,
      },
    ];
  });
}

function buildCitationLabel(source: RagClinicalRetrievalResult): string {
  return (
    source.reference.citation ??
    source.reference.title ??
    source.reference.documentId ??
    source.access.documentId ??
    source.sourceId
  );
}

function buildProvenance(
  citations: readonly RagClinicalCitation[],
  evidence: RagClinicalEvidenceBundle,
): ResponseProvenance {
  const references = citations.map((citation) => citation.reference);
  const primarySourceType = resolvePrimarySourceType(citations);
  const notes: string[] = [];

  if (references.length === 0) {
    notes.push("No validated citation is available in this RAG package.");
  }

  if (evidence.modelInference.length > 0) {
    notes.push("Model inference is declared separately from cited sources.");
  }

  if (evidence.practicalCases.length > 0) {
    notes.push("Practical cases are context only and not scientific evidence.");
  }

  if (evidence.userDocuments.length > 0) {
    notes.push("User document context depends on server-side tenant and document permission.");
  }

  return {
    primarySourceType,
    references,
    includesModelInference: evidence.modelInference.length > 0,
    notes,
  };
}

function resolvePrimarySourceType(
  citations: readonly RagClinicalCitation[],
): ResponseSourceType {
  const strongestCitation = [...citations].sort(
    (left, right) =>
      getSourceReliabilityRank(right.sourceType) - getSourceReliabilityRank(left.sourceType),
  )[0];

  return strongestCitation?.sourceType ?? "model_inference";
}

function buildGuardrails(
  profileKind: RagClinicalAgentInput["requester"]["kind"],
): RagClinicalGuardrails {
  return {
    finalClinicalAnswerAvailable: false,
    generatedClinicalFinalText: false,
    requiresCoordinatorSynthesis: true,
    requiresComplianceReview: true,
    blocksAutonomousPrescription: true,
    blocksDefinitiveDiagnosis: true,
    separatesModelInferenceFromSources: true,
    profileLimitations: buildProfileLimitations(profileKind),
  };
}

function buildProfileLimitations(
  profileKind: RagClinicalAgentInput["requester"]["kind"],
): readonly string[] {
  const base = [
    "RAG clinical returns source and evidence metadata only; the coordinator must synthesize any response.",
    "The package cannot be used for definitive diagnosis or autonomous prescription.",
  ];

  if (profileKind === "attendant") {
    return [
      ...base,
      "Attendant-facing use must remain intake, operational triage, and referral oriented.",
    ];
  }

  if (profileKind === "student") {
    return [
      ...base,
      "Student-facing use must remain educational and require professional validation.",
    ];
  }

  return [...base, "Veterinarian-facing use remains decision support and requires clinical judgment."];
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
