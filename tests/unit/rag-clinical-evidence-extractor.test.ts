import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createProviderFreeRagClinicalEvidenceExtractor,
  createProviderFreeRagClinicalMetadataAdapter,
  extractProviderFreeRagClinicalEvidence,
  rankProviderFreeRagClinicalMetadata,
  runRagClinicalAgent,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalAgentInput,
  RagClinicalDocumentPermission,
  RagClinicalEvidenceExtractionBlockCode,
  RagClinicalEvidenceExtractionRequest,
  RagClinicalEvidenceExtractionResult,
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalRetrievalRankingResult,
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T03:00:00.000Z" as ISODateTimeString;
const FIXTURE_ORGANIZATION_ID = "org_rag_evidence_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_evidence_fixture" as UserId;
const FIXTURE_REQUESTED_AT = "2026-05-25T03:10:00.000Z" as ISODateTimeString;

describe("rag clinical provider-free evidence extractor", () => {
  test("extracts metadata-only evidence items and feeds the RAG clinical package", () => {
    const rankingResult = readyRankingResult();
    const result = extractProviderFreeRagClinicalEvidence(buildRequest({ rankingResult }));

    assert.equal(result.status, "ready");
    assert.equal(result.providerFree, true);
    assert.equal(result.extractionExecutedHere, true);
    assert.equal(result.llmCalled, false);
    assert.equal(result.rawContentUsed, false);
    assert.equal(result.finalClinicalAnswerGenerated, false);
    assert.equal(result.autonomousPrescriptionGenerated, false);
    assert.deepEqual(result.externalProviderCalls, noProviderCalls());
    assert.deepEqual(result.blocks, []);
    assert.equal(result.evidenceItems.length, 1);
    assert.equal(result.evidenceItems[0]?.evidenceId, "evidence:source_pubmed_evidence_fixture");
    assert.equal(result.evidenceItems[0]?.bucket, "scientific_evidence");
    assert.equal(result.evidenceItems[0]?.sourceType, "scientific_literature");
    assert.equal(result.evidenceItems[0]?.clinicalUse, "background_evidence_only");
    assert.equal(result.evidenceItems[0]?.requiresCitation, true);
    assert.equal(result.evidenceItems[0]?.requiresVeterinarianValidation, true);
    assert.deepEqual(result.evidenceItems[0]?.citedSourceIds, ["source_pubmed_evidence_fixture"]);
    assert.match(result.evidenceItems[0]?.sanitizedFinding ?? "", /Metadata-only evidence candidate/);
    assert.match(result.evidenceItems[0]?.sanitizedFinding ?? "", /No clinical claim was extracted/);
    assert.deepEqual(result.traces.map((trace) => ({
      evidenceId: trace.evidenceId,
      rawContentUsed: trace.rawContentUsed,
      clinicalClaimExtracted: trace.clinicalClaimExtracted,
      sourceFamilyId: trace.sourceFamilyId,
    })), [
      {
        evidenceId: "evidence:source_pubmed_evidence_fixture",
        rawContentUsed: false,
        clinicalClaimExtracted: false,
        sourceFamilyId: "pubmed_medline",
      },
    ]);

    const packageResult = runRagClinicalAgent(buildAgentInput({
      retrievalResults: rankingResult.retrievalResults,
      evidenceCandidates: result.evidenceItems,
    }));

    assert.equal(packageResult.status, "ready_for_coordinator");
    assert.equal(packageResult.generatedClinicalFinalText, false);
    assert.equal(packageResult.guardrails.requiresCoordinatorSynthesis, true);
    assert.equal(packageResult.guardrails.requiresComplianceReview, true);
    assert.equal(packageResult.citations.length, 1);
    assert.equal(packageResult.citations[0]?.sourceId, "source_pubmed_evidence_fixture");
    assert.deepEqual(packageResult.externalProviderCalls, noProviderCalls());
  });

  test("keeps discovery-only ranked candidates out of evidence items", () => {
    const rankingResult = discoveryOnlyRankingResult();
    const extractor = createProviderFreeRagClinicalEvidenceExtractor();
    const result = extractor.extract(buildRequest({ rankingResult }));

    assert.equal(result.status, "discovery_only");
    assert.deepEqual(result.evidenceItems, []);
    assert.deepEqual(result.traces, []);
    assert.deepEqual(result.skippedDiscoveryOnlySourceIds, ["source_nlm_evidence_discovery_fixture"]);
    assert.deepEqual(result.requiredActions, [
      "Use discovery-only candidates only to refine source search, not as evidence or citation.",
    ]);
  });

  test("blocks LLM raw content final answer and autonomous prescription attempts", () => {
    const rankingResult = readyRankingResult();
    const result = extractProviderFreeRagClinicalEvidence({
      ...buildRequest({ rankingResult }),
      allowLlm: true as false,
      allowRawContent: true as false,
      allowFinalClinicalAnswer: true as false,
      allowAutonomousPrescription: true as false,
    });

    assert.equal(result.status, "blocked_by_extraction_policy");
    assert.deepEqual(blockCodes(result), [
      "llm_not_allowed",
      "raw_content_not_allowed",
      "final_answer_not_allowed",
      "autonomous_prescription_not_allowed",
    ]);
    assert.deepEqual(result.evidenceItems, []);
    assert.equal(result.llmCalled, false);
    assert.equal(result.finalClinicalAnswerGenerated, false);
    assert.equal(result.autonomousPrescriptionGenerated, false);
  });

  test("blocks unsafe ranking runtime flags before evidence extraction", () => {
    const rankingResult = {
      ...readyRankingResult(),
      providerFree: false as true,
      embeddingsCalled: true as false,
      vectorDbCalled: true as false,
      databaseCalled: true as false,
      networkCalled: true as false,
      rawContentReturned: true as false,
    };
    const result = extractProviderFreeRagClinicalEvidence(buildRequest({ rankingResult }));

    assert.equal(result.status, "blocked_by_ranking_policy");
    assert.deepEqual(blockCodes(result), [
      "ranking_provider_not_free",
      "ranking_embeddings_called",
      "ranking_vector_db_called",
      "ranking_database_called",
      "ranking_network_called",
      "ranking_raw_content_returned",
    ]);
    assert.deepEqual(result.evidenceItems, []);
  });

  test("blocks ranking results that are already policy-blocked", () => {
    const rankingResult = {
      ...readyRankingResult(),
      status: "blocked_by_ranking_policy",
      candidates: [],
      retrievalResults: [],
    } satisfies RagClinicalRetrievalRankingResult;
    const result = extractProviderFreeRagClinicalEvidence(buildRequest({ rankingResult }));

    assert.equal(result.status, "blocked_by_ranking_policy");
    assert.deepEqual(blockCodes(result), ["ranking_result_not_ready"]);
    assert.deepEqual(result.evidenceItems, []);
  });
});

function readyRankingResult(): RagClinicalRetrievalRankingResult {
  const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
    provider: "pubmed_metadata",
    candidates: [candidate(buildRegistryEntry())],
  }).lookup({
    provider: "pubmed_metadata",
    lookupKind: "pmid",
    lookupValue: "PMID-EVIDENCE",
    requestedSourceFamilyIds: ["pubmed_medline"],
    maxResults: 5,
    allowNetwork: false,
    allowPaidApi: false,
    allowFullText: false,
    rawResultLoggingAllowed: false,
  });

  return rankProviderFreeRagClinicalMetadata({
    metadataResult,
    queryTerms: ["canine", "evidence"],
    species: "canine",
    maxResults: 5,
    allowEmbeddings: false,
    allowVectorDb: false,
    allowDatabase: false,
    allowRawContent: false,
    allowNetwork: false,
  });
}

function discoveryOnlyRankingResult(): RagClinicalRetrievalRankingResult {
  const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
    provider: "nlm_veterinary_discovery",
    candidates: [
      candidate(
        buildRegistryEntry({
          sourceFamilyId: "nlm_veterinary_science_search",
          sourceId: "source_nlm_evidence_discovery_fixture",
          registryUse: "source_discovery_only",
          responseSourceType: undefined,
          citation: {
            title: "Synthetic NLM evidence query",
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
  }).lookup({
    provider: "nlm_veterinary_discovery",
    lookupKind: "query",
    lookupValue: "canine triage",
    requestedSourceFamilyIds: ["nlm_veterinary_science_search"],
    maxResults: 5,
    allowNetwork: false,
    allowPaidApi: false,
    allowFullText: false,
    rawResultLoggingAllowed: false,
  });

  return rankProviderFreeRagClinicalMetadata({
    metadataResult,
    queryTerms: ["canine", "triage"],
    species: "canine",
    maxResults: 5,
    allowEmbeddings: false,
    allowVectorDb: false,
    allowDatabase: false,
    allowRawContent: false,
    allowNetwork: false,
  });
}

function buildRequest(
  overrides: Partial<RagClinicalEvidenceExtractionRequest> & {
    readonly rankingResult: RagClinicalRetrievalRankingResult;
  },
): RagClinicalEvidenceExtractionRequest {
  return {
    rankingResult: overrides.rankingResult,
    maxEvidenceItems: overrides.maxEvidenceItems ?? 5,
    allowLlm: overrides.allowLlm ?? false,
    allowRawContent: overrides.allowRawContent ?? false,
    allowFinalClinicalAnswer: overrides.allowFinalClinicalAnswer ?? false,
    allowAutonomousPrescription: overrides.allowAutonomousPrescription ?? false,
  };
}

function buildAgentInput(
  overrides: Partial<
    Pick<RagClinicalAgentInput, "retrievalResults" | "evidenceCandidates">
  > = {},
): RagClinicalAgentInput {
  return {
    query: {
      requestId: "rag_evidence_extraction_fixture",
      kind: "clinical_evidence_query",
      sanitizedQuestion: "synthetic evidence extraction question",
      queryTerms: ["canine", "evidence"],
      species: "canine",
      language: "pt-BR",
      requestedAt: FIXTURE_REQUESTED_AT,
      textCharacterCount: 36,
      rawContentLoggingAllowed: false,
    },
    requester: {
      userId: FIXTURE_USER_ID,
      kind: "veterinarian",
      verificationStatus: "verified",
      mode: "professional_support",
    },
    documentPermissions: buildDocumentPermissions(),
    retrievalResults: overrides.retrievalResults ?? [],
    evidenceCandidates: overrides.evidenceCandidates ?? [],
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

function candidate(
  registryEntry: RagClinicalSourceRegistryEntry,
  provider: RagClinicalMetadataAdapterCandidate["provider"] = "pubmed_metadata",
  lookupValues: readonly string[] = ["PMID-EVIDENCE", "canine evidence"],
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
    sourceId: overrides.sourceId ?? "source_pubmed_evidence_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic evidence PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID-EVIDENCE",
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

function blockCodes(
  result: RagClinicalEvidenceExtractionResult,
): readonly RagClinicalEvidenceExtractionBlockCode[] {
  return result.blocks.map((block) => block.code);
}
