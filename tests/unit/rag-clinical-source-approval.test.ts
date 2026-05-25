import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  buildDefaultRagClinicalSourceApprovalPacket,
  buildRagClinicalSourceApprovalPacket,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type { ISODateTimeString } from "../../src/modules/core/types.js";

const RETRIEVED_AT = "2026-05-25T00:00:00.000Z" as ISODateTimeString;

describe("rag clinical source approval packet", () => {
  test("approves a provider-free metadata source for citation only", () => {
    const packet = buildDefaultRagClinicalSourceApprovalPacket();

    assert.equal(packet.marker, "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1");
    assert.equal(packet.status, "ready_for_citation_only");
    assert.equal(packet.canUseForMetadata, true);
    assert.equal(packet.canUseForCitation, true);
    assert.equal(packet.canUseForFullTextIngestion, false);
    assert.equal(packet.canUseForEmbedding, false);
    assert.equal(packet.productionRagLive, false);
    assert.equal(packet.providerFree, true);
    assert.equal(packet.safeSummary.checkCount, 7);
    assert.equal(packet.safeSummary.blockedCheckCount, 0);
    assert.ok(packet.allowedActions.some((action) => action.includes("metadados")));
    assert.ok(packet.blockedActions.includes("rodar embedding sem aprovacao de custo e provider"));
    assert.deepEqual(packet.externalProviderCalls, RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS);
    assert.equal(JSON.stringify(packet.safeSummary).includes("Synthetic"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("keeps discovery-only source as metadata and out of citation", () => {
    const packet = buildRagClinicalSourceApprovalPacket(
      buildEntry({
        sourceFamilyId: "nlm_veterinary_science_search",
        registryUse: "source_discovery_only",
        responseSourceType: undefined,
        reviewStatus: "manual_review_required",
        tenantVisibility: "discovery_only",
      }),
    );

    assert.equal(packet.status, "ready_for_metadata_only");
    assert.equal(packet.canUseForMetadata, true);
    assert.equal(packet.canUseForCitation, false);
    assert.ok(packet.allowedActions.some((action) => action.includes("descoberta")));
    assert.equal(JSON.stringify(packet).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("blocks source approval when citation metadata or review is incomplete", () => {
    const packet = buildRagClinicalSourceApprovalPacket(
      buildEntry({
        citation: {
          title: "Missing locator",
          organizationOrJournal: "Synthetic Journal",
          yearOrVersion: "2026",
          retrievedAt: RETRIEVED_AT,
        },
        reviewStatus: "manual_review_required",
      }),
    );

    assert.equal(packet.status, "blocked_until_source_review");
    assert.equal(packet.canUseForCitation, false);
    assert.ok(packet.blockedReasons.some((reason) => reason.includes("citation_metadata_missing")));
    assert.ok(packet.checks.some((check) => check.id === "manual_review_approved" && check.status === "blocked"));
    assert.equal(JSON.stringify(packet).includes("sk-proj-"), false);
  });

  test("blocks full text and embedding requests behind license budget and provider approval", () => {
    const packet = buildRagClinicalSourceApprovalPacket(
      buildEntry({
        sourceFamilyId: "pubmed_central",
        licenseStatus: "open_access_checked",
        reviewStatus: "approved_for_full_text",
        approvedForFullText: true,
        approvedForEmbedding: true,
      }),
    );

    assert.equal(packet.status, "blocked_until_source_review");
    assert.equal(packet.canUseForFullTextIngestion, false);
    assert.equal(packet.canUseForEmbedding, false);
    assert.ok(packet.blockedReasons.some((reason) => reason.includes("embedding")));
    assert.ok(packet.checks.some((check) => check.id === "license_review_complete" && check.status === "blocked"));
    assert.ok(packet.checks.some((check) => check.id === "embedding_budget_gate" && check.status === "blocked"));
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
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
    sourceId: overrides.sourceId ?? "source_approval_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic source approval review",
      organizationOrJournal: "Synthetic Veterinary Journal",
      yearOrVersion: "2026",
      pmid: "PMID-APPROVAL",
      url: "https://example.test/source-approval",
      retrievedAt: RETRIEVED_AT,
    },
    evidenceStrength: overrides.evidenceStrength ?? "moderate",
    reviewStatus: overrides.reviewStatus ?? "approved_for_metadata",
    licenseStatus: overrides.licenseStatus ?? "metadata_only",
    tenantVisibility: overrides.tenantVisibility ?? "global_scientific",
    approvedForMetadata: overrides.approvedForMetadata ?? true,
    approvedForFullText: overrides.approvedForFullText ?? false,
    approvedForEmbedding: overrides.approvedForEmbedding ?? false,
    rawFullTextIncluded: overrides.rawFullTextIncluded ?? false,
    externalProviderCalls:
      overrides.externalProviderCalls ?? RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  };
}
