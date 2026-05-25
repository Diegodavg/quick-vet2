import type {
  RagClinicalPipelineAdminReadinessBlockCode,
  RagClinicalPipelineAdminReadinessCard,
  RagClinicalPipelineAdminReadinessInput,
  RagClinicalPipelineAdminReadinessLevel,
  RagClinicalPipelineAdminReadinessProjection,
  RagClinicalPipelineAdminReadinessSeverity,
  RagClinicalPipelineAdminReadinessStageRow,
  RagClinicalPipelineSafeHandoffProjection,
  RagClinicalPipelineSafeStageProjection,
} from "./types.js";

export function projectRagClinicalPipelineForAdminReadiness(
  input: RagClinicalPipelineAdminReadinessInput,
): RagClinicalPipelineAdminReadinessProjection {
  const handoff = input.handoffProjection;
  const blockCodes = buildReadinessBlockCodes(handoff);
  const readinessLevel = resolveReadinessLevel(handoff, blockCodes);

  return {
    agent: "rag_clinical_pipeline_admin_readiness",
    version: handoff.version,
    surface: "admin",
    displayStatus: blockCodes.length === 0 ? "display_ready" : "display_blocked",
    displayAllowed: blockCodes.length === 0,
    readinessLevel,
    blockCodes,
    pipelineStatus: handoff.pipelineStatus,
    handoffStatus: handoff.handoffStatus,
    safeForDurableSurface: true,
    organizationScoped: handoff.organizationScoped,
    stageRows: handoff.stageProjections.map(projectStageRow),
    cards: buildCards(handoff, readinessLevel, blockCodes),
    sourceFamilyCounts: handoff.sourceFamilyCounts,
    citationCount: handoff.citationCount,
    evidenceItemCount: handoff.evidenceItemCount,
    retrievalResultCount: handoff.retrievalResultCount,
    discoveryOnlyCandidateCount: handoff.discoveryOnlyCandidateCount,
    skippedDiscoveryOnlySourceCount: handoff.skippedDiscoveryOnlySourceCount,
    requiredActionCount: handoff.requiredActionCount,
    requestIdHash: handoff.requestIdHash,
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

function buildReadinessBlockCodes(
  handoff: RagClinicalPipelineSafeHandoffProjection,
): readonly RagClinicalPipelineAdminReadinessBlockCode[] {
  const blockCodes: RagClinicalPipelineAdminReadinessBlockCode[] = [];

  if (handoff.surface !== "admin") {
    blockCodes.push("unsafe_surface");
  }

  if (!handoff.handoffAllowed) {
    blockCodes.push("handoff_not_allowed");
  }

  if (handoff.unsafeRuntimeDetected) {
    blockCodes.push("unsafe_runtime_detected");
  }

  if (handoff.externalProviderCallDetected || handoff.externalApiCalled) {
    blockCodes.push("external_provider_call_detected");
  }

  if (handoff.finalClinicalAnswerGeneratedDetected) {
    blockCodes.push("final_clinical_answer_detected");
  }

  if (
    handoff.rawContentIncluded ||
    handoff.queryTextIncluded ||
    handoff.metadataLookupValueIncluded ||
    handoff.matchedQueryTermsIncluded ||
    handoff.sanitizedExcerptIncluded ||
    handoff.sanitizedFindingIncluded ||
    handoff.citationLabelIncluded ||
    handoff.sourceReferenceIncluded ||
    handoff.blockMessageIncluded ||
    handoff.requiredActionTextIncluded
  ) {
    blockCodes.push("raw_content_flag_present");
  }

  if (handoff.providerPayloadIncluded) {
    blockCodes.push("provider_payload_flag_present");
  }

  return Array.from(new Set(blockCodes));
}

function resolveReadinessLevel(
  handoff: RagClinicalPipelineSafeHandoffProjection,
  blockCodes: readonly RagClinicalPipelineAdminReadinessBlockCode[],
): RagClinicalPipelineAdminReadinessLevel {
  if (blockCodes.length > 0) {
    return "blocked";
  }

  if (handoff.pipelineStatus === "ready_for_coordinator") {
    return "ready";
  }

  if (handoff.pipelineStatus === "discovery_only") {
    return "discovery_only";
  }

  if (handoff.pipelineStatus === "no_sources_available") {
    return "no_sources";
  }

  return "degraded";
}

function projectStageRow(
  stage: RagClinicalPipelineSafeStageProjection,
): RagClinicalPipelineAdminReadinessStageRow {
  return {
    stage: stage.stage,
    status: stage.status,
    outputCount: stage.outputCount,
    blockCount: stage.blockCount,
    severity: resolveStageSeverity(stage),
  };
}

function resolveStageSeverity(
  stage: RagClinicalPipelineSafeStageProjection,
): RagClinicalPipelineAdminReadinessSeverity {
  if (stage.providerRuntimeCalled || stage.rawContentIncluded) {
    return "blocked";
  }

  if (stage.blockCount > 0 || String(stage.status).startsWith("blocked_by_")) {
    return "warning";
  }

  if (stage.status === "discovery_only" || stage.status === "empty" || stage.status === "not_built") {
    return "info";
  }

  return "ok";
}

function buildCards(
  handoff: RagClinicalPipelineSafeHandoffProjection,
  readinessLevel: RagClinicalPipelineAdminReadinessLevel,
  blockCodes: readonly RagClinicalPipelineAdminReadinessBlockCode[],
): readonly RagClinicalPipelineAdminReadinessCard[] {
  return [
    {
      cardId: "pipeline_status",
      severity: readinessLevel === "blocked" ? "blocked" : cardSeverityForReadiness(readinessLevel),
      statusCode: `pipeline_${handoff.pipelineStatus}`,
      primaryCount: handoff.blockSignals.length,
      secondaryCount: handoff.requiredActionCount,
    },
    {
      cardId: "evidence_readiness",
      severity: handoff.evidenceItemCount > 0 ? "ok" : "info",
      statusCode: handoff.evidenceItemCount > 0
        ? "evidence_metadata_ready"
        : "evidence_not_available",
      primaryCount: handoff.evidenceItemCount,
      secondaryCount: handoff.citationCount,
    },
    {
      cardId: "source_coverage",
      severity: handoff.sourceFamilyCounts.length > 0 ? "ok" : "info",
      statusCode: handoff.sourceFamilyCounts.length > 0
        ? "source_families_present"
        : "source_families_absent",
      primaryCount: handoff.sourceFamilyCounts.length,
      secondaryCount: handoff.retrievalResultCount,
    },
    {
      cardId: "safety_gates",
      severity: blockCodes.length > 0 ? "blocked" : "ok",
      statusCode: blockCodes.length > 0
        ? "safety_gate_blocked"
        : "safety_gate_provider_free",
      primaryCount: blockCodes.length,
      secondaryCount: handoff.handoffBlockCodes.length,
    },
  ];
}

function cardSeverityForReadiness(
  readinessLevel: RagClinicalPipelineAdminReadinessLevel,
): RagClinicalPipelineAdminReadinessSeverity {
  if (readinessLevel === "ready") {
    return "ok";
  }

  if (readinessLevel === "blocked") {
    return "blocked";
  }

  return readinessLevel === "degraded" ? "warning" : "info";
}
