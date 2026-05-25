import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createProviderFreeRagClinicalPipeline,
  runProviderFreeRagClinicalPipeline,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalDocumentPermission,
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalPipelineBlock,
  RagClinicalPipelineRequest,
  RagClinicalPipelineResult,
  RagClinicalQuery,
  RagClinicalRequesterProfile,
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T04:00:00.000Z" as ISODateTimeString;
const FIXTURE_REQUESTED_AT = "2026-05-25T04:05:00.000Z" as ISODateTimeString;
const FIXTURE_ORGANIZATION_ID = "org_rag_pipeline_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_pipeline_fixture" as UserId;

describe("rag clinical provider-free pipeline", () => {
  test("composes metadata ranking extraction and RAG packaging without provider calls", () => {
    const pipeline = createProviderFreeRagClinicalPipeline();
    const result = pipeline.run(buildPipelineRequest());

    assert.equal(result.status, "ready_for_coordinator");
    assert.equal(result.providerFree, true);
    assert.equal(result.pipelineExecutedHere, true);
    assert.equal(result.finalClinicalAnswerGenerated, false);
    assert.deepEqual(result.externalProviderCalls, noProviderCalls());
    assert.equal(result.metadataResult.status, "ready");
    assert.equal(result.rankingResult.status, "ready");
    assert.equal(result.extractionResult.status, "ready");
    assert.equal(result.coordinatorPackage?.status, "ready_for_coordinator");
    assert.equal(result.coordinatorPackage?.generatedClinicalFinalText, false);
    assert.equal(result.coordinatorPackage?.guardrails.requiresCoordinatorSynthesis, true);
    assert.equal(result.coordinatorPackage?.guardrails.requiresComplianceReview, true);
    assert.equal(result.coordinatorPackage?.citations.length, 1);
    assert.equal(result.coordinatorPackage?.evidence.allItems.length, 1);
    assert.deepEqual(result.blocks, []);
    assert.ok(
      result.requiredActions.includes(
        "Pass evidence items plus retrieval results to the RAG clinical agent; Coordinator and Compliance must synthesize any final response.",
      ),
    );
  });

  test("keeps discovery-only metadata out of evidence while still producing a safe package", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      metadataProvider: "nlm_veterinary_discovery",
      metadataCandidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "nlm_veterinary_science_search",
            sourceId: "source_pipeline_nlm_discovery_fixture",
            registryUse: "source_discovery_only",
            responseSourceType: undefined,
            citation: {
              title: "Synthetic pipeline NLM query",
              organizationOrJournal: "NLM",
              yearOrVersion: "2026",
              url: "https://www.nlm.nih.gov/services/queries/veterinarymed.html",
              retrievedAt: FIXTURE_RETRIEVED_AT,
            },
            reviewStatus: "manual_review_required",
            licenseStatus: "metadata_only",
            tenantVisibility: "discovery_only",
          }),
          "nlm_veterinary_discovery",
          ["canine triage"],
        ),
      ],
      metadataRequest: {
        provider: "nlm_veterinary_discovery",
        lookupKind: "query",
        lookupValue: "canine triage",
        requestedSourceFamilyIds: ["nlm_veterinary_science_search"],
        maxResults: 5,
        allowNetwork: false,
        allowPaidApi: false,
        allowFullText: false,
        rawResultLoggingAllowed: false,
      },
    }));

    assert.equal(result.status, "discovery_only");
    assert.equal(result.rankingResult.status, "discovery_only");
    assert.equal(result.extractionResult.status, "discovery_only");
    assert.deepEqual(result.extractionResult.skippedDiscoveryOnlySourceIds, [
      "source_pipeline_nlm_discovery_fixture",
    ]);
    assert.deepEqual(result.extractionResult.evidenceItems, []);
    assert.equal(result.coordinatorPackage?.status, "no_sources_available");
    assert.deepEqual(result.coordinatorPackage?.citations, []);
  });

  test("returns no_sources_available when metadata lookup has no approved candidates", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      metadataCandidates: [],
    }));

    assert.equal(result.status, "no_sources_available");
    assert.equal(result.metadataResult.status, "empty");
    assert.equal(result.rankingResult.status, "empty");
    assert.equal(result.extractionResult.status, "empty");
    assert.equal(result.coordinatorPackage?.status, "no_sources_available");
    assert.deepEqual(result.blocks, []);
  });

  test("stops at metadata policy when the metadata request attempts network access", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      metadataRequest: {
        ...defaultMetadataRequest(),
        allowNetwork: true as false,
      },
    }));

    assert.equal(result.status, "blocked_by_metadata_policy");
    assert.equal(result.coordinatorPackage, undefined);
    assertPipelineBlock(result, "metadata", "network_not_allowed");
    assertPipelineBlock(result, "retrieval_ranking", "metadata_result_not_ready");
    assertPipelineBlock(result, "evidence_extraction", "ranking_result_not_ready");
  });

  test("stops at extraction policy when final answer or LLM attempts are requested", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      extractionRequest: {
        maxEvidenceItems: 5,
        allowLlm: true as false,
        allowRawContent: false,
        allowFinalClinicalAnswer: true as false,
        allowAutonomousPrescription: false,
      },
    }));

    assert.equal(result.status, "blocked_by_extraction_policy");
    assert.equal(result.coordinatorPackage, undefined);
    assertPipelineBlock(result, "evidence_extraction", "llm_not_allowed");
    assertPipelineBlock(result, "evidence_extraction", "final_answer_not_allowed");
    assert.equal(result.finalClinicalAnswerGenerated, false);
  });
});

function buildPipelineRequest(
  overrides: Partial<RagClinicalPipelineRequest> = {},
): RagClinicalPipelineRequest {
  return {
    query: overrides.query ?? buildQuery(),
    requester: overrides.requester ?? buildRequester(),
    documentPermissions: overrides.documentPermissions ?? buildDocumentPermissions(),
    metadataProvider: overrides.metadataProvider ?? "pubmed_metadata",
    metadataCandidates: overrides.metadataCandidates ?? [candidate(buildRegistryEntry())],
    metadataRequest: overrides.metadataRequest ?? defaultMetadataRequest(),
    rankingRequest: overrides.rankingRequest ?? {
      queryTerms: ["canine", "pipeline"],
      species: "canine",
      maxResults: 5,
      allowEmbeddings: false,
      allowVectorDb: false,
      allowDatabase: false,
      allowRawContent: false,
      allowNetwork: false,
    },
    extractionRequest: overrides.extractionRequest ?? {
      maxEvidenceItems: 5,
      allowLlm: false,
      allowRawContent: false,
      allowFinalClinicalAnswer: false,
      allowAutonomousPrescription: false,
    },
  };
}

function buildQuery(): RagClinicalQuery {
  return {
    requestId: "rag_pipeline_fixture",
    kind: "clinical_evidence_query",
    sanitizedQuestion: "synthetic pipeline question",
    queryTerms: ["canine", "pipeline"],
    species: "canine",
    language: "pt-BR",
    requestedAt: FIXTURE_REQUESTED_AT,
    textCharacterCount: 29,
    rawContentLoggingAllowed: false,
  };
}

function buildRequester(): RagClinicalRequesterProfile {
  return {
    userId: FIXTURE_USER_ID,
    kind: "veterinarian",
    verificationStatus: "verified",
    mode: "professional_support",
  };
}

function buildDocumentPermissions(): RagClinicalDocumentPermission {
  return {
    organizationId: FIXTURE_ORGANIZATION_ID,
    userDocumentsAllowed: true,
    allowedDocumentIds: [],
    deniedDocumentIds: [],
    allowCrossOrganizationDocuments: false,
    requireExplicitDocumentAllowList: true,
    permissionSource: "test_fixture",
  };
}

function defaultMetadataRequest(): RagClinicalPipelineRequest["metadataRequest"] {
  return {
    provider: "pubmed_metadata",
    lookupKind: "pmid",
    lookupValue: "PMID-PIPELINE",
    requestedSourceFamilyIds: ["pubmed_medline"],
    maxResults: 5,
    allowNetwork: false,
    allowPaidApi: false,
    allowFullText: false,
    rawResultLoggingAllowed: false,
  };
}

function candidate(
  registryEntry: RagClinicalSourceRegistryEntry,
  provider: RagClinicalMetadataAdapterCandidate["provider"] = "pubmed_metadata",
  lookupValues: readonly string[] = ["PMID-PIPELINE", "canine pipeline"],
): RagClinicalMetadataAdapterCandidate {
  return {
    provider,
    lookupValues,
    registryEntry,
  };
}

function buildRegistryEntry(
  overrides: Partial<RagClinicalSourceRegistryEntry> = {},
): RagClinicalSourceRegistryEntry {
  const hasResponseSourceType = Object.prototype.hasOwnProperty.call(
    overrides,
    "responseSourceType",
  );

  return {
    sourceFamilyId: overrides.sourceFamilyId ?? "pubmed_medline",
    sourceId: overrides.sourceId ?? "source_pubmed_pipeline_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic pipeline PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID-PIPELINE",
      retrievedAt: FIXTURE_RETRIEVED_AT,
    },
    evidenceStrength: overrides.evidenceStrength ?? "strong",
    reviewStatus: overrides.reviewStatus ?? "approved_for_metadata",
    licenseStatus: overrides.licenseStatus ?? "metadata_only",
    tenantVisibility: overrides.tenantVisibility ?? "global_scientific",
    approvedForMetadata: overrides.approvedForMetadata ?? true,
    approvedForFullText: overrides.approvedForFullText ?? false,
    approvedForEmbedding: overrides.approvedForEmbedding ?? false,
    rawFullTextIncluded: overrides.rawFullTextIncluded ?? false,
    externalProviderCalls: overrides.externalProviderCalls ?? noProviderCalls(),
  };
}

function noProviderCalls(): RagClinicalExternalProviderCalls {
  return {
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
}

function assertPipelineBlock(
  result: RagClinicalPipelineResult,
  stage: RagClinicalPipelineBlock["stage"],
  code: string,
): void {
  assert.ok(
    result.blocks.some((block) => block.stage === stage && block.code === code),
    `Expected block ${stage}:${code}; got ${result.blocks.map((block) => `${block.stage}:${block.code}`).join(", ")}`,
  );
}
