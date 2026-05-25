import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  projectRagClinicalPipelineForSafeHandoff,
  runProviderFreeRagClinicalPipeline,
} from "../../src/modules/agents/rag-clinical/index.js";
import type {
  RagClinicalDocumentPermission,
  RagClinicalExternalProviderCalls,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalPipelineRequest,
  RagClinicalPipelineResult,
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

const FIXTURE_RETRIEVED_AT = "2026-05-25T05:10:00.000Z" as ISODateTimeString;
const FIXTURE_REQUESTED_AT = "2026-05-25T05:15:00.000Z" as ISODateTimeString;
const FIXTURE_ORGANIZATION_ID = "org_rag_pipeline_handoff_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_pipeline_handoff_fixture" as UserId;

describe("rag clinical pipeline safe handoff projection", () => {
  test("projects a ready pipeline into enum count and hash only handoff metadata", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest());
    const projection = projectRagClinicalPipelineForSafeHandoff({
      pipelineResult: result,
      organizationId: FIXTURE_ORGANIZATION_ID,
      requestId: "rag_pipeline_handoff_fixture",
      surface: "admin",
    });

    assert.equal(projection.agent, "rag_clinical_pipeline");
    assert.equal(projection.surface, "admin");
    assert.equal(projection.handoffStatus, "safe_to_handoff");
    assert.equal(projection.handoffAllowed, true);
    assert.equal(projection.pipelineStatus, "ready_for_coordinator");
    assert.equal(projection.metadataStatus, "ready");
    assert.equal(projection.rankingStatus, "ready");
    assert.equal(projection.extractionStatus, "ready");
    assert.equal(projection.coordinatorPackageStatus, "ready_for_coordinator");
    assert.equal(projection.metadataRegistryEntryCount, 1);
    assert.equal(projection.retrievalResultCount, 1);
    assert.equal(projection.evidenceItemCount, 1);
    assert.equal(projection.citationCount, 1);
    assert.equal(projection.externalProviderCallDetected, false);
    assert.equal(projection.finalClinicalAnswerGeneratedDetected, false);
    assert.equal(projection.coordinatorPackageProjection?.status, "ready_for_coordinator");
    assert.ok(projection.requestIdHash);
    assert.deepEqual(projection.sourceFamilyCounts, [
      { sourceFamilyId: "pubmed_medline", count: 1 },
    ]);
    assert.equal(projection.stageProjections.length, 4);
    assertProjectionIsSafe(projection);
  });

  test("keeps metadata policy blocks as codes without leaking messages or request values", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      metadataRequest: {
        ...defaultMetadataRequest(),
        allowNetwork: true as false,
      },
    }));
    const projection = projectRagClinicalPipelineForSafeHandoff({
      pipelineResult: result,
      organizationId: FIXTURE_ORGANIZATION_ID,
      requestId: "rag_pipeline_handoff_fixture",
      surface: "coordinator_boundary",
    });

    assert.equal(projection.handoffAllowed, true);
    assert.equal(projection.pipelineStatus, "blocked_by_metadata_policy");
    assert.equal(projection.coordinatorPackageStatus, undefined);
    assert.equal(projection.coordinatorPackageProjection, undefined);
    assert.ok(
      projection.blockSignals.some(
        (signal) => signal.stage === "metadata" && signal.code === "network_not_allowed",
      ),
    );
    assert.ok(
      projection.blockSignals.some(
        (signal) =>
          signal.stage === "retrieval_ranking" &&
          signal.code === "metadata_result_not_ready",
      ),
    );
    assert.equal(projection.blockMessageIncluded, false);
    assert.equal(projection.requiredActionTextIncluded, false);
    assertProjectionIsSafe(projection);
  });

  test("preserves discovery-only status and counts without promoting it to evidence", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest({
      metadataProvider: "nlm_veterinary_discovery",
      metadataCandidates: [
        candidate(
          buildRegistryEntry({
            sourceFamilyId: "nlm_veterinary_science_search",
            sourceId: "source_pipeline_handoff_nlm_discovery_fixture",
            registryUse: "source_discovery_only",
            responseSourceType: undefined,
            citation: {
              title: "Synthetic handoff NLM query",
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
          ["feline triage"],
        ),
      ],
      metadataRequest: {
        provider: "nlm_veterinary_discovery",
        lookupKind: "query",
        lookupValue: "feline triage",
        requestedSourceFamilyIds: ["nlm_veterinary_science_search"],
        maxResults: 5,
        allowNetwork: false,
        allowPaidApi: false,
        allowFullText: false,
        rawResultLoggingAllowed: false,
      },
    }));
    const projection = projectRagClinicalPipelineForSafeHandoff({
      pipelineResult: result,
      organizationId: FIXTURE_ORGANIZATION_ID,
      requestId: "rag_pipeline_handoff_fixture",
    });

    assert.equal(projection.pipelineStatus, "discovery_only");
    assert.equal(projection.rankingStatus, "discovery_only");
    assert.equal(projection.extractionStatus, "discovery_only");
    assert.equal(projection.discoveryOnlyCandidateCount, 1);
    assert.equal(projection.skippedDiscoveryOnlySourceCount, 1);
    assert.equal(projection.evidenceItemCount, 0);
    assert.equal(projection.citationCount, 0);
    assert.deepEqual(projection.sourceFamilyCounts, [
      { sourceFamilyId: "nlm_veterinary_science_search", count: 1 },
    ]);
    assertProjectionIsSafe(projection);
  });

  test("blocks handoff when a forged pipeline result reports provider or final answer runtime", () => {
    const result = runProviderFreeRagClinicalPipeline(buildPipelineRequest());
    const forged = {
      ...result,
      providerFree: false as true,
      finalClinicalAnswerGenerated: true as false,
      externalProviderCalls: {
        ...noProviderCalls(),
        openai: true as false,
      },
    } satisfies RagClinicalPipelineResult;
    const projection = projectRagClinicalPipelineForSafeHandoff({
      pipelineResult: forged,
      organizationId: FIXTURE_ORGANIZATION_ID,
      requestId: "rag_pipeline_handoff_fixture",
    });

    assert.equal(projection.handoffStatus, "blocked_unsafe_pipeline_result");
    assert.equal(projection.handoffAllowed, false);
    assert.equal(projection.pipelineProviderFree, false);
    assert.equal(projection.unsafeRuntimeDetected, true);
    assert.equal(projection.externalProviderCallDetected, true);
    assert.equal(projection.finalClinicalAnswerGeneratedDetected, true);
    assert.deepEqual(projection.handoffBlockCodes, [
      "pipeline_not_provider_free",
      "external_provider_call_present",
      "final_clinical_answer_generated",
    ]);
    assertProjectionIsSafe(projection);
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
      queryTerms: ["canine", "handoff"],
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
    requestId: "rag_pipeline_handoff_fixture",
    kind: "clinical_evidence_query",
    sanitizedQuestion: "synthetic handoff question",
    queryTerms: ["canine", "handoff"],
    species: "canine",
    language: "pt-BR",
    requestedAt: FIXTURE_REQUESTED_AT,
    textCharacterCount: 28,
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
    lookupValue: "PMID-HANDOFF",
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
  lookupValues: readonly string[] = ["PMID-HANDOFF", "canine handoff"],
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
    sourceId: overrides.sourceId ?? "source_pubmed_handoff_fixture",
    registryUse: overrides.registryUse ?? "citation_source",
    responseSourceType: hasResponseSourceType
      ? overrides.responseSourceType
      : "scientific_literature",
    citation: overrides.citation ?? {
      title: "Synthetic handoff PubMed title",
      organizationOrJournal: "Synthetic Journal",
      yearOrVersion: "2026",
      pmid: "PMID-HANDOFF",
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
  projection: RagClinicalPipelineSafeHandoffProjection,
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
    "synthetic handoff question",
    "Synthetic handoff PubMed title",
    "Synthetic handoff NLM query",
    "PMID-HANDOFF",
    "source_pubmed_handoff_fixture",
    "source_pipeline_handoff_nlm_discovery_fixture",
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
