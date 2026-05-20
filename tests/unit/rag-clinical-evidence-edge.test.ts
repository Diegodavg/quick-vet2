import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  evaluateRagClinicalSourcePolicy,
  runRagClinicalAgent,
} from "../../src/modules/agents/rag-clinical/index.js";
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

const FIXTURE_ORGANIZATION_ID = "org_rag_edge_fixture" as OrganizationId;
const OTHER_ORGANIZATION_ID = "org_rag_edge_other_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_rag_edge_fixture" as UserId;
const FIXTURE_REQUESTED_AT = "2026-05-19T12:30:00.000Z" as ISODateTimeString;

describe("rag clinical evidence edge policy", () => {
  test("allows weak and unknown scientific evidence when each source remains citable", () => {
    const weakSource = buildRetrievalSource({
      sourceId: "source_weak_scientific_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic weak evidence title",
        citation: "Synthetic Weak Citation 2026",
        evidenceStrength: "weak",
      }),
    });
    const unknownSource = buildRetrievalSource({
      sourceId: "source_unknown_scientific_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic unknown evidence title",
        citation: "Synthetic Unknown Citation 2026",
        evidenceStrength: "unknown",
      }),
    });
    const evidence = buildEvidenceItem({
      evidenceId: "evidence_weak_unknown_fixture",
      bucket: "scientific_evidence",
      sourceType: "scientific_literature",
      evidenceStrength: "weak",
      citedSourceIds: [weakSource.sourceId, unknownSource.sourceId],
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        retrievalResults: [weakSource, unknownSource],
        evidenceCandidates: [evidence],
      }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow");
    assert.deepEqual(decision.blocks, []);
    assert.deepEqual(decision.allowedSourceIds, [weakSource.sourceId, unknownSource.sourceId]);
    assert.deepEqual(decision.citableSourceIds, [weakSource.sourceId, unknownSource.sourceId]);
    assertHasWarning(decision, "weak_or_unknown_evidence", weakSource.sourceId);
    assertHasWarning(decision, "weak_or_unknown_evidence", unknownSource.sourceId);
  });

  test("keeps practical cases separate from scientific evidence in the agent package", () => {
    const scientificSource = buildRetrievalSource({
      sourceId: "source_scientific_case_edge_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic scientific title",
        citation: "Synthetic Scientific Citation 2026",
        evidenceStrength: "moderate",
      }),
    });
    const practicalCaseSource = buildRetrievalSource({
      sourceId: "source_practical_case_edge_fixture",
      reference: buildReference({
        type: "field_case",
        title: "Synthetic practical case title",
        citation: "Synthetic Practical Case 2026",
        evidenceStrength: "weak",
      }),
    });
    const scientificEvidence = buildEvidenceItem({
      evidenceId: "evidence_scientific_case_edge_fixture",
      bucket: "scientific_evidence",
      sourceType: "scientific_literature",
      citedSourceIds: [scientificSource.sourceId],
    });
    const practicalEvidence = buildEvidenceItem({
      evidenceId: "evidence_practical_case_edge_fixture",
      bucket: "practical_case",
      sourceType: "field_case",
      clinicalUse: "case_comparison_only",
      evidenceStrength: "weak",
      citedSourceIds: [practicalCaseSource.sourceId],
    });

    const result = runRagClinicalAgent(
      buildAgentInput({
        retrievalResults: [scientificSource, practicalCaseSource],
        evidenceCandidates: [scientificEvidence, practicalEvidence],
      }),
    );

    assert.equal(result.status, "ready_for_coordinator");
    assert.deepEqual(result.evidence.scientificEvidence.map((item) => item.evidenceId), [
      scientificEvidence.evidenceId,
    ]);
    assert.deepEqual(result.evidence.practicalCases.map((item) => item.evidenceId), [
      practicalEvidence.evidenceId,
    ]);
    assert.equal(result.evidence.itemCountByBucket.scientific_evidence, 1);
    assert.equal(result.evidence.itemCountByBucket.practical_case, 1);
    assert.ok(
      result.provenance.notes.includes("Practical cases are context only and not scientific evidence."),
    );
    assert.equal(result.provenance.primarySourceType, "scientific_literature");
    assert.deepEqual(
      result.citations.map((citation) => citation.bucket),
      ["scientific_evidence", "practical_case"],
    );
    assertNoExternalProviderCalls(result.externalProviderCalls);
    assertHasWarning(result.sourcePolicy, "weak_or_unknown_evidence", practicalCaseSource.sourceId);
  });

  test("treats conversation history as context warning without scientific citation", () => {
    const conversationSource = buildRetrievalSource({
      sourceId: "source_conversation_history_edge_fixture",
      reference: buildReference({
        type: "conversation_history",
        title: "Synthetic prior conversation context",
        evidenceStrength: "unknown",
      }),
    });
    const conversationContext = buildEvidenceItem({
      evidenceId: "evidence_conversation_history_edge_fixture",
      bucket: "conversation_context",
      sourceType: "conversation_history",
      clinicalUse: "conversation_context_only",
      evidenceStrength: "unknown",
      citedSourceIds: [conversationSource.sourceId],
      requiresCitation: false,
    });

    const result = runRagClinicalAgent(
      buildAgentInput({
        retrievalResults: [conversationSource],
        evidenceCandidates: [conversationContext],
      }),
    );

    assert.equal(result.status, "ready_for_coordinator");
    assert.deepEqual(result.sourcePolicy.blocks, []);
    assertHasWarning(
      result.sourcePolicy,
      "conversation_history_is_context_not_evidence",
      conversationSource.sourceId,
    );
    assertHasWarning(result.sourcePolicy, "weak_or_unknown_evidence", conversationSource.sourceId);
    assert.deepEqual(result.sourcePolicy.citableSourceIds, []);
    assert.deepEqual(result.citations, []);
    assert.deepEqual(result.evidence.conversationContext, [conversationContext]);
    assert.equal(result.provenance.primarySourceType, "model_inference");
    assert.deepEqual(result.provenance.references, []);
    assertNoExternalProviderCalls(result.externalProviderCalls);
  });

  test("allows user documents only when allowlist and organization match, with permission provenance note", () => {
    const userDocumentSource = buildRetrievalSource({
      sourceId: "source_user_document_allowed_edge_fixture",
      reference: buildReference({
        type: "user_document",
        title: "Synthetic allowed tenant document",
        documentId: "doc_allowed_edge_fixture",
        evidenceStrength: "unknown",
      }),
      access: {
        organizationId: FIXTURE_ORGANIZATION_ID,
        documentId: "doc_allowed_edge_fixture",
        permittedByUpstreamPolicy: true,
        rawContentIncluded: false,
      },
    });
    const userDocumentEvidence = buildEvidenceItem({
      evidenceId: "evidence_user_document_allowed_edge_fixture",
      bucket: "user_document",
      sourceType: "user_document",
      clinicalUse: "user_document_context_only",
      evidenceStrength: "unknown",
      citedSourceIds: [userDocumentSource.sourceId],
    });

    const result = runRagClinicalAgent(
      buildAgentInput({
        documentPermissions: buildDocumentPermissions({
          allowedDocumentIds: ["doc_allowed_edge_fixture"],
        }),
        retrievalResults: [userDocumentSource],
        evidenceCandidates: [userDocumentEvidence],
      }),
    );

    assert.equal(result.status, "ready_for_coordinator");
    assert.equal(result.sourcePolicy.allowed, true);
    assert.deepEqual(result.sourcePolicy.blocks, []);
    assert.deepEqual(result.sourcePolicy.citableSourceIds, [userDocumentSource.sourceId]);
    assert.equal(result.citations[0]?.sourceType, "user_document");
    assert.deepEqual(result.evidence.userDocuments, [userDocumentEvidence]);
    assert.ok(
      result.provenance.notes.includes(
        "User document context depends on server-side tenant and document permission.",
      ),
    );
    assertNoExternalProviderCalls(result.externalProviderCalls);
    assertHasWarning(result.sourcePolicy, "weak_or_unknown_evidence", userDocumentSource.sourceId);
  });

  test("blocks user documents from the same organization when explicit allowlist is missing", () => {
    const userDocumentSource = buildRetrievalSource({
      sourceId: "source_user_document_not_allowlisted_edge_fixture",
      reference: buildReference({
        type: "user_document",
        title: "Synthetic non allowlisted tenant document",
        documentId: "doc_not_allowlisted_edge_fixture",
        evidenceStrength: "unknown",
      }),
      access: {
        organizationId: FIXTURE_ORGANIZATION_ID,
        documentId: "doc_not_allowlisted_edge_fixture",
        permittedByUpstreamPolicy: true,
        rawContentIncluded: false,
      },
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        retrievalResults: [userDocumentSource],
        evidenceCandidates: [
          buildEvidenceItem({
            evidenceId: "evidence_user_document_not_allowlisted_edge_fixture",
            bucket: "user_document",
            sourceType: "user_document",
            clinicalUse: "user_document_context_only",
            evidenceStrength: "unknown",
            citedSourceIds: [userDocumentSource.sourceId],
          }),
        ],
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_document_permission");
    assertHasBlock(decision, "document_not_explicitly_allowed", userDocumentSource.sourceId);
    assert.deepEqual(decision.allowedSourceIds, []);
    assert.deepEqual(decision.excludedSourceIds, [userDocumentSource.sourceId]);
  });

  test("blocks user document access when the bucket organization does not match", () => {
    const userDocumentSource = buildRetrievalSource({
      sourceId: "source_user_document_bucket_mismatch_edge_fixture",
      reference: buildReference({
        type: "user_document",
        title: "Synthetic cross organization document",
        documentId: "doc_cross_bucket_edge_fixture",
        evidenceStrength: "unknown",
      }),
      access: {
        organizationId: OTHER_ORGANIZATION_ID,
        documentId: "doc_cross_bucket_edge_fixture",
        permittedByUpstreamPolicy: true,
        rawContentIncluded: false,
      },
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        documentPermissions: buildDocumentPermissions({
          allowedDocumentIds: ["doc_cross_bucket_edge_fixture"],
        }),
        retrievalResults: [userDocumentSource],
        evidenceCandidates: [
          buildEvidenceItem({
            evidenceId: "evidence_user_document_cross_org_edge_fixture",
            bucket: "user_document",
            sourceType: "user_document",
            clinicalUse: "user_document_context_only",
            evidenceStrength: "unknown",
            citedSourceIds: [userDocumentSource.sourceId],
          }),
        ],
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_document_permission");
    assertHasBlock(decision, "cross_organization_document_blocked", userDocumentSource.sourceId);
    assert.deepEqual(decision.allowedSourceIds, []);
    assert.deepEqual(decision.excludedSourceIds, [userDocumentSource.sourceId]);
  });

  test("blocks evidence when declared bucket does not match the source bucket", () => {
    const scientificSource = buildRetrievalSource({
      sourceId: "source_bucket_mismatch_scientific_edge_fixture",
      reference: buildReference({
        type: "scientific_literature",
        title: "Synthetic bucket mismatch source",
        citation: "Synthetic Bucket Mismatch Citation 2026",
        evidenceStrength: "moderate",
      }),
    });
    const mismatchedEvidence = buildEvidenceItem({
      evidenceId: "evidence_bucket_mismatch_edge_fixture",
      bucket: "practical_case",
      sourceType: "scientific_literature",
      citedSourceIds: [scientificSource.sourceId],
    });

    const decision = evaluateRagClinicalSourcePolicy(
      buildPolicyInput({
        retrievalResults: [scientificSource],
        evidenceCandidates: [mismatchedEvidence],
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "block_source_integrity");
    assertHasBlock(decision, "source_bucket_mismatch", scientificSource.sourceId);
    assert.deepEqual(decision.excludedSourceIds, [scientificSource.sourceId]);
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
      requestId: "rag_clinical_edge_fixture",
      kind: "clinical_evidence_query",
      sanitizedQuestion: "synthetic edge fixture question",
      queryTerms: ["synthetic", "edge", "fixture"],
      species: "synthetic species",
      language: "pt-BR",
      requestedAt: FIXTURE_REQUESTED_AT,
      textCharacterCount: 31,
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
    documentPermissions: overrides.documentPermissions,
    retrievalResults: overrides.retrievalResults,
    evidenceCandidates: overrides.evidenceCandidates,
  });

  return {
    query: input.query,
    requester: input.requester,
    documentPermissions: input.documentPermissions,
    retrievalResults: input.retrievalResults ?? [],
    evidenceItems: input.evidenceCandidates ?? [],
  };
}

function buildDocumentPermissions(
  overrides: Partial<RagClinicalDocumentPermission> = {},
): RagClinicalDocumentPermission {
  return {
    organizationId: FIXTURE_ORGANIZATION_ID,
    userDocumentsAllowed: true,
    allowedDocumentIds: [],
    deniedDocumentIds: [],
    allowCrossOrganizationDocuments: false,
    requireExplicitDocumentAllowList: true,
    permissionSource: "test_fixture",
    ...overrides,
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
  sourceId?: string,
): void {
  assert.ok(
    decision.blocks.some(
      (block) => block.code === code && (sourceId === undefined || block.sourceId === sourceId),
    ),
    `Expected block ${code}; got ${decision.blocks.map((block) => block.code).join(", ")}`,
  );
}

function assertHasWarning(
  decision: RagClinicalSourcePolicyDecision,
  code: RagClinicalSourcePolicyWarningCode,
  sourceId?: string,
): void {
  assert.ok(
    decision.warnings.some(
      (warning) =>
        warning.code === code && (sourceId === undefined || warning.sourceId === sourceId),
    ),
    `Expected warning ${code}; got ${decision.warnings.map((warning) => warning.code).join(", ")}`,
  );
}

function assertNoExternalProviderCalls(
  calls: ReturnType<typeof runRagClinicalAgent>["externalProviderCalls"],
): void {
  assert.deepEqual(calls, {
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
}
