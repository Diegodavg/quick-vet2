import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  evaluateRagClinicalSourceRegistryEntry,
  getRagClinicalSourceFamilyPolicy,
  listRagClinicalSourceFamilyPolicies,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalExternalProviderCalls,
  RagClinicalSourceRegistryBlockCode,
  RagClinicalSourceRegistryDecision,
  RagClinicalSourceRegistryEntry,
  RagClinicalSourceRegistryWarningCode,
} from "../../src/modules/agents/rag-clinical/index.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T00:00:00.000Z" as ISODateTimeString;

describe("rag clinical scientific source registry", () => {
  test("lists the approved scientific RAG source families from the whitelist", () => {
    const policies = listRagClinicalSourceFamilyPolicies();
    const ids = policies.map((policy) => policy.id);

    assert.deepEqual(ids, [
      "pubmed_medline",
      "pubmed_central",
      "nlm_veterinary_science_search",
      "wsava_guidelines",
      "aaha_guidelines",
      "veterinary_guidelines_consensus",
      "peer_reviewed_veterinary_journals",
    ]);
    assert.equal(getRagClinicalSourceFamilyPolicy("pubmed_medline")?.citationRequired, true);
    assert.equal(
      getRagClinicalSourceFamilyPolicy("nlm_veterinary_science_search")?.defaultUse,
      "source_discovery_only",
    );
  });

  test("allows an approved PubMed/MEDLINE metadata source for citation without provider calls", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(buildEntry());

    assert.equal(decision.allowedForRetrieval, true);
    assert.equal(decision.allowedForCitation, true);
    assert.equal(decision.allowedForEmbedding, false);
    assert.deepEqual(decision.blocks, []);
    assertHasWarning(decision, "not_approved_for_embedding");
    assert.equal(decision.normalizedReference?.type, "scientific_literature");
    assert.equal(decision.normalizedReference?.title, "Synthetic canine emergency review");
    assert.equal(decision.normalizedReference?.evidenceStrength, "strong");
    assert.equal(decision.normalizedReference?.citation?.includes("PMID123"), true);
    assert.deepEqual(decision.externalProviderCalls, RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS);
    assert.deepEqual(decision.externalProviderCalls, noProviderCalls());
    assert.equal(decision.providerFree, true);
    assert.equal(decision.rawFullTextIncluded, false);
  });

  test("blocks citation use when mandatory citation metadata is missing", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        citation: {
          title: "Synthetic title without locator",
          organizationOrJournal: "Synthetic Journal",
          yearOrVersion: "2026",
          retrievedAt: FIXTURE_RETRIEVED_AT,
        },
      }),
    );

    assert.equal(decision.allowedForRetrieval, false);
    assert.equal(decision.allowedForCitation, false);
    assertHasBlock(decision, "citation_metadata_missing");
    assert.equal(decision.normalizedReference, undefined);
  });

  test("keeps NLM Veterinary Science Search discovery-only and out of citation or embedding", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        sourceFamilyId: "nlm_veterinary_science_search",
        sourceId: "source_nlm_vet_search_fixture",
        registryUse: "source_discovery_only",
        responseSourceType: undefined,
        citation: {
          title: "NLM Veterinary Science Search Strategy",
          organizationOrJournal: "NLM",
          yearOrVersion: "2026",
          url: "https://www.nlm.nih.gov/services/queries/veterinarymed.html",
          retrievedAt: FIXTURE_RETRIEVED_AT,
        },
        reviewStatus: "manual_review_required",
        licenseStatus: "metadata_only",
        tenantVisibility: "discovery_only",
        approvedForMetadata: true,
        approvedForFullText: false,
        approvedForEmbedding: false,
      }),
    );

    assert.equal(decision.allowedForRetrieval, true);
    assert.equal(decision.allowedForCitation, false);
    assert.equal(decision.normalizedReference, undefined);
    assertHasWarning(decision, "metadata_only_source");
    assertHasWarning(decision, "manual_review_required");
    assertHasWarning(decision, "not_approved_for_embedding");
    assert.deepEqual(decision.blocks, []);
  });

  test("blocks a discovery-only source that is promoted to citation or embedding", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        sourceFamilyId: "nlm_veterinary_science_search",
        registryUse: "source_discovery_only",
        responseSourceType: "scientific_literature",
        approvedForEmbedding: true,
      }),
    );

    assert.equal(decision.allowedForRetrieval, false);
    assertHasBlock(decision, "discovery_source_used_as_citation");
    assertHasBlock(decision, "embedding_approval_requires_budget_gate");
  });

  test("blocks user documents promoted as scientific literature", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        sourceFamilyId: "pubmed_medline",
        responseSourceType: "user_document",
      }),
    );

    assert.equal(decision.allowedForRetrieval, false);
    assertHasBlock(decision, "user_document_promoted_as_science");
    assertHasBlock(decision, "response_source_type_mismatch");
  });

  test("blocks provider calls, raw full text, and embedding approval in provider-free mode", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        approvedForEmbedding: true,
        rawFullTextIncluded: true as false,
        externalProviderCalls: {
          ...noProviderCalls(),
          pubmed: true as false,
        },
      }),
    );

    assert.equal(decision.allowedForRetrieval, false);
    assertHasBlock(decision, "embedding_approval_requires_budget_gate");
    assertHasBlock(decision, "raw_full_text_included");
    assertHasBlock(decision, "external_provider_call_present");
  });

  test("blocks full text when license review is still pending", () => {
    const decision = evaluateRagClinicalSourceRegistryEntry(
      buildEntry({
        sourceFamilyId: "pubmed_central",
        approvedForFullText: true,
        licenseStatus: "license_pending",
      }),
    );

    assert.equal(decision.allowedForRetrieval, false);
    assertHasBlock(decision, "full_text_license_not_approved");
  });
});

function buildEntry(
  overrides: Partial<RagClinicalSourceRegistryEntry> = {},
): RagClinicalSourceRegistryEntry {
  const hasResponseSourceType = Object.prototype.hasOwnProperty.call(
    overrides,
    "responseSourceType",
  );

  return {
    sourceFamilyId: overrides.sourceFamilyId ?? "pubmed_medline",
    sourceId: overrides.sourceId ?? "source_pubmed_medline_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic canine emergency review",
      organizationOrJournal: "Synthetic Journal of Veterinary Review",
      yearOrVersion: "2026",
      url: "https://example.test/synthetic-source",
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

function assertHasBlock(
  decision: RagClinicalSourceRegistryDecision,
  code: RagClinicalSourceRegistryBlockCode,
): void {
  assert.ok(
    decision.blocks.some((block) => block.code === code),
    `Expected block ${code}; got ${decision.blocks.map((block) => block.code).join(", ")}`,
  );
}

function assertHasWarning(
  decision: RagClinicalSourceRegistryDecision,
  code: RagClinicalSourceRegistryWarningCode,
): void {
  assert.ok(
    decision.warnings.some((warning) => warning.code === code),
    `Expected warning ${code}; got ${decision.warnings.map((warning) => warning.code).join(", ")}`,
  );
}
