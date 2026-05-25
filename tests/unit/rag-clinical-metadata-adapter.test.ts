import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createProviderFreeRagClinicalMetadataAdapter,
  getRagClinicalMetadataAdapterProfile,
  listRagClinicalMetadataAdapterProfiles,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterBlockCode,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalMetadataAdapterRequest,
  RagClinicalMetadataAdapterResult,
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T01:00:00.000Z" as ISODateTimeString;

describe("rag clinical provider-free metadata adapter", () => {
  test("declares PubMed, PMC and NLM discovery profiles without provider capability", () => {
    const profiles = listRagClinicalMetadataAdapterProfiles();

    assert.deepEqual(
      profiles.map((profile) => profile.provider),
      ["pubmed_metadata", "pubmed_central_metadata", "nlm_veterinary_discovery"],
    );
    for (const profile of profiles) {
      assert.equal(profile.providerFree, true);
      assert.equal(profile.networkAllowed, false);
      assert.equal(profile.paidApiAllowed, false);
      assert.equal(profile.fullTextAllowed, false);
      assert.equal(profile.rawResultLoggingAllowed, false);
      assert.deepEqual(profile.externalProviderCalls, noProviderCalls());
    }
    assert.deepEqual(getRagClinicalMetadataAdapterProfile("pubmed_metadata").supportedLookupKinds, [
      "pmid",
      "doi",
      "query",
    ]);
  });

  test("returns registry-approved PubMed metadata from synthetic fixtures only", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_metadata",
      candidates: [candidate(buildRegistryEntry())],
    });
    const result = adapter.lookup(buildRequest({
      lookupKind: "pmid",
      lookupValue: "PMID123",
      requestedSourceFamilyIds: ["pubmed_medline"],
    }));

    assert.equal(result.status, "ready");
    assert.equal(result.providerFree, true);
    assert.equal(result.lookupExecutedHere, false);
    assert.equal(result.networkCalled, false);
    assert.equal(result.paidApiCalled, false);
    assert.equal(result.fullTextReturned, false);
    assert.equal(result.rawResultLogged, false);
    assert.deepEqual(result.blocks, []);
    assert.equal(result.registryEntries.length, 1);
    assert.equal(result.registryDecisions[0]?.allowedForRetrieval, true);
    assert.equal(result.registryDecisions[0]?.allowedForCitation, true);
    assert.equal(result.registryDecisions[0]?.normalizedReference?.title, "Synthetic PubMed title");
    assert.deepEqual(result.externalProviderCalls, noProviderCalls());
  });

  test("blocks network, paid API, full text and raw logging attempts before lookup", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_metadata",
      candidates: [candidate(buildRegistryEntry())],
    });
    const result = adapter.lookup({
      ...buildRequest({
        lookupKind: "pmid",
        lookupValue: "PMID123",
        requestedSourceFamilyIds: ["pubmed_medline"],
      }),
      allowNetwork: true as false,
      allowPaidApi: true as false,
      allowFullText: true as false,
      rawResultLoggingAllowed: true as false,
    });

    assert.equal(result.status, "blocked_by_request_policy");
    assert.deepEqual(blockCodes(result), [
      "network_not_allowed",
      "paid_api_not_allowed",
      "full_text_not_allowed",
      "raw_result_logging_not_allowed",
    ]);
    assert.deepEqual(result.registryEntries, []);
    assert.deepEqual(result.registryDecisions, []);
    assert.equal(result.networkCalled, false);
    assert.equal(result.fullTextReturned, false);
  });

  test("keeps PMC metadata-only until license/full-text gates are approved", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_central_metadata",
      candidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "pubmed_central",
            sourceId: "source_pmc_fixture",
            citation: {
              title: "Synthetic PMC title",
              organizationOrJournal: "Synthetic Open Journal",
              yearOrVersion: "2026",
              pmcid: "PMC123",
              retrievedAt: FIXTURE_RETRIEVED_AT,
            },
            approvedForFullText: true,
            licenseStatus: "license_pending",
          }),
          "pubmed_central_metadata",
          ["PMC123"],
        ),
      ],
    });
    const result = adapter.lookup(buildRequest({
      provider: "pubmed_central_metadata",
      lookupKind: "pmcid",
      lookupValue: "PMC123",
      requestedSourceFamilyIds: ["pubmed_central"],
    }));

    assert.equal(result.status, "blocked_by_registry_policy");
    assertHasBlock(result, "registry_policy_blocked_candidate");
    assert.equal(result.registryDecisions[0]?.allowedForRetrieval, false);
    assert.equal(
      result.registryDecisions[0]?.blocks.some(
        (block) => block.code === "full_text_license_not_approved",
      ),
      true,
    );
  });

  test("keeps NLM veterinary discovery as discovery-only metadata context", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "nlm_veterinary_discovery",
      candidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "nlm_veterinary_science_search",
            sourceId: "source_nlm_discovery_fixture",
            registryUse: "source_discovery_only",
            responseSourceType: undefined,
            citation: {
              title: "Synthetic NLM veterinary query",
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
    });
    const result = adapter.lookup(buildRequest({
      provider: "nlm_veterinary_discovery",
      lookupKind: "query",
      lookupValue: "canine triage",
      requestedSourceFamilyIds: ["nlm_veterinary_science_search"],
    }));

    assert.equal(result.status, "ready");
    assert.equal(result.registryDecisions[0]?.allowedForRetrieval, true);
    assert.equal(result.registryDecisions[0]?.allowedForCitation, false);
    assert.equal(result.registryDecisions[0]?.normalizedReference, undefined);
  });

  test("blocks source family mismatch before candidate matching", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_metadata",
      candidates: [candidate(buildRegistryEntry())],
    });
    const result = adapter.lookup(buildRequest({
      lookupKind: "pmid",
      lookupValue: "PMID123",
      requestedSourceFamilyIds: ["pubmed_central"],
    }));

    assert.equal(result.status, "blocked_by_request_policy");
    assertHasBlock(result, "source_family_not_supported_by_provider");
    assert.deepEqual(result.registryEntries, []);
  });

  test("blocks provider and lookup-kind mismatches before candidate matching", () => {
    const adapter = createProviderFreeRagClinicalMetadataAdapter({
      provider: "pubmed_metadata",
      candidates: [candidate(buildRegistryEntry())],
    });
    const result = adapter.lookup(buildRequest({
      provider: "pubmed_central_metadata",
      lookupKind: "pmcid",
      lookupValue: "PMC123",
      requestedSourceFamilyIds: ["pubmed_medline"],
    }));

    assert.equal(result.status, "blocked_by_request_policy");
    assert.deepEqual(blockCodes(result), [
      "provider_profile_mismatch",
      "lookup_kind_not_supported",
    ]);
    assert.deepEqual(result.registryEntries, []);
  });
});

function buildRequest(
  overrides: Partial<RagClinicalMetadataAdapterRequest> = {},
): RagClinicalMetadataAdapterRequest {
  return {
    provider: overrides.provider ?? "pubmed_metadata",
    lookupKind: overrides.lookupKind ?? "pmid",
    lookupValue: overrides.lookupValue ?? "PMID123",
    requestedSourceFamilyIds: overrides.requestedSourceFamilyIds ?? ["pubmed_medline"],
    maxResults: overrides.maxResults ?? 5,
    allowNetwork: overrides.allowNetwork ?? false,
    allowPaidApi: overrides.allowPaidApi ?? false,
    allowFullText: overrides.allowFullText ?? false,
    rawResultLoggingAllowed: overrides.rawResultLoggingAllowed ?? false,
  };
}

function candidate(
  registryEntry: RagClinicalSourceRegistryEntry,
  provider: RagClinicalMetadataAdapterCandidate["provider"] = "pubmed_metadata",
  lookupValues: readonly string[] = ["PMID123", "synthetic pubmed title"],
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
    sourceId: overrides.sourceId ?? "source_pubmed_metadata_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID123",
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
  result: RagClinicalMetadataAdapterResult,
): readonly RagClinicalMetadataAdapterBlockCode[] {
  return result.blocks.map((block) => block.code);
}

function assertHasBlock(
  result: RagClinicalMetadataAdapterResult,
  code: RagClinicalMetadataAdapterBlockCode,
): void {
  assert.ok(
    result.blocks.some((block) => block.code === code),
    `Expected block ${code}; got ${blockCodes(result).join(", ")}`,
  );
}
