import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createProviderFreeRagClinicalMetadataAdapter,
  createProviderFreeRagClinicalRetrievalRanker,
  rankProviderFreeRagClinicalMetadata,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalMetadataAdapterResult,
  RagClinicalRetrievalRankingBlockCode,
  RagClinicalRetrievalRankingRequest,
  RagClinicalRetrievalRankingResult,
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T02:00:00.000Z" as ISODateTimeString;

describe("rag clinical provider-free retrieval ranker", () => {
  test("ranks ready PubMed metadata into retrieval results without provider calls", () => {
    const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_metadata",
      candidates: [
        candidate(buildRegistryEntry({
          sourceId: "source_b_moderate_old",
          citation: {
            title: "Synthetic general canine review",
            organizationOrJournal: "Synthetic Journal",
            yearOrVersion: "2017",
            pmid: "PMID-B",
            retrievedAt: FIXTURE_RETRIEVED_AT,
          },
          evidenceStrength: "moderate",
        })),
        candidate(buildRegistryEntry({
          sourceId: "source_a_strong_recent",
          citation: {
            title: "Synthetic canine respiratory emergency review",
            organizationOrJournal: "Synthetic Journal",
            yearOrVersion: "2025",
            pmid: "PMID-A",
            retrievedAt: FIXTURE_RETRIEVED_AT,
          },
          evidenceStrength: "strong",
        })),
      ],
    }).lookup({
      provider: "pubmed_metadata",
      lookupKind: "query",
      lookupValue: "canine emergency",
      requestedSourceFamilyIds: ["pubmed_medline"],
      maxResults: 5,
      allowNetwork: false,
      allowPaidApi: false,
      allowFullText: false,
      rawResultLoggingAllowed: false,
    });

    const result = rankProviderFreeRagClinicalMetadata(buildRequest({
      metadataResult,
      queryTerms: ["canine", "respiratory"],
      maxResults: 2,
    }));

    assert.equal(result.status, "ready");
    assert.equal(result.providerFree, true);
    assert.equal(result.rankingExecutedHere, true);
    assert.equal(result.retrievalExecutedHere, false);
    assert.equal(result.embeddingsCalled, false);
    assert.equal(result.vectorDbCalled, false);
    assert.equal(result.databaseCalled, false);
    assert.equal(result.networkCalled, false);
    assert.equal(result.rawContentReturned, false);
    assert.deepEqual(result.externalProviderCalls, noProviderCalls());
    assert.deepEqual(result.blocks, []);
    assert.deepEqual(
      result.candidates.map((candidate) => candidate.sourceId),
      ["source_a_strong_recent", "source_b_moderate_old"],
    );
    assert.equal(result.candidates[0]?.rank, 1);
    assert.deepEqual(result.candidates[0]?.matchedQueryTerms, ["canine", "respiratory"]);
    assert.ok(result.candidates[0]?.reasonCodes.includes("strong_evidence"));
    assert.ok(result.candidates[0]?.reasonCodes.includes("recent_source"));
    assert.deepEqual(
      result.retrievalResults.map((source) => source.sourceId),
      ["source_a_strong_recent", "source_b_moderate_old"],
    );
    assert.equal(result.retrievalResults[0]?.reference.title, "Synthetic canine respiratory emergency review");
    assert.equal(result.retrievalResults[0]?.access.rawContentIncluded, false);
    assert.equal(result.retrievalResults[0]?.sanitizedExcerpt, undefined);
  });

  test("keeps NLM discovery-only metadata out of retrieval results", () => {
    const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
      provider: "nlm_veterinary_discovery",
      candidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "nlm_veterinary_science_search",
            sourceId: "source_nlm_discovery_rank_fixture",
            registryUse: "source_discovery_only",
            responseSourceType: undefined,
            citation: {
              title: "Synthetic NLM query",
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
    const ranker = createProviderFreeRagClinicalRetrievalRanker();
    const result = ranker.rank(buildRequest({
      metadataResult,
      queryTerms: ["canine", "triage"],
    }));

    assert.equal(result.status, "discovery_only");
    assert.equal(result.candidates.length, 1);
    assert.equal(result.candidates[0]?.candidateUse, "discovery_only");
    assert.equal(result.candidates[0]?.citable, false);
    assert.ok(result.candidates[0]?.reasonCodes.includes("discovery_only_source"));
    assert.deepEqual(result.retrievalResults, []);
  });

  test("blocks embedding vector database database raw content and network attempts", () => {
    const metadataResult = readyMetadataResult();
    const result = rankProviderFreeRagClinicalMetadata({
      ...buildRequest({ metadataResult }),
      allowEmbeddings: true as false,
      allowVectorDb: true as false,
      allowDatabase: true as false,
      allowRawContent: true as false,
      allowNetwork: true as false,
    });

    assert.equal(result.status, "blocked_by_ranking_policy");
    assert.deepEqual(blockCodes(result), [
      "embeddings_not_allowed",
      "vector_db_not_allowed",
      "database_not_allowed",
      "raw_content_not_allowed",
      "network_not_allowed",
    ]);
    assert.deepEqual(result.candidates, []);
    assert.deepEqual(result.retrievalResults, []);
  });

  test("blocks unsafe metadata result flags before ranking", () => {
    const metadataResult = {
      ...readyMetadataResult(),
      providerFree: false as true,
      networkCalled: true as false,
      paidApiCalled: true as false,
      fullTextReturned: true as false,
      rawResultLogged: true as false,
    };
    const result = rankProviderFreeRagClinicalMetadata(buildRequest({ metadataResult }));

    assert.equal(result.status, "blocked_by_metadata_policy");
    assert.deepEqual(blockCodes(result), [
      "metadata_provider_not_free",
      "metadata_network_called",
      "metadata_paid_api_called",
      "metadata_full_text_returned",
      "metadata_raw_result_logged",
    ]);
    assert.deepEqual(result.candidates, []);
  });

  test("blocks registry-denied metadata candidates before retrieval ranking", () => {
    const metadataResult = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_central_metadata",
      candidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "pubmed_central",
            sourceId: "source_pmc_blocked_rank_fixture",
            citation: {
              title: "Synthetic PMC blocked title",
              organizationOrJournal: "Synthetic Journal",
              yearOrVersion: "2026",
              pmcid: "PMC-BLOCKED",
              retrievedAt: FIXTURE_RETRIEVED_AT,
            },
            approvedForFullText: true,
            licenseStatus: "license_pending",
          }),
          "pubmed_central_metadata",
          ["PMC-BLOCKED"],
        ),
      ],
    }).lookup({
      provider: "pubmed_central_metadata",
      lookupKind: "pmcid",
      lookupValue: "PMC-BLOCKED",
      requestedSourceFamilyIds: ["pubmed_central"],
      maxResults: 5,
      allowNetwork: false,
      allowPaidApi: false,
      allowFullText: false,
      rawResultLoggingAllowed: false,
    });

    const result = rankProviderFreeRagClinicalMetadata(buildRequest({ metadataResult }));

    assert.equal(metadataResult.status, "blocked_by_registry_policy");
    assert.equal(result.status, "blocked_by_metadata_policy");
    assertHasBlock(result, "metadata_result_not_ready");
    assertHasBlock(result, "registry_decision_blocked");
    assert.deepEqual(result.candidates, []);
    assert.deepEqual(result.retrievalResults, []);
  });
});

function readyMetadataResult(): RagClinicalMetadataAdapterResult {
  return createProviderFreeRagClinicalMetadataAdapter({
    provider: "pubmed_metadata",
    candidates: [candidate(buildRegistryEntry())],
  }).lookup({
    provider: "pubmed_metadata",
    lookupKind: "pmid",
    lookupValue: "PMID-RANK",
    requestedSourceFamilyIds: ["pubmed_medline"],
    maxResults: 5,
    allowNetwork: false,
    allowPaidApi: false,
    allowFullText: false,
    rawResultLoggingAllowed: false,
  });
}

function buildRequest(
  overrides: Partial<RagClinicalRetrievalRankingRequest> & {
    readonly metadataResult: RagClinicalMetadataAdapterResult;
  },
): RagClinicalRetrievalRankingRequest {
  return {
    metadataResult: overrides.metadataResult,
    queryTerms: overrides.queryTerms ?? ["canine"],
    species: overrides.species ?? "canine",
    maxResults: overrides.maxResults ?? 5,
    allowEmbeddings: overrides.allowEmbeddings ?? false,
    allowVectorDb: overrides.allowVectorDb ?? false,
    allowDatabase: overrides.allowDatabase ?? false,
    allowRawContent: overrides.allowRawContent ?? false,
    allowNetwork: overrides.allowNetwork ?? false,
  };
}

function candidate(
  registryEntry: RagClinicalSourceRegistryEntry,
  provider: RagClinicalMetadataAdapterCandidate["provider"] = "pubmed_metadata",
  lookupValues: readonly string[] = ["PMID-RANK", "canine emergency"],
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
    sourceId: overrides.sourceId ?? "source_pubmed_rank_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic rank PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID-RANK",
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
  result: RagClinicalRetrievalRankingResult,
): readonly RagClinicalRetrievalRankingBlockCode[] {
  return result.blocks.map((block) => block.code);
}

function assertHasBlock(
  result: RagClinicalRetrievalRankingResult,
  code: RagClinicalRetrievalRankingBlockCode,
): void {
  assert.ok(
    result.blocks.some((block) => block.code === code),
    `Expected block ${code}; got ${blockCodes(result).join(", ")}`,
  );
}
