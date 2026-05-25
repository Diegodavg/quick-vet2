import type {
  EvidenceStrength,
  ResponseProvenance,
  ResponseSourceType,
  SourceReference,
} from "../../core/source-types.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
  UserProfileKind,
  VerificationStatus,
} from "../../core/types.js";
import type { SafeMetadata } from "../../core/safe-metadata.js";
import type { TenantScopedReferenceHash } from "../../core/tenant-scoped-hash.js";

export type RagClinicalAgentVersion = "phase_5_rag_clinical_contracts";

export type RagClinicalRequestKind =
  | "clinical_evidence_query"
  | "guideline_lookup"
  | "case_context_lookup"
  | "user_document_lookup"
  | "mixed_source_review";

export type RagClinicalProfileMode =
  | "professional_support"
  | "educational_support"
  | "operational_triage";

export type RagClinicalEvidenceBucket =
  | "scientific_evidence"
  | "veterinary_guideline"
  | "practical_case"
  | "user_document"
  | "conversation_context"
  | "model_inference";

export type RagClinicalUse =
  | "background_evidence_only"
  | "guideline_context"
  | "case_comparison_only"
  | "user_document_context_only"
  | "conversation_context_only"
  | "model_inference_only";

export type RagClinicalRetrievalStatus =
  | "not_executed_provider_free"
  | "provided_by_upstream_contract"
  | "empty"
  | "blocked_by_source_policy";

export type RagClinicalPackageStatus =
  | "ready_for_coordinator"
  | "blocked_by_source_policy"
  | "needs_evidence_extraction"
  | "no_sources_available";

export type RagClinicalSourcePolicyOutcome =
  | "allow"
  | "no_sources_available"
  | "block_missing_citation"
  | "block_document_permission"
  | "block_source_integrity";

export type RagClinicalSourcePolicyBlockCode =
  | "cited_source_absent"
  | "citation_required_but_missing"
  | "evidence_requires_citation"
  | "source_bucket_mismatch"
  | "model_inference_must_not_cite_sources"
  | "user_document_not_allowed"
  | "user_document_missing_document_id"
  | "document_not_explicitly_allowed"
  | "document_explicitly_denied"
  | "cross_organization_document_blocked";

export type RagClinicalSourcePolicyWarningCode =
  | "retrieval_result_without_evidence"
  | "model_inference_only"
  | "conversation_history_is_context_not_evidence"
  | "weak_or_unknown_evidence";

export interface RagClinicalQuery {
  readonly requestId: string;
  readonly kind: RagClinicalRequestKind;
  readonly sanitizedQuestion?: string;
  readonly queryTerms?: readonly string[];
  readonly species?: string;
  readonly language?: string;
  readonly requestedAt?: ISODateTimeString;
  readonly textCharacterCount: number;
  readonly rawContentLoggingAllowed: false;
}

export interface RagClinicalRequesterProfile {
  readonly userId?: UserId;
  readonly kind: UserProfileKind;
  readonly verificationStatus?: VerificationStatus;
  readonly mode: RagClinicalProfileMode;
}

export interface RagClinicalDocumentPermission {
  readonly organizationId?: OrganizationId;
  readonly userDocumentsAllowed: boolean;
  readonly allowedDocumentIds: readonly string[];
  readonly deniedDocumentIds?: readonly string[];
  readonly allowCrossOrganizationDocuments: false;
  readonly requireExplicitDocumentAllowList: boolean;
  readonly permissionSource: "server_policy" | "coordinator_snapshot" | "test_fixture";
}

export interface RagClinicalSourceAccess {
  readonly organizationId?: OrganizationId;
  readonly documentId?: string;
  readonly permittedByUpstreamPolicy?: boolean;
  readonly rawContentIncluded: false;
}

export interface RagClinicalRetrievalResult {
  readonly sourceId: string;
  readonly reference: SourceReference;
  readonly relevanceScore?: number;
  readonly matchedQueryTerms?: readonly string[];
  readonly sanitizedExcerpt?: string;
  readonly excerptCharacterCount?: number;
  readonly access: RagClinicalSourceAccess;
}

export interface RagClinicalCitation {
  readonly citationId: string;
  readonly sourceId: string;
  readonly sourceType: ResponseSourceType;
  readonly bucket: RagClinicalEvidenceBucket;
  readonly label: string;
  readonly reference: SourceReference;
  readonly evidenceStrength: EvidenceStrength;
}

export interface RagClinicalEvidenceItem {
  readonly evidenceId: string;
  readonly bucket: RagClinicalEvidenceBucket;
  readonly sourceType: ResponseSourceType;
  readonly clinicalUse: RagClinicalUse;
  readonly sanitizedFinding: string;
  readonly evidenceStrength: EvidenceStrength;
  readonly citedSourceIds: readonly string[];
  readonly requiresCitation: boolean;
  readonly requiresVeterinarianValidation: true;
  readonly limitations: readonly string[];
}

export interface RagClinicalEvidenceBundle {
  readonly scientificEvidence: readonly RagClinicalEvidenceItem[];
  readonly guidelines: readonly RagClinicalEvidenceItem[];
  readonly practicalCases: readonly RagClinicalEvidenceItem[];
  readonly userDocuments: readonly RagClinicalEvidenceItem[];
  readonly conversationContext: readonly RagClinicalEvidenceItem[];
  readonly modelInference: readonly RagClinicalEvidenceItem[];
  readonly allItems: readonly RagClinicalEvidenceItem[];
  readonly itemCountByBucket: Readonly<Record<RagClinicalEvidenceBucket, number>>;
}

export interface RagClinicalSourcePolicyBlock {
  readonly code: RagClinicalSourcePolicyBlockCode;
  readonly severity: "critical" | "high";
  readonly sourceId?: string;
  readonly evidenceId?: string;
  readonly documentId?: string;
  readonly message: string;
  readonly requiredAction: string;
}

export interface RagClinicalSourcePolicyWarning {
  readonly code: RagClinicalSourcePolicyWarningCode;
  readonly sourceId?: string;
  readonly evidenceId?: string;
  readonly message: string;
}

export interface RagClinicalSourcePolicyInput {
  readonly query: RagClinicalQuery;
  readonly requester: RagClinicalRequesterProfile;
  readonly documentPermissions: RagClinicalDocumentPermission;
  readonly retrievalResults: readonly RagClinicalRetrievalResult[];
  readonly evidenceItems: readonly RagClinicalEvidenceItem[];
}

export interface RagClinicalSourcePolicyDecision {
  readonly allowed: boolean;
  readonly outcome: RagClinicalSourcePolicyOutcome;
  readonly blocks: readonly RagClinicalSourcePolicyBlock[];
  readonly warnings: readonly RagClinicalSourcePolicyWarning[];
  readonly allowedSourceIds: readonly string[];
  readonly excludedSourceIds: readonly string[];
  readonly citableSourceIds: readonly string[];
  readonly evidenceCitedSourceIds: readonly string[];
  readonly requiredActions: readonly string[];
}

export interface RagClinicalRetrievalPackage {
  readonly status: RagClinicalRetrievalStatus;
  readonly retrievalExecutedHere: false;
  readonly upstreamProviderExpected: true;
  readonly results: readonly RagClinicalRetrievalResult[];
  readonly allowedSourceIds: readonly string[];
  readonly excludedSourceIds: readonly string[];
}

export interface RagClinicalGuardrails {
  readonly finalClinicalAnswerAvailable: false;
  readonly generatedClinicalFinalText: false;
  readonly requiresCoordinatorSynthesis: true;
  readonly requiresComplianceReview: true;
  readonly blocksAutonomousPrescription: true;
  readonly blocksDefinitiveDiagnosis: true;
  readonly separatesModelInferenceFromSources: true;
  readonly profileLimitations: readonly string[];
}

export interface RagClinicalExternalProviderCalls {
  readonly openai: false;
  readonly llm: false;
  readonly pubmed: false;
  readonly embeddings: false;
  readonly vectorDb: false;
  readonly database: false;
  readonly storage: false;
  readonly network: false;
  readonly whatsapp: false;
}

export type RagClinicalSourceFamilyId =
  | "pubmed_medline"
  | "pubmed_central"
  | "nlm_veterinary_science_search"
  | "wsava_guidelines"
  | "aaha_guidelines"
  | "veterinary_guidelines_consensus"
  | "peer_reviewed_veterinary_journals";

export type RagClinicalSourceRegistryTier =
  | "primary"
  | "primary_full_text"
  | "discovery"
  | "guideline"
  | "guideline_or_consensus"
  | "journal_family";

export type RagClinicalSourceRegistryUse =
  | "citation_source"
  | "source_discovery_only";

export type RagClinicalSourceEvidenceRole =
  | "scientific_evidence"
  | "veterinary_guideline"
  | "discovery_only";

export type RagClinicalSourceReviewStatus =
  | "draft"
  | "manual_review_required"
  | "approved_for_metadata"
  | "approved_for_full_text"
  | "rejected";

export type RagClinicalSourceLicenseStatus =
  | "metadata_only"
  | "license_pending"
  | "open_access_checked"
  | "official_guideline_public"
  | "restricted";

export type RagClinicalSourceTenantVisibility =
  | "global_scientific"
  | "organization_private"
  | "discovery_only";

export type RagClinicalJournalIntakeStatus =
  | "ready_for_manual_journal_intake"
  | "blocked_until_source_whitelist_ready";

export type RagClinicalJournalIntakeStepId =
  | "journal_authority_review"
  | "article_scope_review"
  | "citation_metadata_review"
  | "license_review"
  | "evidence_strength_review"
  | "species_applicability_review"
  | "embedding_budget_gate"
  | "clinical_safety_review";

export interface RagClinicalSourceFamilyPolicy {
  readonly id: RagClinicalSourceFamilyId;
  readonly name: string;
  readonly tier: RagClinicalSourceRegistryTier;
  readonly defaultUse: RagClinicalSourceRegistryUse;
  readonly evidenceRole: RagClinicalSourceEvidenceRole;
  readonly citationRequired: boolean;
  readonly allowedResponseSourceTypes: readonly ResponseSourceType[];
  readonly officialUrl: string;
  readonly paidOrLicenseApprovalRequired: boolean;
}

export interface RagClinicalSourceRegistryCitationMetadata {
  readonly title?: string;
  readonly organizationOrJournal?: string;
  readonly yearOrVersion?: string;
  readonly url?: string;
  readonly pmid?: string;
  readonly pmcid?: string;
  readonly doi?: string;
  readonly retrievedAt?: ISODateTimeString;
}

export interface RagClinicalSourceRegistryEntry {
  readonly sourceFamilyId: RagClinicalSourceFamilyId;
  readonly sourceId: string;
  readonly registryUse: RagClinicalSourceRegistryUse;
  readonly responseSourceType?: ResponseSourceType;
  readonly citation: RagClinicalSourceRegistryCitationMetadata;
  readonly evidenceStrength: EvidenceStrength;
  readonly reviewStatus: RagClinicalSourceReviewStatus;
  readonly licenseStatus: RagClinicalSourceLicenseStatus;
  readonly tenantVisibility: RagClinicalSourceTenantVisibility;
  readonly approvedForMetadata: boolean;
  readonly approvedForFullText: boolean;
  readonly approvedForEmbedding: boolean;
  readonly rawFullTextIncluded: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
}

export interface RagClinicalJournalIntakeStep {
  readonly id: RagClinicalJournalIntakeStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeJournalIntake: true;
  readonly summary: string;
}

export interface RagClinicalJournalIntakePacket {
  readonly marker: "SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1";
  readonly status: RagClinicalJournalIntakeStatus;
  readonly canPrepareJournalIntake: boolean;
  readonly providerFree: true;
  readonly productionRagLive: false;
  readonly externalProviderCallsAllowed: false;
  readonly rawFullTextAllowed: false;
  readonly embeddingAllowed: false;
  readonly sourceFamilies: readonly RagClinicalSourceFamilyPolicy[];
  readonly intakeSteps: readonly RagClinicalJournalIntakeStep[];
  readonly allowedSourceUses: readonly string[];
  readonly blockedSourceUses: readonly string[];
  readonly requiredCitationFields: readonly string[];
  readonly requiredBeforeIngestion: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canPrepareJournalIntake: boolean;
    readonly sourceFamilyCount: number;
    readonly journalFamilyCount: number;
    readonly intakeStepCount: number;
    readonly allowedUseCount: number;
    readonly blockedUseCount: number;
    readonly requiredCitationFieldCount: number;
    readonly requiredBeforeIngestionCount: number;
    readonly forbiddenDataCount: number;
  };
}

export type RagClinicalSourceRegistryBlockCode =
  | "source_family_not_whitelisted"
  | "source_id_missing"
  | "citation_metadata_missing"
  | "response_source_type_missing"
  | "response_source_type_mismatch"
  | "discovery_source_used_as_citation"
  | "review_not_approved_for_metadata"
  | "full_text_license_not_approved"
  | "embedding_approval_requires_budget_gate"
  | "raw_full_text_included"
  | "external_provider_call_present"
  | "user_document_promoted_as_science";

export type RagClinicalSourceRegistryWarningCode =
  | "manual_review_required"
  | "metadata_only_source"
  | "weak_or_unknown_evidence"
  | "not_approved_for_embedding";

export interface RagClinicalSourceRegistrySignal {
  readonly code: RagClinicalSourceRegistryBlockCode | RagClinicalSourceRegistryWarningCode;
  readonly severity: "critical" | "high" | "warning";
  readonly message: string;
  readonly requiredAction?: string;
}

export interface RagClinicalSourceRegistryDecision {
  readonly allowedForRetrieval: boolean;
  readonly allowedForCitation: boolean;
  readonly allowedForEmbedding: false;
  readonly sourceFamilyId?: RagClinicalSourceFamilyId;
  readonly sourceId?: string;
  readonly registryUse?: RagClinicalSourceRegistryUse;
  readonly responseSourceType?: ResponseSourceType;
  readonly evidenceStrength?: EvidenceStrength;
  readonly blocks: readonly RagClinicalSourceRegistrySignal[];
  readonly warnings: readonly RagClinicalSourceRegistrySignal[];
  readonly normalizedReference?: SourceReference;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
  readonly providerFree: true;
  readonly rawFullTextIncluded: false;
}

export type RagClinicalMetadataAdapterProvider =
  | "pubmed_metadata"
  | "pubmed_central_metadata"
  | "nlm_veterinary_discovery";

export type RagClinicalMetadataLookupKind =
  | "pmid"
  | "pmcid"
  | "doi"
  | "query";

export type RagClinicalMetadataAdapterStatus =
  | "ready"
  | "blocked_by_request_policy"
  | "blocked_by_registry_policy"
  | "empty";

export type RagClinicalMetadataAdapterBlockCode =
  | "provider_profile_mismatch"
  | "lookup_kind_not_supported"
  | "network_not_allowed"
  | "paid_api_not_allowed"
  | "full_text_not_allowed"
  | "raw_result_logging_not_allowed"
  | "lookup_value_missing"
  | "source_family_not_supported_by_provider"
  | "registry_policy_blocked_candidate";

export interface RagClinicalMetadataAdapterProfile {
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly supportedSourceFamilies: readonly RagClinicalSourceFamilyId[];
  readonly supportedLookupKinds: readonly RagClinicalMetadataLookupKind[];
  readonly providerFree: true;
  readonly networkAllowed: false;
  readonly paidApiAllowed: false;
  readonly fullTextAllowed: false;
  readonly rawResultLoggingAllowed: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
}

export interface RagClinicalMetadataAdapterRequest {
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly lookupKind: RagClinicalMetadataLookupKind;
  readonly lookupValue?: string;
  readonly requestedSourceFamilyIds: readonly RagClinicalSourceFamilyId[];
  readonly maxResults: number;
  readonly allowNetwork: false;
  readonly allowPaidApi: false;
  readonly allowFullText: false;
  readonly rawResultLoggingAllowed: false;
}

export interface RagClinicalMetadataAdapterCandidate {
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly lookupValues: readonly string[];
  readonly registryEntry: RagClinicalSourceRegistryEntry;
}

export interface RagClinicalMetadataAdapterBlock {
  readonly code: RagClinicalMetadataAdapterBlockCode;
  readonly severity: "critical" | "high";
  readonly message: string;
  readonly requiredAction: string;
}

export interface RagClinicalMetadataAdapterResult {
  readonly status: RagClinicalMetadataAdapterStatus;
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly providerFree: true;
  readonly lookupExecutedHere: false;
  readonly networkCalled: false;
  readonly paidApiCalled: false;
  readonly fullTextReturned: false;
  readonly rawResultLogged: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
  readonly blocks: readonly RagClinicalMetadataAdapterBlock[];
  readonly registryEntries: readonly RagClinicalSourceRegistryEntry[];
  readonly registryDecisions: readonly RagClinicalSourceRegistryDecision[];
  readonly requiredActions: readonly string[];
}

export interface RagClinicalMetadataAdapter {
  readonly profile: RagClinicalMetadataAdapterProfile;
  readonly lookup: (request: RagClinicalMetadataAdapterRequest) => RagClinicalMetadataAdapterResult;
}

export type RagClinicalRetrievalRankingStatus =
  | "ready"
  | "empty"
  | "discovery_only"
  | "blocked_by_metadata_policy"
  | "blocked_by_ranking_policy";

export type RagClinicalRetrievalRankingUse =
  | "retrieval_result"
  | "discovery_only";

export type RagClinicalRetrievalRankingReasonCode =
  | "source_family_priority"
  | "strong_evidence"
  | "moderate_evidence"
  | "weak_or_unknown_evidence"
  | "query_term_match"
  | "recent_source"
  | "older_source"
  | "citable_source"
  | "discovery_only_source";

export type RagClinicalRetrievalRankingBlockCode =
  | "metadata_result_not_ready"
  | "metadata_provider_not_free"
  | "metadata_network_called"
  | "metadata_paid_api_called"
  | "metadata_full_text_returned"
  | "metadata_raw_result_logged"
  | "registry_decision_blocked"
  | "embeddings_not_allowed"
  | "vector_db_not_allowed"
  | "database_not_allowed"
  | "raw_content_not_allowed"
  | "network_not_allowed";

export interface RagClinicalRetrievalRankingRequest {
  readonly metadataResult: RagClinicalMetadataAdapterResult;
  readonly queryTerms: readonly string[];
  readonly species?: string;
  readonly maxResults: number;
  readonly allowEmbeddings: false;
  readonly allowVectorDb: false;
  readonly allowDatabase: false;
  readonly allowRawContent: false;
  readonly allowNetwork: false;
}

export interface RagClinicalRetrievalRankingBlock {
  readonly code: RagClinicalRetrievalRankingBlockCode;
  readonly severity: "critical" | "high";
  readonly sourceId?: string;
  readonly message: string;
  readonly requiredAction: string;
}

export interface RagClinicalRetrievalRankingCandidate {
  readonly rank: number;
  readonly score: number;
  readonly sourceId: string;
  readonly sourceFamilyId: RagClinicalSourceFamilyId;
  readonly candidateUse: RagClinicalRetrievalRankingUse;
  readonly evidenceStrength: EvidenceStrength;
  readonly citable: boolean;
  readonly reference?: SourceReference;
  readonly matchedQueryTerms: readonly string[];
  readonly reasonCodes: readonly RagClinicalRetrievalRankingReasonCode[];
  readonly registryDecision: RagClinicalSourceRegistryDecision;
}

export interface RagClinicalRetrievalRankingResult {
  readonly status: RagClinicalRetrievalRankingStatus;
  readonly providerFree: true;
  readonly rankingExecutedHere: true;
  readonly retrievalExecutedHere: false;
  readonly embeddingsCalled: false;
  readonly vectorDbCalled: false;
  readonly databaseCalled: false;
  readonly networkCalled: false;
  readonly rawContentReturned: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
  readonly blocks: readonly RagClinicalRetrievalRankingBlock[];
  readonly candidates: readonly RagClinicalRetrievalRankingCandidate[];
  readonly retrievalResults: readonly RagClinicalRetrievalResult[];
  readonly requiredActions: readonly string[];
}

export interface RagClinicalRetrievalRanker {
  readonly rank: (
    request: RagClinicalRetrievalRankingRequest,
  ) => RagClinicalRetrievalRankingResult;
}

export type RagClinicalEvidenceExtractionStatus =
  | "ready"
  | "empty"
  | "discovery_only"
  | "blocked_by_ranking_policy"
  | "blocked_by_extraction_policy";

export type RagClinicalEvidenceExtractionBlockCode =
  | "ranking_result_not_ready"
  | "ranking_provider_not_free"
  | "ranking_embeddings_called"
  | "ranking_vector_db_called"
  | "ranking_database_called"
  | "ranking_network_called"
  | "ranking_raw_content_returned"
  | "llm_not_allowed"
  | "raw_content_not_allowed"
  | "final_answer_not_allowed"
  | "autonomous_prescription_not_allowed";

export type RagClinicalEvidenceExtractionNoteCode =
  | "metadata_only"
  | "requires_source_review"
  | "requires_veterinarian_validation"
  | "no_clinical_claim_extracted"
  | "discovery_only_source_skipped";

export interface RagClinicalEvidenceExtractionRequest {
  readonly rankingResult: RagClinicalRetrievalRankingResult;
  readonly maxEvidenceItems: number;
  readonly allowLlm: false;
  readonly allowRawContent: false;
  readonly allowFinalClinicalAnswer: false;
  readonly allowAutonomousPrescription: false;
}

export interface RagClinicalEvidenceExtractionBlock {
  readonly code: RagClinicalEvidenceExtractionBlockCode;
  readonly severity: "critical" | "high";
  readonly message: string;
  readonly requiredAction: string;
}

export interface RagClinicalEvidenceExtractionTrace {
  readonly sourceId: string;
  readonly evidenceId: string;
  readonly noteCodes: readonly RagClinicalEvidenceExtractionNoteCode[];
  readonly sourceRank?: number;
  readonly sourceScore?: number;
  readonly sourceFamilyId?: RagClinicalSourceFamilyId;
  readonly rawContentUsed: false;
  readonly clinicalClaimExtracted: false;
}

export interface RagClinicalEvidenceExtractionResult {
  readonly status: RagClinicalEvidenceExtractionStatus;
  readonly providerFree: true;
  readonly extractionExecutedHere: true;
  readonly llmCalled: false;
  readonly rawContentUsed: false;
  readonly finalClinicalAnswerGenerated: false;
  readonly autonomousPrescriptionGenerated: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
  readonly blocks: readonly RagClinicalEvidenceExtractionBlock[];
  readonly evidenceItems: readonly RagClinicalEvidenceItem[];
  readonly traces: readonly RagClinicalEvidenceExtractionTrace[];
  readonly skippedDiscoveryOnlySourceIds: readonly string[];
  readonly requiredActions: readonly string[];
}

export interface RagClinicalEvidenceExtractor {
  readonly extract: (
    request: RagClinicalEvidenceExtractionRequest,
  ) => RagClinicalEvidenceExtractionResult;
}

export type RagClinicalPipelineStatus =
  | "ready_for_coordinator"
  | "no_sources_available"
  | "discovery_only"
  | "needs_evidence_extraction"
  | "blocked_by_metadata_policy"
  | "blocked_by_ranking_policy"
  | "blocked_by_extraction_policy"
  | "blocked_by_source_policy";

export type RagClinicalPipelineStage =
  | "metadata"
  | "retrieval_ranking"
  | "evidence_extraction"
  | "rag_clinical_package";

export interface RagClinicalPipelineRankingRequest {
  readonly queryTerms?: readonly string[];
  readonly species?: string;
  readonly maxResults: number;
  readonly allowEmbeddings: false;
  readonly allowVectorDb: false;
  readonly allowDatabase: false;
  readonly allowRawContent: false;
  readonly allowNetwork: false;
}

export interface RagClinicalPipelineExtractionRequest {
  readonly maxEvidenceItems: number;
  readonly allowLlm: false;
  readonly allowRawContent: false;
  readonly allowFinalClinicalAnswer: false;
  readonly allowAutonomousPrescription: false;
}

export interface RagClinicalPipelineRequest {
  readonly query: RagClinicalQuery;
  readonly requester: RagClinicalRequesterProfile;
  readonly documentPermissions: RagClinicalDocumentPermission;
  readonly metadataProvider: RagClinicalMetadataAdapterProvider;
  readonly metadataCandidates: readonly RagClinicalMetadataAdapterCandidate[];
  readonly metadataRequest: RagClinicalMetadataAdapterRequest;
  readonly rankingRequest: RagClinicalPipelineRankingRequest;
  readonly extractionRequest: RagClinicalPipelineExtractionRequest;
}

export interface RagClinicalPipelineBlock {
  readonly stage: RagClinicalPipelineStage;
  readonly code: string;
  readonly severity: "critical" | "high";
  readonly message: string;
  readonly requiredAction: string;
}

export interface RagClinicalPipelineResult {
  readonly status: RagClinicalPipelineStatus;
  readonly providerFree: true;
  readonly pipelineExecutedHere: true;
  readonly metadataResult: RagClinicalMetadataAdapterResult;
  readonly rankingResult: RagClinicalRetrievalRankingResult;
  readonly extractionResult: RagClinicalEvidenceExtractionResult;
  readonly coordinatorPackage?: RagClinicalCoordinatorPackage;
  readonly blocks: readonly RagClinicalPipelineBlock[];
  readonly requiredActions: readonly string[];
  readonly finalClinicalAnswerGenerated: false;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
}

export interface RagClinicalPipeline {
  readonly run: (request: RagClinicalPipelineRequest) => RagClinicalPipelineResult;
}

export type RagClinicalPipelineSafeHandoffStatus =
  | "safe_to_handoff"
  | "blocked_unsafe_pipeline_result";

export type RagClinicalPipelineSafeHandoffBlockCode =
  | "pipeline_not_provider_free"
  | "external_provider_call_present"
  | "final_clinical_answer_generated";

export type RagClinicalPipelineSafeStageStatus =
  | RagClinicalMetadataAdapterStatus
  | RagClinicalRetrievalRankingStatus
  | RagClinicalEvidenceExtractionStatus
  | RagClinicalPackageStatus
  | "not_built";

export interface RagClinicalPipelineSafeStageProjection {
  readonly stage: RagClinicalPipelineStage;
  readonly status: RagClinicalPipelineSafeStageStatus;
  readonly outputCount: number;
  readonly blockCount: number;
  readonly providerRuntimeCalled: boolean;
  readonly rawContentIncluded: boolean;
}

export interface RagClinicalPipelineSafeSignalProjection {
  readonly stage: RagClinicalPipelineStage;
  readonly code: string;
  readonly severity: "critical" | "high";
}

export interface RagClinicalPipelineSafeSourceFamilyCount {
  readonly sourceFamilyId: RagClinicalSourceFamilyId;
  readonly count: number;
}

export interface RagClinicalPipelineSafeHandoffInput {
  readonly pipelineResult: RagClinicalPipelineResult;
  readonly organizationId?: OrganizationId;
  readonly requestId?: string;
  readonly surface?: RagClinicalSafeSurface;
}

export interface RagClinicalPipelineSafeHandoffProjection {
  readonly agent: "rag_clinical_pipeline";
  readonly version: RagClinicalAgentVersion;
  readonly surface: RagClinicalSafeSurface;
  readonly handoffStatus: RagClinicalPipelineSafeHandoffStatus;
  readonly handoffAllowed: boolean;
  readonly handoffBlockCodes: readonly RagClinicalPipelineSafeHandoffBlockCode[];
  readonly pipelineStatus: RagClinicalPipelineStatus;
  readonly organizationScoped: boolean;
  readonly safeForDurableSurface: true;
  readonly pipelineProviderFree: boolean;
  readonly pipelineExecutedHere: boolean;
  readonly unsafeRuntimeDetected: boolean;
  readonly externalProviderCallDetected: boolean;
  readonly finalClinicalAnswerGeneratedDetected: boolean;
  readonly metadataStatus: RagClinicalMetadataAdapterStatus;
  readonly rankingStatus: RagClinicalRetrievalRankingStatus;
  readonly extractionStatus: RagClinicalEvidenceExtractionStatus;
  readonly coordinatorPackageStatus?: RagClinicalPackageStatus;
  readonly stageProjections: readonly RagClinicalPipelineSafeStageProjection[];
  readonly blockSignals: readonly RagClinicalPipelineSafeSignalProjection[];
  readonly requiredActionCount: number;
  readonly metadataRegistryEntryCount: number;
  readonly metadataRegistryDecisionCount: number;
  readonly retrievalCandidateCount: number;
  readonly retrievalResultCount: number;
  readonly discoveryOnlyCandidateCount: number;
  readonly skippedDiscoveryOnlySourceCount: number;
  readonly evidenceItemCount: number;
  readonly citationCount: number;
  readonly sourceFamilyCounts: readonly RagClinicalPipelineSafeSourceFamilyCount[];
  readonly requestIdHash?: TenantScopedReferenceHash["value"];
  readonly coordinatorPackageProjection?: RagClinicalSafeSurfaceProjection;
  readonly queryTextIncluded: false;
  readonly metadataLookupValueIncluded: false;
  readonly matchedQueryTermsIncluded: false;
  readonly sanitizedExcerptIncluded: false;
  readonly sanitizedFindingIncluded: false;
  readonly citationLabelIncluded: false;
  readonly sourceReferenceIncluded: false;
  readonly blockMessageIncluded: false;
  readonly requiredActionTextIncluded: false;
  readonly rawContentIncluded: false;
  readonly providerPayloadIncluded: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly realDataRequired: false;
}

export type RagClinicalPipelineAdminReadinessStatus =
  | "display_ready"
  | "display_blocked";

export type RagClinicalPipelineAdminReadinessLevel =
  | "ready"
  | "degraded"
  | "blocked"
  | "no_sources"
  | "discovery_only";

export type RagClinicalPipelineAdminReadinessBlockCode =
  | "handoff_not_allowed"
  | "unsafe_runtime_detected"
  | "external_provider_call_detected"
  | "final_clinical_answer_detected"
  | "unsafe_surface"
  | "raw_content_flag_present"
  | "provider_payload_flag_present";

export type RagClinicalPipelineAdminReadinessCardId =
  | "pipeline_status"
  | "evidence_readiness"
  | "source_coverage"
  | "safety_gates";

export type RagClinicalPipelineAdminReadinessSeverity =
  | "ok"
  | "info"
  | "warning"
  | "blocked";

export interface RagClinicalPipelineAdminReadinessInput {
  readonly handoffProjection: RagClinicalPipelineSafeHandoffProjection;
  readonly surface?: "admin";
}

export interface RagClinicalPipelineAdminReadinessStageRow {
  readonly stage: RagClinicalPipelineStage;
  readonly status: RagClinicalPipelineSafeStageStatus;
  readonly outputCount: number;
  readonly blockCount: number;
  readonly severity: RagClinicalPipelineAdminReadinessSeverity;
}

export interface RagClinicalPipelineAdminReadinessCard {
  readonly cardId: RagClinicalPipelineAdminReadinessCardId;
  readonly severity: RagClinicalPipelineAdminReadinessSeverity;
  readonly statusCode: string;
  readonly primaryCount: number;
  readonly secondaryCount: number;
}

export interface RagClinicalPipelineAdminReadinessProjection {
  readonly agent: "rag_clinical_pipeline_admin_readiness";
  readonly version: RagClinicalAgentVersion;
  readonly surface: "admin";
  readonly displayStatus: RagClinicalPipelineAdminReadinessStatus;
  readonly displayAllowed: boolean;
  readonly readinessLevel: RagClinicalPipelineAdminReadinessLevel;
  readonly blockCodes: readonly RagClinicalPipelineAdminReadinessBlockCode[];
  readonly pipelineStatus: RagClinicalPipelineStatus;
  readonly handoffStatus: RagClinicalPipelineSafeHandoffStatus;
  readonly safeForDurableSurface: true;
  readonly organizationScoped: boolean;
  readonly stageRows: readonly RagClinicalPipelineAdminReadinessStageRow[];
  readonly cards: readonly RagClinicalPipelineAdminReadinessCard[];
  readonly sourceFamilyCounts: readonly RagClinicalPipelineSafeSourceFamilyCount[];
  readonly citationCount: number;
  readonly evidenceItemCount: number;
  readonly retrievalResultCount: number;
  readonly discoveryOnlyCandidateCount: number;
  readonly skippedDiscoveryOnlySourceCount: number;
  readonly requiredActionCount: number;
  readonly requestIdHash?: TenantScopedReferenceHash["value"];
  readonly queryTextIncluded: false;
  readonly metadataLookupValueIncluded: false;
  readonly matchedQueryTermsIncluded: false;
  readonly sanitizedExcerptIncluded: false;
  readonly sanitizedFindingIncluded: false;
  readonly citationLabelIncluded: false;
  readonly sourceReferenceIncluded: false;
  readonly blockMessageIncluded: false;
  readonly requiredActionTextIncluded: false;
  readonly rawContentIncluded: false;
  readonly providerPayloadIncluded: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly realDataRequired: false;
}

export type RagClinicalSafeMetadataKey =
  | "agent"
  | "status"
  | "requestIdHash"
  | "requesterProfile"
  | "retrievalStatus"
  | "retrievalResultCount"
  | "allowedSourceCount"
  | "excludedSourceCount"
  | "evidenceItemCount"
  | "citationCount"
  | "blockCount"
  | "warningCount"
  | "sourceHashCount"
  | "documentHashCount"
  | "evidenceHashCount"
  | "primaryBlockCode"
  | "primaryWarningCode"
  | "rawContentIncluded"
  | "scientificEvidenceCount"
  | "guidelineCount"
  | "practicalCaseCount"
  | "userDocumentCount"
  | "conversationContextCount"
  | "modelInferenceCount"
  | "sourcePolicyOutcome"
  | "sourcePolicyAllowed";

export type RagClinicalSafeMetadata = SafeMetadata<RagClinicalSafeMetadataKey>;

export interface RagClinicalSafeLog {
  readonly metadataRedacted: RagClinicalSafeMetadata;
  readonly agent: "rag_clinical";
  readonly status: RagClinicalPackageStatus;
  readonly requestIdHash?: TenantScopedReferenceHash["value"];
  readonly sourceIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly documentIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly evidenceIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly requesterProfile: UserProfileKind;
  readonly retrievalResultCount: number;
  readonly evidenceItemCount: number;
  readonly citationCount: number;
  readonly blockCodes: readonly RagClinicalSourcePolicyBlockCode[];
  readonly warningCodes: readonly RagClinicalSourcePolicyWarningCode[];
  readonly rawContentIncluded: false;
}

export type RagClinicalSafeSurface =
  | "admin"
  | "support"
  | "audit"
  | "export"
  | "coordinator_boundary";

export interface RagClinicalSafePolicySignalProjection {
  readonly code: RagClinicalSourcePolicyBlockCode | RagClinicalSourcePolicyWarningCode;
  readonly severity?: "critical" | "high";
  readonly sourceIdHash?: TenantScopedReferenceHash["value"];
  readonly evidenceIdHash?: TenantScopedReferenceHash["value"];
  readonly documentIdHash?: TenantScopedReferenceHash["value"];
}

export interface RagClinicalSafeCitationProjection {
  readonly citationIndex: number;
  readonly sourceIdHash?: TenantScopedReferenceHash["value"];
  readonly sourceType: ResponseSourceType;
  readonly bucket: RagClinicalEvidenceBucket;
  readonly evidenceStrength: EvidenceStrength;
  readonly citationLabelPresent: boolean;
  readonly locatorPresent: boolean;
  readonly rawReferenceIncluded: false;
}

export interface RagClinicalSafeSurfaceProjection {
  readonly agent: "rag_clinical";
  readonly version: RagClinicalAgentVersion;
  readonly surface: RagClinicalSafeSurface;
  readonly status: RagClinicalPackageStatus;
  readonly organizationScoped: boolean;
  readonly safeForDurableSurface: true;
  readonly sourcePolicyAllowed: boolean;
  readonly sourcePolicyOutcome: RagClinicalSourcePolicyOutcome;
  readonly retrievalStatus: RagClinicalRetrievalStatus;
  readonly retrievalResultCount: number;
  readonly allowedSourceCount: number;
  readonly excludedSourceCount: number;
  readonly evidenceItemCount: number;
  readonly citationCount: number;
  readonly requestIdHash?: TenantScopedReferenceHash["value"];
  readonly sourceIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly documentIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly evidenceIdHashes: readonly TenantScopedReferenceHash["value"][];
  readonly blockSignals: readonly RagClinicalSafePolicySignalProjection[];
  readonly warningSignals: readonly RagClinicalSafePolicySignalProjection[];
  readonly citationProjections: readonly RagClinicalSafeCitationProjection[];
  readonly evidenceCountByBucket: Readonly<Record<RagClinicalEvidenceBucket, number>>;
  readonly provenancePrimarySourceType: ResponseSourceType;
  readonly provenanceReferenceCount: number;
  readonly includesModelInference: boolean;
  readonly queryTextIncluded: false;
  readonly matchedQueryTermsIncluded: false;
  readonly sanitizedExcerptIncluded: false;
  readonly sanitizedFindingIncluded: false;
  readonly citationLabelIncluded: false;
  readonly sourceReferenceIncluded: false;
  readonly rawContentIncluded: false;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly realDataRequired: false;
}

export interface RagClinicalCoordinatorPackage {
  readonly agent: "rag_clinical";
  readonly version: RagClinicalAgentVersion;
  readonly status: RagClinicalPackageStatus;
  readonly query: RagClinicalQuery;
  readonly requester: RagClinicalRequesterProfile;
  readonly retrieval: RagClinicalRetrievalPackage;
  readonly evidence: RagClinicalEvidenceBundle;
  readonly citations: readonly RagClinicalCitation[];
  readonly provenance: ResponseProvenance;
  readonly sourcePolicy: RagClinicalSourcePolicyDecision;
  readonly guardrails: RagClinicalGuardrails;
  readonly safeLog: RagClinicalSafeLog;
  readonly externalProviderCalls: RagClinicalExternalProviderCalls;
  readonly generatedClinicalFinalText: false;
}

export interface RagClinicalAgentInput {
  readonly query: RagClinicalQuery;
  readonly requester: RagClinicalRequesterProfile;
  readonly documentPermissions: RagClinicalDocumentPermission;
  readonly retrievalResults?: readonly RagClinicalRetrievalResult[];
  readonly evidenceCandidates?: readonly RagClinicalEvidenceItem[];
}

export interface RagClinicalAgent {
  readonly id: "rag_clinical";
  readonly version: RagClinicalAgentVersion;
  readonly run: (input: RagClinicalAgentInput) => RagClinicalCoordinatorPackage;
}
