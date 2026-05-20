import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  createRagClinicalSafeMetadata,
  evaluateRagClinicalSourcePolicy,
  projectRagClinicalCoordinatorPackageForSafeSurface,
  runRagClinicalAgent,
} from "../../src/modules/agents/rag-clinical/index.js";
import { SAFE_METADATA_UNSAFE_STRING_REDACTION } from "../../src/modules/core/safe-metadata.js";
import type {
  RagClinicalAgentInput,
  RagClinicalDocumentPermission,
  RagClinicalEvidenceItem,
  RagClinicalRetrievalResult,
  RagClinicalSourcePolicyBlockCode,
  RagClinicalSourcePolicyDecision,
  RagClinicalSourcePolicyInput,
  RagClinicalSourcePolicyWarningCode,
} from "../../src/modules/agents/rag-clinical/index.js";
import type { SourceReference } from "../../src/modules/core/source-types.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const FIXTURE_ORGANIZATION_ID = "org_rag_policy_fixture" as OrganizationId;
const OTHER_ORGANIZATION_ID = "org_rag_policy_other_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_policy_fixture" as UserId;
const FIXTURE_REQUESTED_AT = "2026-05-19T12:00:00.000Z" as ISODateTimeString;

describe("rag clinical source policy", () => {
  test("allows and marks a scientific source with usable citation as citable", () => {
    const source = buildRetrievalSource({
      sourceId: "source_scientific_citable_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic scientific source title",
        citation: "Synthetic Citation Fixture 2026",
        evidenceStrength: "strong",
      }),
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({ retrievalResults: [source] }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow");
    assert.deepEqual(decision.blocks, []);
    assert.deepEqual(decision.allowedSourceIds, [source.sourceId]);
    assert.deepEqual(decision.excludedSourceIds, []);
    assert.deepEqual(decision.citableSourceIds, [source.sourceId]);
    assertHasWarning(decision, "retrieval_result_without_evidence");
  });

  test("blocks a citable source without title, citation, or locator metadata", () => {
    const source = buildRetrievalSource({
      sourceId: "source_scientific_missing_citation_fixture",
      reference: buildReference({
        type: "scientific_literature",
        evidenceStrength: "moderate",
      }),
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({ retrievalResults: [source] }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_missing_citation");
    assertHasBlock(decision, "citation_required_but_missing");
    assert.deepEqual(decision.allowedSourceIds, []);
    assert.deepEqual(decision.excludedSourceIds, [source.sourceId]);
    assert.deepEqual(decision.citableSourceIds, []);
  });

  test("blocks and excludes a user document from another organization", () => {
    const source = buildRetrievalSource({
      sourceId: "source_cross_org_user_document_fixture",
      reference: buildReference({
        type: "user_document",
        title: "Synthetic tenant document title",
        documentId: "doc_cross_org_fixture",
        evidenceStrength: "unknown",
      }),
      access: {
        organizationId: OTHER_ORGANIZATION_ID,
        documentId: "doc_cross_org_fixture",
        permittedByUpstreamPolicy: true,
        rawContentIncluded: false,
      },
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        retrievalResults: [source],
        documentPermissions: {
          ...buildDocumentPermissions(),
          allowedDocumentIds: ["doc_cross_org_fixture"],
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_document_permission");
    assertHasBlock(decision, "cross_organization_document_blocked");
    assert.deepEqual(decision.allowedSourceIds, []);
    assert.deepEqual(decision.excludedSourceIds, [source.sourceId]);
    assert.equal(decision.citableSourceIds.includes(source.sourceId), false);
  });

  test("blocks evidence that cites an absent source id", () => {
    const evidence = buildEvidenceItem({
      evidenceId: "evidence_absent_source_fixture",
      bucket: "scientific_evidence",
      sourceType: "scientific_literature",
      citedSourceIds: ["source_absent_fixture"],
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({ evidenceCandidates: [evidence] }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_missing_citation");
    assertHasBlock(decision, "cited_source_absent");
    assert.deepEqual(decision.evidenceCitedSourceIds, ["source_absent_fixture"]);
    assert.deepEqual(decision.citableSourceIds, []);
  });

  test("blocks model inference citations and keeps inference warning separate", () => {
    const source = buildRetrievalSource({
      sourceId: "source_scientific_for_inference_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic scientific source title",
        citation: "Synthetic Citation Fixture 2026",
        evidenceStrength: "moderate",
      }),
    });
    const inference = buildEvidenceItem({
      evidenceId: "evidence_model_inference_fixture",
      bucket: "model_inference",
      sourceType: "model_inference",
      clinicalUse: "model_inference_only",
      evidenceStrength: "not_applicable",
      citedSourceIds: [source.sourceId],
      requiresCitation: false,
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        retrievalResults: [source],
        evidenceCandidates: [inference],
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_source_integrity");
    assertHasBlock(decision, "model_inference_must_not_cite_sources");
    assertHasWarning(decision, "model_inference_only");
    assert.deepEqual(decision.evidenceCitedSourceIds, [source.sourceId]);
  });
});

describe("rag clinical agent packaging", () => {
  test("returns ready_for_coordinator with citations, provenance, and no external provider calls", () => {
    const source = buildRetrievalSource({
      sourceId: "source_ready_scientific_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic scientific source title",
        citation: "Synthetic Citation Fixture 2026",
        evidenceStrength: "strong",
      }),
      relevanceScore: 0.91,
      matchedQueryTerms: ["synthetic", "fixture"],
    });
    const evidence = buildEvidenceItem({
      evidenceId: "evidence_ready_scientific_fixture",
      bucket: "scientific_evidence",
      sourceType: "scientific_literature",
      citedSourceIds: [source.sourceId],
      evidenceStrength: "strong",
    });

    const result = runRagClinicalAgent(buildAgentInput({
      retrievalResults: [source],
      evidenceCandidates: [evidence],
    }));

    assert.equal(result.status, "ready_for_coordinator");
    assert.equal(result.retrieval.status, "provided_by_upstream_contract");
    assert.equal(result.retrieval.retrievalExecutedHere, false);
    assert.deepEqual(result.retrieval.allowedSourceIds, [source.sourceId]);
    assert.deepEqual(result.retrieval.excludedSourceIds, []);
    assert.equal(result.citations.length, 1);
    assert.equal(result.citations[0]?.sourceId, source.sourceId);
    assert.equal(result.citations[0]?.label, "Synthetic Citation Fixture 2026");
    assert.deepEqual(result.provenance.references, [source.reference]);
    assert.equal(result.provenance.primarySourceType, "scientific_literature");
    assert.equal(result.provenance.includesModelInference, false);
    assert.deepEqual(result.externalProviderCalls, {
      openai: false,
      llm: false,
      pubmed: false,
      embeddings: false,
      vectorDb: false,
      database: false,
      storage: false,
      network: false,
      whatsapp: false,
    });
    assert.equal(result.generatedClinicalFinalText, false);
    assert.equal(result.safeLog.rawContentIncluded, false);
    assert.equal(result.safeLog.citationCount, 1);
    assert.equal(result.safeLog.metadataRedacted.agent, "rag_clinical");
    assert.match(result.safeLog.requestIdHash ?? "", /^qvhash_v1_request_/);
    const metadataRequestIdHash = result.safeLog.metadataRedacted.requestIdHash;
    if (typeof metadataRequestIdHash !== "string") {
      assert.fail("Expected RAG safe metadata to expose a requestIdHash string.");
    }
    assert.match(metadataRequestIdHash, /^qvhash_v1_request_/);
    assert.deepEqual(
      result.safeLog.sourceIdHashes.map((hash) => hash.startsWith("qvhash_v1_source_")),
      [true],
    );
    assert.deepEqual(
      result.safeLog.evidenceIdHashes.map((hash) => hash.startsWith("qvhash_v1_evidence_")),
      [true],
    );
    assert.equal(result.safeLog.metadataRedacted.sourceHashCount, 1);
    assert.equal(result.safeLog.metadataRedacted.documentHashCount, 0);
    assert.equal(result.safeLog.metadataRedacted.evidenceHashCount, 1);
    assert.equal(result.safeLog.metadataRedacted.retrievalStatus, "provided_by_upstream_contract");
    assert.equal(result.safeLog.metadataRedacted.retrievalResultCount, 1);
    assert.equal(result.safeLog.metadataRedacted.scientificEvidenceCount, 1);
    assert.equal(result.safeLog.metadataRedacted.rawContentIncluded, false);
    const serializedSafeLog = JSON.stringify(result.safeLog);
    assert.equal(serializedSafeLog.includes("rag_clinical_policy_fixture"), false);
    assert.equal(serializedSafeLog.includes(source.sourceId), false);
    assert.equal(serializedSafeLog.includes(evidence.evidenceId), false);
    assert.equal(serializedSafeLog.includes("Synthetic sanitized"), false);
  });

  test("returns no_sources_available and requires declaring no reliable RAG source", () => {
    const result = runRagClinicalAgent(buildAgentInput({
      retrievalResults: [],
      evidenceCandidates: [],
    }));

    assert.equal(result.status, "no_sources_available");
    assert.equal(result.retrieval.status, "empty");
    assert.equal(result.sourcePolicy.allowed, true);
    assert.equal(result.sourcePolicy.outcome, "no_sources_available");
    assert.deepEqual(result.sourcePolicy.requiredActions, [
      "Declare that no reliable RAG source was available before any coordinator synthesis.",
    ]);
    assert.deepEqual(result.citations, []);
    assert.equal(result.provenance.primarySourceType, "model_inference");
    assert.equal(result.provenance.references.length, 0);
    assert.ok(
      result.provenance.notes.includes("No validated citation is available in this RAG package."),
    );
    assert.deepEqual(result.externalProviderCalls, {
      openai: false,
      llm: false,
      pubmed: false,
      embeddings: false,
      vectorDb: false,
      database: false,
      storage: false,
      network: false,
      whatsapp: false,
    });
  });

  test("projects coordinator package into safe surface without raw RAG identifiers or source text", () => {
    const source = buildRetrievalSource({
      sourceId: "source_projection_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic projection title should not appear",
        citation: "Synthetic Projection Citation 2026 should not appear",
        url: "https://unsafe-rag-source.example/article",
        documentId: "doc_projection_fixture",
        evidenceStrength: "moderate",
      }),
      matchedQueryTerms: ["projection", "fixture"],
    });
    const evidence = buildEvidenceItem({
      evidenceId: "evidence_projection_fixture",
      bucket: "scientific_evidence",
      sourceType: "scientific_literature",
      citedSourceIds: [source.sourceId],
      sanitizedFinding: "SYNTHETIC_FINDING_SHOULD_NOT_APPEAR",
    });
    const result = runRagClinicalAgent(buildAgentInput({
      retrievalResults: [source],
      evidenceCandidates: [evidence],
    }));

    const projection = projectRagClinicalCoordinatorPackageForSafeSurface({
      coordinatorPackage: result,
      organizationId: FIXTURE_ORGANIZATION_ID,
      surface: "support",
    });
    const serialized = JSON.stringify(projection);

    assert.equal(projection.safeForDurableSurface, true);
    assert.equal(projection.surface, "support");
    assert.equal(projection.organizationScoped, true);
    assert.equal(projection.queryTextIncluded, false);
    assert.equal(projection.matchedQueryTermsIncluded, false);
    assert.equal(projection.sanitizedExcerptIncluded, false);
    assert.equal(projection.sanitizedFindingIncluded, false);
    assert.equal(projection.citationLabelIncluded, false);
    assert.equal(projection.sourceReferenceIncluded, false);
    assert.equal(projection.rawContentIncluded, false);
    assert.equal(projection.providerBacked, false);
    assert.match(projection.requestIdHash ?? "", /^qvhash_v1_request_/);
    assert.deepEqual(
      projection.citationProjections.map((citation) => ({
        sourceHash: citation.sourceIdHash?.startsWith("qvhash_v1_source_"),
        labelPresent: citation.citationLabelPresent,
        locatorPresent: citation.locatorPresent,
        rawReferenceIncluded: citation.rawReferenceIncluded,
      })),
      [
        {
          sourceHash: true,
          labelPresent: true,
          locatorPresent: true,
          rawReferenceIncluded: false,
        },
      ],
    );
    assert.equal(serialized.includes(source.sourceId), false);
    assert.equal(serialized.includes(evidence.evidenceId), false);
    assert.equal(serialized.includes("doc_projection_fixture"), false);
    assert.equal(serialized.includes("unsafe-rag-source.example"), false);
    assert.equal(serialized.includes("Synthetic projection title should not appear"), false);
    assert.equal(serialized.includes("Synthetic Projection Citation 2026 should not appear"), false);
    assert.equal(serialized.includes("SYNTHETIC_FINDING_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("Synthetic sanitized excerpt."), false);
    assert.equal(serialized.includes("synthetic fixture question"), false);
    assert.equal(serialized.includes("projection"), false);
  });

  test("omits safe surface hashes when no trusted organization scope is provided", () => {
    const source = buildRetrievalSource({
      sourceId: "source_projection_without_tenant_fixture",
      reference: buildReference({
        type: "user_document",
        title: "Synthetic tenant document should not appear",
        documentId: "doc_projection_without_tenant_fixture",
        evidenceStrength: "unknown",
      }),
      access: {
        organizationId: FIXTURE_ORGANIZATION_ID,
        documentId: "doc_projection_without_tenant_fixture",
        permittedByUpstreamPolicy: true,
        rawContentIncluded: false,
      },
    });
    const evidence = buildEvidenceItem({
      evidenceId: "evidence_projection_without_tenant_fixture",
      bucket: "user_document",
      sourceType: "user_document",
      clinicalUse: "user_document_context_only",
      evidenceStrength: "unknown",
      citedSourceIds: [source.sourceId],
    });
    const result = runRagClinicalAgent(buildAgentInput({
      documentPermissions: {
        ...buildDocumentPermissions(),
        allowedDocumentIds: ["doc_projection_without_tenant_fixture"],
      },
      retrievalResults: [source],
      evidenceCandidates: [evidence],
    }));

    const projection = projectRagClinicalCoordinatorPackageForSafeSurface({
      coordinatorPackage: result,
      surface: "audit",
    });
    const serialized = JSON.stringify(projection);

    assert.equal(projection.organizationScoped, false);
    assert.equal(projection.requestIdHash, undefined);
    assert.deepEqual(projection.sourceIdHashes, []);
    assert.deepEqual(projection.documentIdHashes, []);
    assert.deepEqual(projection.evidenceIdHashes, []);
    assert.equal(projection.citationProjections[0]?.sourceIdHash, undefined);
    assert.equal(serialized.includes(source.sourceId), false);
    assert.equal(serialized.includes(evidence.evidenceId), false);
    assert.equal(serialized.includes("doc_projection_without_tenant_fixture"), false);
    assert.equal(serialized.includes("Synthetic tenant document should not appear"), false);
  });

  test("central RAG safe metadata redacts unsafe allowed values and drops source content", () => {
    const metadata = createRagClinicalSafeMetadata({
      agent: "rag_clinical",
      status: "https://unsafe.example/status",
      requestId: "https://unsafe.example/request-id",
      requestIdHash: "https://unsafe.example/request-id-hash",
      requesterProfile: "veterinarian",
      retrievalResultCount: 1,
      citationCount: 1,
      sourceHashCount: 1,
      documentHashCount: 1,
      evidenceHashCount: 1,
      sourcePolicyAllowed: true,
      sanitizedQuestion: "SYNTHETIC_QUERY_SHOULD_NOT_APPEAR",
      sanitizedExcerpt: "SYNTHETIC_CHUNK_SHOULD_NOT_APPEAR",
      chunkText: "SYNTHETIC_CHUNK_TEXT_SHOULD_NOT_APPEAR",
      promptInjectionText: "SYNTHETIC_PROMPT_SHOULD_NOT_APPEAR",
      sourceUrl: "https://unsafe.example/article",
      documentId: "doc_private_fixture",
    });
    const serialized = JSON.stringify(metadata);

    assert.equal(metadata.status, SAFE_METADATA_UNSAFE_STRING_REDACTION);
    assert.equal("requestId" in metadata, false);
    assert.equal(metadata.requestIdHash, SAFE_METADATA_UNSAFE_STRING_REDACTION);
    assert.equal(metadata.retrievalResultCount, 1);
    assert.equal(metadata.citationCount, 1);
    assert.equal(metadata.sourceHashCount, 1);
    assert.equal(metadata.documentHashCount, 1);
    assert.equal(metadata.evidenceHashCount, 1);
    assert.equal(metadata.sourcePolicyAllowed, true);
    assert.equal(serialized.includes("SYNTHETIC_QUERY_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_CHUNK_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_CHUNK_TEXT_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_PROMPT_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("unsafe.example/article"), false);
    assert.equal(serialized.includes("doc_private_fixture"), false);
  });
});

function buildAgentInput(
  overrides: Partial<
    Pick<
      RagClinicalAgentInput,
      "documentPermissions" | "retrievalResults" | "evidenceCandidates"
    >
  > = {},
): RagClinicalAgentInput {
  return {
    query: {
      requestId: "rag_clinical_policy_fixture",
      kind: "clinical_evidence_query",
      sanitizedQuestion: "synthetic fixture question",
      queryTerms: ["synthetic", "fixture"],
      species: "synthetic species",
      language: "pt-BR",
      requestedAt: FIXTURE_REQUESTED_AT,
      textCharacterCount: 26,
      rawContentLoggingAllowed: false,
    },
    requester: {
      userId: FIXTURE_USER_ID,
      kind: "veterinarian",
      verificationStatus: "verified",
      mode: "professional_support",
    },
    documentPermissions: overrides.documentPermissions ?? buildDocumentPermissions(),
    retrievalResults: overrides.retrievalResults ?? [],
    evidenceCandidates: overrides.evidenceCandidates ?? [],
  };
}

function buildPolicyInput(
  overrides: Partial<
    Pick<
      RagClinicalAgentInput,
      "documentPermissions" | "retrievalResults" | "evidenceCandidates"
    >
  > = {},
): RagClinicalSourcePolicyInput {
  const input = buildAgentInput({
    retrievalResults: overrides.retrievalResults,
    evidenceCandidates: overrides.evidenceCandidates,
  });

  return {
    query: input.query,
    requester: input.requester,
    documentPermissions: overrides.documentPermissions ?? input.documentPermissions,
    retrievalResults: input.retrievalResults ?? [],
    evidenceItems: input.evidenceCandidates ?? [],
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

function buildReference(overrides: Partial<SourceReference> = {}): SourceReference {
  return {
    type: "scientific_literature",
    evidenceStrength: "moderate",
    ...overrides,
  };
}

function buildRetrievalSource(
  overrides: Partial<RagClinicalRetrievalResult> & Pick<RagClinicalRetrievalResult, "sourceId">,
): RagClinicalRetrievalResult {
  return {
    sourceId: overrides.sourceId,
    reference: overrides.reference ?? buildReference(),
    relevanceScore: overrides.relevanceScore,
    matchedQueryTerms: overrides.matchedQueryTerms,
    sanitizedExcerpt: "Synthetic sanitized excerpt.",
    excerptCharacterCount: 28,
    access: overrides.access ?? {
      organizationId: FIXTURE_ORGANIZATION_ID,
      documentId: overrides.reference?.documentId,
      permittedByUpstreamPolicy: true,
      rawContentIncluded: false,
    },
  };
}

function buildEvidenceItem(
  overrides: Pick<
    RagClinicalEvidenceItem,
    "bucket" | "citedSourceIds" | "evidenceId" | "sourceType"
  > &
    Partial<RagClinicalEvidenceItem>,
): RagClinicalEvidenceItem {
  return {
    evidenceId: overrides.evidenceId,
    bucket: overrides.bucket,
    sourceType: overrides.sourceType,
    clinicalUse: overrides.clinicalUse ?? "background_evidence_only",
    sanitizedFinding: "Synthetic sanitized finding.",
    evidenceStrength: overrides.evidenceStrength ?? "moderate",
    citedSourceIds: overrides.citedSourceIds,
    requiresCitation: overrides.requiresCitation ?? true,
    requiresVeterinarianValidation: true,
    limitations: overrides.limitations ?? ["Synthetic limitation fixture."],
  };
}

function assertHasBlock(
  decision: RagClinicalSourcePolicyDecision,
  code: RagClinicalSourcePolicyBlockCode,
): void {
  assert.ok(
    decision.blocks.some((block) => block.code === code),
    `Expected block ${code}; got ${decision.blocks.map((block) => block.code).join(", ")}`,
  );
}

function assertHasWarning(
  decision: RagClinicalSourcePolicyDecision,
  code: RagClinicalSourcePolicyWarningCode,
): void {
  assert.ok(
    decision.warnings.some((warning) => warning.code === code),
    `Expected warning ${code}; got ${decision.warnings.map((warning) => warning.code).join(", ")}`,
  );
}
