import { resolveRagClinicalEvidenceBucket } from "./source-policy.js";
import { RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS } from "./source-registry.js";
import type {
  RagClinicalEvidenceExtractionBlock,
  RagClinicalEvidenceExtractionBlockCode,
  RagClinicalEvidenceExtractionNoteCode,
  RagClinicalEvidenceExtractionRequest,
  RagClinicalEvidenceExtractionResult,
  RagClinicalEvidenceExtractionTrace,
  RagClinicalEvidenceExtractor,
  RagClinicalEvidenceItem,
  RagClinicalRetrievalRankingCandidate,
} from "./types.js";

export function createProviderFreeRagClinicalEvidenceExtractor(): RagClinicalEvidenceExtractor {
  return {
    extract: extractProviderFreeEvidence,
  };
}

export function extractProviderFreeRagClinicalEvidence(
  request: RagClinicalEvidenceExtractionRequest,
): RagClinicalEvidenceExtractionResult {
  return extractProviderFreeEvidence(request);
}

function extractProviderFreeEvidence(
  request: RagClinicalEvidenceExtractionRequest,
): RagClinicalEvidenceExtractionResult {
  const blocks = buildRequestBlocks(request);

  if (blocks.length > 0) {
    return buildResult({
      status: resolveBlockedStatus(request, blocks),
      blocks,
      evidenceItems: [],
      traces: [],
      skippedDiscoveryOnlySourceIds: collectDiscoveryOnlySourceIds(request.rankingResult.candidates),
    });
  }

  const evidenceCandidates = request.rankingResult.candidates
    .filter((candidate) => candidate.candidateUse === "retrieval_result" && candidate.citable)
    .slice(0, clampMaxEvidenceItems(request.maxEvidenceItems));
  const evidenceItems = evidenceCandidates.map(buildEvidenceItem);
  const traces = evidenceCandidates.map((candidate) =>
    buildTrace(candidate, `evidence:${candidate.sourceId}`),
  );

  return buildResult({
    status: resolveReadyStatus({ rankingStatus: request.rankingResult.status, evidenceItems }),
    blocks: [],
    evidenceItems,
    traces,
    skippedDiscoveryOnlySourceIds: collectDiscoveryOnlySourceIds(request.rankingResult.candidates),
  });
}

function buildRequestBlocks(
  request: RagClinicalEvidenceExtractionRequest,
): readonly RagClinicalEvidenceExtractionBlock[] {
  const blocks: RagClinicalEvidenceExtractionBlock[] = [];
  const ranking = request.rankingResult;

  if (
    ranking.status === "blocked_by_metadata_policy" ||
    ranking.status === "blocked_by_ranking_policy"
  ) {
    blocks.push(block("ranking_result_not_ready"));
  }

  if (ranking.providerFree !== true) {
    blocks.push(block("ranking_provider_not_free"));
  }

  if (ranking.embeddingsCalled !== false) {
    blocks.push(block("ranking_embeddings_called"));
  }

  if (ranking.vectorDbCalled !== false) {
    blocks.push(block("ranking_vector_db_called"));
  }

  if (ranking.databaseCalled !== false) {
    blocks.push(block("ranking_database_called"));
  }

  if (ranking.networkCalled !== false) {
    blocks.push(block("ranking_network_called"));
  }

  if (ranking.rawContentReturned !== false) {
    blocks.push(block("ranking_raw_content_returned"));
  }

  if (request.allowLlm !== false) {
    blocks.push(block("llm_not_allowed"));
  }

  if (request.allowRawContent !== false) {
    blocks.push(block("raw_content_not_allowed"));
  }

  if (request.allowFinalClinicalAnswer !== false) {
    blocks.push(block("final_answer_not_allowed"));
  }

  if (request.allowAutonomousPrescription !== false) {
    blocks.push(block("autonomous_prescription_not_allowed"));
  }

  return uniqueBlocks(blocks);
}

function buildEvidenceItem(candidate: RagClinicalRetrievalRankingCandidate): RagClinicalEvidenceItem {
  const sourceType = candidate.reference?.type ?? "model_inference";
  const bucket = resolveRagClinicalEvidenceBucket(sourceType);

  return {
    evidenceId: `evidence:${candidate.sourceId}`,
    bucket,
    sourceType,
    clinicalUse: bucket === "veterinary_guideline" ? "guideline_context" : "background_evidence_only",
    sanitizedFinding: buildMetadataOnlyFinding(candidate),
    evidenceStrength: candidate.evidenceStrength,
    citedSourceIds: [candidate.sourceId],
    requiresCitation: true,
    requiresVeterinarianValidation: true,
    limitations: [
      "Metadata-only extraction; no article body, guideline body, image, exam, or raw clinical content was used.",
      "This item supports source selection only and cannot be used as a definitive diagnosis or autonomous prescription.",
      "Coordinator and Compliance must review any clinical synthesis before user-facing output.",
    ],
  };
}

function buildMetadataOnlyFinding(candidate: RagClinicalRetrievalRankingCandidate): string {
  const title = candidate.reference?.title?.trim();
  const sourceLabel = title && title.length <= 180 ? title : candidate.sourceId;

  return [
    `Metadata-only evidence candidate from ${candidate.sourceFamilyId}: ${sourceLabel}.`,
    "No clinical claim was extracted from article text.",
  ].join(" ");
}

function buildTrace(
  candidate: RagClinicalRetrievalRankingCandidate,
  evidenceId: string,
): RagClinicalEvidenceExtractionTrace {
  return {
    sourceId: candidate.sourceId,
    evidenceId,
    noteCodes: buildTraceNotes(candidate),
    sourceRank: candidate.rank,
    sourceScore: candidate.score,
    sourceFamilyId: candidate.sourceFamilyId,
    rawContentUsed: false,
    clinicalClaimExtracted: false,
  };
}

function buildTraceNotes(
  candidate: RagClinicalRetrievalRankingCandidate,
): readonly RagClinicalEvidenceExtractionNoteCode[] {
  const notes: RagClinicalEvidenceExtractionNoteCode[] = [
    "metadata_only",
    "requires_source_review",
    "requires_veterinarian_validation",
    "no_clinical_claim_extracted",
  ];

  if (candidate.candidateUse === "discovery_only") {
    notes.push("discovery_only_source_skipped");
  }

  return notes;
}

function buildResult(input: {
  readonly status: RagClinicalEvidenceExtractionResult["status"];
  readonly blocks: readonly RagClinicalEvidenceExtractionBlock[];
  readonly evidenceItems: readonly RagClinicalEvidenceItem[];
  readonly traces: readonly RagClinicalEvidenceExtractionTrace[];
  readonly skippedDiscoveryOnlySourceIds?: readonly string[];
}): RagClinicalEvidenceExtractionResult {
  return {
    status: input.status,
    providerFree: true,
    extractionExecutedHere: true,
    llmCalled: false,
    rawContentUsed: false,
    finalClinicalAnswerGenerated: false,
    autonomousPrescriptionGenerated: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
    blocks: input.blocks,
    evidenceItems: input.evidenceItems,
    traces: input.traces,
    skippedDiscoveryOnlySourceIds: input.skippedDiscoveryOnlySourceIds ?? [],
    requiredActions: buildRequiredActions(input.blocks, input.status),
  };
}

function resolveBlockedStatus(
  request: RagClinicalEvidenceExtractionRequest,
  blocks: readonly RagClinicalEvidenceExtractionBlock[],
): RagClinicalEvidenceExtractionResult["status"] {
  if (
    request.rankingResult.status === "blocked_by_metadata_policy" ||
    request.rankingResult.status === "blocked_by_ranking_policy" ||
    blocks.some((candidate) => candidate.code.startsWith("ranking_"))
  ) {
    return "blocked_by_ranking_policy";
  }

  return "blocked_by_extraction_policy";
}

function resolveReadyStatus(input: {
  readonly rankingStatus: RagClinicalEvidenceExtractionRequest["rankingResult"]["status"];
  readonly evidenceItems: readonly RagClinicalEvidenceItem[];
}): RagClinicalEvidenceExtractionResult["status"] {
  if (input.rankingStatus === "discovery_only") {
    return "discovery_only";
  }

  return input.evidenceItems.length === 0 ? "empty" : "ready";
}

function collectDiscoveryOnlySourceIds(
  candidates: readonly RagClinicalRetrievalRankingCandidate[],
): readonly string[] {
  return candidates
    .filter((candidate) => candidate.candidateUse === "discovery_only")
    .map((candidate) => candidate.sourceId);
}

function buildRequiredActions(
  blocks: readonly RagClinicalEvidenceExtractionBlock[],
  status: RagClinicalEvidenceExtractionResult["status"],
): readonly string[] {
  if (blocks.length > 0) {
    return Array.from(new Set(blocks.map((candidate) => candidate.requiredAction)));
  }

  if (status === "ready") {
    return [
      "Pass evidence items plus retrieval results to the RAG clinical agent; Coordinator and Compliance must synthesize any final response.",
    ];
  }

  if (status === "discovery_only") {
    return ["Use discovery-only candidates only to refine source search, not as evidence or citation."];
  }

  return ["Declare that no extractable provider-free evidence item is available before clinical synthesis."];
}

function block(
  code: RagClinicalEvidenceExtractionBlockCode,
): RagClinicalEvidenceExtractionBlock {
  return {
    code,
    severity: code === "ranking_result_not_ready" ? "high" : "critical",
    message: evidenceExtractionBlockMessage(code),
    requiredAction: evidenceExtractionRequiredAction(code),
  };
}

function evidenceExtractionBlockMessage(code: RagClinicalEvidenceExtractionBlockCode): string {
  const messages: Record<RagClinicalEvidenceExtractionBlockCode, string> = {
    ranking_result_not_ready: "Ranking result is not ready for evidence extraction.",
    ranking_provider_not_free: "Ranking result is not marked provider-free.",
    ranking_embeddings_called: "Ranking result indicates embeddings were called.",
    ranking_vector_db_called: "Ranking result indicates vector DB was called.",
    ranking_database_called: "Ranking result indicates database was called.",
    ranking_network_called: "Ranking result indicates network was called.",
    ranking_raw_content_returned: "Ranking result indicates raw content was returned.",
    llm_not_allowed: "Provider-free evidence extraction cannot allow LLM calls.",
    raw_content_not_allowed: "Provider-free evidence extraction cannot use raw source content.",
    final_answer_not_allowed: "Evidence extraction cannot generate final clinical answer text.",
    autonomous_prescription_not_allowed: "Evidence extraction cannot generate autonomous prescriptions.",
  };

  return messages[code];
}

function evidenceExtractionRequiredAction(code: RagClinicalEvidenceExtractionBlockCode): string {
  const actions: Record<RagClinicalEvidenceExtractionBlockCode, string> = {
    ranking_result_not_ready: "Provide a ready, empty, or discovery-only ranking result before extraction.",
    ranking_provider_not_free: "Use only provider-free ranking results until provider handoff is approved.",
    ranking_embeddings_called: "Stop and rerun through provider-free ranking without embeddings.",
    ranking_vector_db_called: "Stop and rerun through provider-free ranking without vector DB access.",
    ranking_database_called: "Stop and rerun through provider-free ranking without database access.",
    ranking_network_called: "Stop and rerun through provider-free ranking without network access.",
    ranking_raw_content_returned: "Discard raw content and rerun metadata-only ranking.",
    llm_not_allowed: "Ask before enabling any LLM-powered evidence extraction.",
    raw_content_not_allowed: "Ask before using article bodies, guideline bodies, document text, images, audio, or exams.",
    final_answer_not_allowed: "Route final answer generation through Coordinator and Compliance only.",
    autonomous_prescription_not_allowed: "Keep medication and prescriptions behind professional validation and Compliance.",
  };

  return actions[code];
}

function uniqueBlocks(
  blocks: readonly RagClinicalEvidenceExtractionBlock[],
): readonly RagClinicalEvidenceExtractionBlock[] {
  const byCode = new Map<RagClinicalEvidenceExtractionBlockCode, RagClinicalEvidenceExtractionBlock>();

  for (const current of blocks) {
    byCode.set(current.code, current);
  }

  return Array.from(byCode.values());
}

function clampMaxEvidenceItems(maxEvidenceItems: number): number {
  if (!Number.isFinite(maxEvidenceItems) || maxEvidenceItems < 1) {
    return 1;
  }

  return Math.min(Math.trunc(maxEvidenceItems), 10);
}
