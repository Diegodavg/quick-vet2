import { createTenantScopedFingerprint } from "../../core/tenant-scoped-hash.js";
import {
  RAG_CLINICAL_AGENT_VERSION,
  RAG_CLINICAL_REFERENCE_PROVIDER_FREE_SALT,
  RAG_CLINICAL_REFERENCE_SALT_VERSION,
  projectRagClinicalCoordinatorPackageForSafeSurface,
} from "./rag-clinical-agent.js";
import type {
  RagClinicalExternalProviderCalls,
  RagClinicalPipelineResult,
  RagClinicalPipelineSafeHandoffBlockCode,
  RagClinicalPipelineSafeHandoffInput,
  RagClinicalPipelineSafeHandoffProjection,
  RagClinicalPipelineSafeSignalProjection,
  RagClinicalPipelineSafeSourceFamilyCount,
  RagClinicalPipelineSafeStageProjection,
  RagClinicalSourceFamilyId,
} from "./types.js";

export function projectRagClinicalPipelineForSafeHandoff(
  input: RagClinicalPipelineSafeHandoffInput,
): RagClinicalPipelineSafeHandoffProjection {
  const pipelineResult = input.pipelineResult;
  const surface = input.surface ?? "coordinator_boundary";
  const coordinatorPackageProjection = pipelineResult.coordinatorPackage
    ? projectRagClinicalCoordinatorPackageForSafeSurface({
      coordinatorPackage: pipelineResult.coordinatorPackage,
      organizationId: input.organizationId,
      surface,
    })
    : undefined;
  const handoffBlockCodes = buildHandoffBlockCodes(pipelineResult);
  const externalProviderCallDetected = hasExternalProviderCall(
    pipelineResult.externalProviderCalls,
  );
  const finalClinicalAnswerGeneratedDetected =
    pipelineResult.finalClinicalAnswerGenerated !== false;
  const pipelineProviderFree = pipelineResult.providerFree === true;
  const pipelineExecutedHere = pipelineResult.pipelineExecutedHere === true;
  const unsafeRuntimeDetected =
    handoffBlockCodes.length > 0 || !pipelineExecutedHere;

  return {
    agent: "rag_clinical_pipeline",
    version: RAG_CLINICAL_AGENT_VERSION,
    surface,
    handoffStatus: handoffBlockCodes.length === 0
      ? "safe_to_handoff"
      : "blocked_unsafe_pipeline_result",
    handoffAllowed: handoffBlockCodes.length === 0,
    handoffBlockCodes,
    pipelineStatus: pipelineResult.status,
    organizationScoped: Boolean(input.organizationId),
    safeForDurableSurface: true,
    pipelineProviderFree,
    pipelineExecutedHere,
    unsafeRuntimeDetected,
    externalProviderCallDetected,
    finalClinicalAnswerGeneratedDetected,
    metadataStatus: pipelineResult.metadataResult.status,
    rankingStatus: pipelineResult.rankingResult.status,
    extractionStatus: pipelineResult.extractionResult.status,
    coordinatorPackageStatus: pipelineResult.coordinatorPackage?.status,
    stageProjections: buildStageProjections(pipelineResult),
    blockSignals: buildBlockSignals(pipelineResult),
    requiredActionCount: pipelineResult.requiredActions.length,
    metadataRegistryEntryCount: pipelineResult.metadataResult.registryEntries.length,
    metadataRegistryDecisionCount:
      pipelineResult.metadataResult.registryDecisions.length,
    retrievalCandidateCount: pipelineResult.rankingResult.candidates.length,
    retrievalResultCount: pipelineResult.rankingResult.retrievalResults.length,
    discoveryOnlyCandidateCount:
      pipelineResult.rankingResult.candidates.filter(
        (candidate) => candidate.candidateUse === "discovery_only",
      ).length,
    skippedDiscoveryOnlySourceCount:
      pipelineResult.extractionResult.skippedDiscoveryOnlySourceIds.length,
    evidenceItemCount: pipelineResult.extractionResult.evidenceItems.length,
    citationCount: pipelineResult.coordinatorPackage?.citations.length ?? 0,
    sourceFamilyCounts: buildSourceFamilyCounts(pipelineResult),
    requestIdHash: coordinatorPackageProjection?.requestIdHash ??
      buildRequestIdHash(input),
    coordinatorPackageProjection,
    queryTextIncluded: false,
    metadataLookupValueIncluded: false,
    matchedQueryTermsIncluded: false,
    sanitizedExcerptIncluded: false,
    sanitizedFindingIncluded: false,
    citationLabelIncluded: false,
    sourceReferenceIncluded: false,
    blockMessageIncluded: false,
    requiredActionTextIncluded: false,
    rawContentIncluded: false,
    providerPayloadIncluded: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  };
}

function buildHandoffBlockCodes(
  pipelineResult: RagClinicalPipelineResult,
): readonly RagClinicalPipelineSafeHandoffBlockCode[] {
  const blockCodes: RagClinicalPipelineSafeHandoffBlockCode[] = [];

  if (pipelineResult.providerFree !== true) {
    blockCodes.push("pipeline_not_provider_free");
  }

  if (hasExternalProviderCall(pipelineResult.externalProviderCalls)) {
    blockCodes.push("external_provider_call_present");
  }

  if (pipelineResult.finalClinicalAnswerGenerated !== false) {
    blockCodes.push("final_clinical_answer_generated");
  }

  return blockCodes;
}

function hasExternalProviderCall(
  calls: RagClinicalExternalProviderCalls,
): boolean {
  return Object.values(calls).some((value) => value !== false);
}

function buildStageProjections(
  pipelineResult: RagClinicalPipelineResult,
): readonly RagClinicalPipelineSafeStageProjection[] {
  return [
    {
      stage: "metadata",
      status: pipelineResult.metadataResult.status,
      outputCount: pipelineResult.metadataResult.registryEntries.length,
      blockCount: pipelineResult.metadataResult.blocks.length,
      providerRuntimeCalled:
        pipelineResult.metadataResult.networkCalled ||
        pipelineResult.metadataResult.paidApiCalled,
      rawContentIncluded:
        pipelineResult.metadataResult.fullTextReturned ||
        pipelineResult.metadataResult.rawResultLogged,
    },
    {
      stage: "retrieval_ranking",
      status: pipelineResult.rankingResult.status,
      outputCount: pipelineResult.rankingResult.retrievalResults.length,
      blockCount: pipelineResult.rankingResult.blocks.length,
      providerRuntimeCalled:
        pipelineResult.rankingResult.embeddingsCalled ||
        pipelineResult.rankingResult.vectorDbCalled ||
        pipelineResult.rankingResult.databaseCalled ||
        pipelineResult.rankingResult.networkCalled,
      rawContentIncluded: pipelineResult.rankingResult.rawContentReturned,
    },
    {
      stage: "evidence_extraction",
      status: pipelineResult.extractionResult.status,
      outputCount: pipelineResult.extractionResult.evidenceItems.length,
      blockCount: pipelineResult.extractionResult.blocks.length,
      providerRuntimeCalled: pipelineResult.extractionResult.llmCalled,
      rawContentIncluded: pipelineResult.extractionResult.rawContentUsed,
    },
    {
      stage: "rag_clinical_package",
      status: pipelineResult.coordinatorPackage?.status ?? "not_built",
      outputCount: pipelineResult.coordinatorPackage?.citations.length ?? 0,
      blockCount: pipelineResult.coordinatorPackage?.sourcePolicy.blocks.length ?? 0,
      providerRuntimeCalled: false,
      rawContentIncluded: false,
    },
  ];
}

function buildBlockSignals(
  pipelineResult: RagClinicalPipelineResult,
): readonly RagClinicalPipelineSafeSignalProjection[] {
  return pipelineResult.blocks.map((block) => ({
    stage: block.stage,
    code: block.code,
    severity: block.severity,
  }));
}

function buildSourceFamilyCounts(
  pipelineResult: RagClinicalPipelineResult,
): readonly RagClinicalPipelineSafeSourceFamilyCount[] {
  const counts = new Map<RagClinicalSourceFamilyId, number>();

  for (const entry of pipelineResult.metadataResult.registryEntries) {
    counts.set(entry.sourceFamilyId, (counts.get(entry.sourceFamilyId) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([sourceFamilyId, count]) => ({ sourceFamilyId, count }));
}

function buildRequestIdHash(
  input: RagClinicalPipelineSafeHandoffInput,
): string | undefined {
  if (!input.organizationId || !input.requestId) {
    return undefined;
  }

  return createTenantScopedFingerprint({
    organizationId: input.organizationId,
    referenceKind: "request",
    value: input.requestId,
    saltVersion: RAG_CLINICAL_REFERENCE_SALT_VERSION,
    saltMaterial: RAG_CLINICAL_REFERENCE_PROVIDER_FREE_SALT,
  }).value;
}
