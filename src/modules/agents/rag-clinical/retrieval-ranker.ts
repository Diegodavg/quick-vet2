import {
  RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
} from "./source-registry.js";
import type {
  RagClinicalMetadataAdapterResult,
  RagClinicalRetrievalRanker,
  RagClinicalRetrievalRankingBlock,
  RagClinicalRetrievalRankingBlockCode,
  RagClinicalRetrievalRankingCandidate,
  RagClinicalRetrievalRankingReasonCode,
  RagClinicalRetrievalRankingRequest,
  RagClinicalRetrievalRankingResult,
  RagClinicalRetrievalResult,
  RagClinicalSourceFamilyId,
  RagClinicalSourceRegistryDecision,
  RagClinicalSourceRegistryEntry,
} from "./types.js";

const SOURCE_FAMILY_SCORE: Record<RagClinicalSourceFamilyId, number> = {
  wsava_guidelines: 100,
  aaha_guidelines: 98,
  veterinary_guidelines_consensus: 94,
  pubmed_medline: 88,
  pubmed_central: 86,
  peer_reviewed_veterinary_journals: 82,
  nlm_veterinary_science_search: 40,
};

export function createProviderFreeRagClinicalRetrievalRanker(): RagClinicalRetrievalRanker {
  return {
    rank: rankProviderFreeMetadata,
  };
}

export function rankProviderFreeRagClinicalMetadata(
  request: RagClinicalRetrievalRankingRequest,
): RagClinicalRetrievalRankingResult {
  return rankProviderFreeMetadata(request);
}

function rankProviderFreeMetadata(
  request: RagClinicalRetrievalRankingRequest,
): RagClinicalRetrievalRankingResult {
  const blocks = buildRequestBlocks(request);

  if (blocks.length > 0) {
    return buildResult({
      status: resolveBlockedStatus(request.metadataResult, blocks),
      blocks,
      candidates: [],
    });
  }

  const queryTerms = normalizeQueryTerms(request.queryTerms);
  const decisionsBySourceId = buildDecisionMap(request.metadataResult);
  const candidates = request.metadataResult.registryEntries
    .flatMap((entry) => buildCandidate({ entry, decision: decisionsBySourceId.get(entry.sourceId), queryTerms }))
    .sort(compareCandidates)
    .slice(0, clampMaxResults(request.maxResults))
    .map((candidate, index) => ({ ...candidate, rank: index + 1 }));

  return buildResult({
    status: resolveReadyStatus(candidates),
    blocks: [],
    candidates,
  });
}

function buildRequestBlocks(
  request: RagClinicalRetrievalRankingRequest,
): readonly RagClinicalRetrievalRankingBlock[] {
  const blocks: RagClinicalRetrievalRankingBlock[] = [];
  const metadata = request.metadataResult;

  if (metadata.status === "blocked_by_request_policy" || metadata.status === "blocked_by_registry_policy") {
    blocks.push(block("metadata_result_not_ready"));
  }

  if (metadata.registryDecisions.some((decision) => !decision.allowedForRetrieval)) {
    blocks.push(...metadata.registryDecisions
      .filter((decision) => !decision.allowedForRetrieval)
      .map((decision) => block("registry_decision_blocked", decision.sourceId)));
  }

  if (metadata.providerFree !== true) {
    blocks.push(block("metadata_provider_not_free"));
  }

  if (metadata.networkCalled !== false) {
    blocks.push(block("metadata_network_called"));
  }

  if (metadata.paidApiCalled !== false) {
    blocks.push(block("metadata_paid_api_called"));
  }

  if (metadata.fullTextReturned !== false) {
    blocks.push(block("metadata_full_text_returned"));
  }

  if (metadata.rawResultLogged !== false) {
    blocks.push(block("metadata_raw_result_logged"));
  }

  if (request.allowEmbeddings !== false) {
    blocks.push(block("embeddings_not_allowed"));
  }

  if (request.allowVectorDb !== false) {
    blocks.push(block("vector_db_not_allowed"));
  }

  if (request.allowDatabase !== false) {
    blocks.push(block("database_not_allowed"));
  }

  if (request.allowRawContent !== false) {
    blocks.push(block("raw_content_not_allowed"));
  }

  if (request.allowNetwork !== false) {
    blocks.push(block("network_not_allowed"));
  }

  return uniqueBlocks(blocks);
}

function buildDecisionMap(
  metadataResult: RagClinicalMetadataAdapterResult,
): ReadonlyMap<string, RagClinicalSourceRegistryDecision> {
  return new Map(
    metadataResult.registryDecisions
      .filter((decision) => typeof decision.sourceId === "string")
      .map((decision) => [decision.sourceId as string, decision]),
  );
}

function buildCandidate(input: {
  readonly entry: RagClinicalSourceRegistryEntry;
  readonly decision?: RagClinicalSourceRegistryDecision;
  readonly queryTerms: readonly string[];
}): readonly RagClinicalRetrievalRankingCandidate[] {
  if (!input.decision?.allowedForRetrieval) {
    return [];
  }

  const matchedQueryTerms = collectMatchedQueryTerms(input.entry, input.queryTerms);
  const citable = input.decision.allowedForCitation && Boolean(input.decision.normalizedReference);
  const reasonCodes = buildReasonCodes({
    entry: input.entry,
    citable,
    matchedQueryTerms,
  });

  return [
    {
      rank: 0,
      score: scoreCandidate({
        entry: input.entry,
        citable,
        matchedQueryTerms,
      }),
      sourceId: input.entry.sourceId,
      sourceFamilyId: input.entry.sourceFamilyId,
      candidateUse: citable ? "retrieval_result" : "discovery_only",
      evidenceStrength: input.entry.evidenceStrength,
      citable,
      reference: input.decision.normalizedReference,
      matchedQueryTerms,
      reasonCodes,
      registryDecision: input.decision,
    },
  ];
}

function scoreCandidate(input: {
  readonly entry: RagClinicalSourceRegistryEntry;
  readonly citable: boolean;
  readonly matchedQueryTerms: readonly string[];
}): number {
  const sourceScore = SOURCE_FAMILY_SCORE[input.entry.sourceFamilyId];
  const evidenceScore = evidenceStrengthScore(input.entry.evidenceStrength);
  const queryScore = Math.min(input.matchedQueryTerms.length * 6, 18);
  const recencyScoreValue = recencyScore(input.entry.citation.yearOrVersion);
  const citableScore = input.citable ? 10 : -15;

  return sourceScore + evidenceScore + queryScore + recencyScoreValue + citableScore;
}

function evidenceStrengthScore(
  evidenceStrength: RagClinicalSourceRegistryEntry["evidenceStrength"],
): number {
  if (evidenceStrength === "strong") {
    return 35;
  }

  if (evidenceStrength === "moderate") {
    return 24;
  }

  if (evidenceStrength === "weak") {
    return 8;
  }

  return 0;
}

function recencyScore(yearOrVersion: string | undefined): number {
  const year = extractYear(yearOrVersion);

  if (!year) {
    return 0;
  }

  if (year >= 2022) {
    return 12;
  }

  if (year >= 2018) {
    return 8;
  }

  return 3;
}

function buildReasonCodes(input: {
  readonly entry: RagClinicalSourceRegistryEntry;
  readonly citable: boolean;
  readonly matchedQueryTerms: readonly string[];
}): readonly RagClinicalRetrievalRankingReasonCode[] {
  const codes: RagClinicalRetrievalRankingReasonCode[] = ["source_family_priority"];

  if (input.entry.evidenceStrength === "strong") {
    codes.push("strong_evidence");
  } else if (input.entry.evidenceStrength === "moderate") {
    codes.push("moderate_evidence");
  } else {
    codes.push("weak_or_unknown_evidence");
  }

  if (input.matchedQueryTerms.length > 0) {
    codes.push("query_term_match");
  }

  codes.push(recencyScore(input.entry.citation.yearOrVersion) >= 8 ? "recent_source" : "older_source");
  codes.push(input.citable ? "citable_source" : "discovery_only_source");

  return codes;
}

function collectMatchedQueryTerms(
  entry: RagClinicalSourceRegistryEntry,
  queryTerms: readonly string[],
): readonly string[] {
  const surface = [
    entry.sourceId,
    entry.sourceFamilyId,
    entry.citation.title,
    entry.citation.organizationOrJournal,
    entry.citation.yearOrVersion,
    entry.citation.pmid,
    entry.citation.pmcid,
    entry.citation.doi,
  ]
    .filter((value): value is string => typeof value === "string")
    .join(" ")
    .toLowerCase();

  return queryTerms.filter((term) => surface.includes(term));
}

function normalizeQueryTerms(queryTerms: readonly string[]): readonly string[] {
  return Array.from(
    new Set(
      queryTerms
        .map((term) => term.trim().toLowerCase())
        .filter((term) => term.length >= 2)
        .slice(0, 12),
    ),
  );
}

function toRetrievalResults(
  candidates: readonly RagClinicalRetrievalRankingCandidate[],
): readonly RagClinicalRetrievalResult[] {
  return candidates.flatMap((candidate) => {
    if (!candidate.reference || candidate.candidateUse !== "retrieval_result") {
      return [];
    }

    return [
      {
        sourceId: candidate.sourceId,
        reference: candidate.reference,
        relevanceScore: Math.min(candidate.score / 170, 1),
        matchedQueryTerms: candidate.matchedQueryTerms,
        access: {
          rawContentIncluded: false,
        },
      },
    ];
  });
}

function buildResult(input: {
  readonly status: RagClinicalRetrievalRankingResult["status"];
  readonly blocks: readonly RagClinicalRetrievalRankingBlock[];
  readonly candidates: readonly RagClinicalRetrievalRankingCandidate[];
}): RagClinicalRetrievalRankingResult {
  return {
    status: input.status,
    providerFree: true,
    rankingExecutedHere: true,
    retrievalExecutedHere: false,
    embeddingsCalled: false,
    vectorDbCalled: false,
    databaseCalled: false,
    networkCalled: false,
    rawContentReturned: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
    blocks: input.blocks,
    candidates: input.candidates,
    retrievalResults: toRetrievalResults(input.candidates),
    requiredActions: buildRequiredActions(input.blocks),
  };
}

function resolveBlockedStatus(
  metadataResult: RagClinicalMetadataAdapterResult,
  blocks: readonly RagClinicalRetrievalRankingBlock[],
): RagClinicalRetrievalRankingResult["status"] {
  if (
    metadataResult.status === "blocked_by_request_policy" ||
    metadataResult.status === "blocked_by_registry_policy" ||
    blocks.some((candidate) => candidate.code.startsWith("metadata_") || candidate.code === "registry_decision_blocked")
  ) {
    return "blocked_by_metadata_policy";
  }

  return "blocked_by_ranking_policy";
}

function resolveReadyStatus(
  candidates: readonly RagClinicalRetrievalRankingCandidate[],
): RagClinicalRetrievalRankingResult["status"] {
  if (candidates.length === 0) {
    return "empty";
  }

  if (candidates.every((candidate) => candidate.candidateUse === "discovery_only")) {
    return "discovery_only";
  }

  return "ready";
}

function compareCandidates(
  left: RagClinicalRetrievalRankingCandidate,
  right: RagClinicalRetrievalRankingCandidate,
): number {
  if (right.score !== left.score) {
    return right.score - left.score;
  }

  return left.sourceId.localeCompare(right.sourceId);
}

function buildRequiredActions(
  blocks: readonly RagClinicalRetrievalRankingBlock[],
): readonly string[] {
  if (blocks.length === 0) {
    return [
      "Pass ranked retrieval results to the RAG clinical package without raw source text or provider payloads.",
    ];
  }

  return Array.from(new Set(blocks.map((candidate) => candidate.requiredAction)));
}

function block(
  code: RagClinicalRetrievalRankingBlockCode,
  sourceId?: string,
): RagClinicalRetrievalRankingBlock {
  return {
    code,
    severity: code === "registry_decision_blocked" ? "high" : "critical",
    sourceId,
    message: rankingBlockMessage(code),
    requiredAction: rankingRequiredAction(code),
  };
}

function rankingBlockMessage(code: RagClinicalRetrievalRankingBlockCode): string {
  const messages: Record<RagClinicalRetrievalRankingBlockCode, string> = {
    metadata_result_not_ready: "Metadata result is not ready for retrieval ranking.",
    metadata_provider_not_free: "Metadata result is not marked provider-free.",
    metadata_network_called: "Metadata result indicates that network was called.",
    metadata_paid_api_called: "Metadata result indicates that a paid API was called.",
    metadata_full_text_returned: "Metadata result includes or permits full text.",
    metadata_raw_result_logged: "Metadata result indicates raw provider payload logging.",
    registry_decision_blocked: "At least one metadata candidate is blocked by source registry policy.",
    embeddings_not_allowed: "Provider-free retrieval ranking cannot allow embeddings.",
    vector_db_not_allowed: "Provider-free retrieval ranking cannot allow vector database access.",
    database_not_allowed: "Provider-free retrieval ranking cannot allow database access.",
    raw_content_not_allowed: "Provider-free retrieval ranking cannot allow raw source content.",
    network_not_allowed: "Provider-free retrieval ranking cannot allow network calls.",
  };

  return messages[code];
}

function rankingRequiredAction(code: RagClinicalRetrievalRankingBlockCode): string {
  const actions: Record<RagClinicalRetrievalRankingBlockCode, string> = {
    metadata_result_not_ready: "Provide a ready or empty metadata adapter result before ranking.",
    metadata_provider_not_free: "Use only provider-free metadata results until provider handoff is approved.",
    metadata_network_called: "Stop and rerun through the provider-free metadata adapter.",
    metadata_paid_api_called: "Ask before any paid metadata provider usage.",
    metadata_full_text_returned: "Use metadata-only candidates until license and clinical review are approved.",
    metadata_raw_result_logged: "Discard raw provider payloads and log only safe reason codes.",
    registry_decision_blocked: "Fix or reject blocked registry candidates before ranking.",
    embeddings_not_allowed: "Ask before enabling embeddings, vector storage, or model-provider costs.",
    vector_db_not_allowed: "Ask before enabling vector database access.",
    database_not_allowed: "Ask before enabling database-backed retrieval.",
    raw_content_not_allowed: "Use metadata and sanitized snippets only after explicit content policy approval.",
    network_not_allowed: "Keep ranking local and provider-free until integration handoff is approved.",
  };

  return actions[code];
}

function uniqueBlocks(
  blocks: readonly RagClinicalRetrievalRankingBlock[],
): readonly RagClinicalRetrievalRankingBlock[] {
  const byKey = new Map<string, RagClinicalRetrievalRankingBlock>();

  for (const current of blocks) {
    byKey.set(`${current.code}:${current.sourceId ?? ""}`, current);
  }

  return Array.from(byKey.values());
}

function extractYear(yearOrVersion: string | undefined): number | undefined {
  const match = yearOrVersion?.match(/\b(19|20)\d{2}\b/);

  if (!match) {
    return undefined;
  }

  return Number.parseInt(match[0], 10);
}

function clampMaxResults(maxResults: number): number {
  if (!Number.isFinite(maxResults) || maxResults < 1) {
    return 1;
  }

  return Math.min(Math.trunc(maxResults), 10);
}
