import {
  createProviderFreeRagClinicalMetadataAdapter,
} from "./metadata-adapter.js";
import { extractProviderFreeRagClinicalEvidence } from "./evidence-extractor.js";
import { rankProviderFreeRagClinicalMetadata } from "./retrieval-ranker.js";
import { runRagClinicalAgent } from "./rag-clinical-agent.js";
import { RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS } from "./source-registry.js";
import type {
  RagClinicalCoordinatorPackage,
  RagClinicalEvidenceExtractionResult,
  RagClinicalMetadataAdapterResult,
  RagClinicalPipeline,
  RagClinicalPipelineBlock,
  RagClinicalPipelineRequest,
  RagClinicalPipelineResult,
  RagClinicalPipelineStage,
  RagClinicalPipelineStatus,
  RagClinicalRetrievalRankingResult,
  RagClinicalSourcePolicyBlock,
} from "./types.js";

export function createProviderFreeRagClinicalPipeline(): RagClinicalPipeline {
  return {
    run: runProviderFreeRagClinicalPipeline,
  };
}

export function runProviderFreeRagClinicalPipeline(
  request: RagClinicalPipelineRequest,
): RagClinicalPipelineResult {
  const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
    provider: request.metadataProvider,
    candidates: request.metadataCandidates,
  }).lookup(request.metadataRequest);
  const rankingResult = rankProviderFreeRagClinicalMetadata({
    metadataResult,
    queryTerms: request.rankingRequest.queryTerms ?? request.query.queryTerms ?? [],
    species: request.rankingRequest.species ?? request.query.species,
    maxResults: request.rankingRequest.maxResults,
    allowEmbeddings: request.rankingRequest.allowEmbeddings,
    allowVectorDb: request.rankingRequest.allowVectorDb,
    allowDatabase: request.rankingRequest.allowDatabase,
    allowRawContent: request.rankingRequest.allowRawContent,
    allowNetwork: request.rankingRequest.allowNetwork,
  });
  const extractionResult = extractProviderFreeRagClinicalEvidence({
    rankingResult,
    maxEvidenceItems: request.extractionRequest.maxEvidenceItems,
    allowLlm: request.extractionRequest.allowLlm,
    allowRawContent: request.extractionRequest.allowRawContent,
    allowFinalClinicalAnswer: request.extractionRequest.allowFinalClinicalAnswer,
    allowAutonomousPrescription: request.extractionRequest.allowAutonomousPrescription,
  });
  const coordinatorPackage = shouldBuildCoordinatorPackage(extractionResult)
    ? runRagClinicalAgent({
      query: request.query,
      requester: request.requester,
      documentPermissions: request.documentPermissions,
      retrievalResults: rankingResult.retrievalResults,
      evidenceCandidates: extractionResult.evidenceItems,
    })
    : undefined;
  const blocks = collectPipelineBlocks({
    metadataResult,
    rankingResult,
    extractionResult,
    coordinatorPackage,
  });

  return {
    status: resolvePipelineStatus({
      metadataResult,
      rankingResult,
      extractionResult,
      coordinatorPackage,
    }),
    providerFree: true,
    pipelineExecutedHere: true,
    metadataResult,
    rankingResult,
    extractionResult,
    coordinatorPackage,
    blocks,
    requiredActions: buildRequiredActions({
      metadataResult,
      rankingResult,
      extractionResult,
      coordinatorPackage,
      blocks,
    }),
    finalClinicalAnswerGenerated: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  };
}

function shouldBuildCoordinatorPackage(
  extractionResult: RagClinicalEvidenceExtractionResult,
): boolean {
  return (
    extractionResult.status === "ready" ||
    extractionResult.status === "empty" ||
    extractionResult.status === "discovery_only"
  );
}

function resolvePipelineStatus(input: {
  readonly metadataResult: RagClinicalMetadataAdapterResult;
  readonly rankingResult: RagClinicalRetrievalRankingResult;
  readonly extractionResult: RagClinicalEvidenceExtractionResult;
  readonly coordinatorPackage?: RagClinicalCoordinatorPackage;
}): RagClinicalPipelineStatus {
  if (input.metadataResult.status === "blocked_by_request_policy" || input.metadataResult.status === "blocked_by_registry_policy") {
    return "blocked_by_metadata_policy";
  }

  if (input.rankingResult.status === "blocked_by_metadata_policy" || input.rankingResult.status === "blocked_by_ranking_policy") {
    return "blocked_by_ranking_policy";
  }

  if (input.extractionResult.status === "blocked_by_ranking_policy") {
    return "blocked_by_ranking_policy";
  }

  if (input.extractionResult.status === "blocked_by_extraction_policy") {
    return "blocked_by_extraction_policy";
  }

  if (input.extractionResult.status === "discovery_only") {
    return "discovery_only";
  }

  if (input.coordinatorPackage?.status === "blocked_by_source_policy") {
    return "blocked_by_source_policy";
  }

  if (input.coordinatorPackage?.status === "ready_for_coordinator") {
    return "ready_for_coordinator";
  }

  if (input.coordinatorPackage?.status === "needs_evidence_extraction") {
    return "needs_evidence_extraction";
  }

  return "no_sources_available";
}

function collectPipelineBlocks(input: {
  readonly metadataResult: RagClinicalMetadataAdapterResult;
  readonly rankingResult: RagClinicalRetrievalRankingResult;
  readonly extractionResult: RagClinicalEvidenceExtractionResult;
  readonly coordinatorPackage?: RagClinicalCoordinatorPackage;
}): readonly RagClinicalPipelineBlock[] {
  return [
    ...input.metadataResult.blocks.map((block) => ({
      stage: "metadata" as const,
      code: block.code,
      severity: block.severity,
      message: block.message,
      requiredAction: block.requiredAction,
    })),
    ...input.rankingResult.blocks.map((block) => ({
      stage: "retrieval_ranking" as const,
      code: block.code,
      severity: block.severity,
      message: block.message,
      requiredAction: block.requiredAction,
    })),
    ...input.extractionResult.blocks.map((block) => ({
      stage: "evidence_extraction" as const,
      code: block.code,
      severity: block.severity,
      message: block.message,
      requiredAction: block.requiredAction,
    })),
    ...sourcePolicyBlocks(input.coordinatorPackage?.sourcePolicy.blocks ?? []),
  ];
}

function sourcePolicyBlocks(
  blocks: readonly RagClinicalSourcePolicyBlock[],
): readonly RagClinicalPipelineBlock[] {
  return blocks.map((block) => ({
    stage: "rag_clinical_package" as RagClinicalPipelineStage,
    code: block.code,
    severity: block.severity,
    message: block.message,
    requiredAction: block.requiredAction,
  }));
}

function buildRequiredActions(input: {
  readonly metadataResult: RagClinicalMetadataAdapterResult;
  readonly rankingResult: RagClinicalRetrievalRankingResult;
  readonly extractionResult: RagClinicalEvidenceExtractionResult;
  readonly coordinatorPackage?: RagClinicalCoordinatorPackage;
  readonly blocks: readonly RagClinicalPipelineBlock[];
}): readonly string[] {
  if (input.blocks.length > 0) {
    return uniqueStrings(input.blocks.map((block) => block.requiredAction));
  }

  return uniqueStrings([
    ...input.metadataResult.requiredActions,
    ...input.rankingResult.requiredActions,
    ...input.extractionResult.requiredActions,
    ...(input.coordinatorPackage?.sourcePolicy.requiredActions ?? []),
  ]);
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
