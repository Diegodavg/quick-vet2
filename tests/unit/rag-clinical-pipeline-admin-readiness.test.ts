import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  projectRagClinicalPipelineForAdminReadiness,
  projectRagClinicalPipelineForSafeHandoff,
  runProviderFreeRagClinicalPipeline,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalDocumentPermission,
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalPipelineAdminReadinessProjection,
  RagClinicalPipelineRequest,
  RagClinicalPipelineSafeHandoffProjection,
  RagClinicalQuery,
  RagClinicalRequesterProfile,
  RagClinicalSourceRegistryEntry,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const FIXTURE_RETRIEVED_AT = "2026-05-25T05:25:00.000Z" as ISODateTimeString;
const FIXTURE_REQUESTED_AT = "2026-05-25T05:26:00.000Z" as ISODateTimeString;
const FIXTURE_ORGANIZATION_ID = "org_rag_admin_readiness_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_admin_readiness_fixture" as UserId;

describe("rag clinical pipeline admin readiness projection", () => {
  test("builds display-ready cards and stage rows from a safe admin handoff", () => {
    const projection = projectRagClinicalPipelineForAdminReadiness({
      handoffProjection: buildAdminHandoff(),
    });

    assert.equal(projection.agent, "rag_clinical_pipeline_admin_readiness");
    assert.equal(projection.surface, "admin");
    assert.equal(projection.displayStatus, "display_ready");
    assert.equal(projection.displayAllowed, true);
    assert.equal(projection.readinessLevel, "ready");
    assert.equal(projection.pipelineStatus, "ready_for_coordinator");
    assert.equal(projection.handoffStatus, "safe_to_handoff");
    assert.equal(projection.stageRows.length, 4);
    assert.equal(projection.cards.length, 4);
    assert.equal(
      projection.cards.find((card) => card.cardId === "pipeline_status")?.statusCode,
      "pipeline_ready_for_coordinator",
    );
    assert.equal(projection.evidenceItemCount, 1);
    assert.equal(projection.citationCount, 1);
    assert.deepEqual(projection.sourceFamilyCounts, [
      { sourceFamilyId: "pubmed_medline", count: 1 },
    ]);
    assert.ok(projection.requestIdHash);
    assertProjectionIsSafe(projection);
  });

  test("keeps blocked pipeline visible as degraded admin readiness without raw messages", () => {
    const handoff = buildAdminHandoff({
      metadataRequest: {
        ...defaultMetadataRequest(),
        allowNetwork: true as false,
      },
    });
    const projection = projectRagClinicalPipelineForAdminReadiness({
      handoffProjection: handoff,
    });

    assert.equal(projection.displayStatus, "display_ready");
    assert.equal(projection.displayAllowed, true);
    assert.equal(projection.readinessLevel, "degraded");
    assert.equal(projection.pipelineStatus, "blocked_by_metadata_policy");
    assert.ok(
      projection.stageRows.some(
        (row) =>
          row.stage === "metadata" &&
          row.status === "blocked_by_request_policy" &&
          row.severity === "warning",
      ),
    );
    assert.equal(
      projection.cards.find((card) => card.cardId === "pipeline_status")?.severity,
      "warning",
    );
    assert.equal(projection.blockMessageIncluded, false);
    assert.equal(projection.requiredActionTextIncluded, false);
    assertProjectionIsSafe(projection);
  });

  test("preserves discovery-only readiness without promoting it to evidence", () => {
    const projection = projectRagClinicalPipelineForAdminReadiness({
      handoffProjection: buildAdminHandoff({
        metadataProvider: "nlm_veterinary_discovery",
        metadataCandidates: [
          candidate(
            buildRegistryEntry({
              sourceFamilyId: "nlm_veterinary_science_search",
              sourceId: "source_rag_admin_readiness_nlm_fixture",
              registryUse: "source_discovery_only",
              responseSourceType: undefined,
              citation: {
                title: "Synthetic admin readiness NLM query",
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
            ["canine readiness"],
          ),
        ],
        metadataRequest: {
          provider: "nlm_veterinary_discovery",
          lookupKind: "query",
          lookupValue: "canine readiness",
          requestedSourceFamilyIds: ["nlm_veterinary_science_search"],
          maxResults: 5,
          allowNetwork: false,
          allowPaidApi: false,
          allowFullText: false,
          rawResultLoggingAllowed: false,
        },
      }),
    });

    assert.equal(projection.displayStatus, "display_ready");
    assert.equal(projection.readinessLevel, "discovery_only");
    assert.equal(projection.discoveryOnlyCandidateCount, 1);
    assert.equal(projection.skippedDiscoveryOnlySourceCount, 1);
    assert.equal(projection.evidenceItemCount, 0);
    assert.equal(projection.citationCount, 0);
    assertProjectionIsSafe(projection);
  });

  test("blocks admin display for unsafe surface or forged unsafe handoff flags", () => {
    const safeHandoff = buildAdminHandoff();
    const forged = {
      ...safeHandoff,
      surface: "coordinator_boundary",
      handoffAllowed: false,
      unsafeRuntimeDetected: true,
      externalProviderCallDetected: true,
      finalClinicalAnswerGeneratedDetected: true,
      rawContentIncluded: true as false,
      providerPayloadIncluded: true as false,
    } satisfies RagClinicalPipelineSafeHandoffProjection;
    const projection = projectRagClinicalPipelineForAdminReadiness({
      handoffProjection: forged,
    });

    assert.equal(projection.displayStatus, "display_blocked");
    assert.equal(projection.displayAllowed, false);
    assert.equal(projection.readinessLevel, "blocked");
    assert.deepEqual(projection.blockCodes, [
      "unsafe_surface",
      "handoff_not_allowed",
      "unsafe_runtime_detected",
      "external_provider_call_detected",
      "final_clinical_answer_detected",
      "raw_content_flag_present",
      "provider_payload_flag_present",
    ]);
    assert.equal(
      projection.cards.find((card) => card.cardId === "safety_gates")?.severity,
      "blocked",
    );
    assertProjectionIsSafe(projection);
  });
});

function buildAdminHandoff(
  overrides: Partial<RagClinicalPipelineRequest> = {},
): RagClinicalPipelineSafeHandoffProjection {
  const pipelineResult = runProviderFreeRagClinicalPipeline(buildPipelineRequest(overrides));

  return projectRagClinicalPipelineForSafeHandoff({
    pipelineResult,
    organizationId: FIXTURE_ORGANIZATION_ID,
    requestId: "rag_admin_readiness_fixture",
    surface: "admin",
  });
}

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
      queryTerms: ["canine", "readiness"],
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
    requestId: "rag_admin_readiness_fixture",
    kind: "clinical_evidence_query",
    sanitizedQuestion: "synthetic admin readiness question",
    queryTerms: ["canine", "readiness"],
    species: "canine",
    language: "pt-BR",
    requestedAt: FIXTURE_REQUESTED_AT,
    textCharacterCount: 34,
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
    lookupValue: "PMID-ADMIN-READINESS",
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
  lookupValues: readonly string[] = ["PMID-ADMIN-READINESS", "canine readiness"],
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
    sourceId: overrides.sourceId ?? "source_pubmed_admin_readiness_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic admin readiness PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID-ADMIN-READINESS",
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

function assertProjectionIsSafe(
  projection: RagClinicalPipelineAdminReadinessProjection,
): void {
  assert.equal(projection.queryTextIncluded, false);
  assert.equal(projection.metadataLookupValueIncluded, false);
  assert.equal(projection.matchedQueryTermsIncluded, false);
  assert.equal(projection.sanitizedExcerptIncluded, false);
  assert.equal(projection.sanitizedFindingIncluded, false);
  assert.equal(projection.citationLabelIncluded, false);
  assert.equal(projection.sourceReferenceIncluded, false);
  assert.equal(projection.blockMessageIncluded, false);
  assert.equal(projection.requiredActionTextIncluded, false);
  assert.equal(projection.rawContentIncluded, false);
  assert.equal(projection.providerPayloadIncluded, false);
  assert.equal(projection.databaseQueryPerformed, false);
  assert.equal(projection.externalApiCalled, false);
  assert.equal(projection.realDataRequired, false);

  const serialized = JSON.stringify(projection);
  for (const forbiddenValue of [
    "synthetic admin readiness question",
    "Synthetic admin readiness PubMed title",
    "Synthetic admin readiness NLM query",
    "PMID-ADMIN-READINESS",
    "source_pubmed_admin_readiness_fixture",
    "source_rag_admin_readiness_nlm_fixture",
    "Network lookup is disabled",
    "Keep metadata lookup provider-free",
  ]) {
    assert.equal(
      serialized.includes(forbiddenValue),
      false,
      `Projection leaked forbidden value: ${forbiddenValue}`,
    );
  }
}
