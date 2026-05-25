import type { SourceReference } from "../../core/source-types.js";
import type {
  RagClinicalExternalProviderCalls,
  RagClinicalSourceFamilyId,
  RagClinicalSourceFamilyPolicy,
  RagClinicalSourceLicenseStatus,
  RagClinicalSourceRegistryBlockCode,
  RagClinicalSourceRegistryDecision,
  RagClinicalSourceRegistryEntry,
  RagClinicalSourceRegistrySignal,
  RagClinicalSourceReviewStatus,
} from "./types.js";

export const RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS: RagClinicalExternalProviderCalls = {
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

const APPROVED_METADATA_STATUSES: readonly RagClinicalSourceReviewStatus[] = [
  "approved_for_metadata",
  "approved_for_full_text",
];

const FULL_TEXT_LICENSE_STATUSES: readonly RagClinicalSourceLicenseStatus[] = [
  "open_access_checked",
  "official_guideline_public",
];

const SOURCE_FAMILY_POLICIES = [
  {
    id: "pubmed_medline",
    name: "PubMed/MEDLINE",
    tier: "primary",
    defaultUse: "citation_source",
    evidenceRole: "scientific_evidence",
    citationRequired: true,
    allowedResponseSourceTypes: ["scientific_literature"],
    officialUrl: "https://www.nlm.nih.gov/medline/medline_home.html",
    paidOrLicenseApprovalRequired: false,
  },
  {
    id: "pubmed_central",
    name: "PubMed Central",
    tier: "primary_full_text",
    defaultUse: "citation_source",
    evidenceRole: "scientific_evidence",
    citationRequired: true,
    allowedResponseSourceTypes: ["scientific_literature"],
    officialUrl: "https://pmc.ncbi.nlm.nih.gov/about/userguide/",
    paidOrLicenseApprovalRequired: true,
  },
  {
    id: "nlm_veterinary_science_search",
    name: "NLM Veterinary Science Search",
    tier: "discovery",
    defaultUse: "source_discovery_only",
    evidenceRole: "discovery_only",
    citationRequired: false,
    allowedResponseSourceTypes: [],
    officialUrl: "https://www.nlm.nih.gov/services/queries/veterinarymed.html",
    paidOrLicenseApprovalRequired: false,
  },
  {
    id: "wsava_guidelines",
    name: "WSAVA Global Guidelines",
    tier: "guideline",
    defaultUse: "citation_source",
    evidenceRole: "veterinary_guideline",
    citationRequired: true,
    allowedResponseSourceTypes: ["veterinary_guideline"],
    officialUrl: "https://wsava.org/Global-Guidelines/",
    paidOrLicenseApprovalRequired: false,
  },
  {
    id: "aaha_guidelines",
    name: "AAHA Guidelines",
    tier: "guideline",
    defaultUse: "citation_source",
    evidenceRole: "veterinary_guideline",
    citationRequired: true,
    allowedResponseSourceTypes: ["veterinary_guideline"],
    officialUrl: "https://www.aaha.org/for-veterinary-professionals/aaha-guidelines/",
    paidOrLicenseApprovalRequired: false,
  },
  {
    id: "veterinary_guidelines_consensus",
    name: "Veterinary Guidelines And Consensus",
    tier: "guideline_or_consensus",
    defaultUse: "citation_source",
    evidenceRole: "veterinary_guideline",
    citationRequired: true,
    allowedResponseSourceTypes: ["veterinary_guideline"],
    officialUrl: "manual_review_required",
    paidOrLicenseApprovalRequired: false,
  },
  {
    id: "peer_reviewed_veterinary_journals",
    name: "Peer-Reviewed Veterinary Journals",
    tier: "journal_family",
    defaultUse: "citation_source",
    evidenceRole: "scientific_evidence",
    citationRequired: true,
    allowedResponseSourceTypes: ["scientific_literature"],
    officialUrl: "nlm_catalog_or_publisher_verified",
    paidOrLicenseApprovalRequired: true,
  },
] as const satisfies readonly RagClinicalSourceFamilyPolicy[];

export function listRagClinicalSourceFamilyPolicies(): readonly RagClinicalSourceFamilyPolicy[] {
  return SOURCE_FAMILY_POLICIES;
}

export function getRagClinicalSourceFamilyPolicy(
  sourceFamilyId: RagClinicalSourceFamilyId,
): RagClinicalSourceFamilyPolicy | undefined {
  return SOURCE_FAMILY_POLICIES.find((policy) => policy.id === sourceFamilyId);
}

export function evaluateRagClinicalSourceRegistryEntry(
  entry: RagClinicalSourceRegistryEntry,
): RagClinicalSourceRegistryDecision {
  const policy = getRagClinicalSourceFamilyPolicy(entry.sourceFamilyId);
  const blocks: RagClinicalSourceRegistrySignal[] = [];
  const warnings: RagClinicalSourceRegistrySignal[] = [];

  if (!policy) {
    blocks.push(block("source_family_not_whitelisted"));
  }

  if (!hasText(entry.sourceId)) {
    blocks.push(block("source_id_missing"));
  }

  if (entry.registryUse === "source_discovery_only") {
    warnings.push(warning("metadata_only_source"));
    if (entry.responseSourceType || entry.approvedForFullText || entry.approvedForEmbedding) {
      blocks.push(block("discovery_source_used_as_citation"));
    }
  }

  if (entry.registryUse === "citation_source") {
    validateCitationSource(entry, policy, blocks);
  }

  if (entry.reviewStatus === "manual_review_required") {
    warnings.push(warning("manual_review_required"));
  }

  if (
    entry.registryUse === "citation_source" &&
    !APPROVED_METADATA_STATUSES.includes(entry.reviewStatus)
  ) {
    blocks.push(block("review_not_approved_for_metadata"));
  }

  if (entry.approvedForFullText && !FULL_TEXT_LICENSE_STATUSES.includes(entry.licenseStatus)) {
    blocks.push(block("full_text_license_not_approved"));
  }

  if (entry.approvedForEmbedding) {
    blocks.push(block("embedding_approval_requires_budget_gate"));
  } else {
    warnings.push(warning("not_approved_for_embedding"));
  }

  if (entry.rawFullTextIncluded !== false) {
    blocks.push(block("raw_full_text_included"));
  }

  if (hasAnyExternalProviderCall(entry.externalProviderCalls)) {
    blocks.push(block("external_provider_call_present"));
  }

  const uniqueBlocks = uniqueSignals(blocks);
  const uniqueWarnings = uniqueSignals(warnings);
  const normalizedReference =
    uniqueBlocks.length === 0 && entry.registryUse === "citation_source"
      ? buildSourceReferenceFromRegistryEntry(entry)
      : undefined;

  return {
    allowedForRetrieval: uniqueBlocks.length === 0,
    allowedForCitation: Boolean(normalizedReference),
    allowedForEmbedding: false,
    sourceFamilyId: policy?.id,
    sourceId: hasText(entry.sourceId) ? entry.sourceId : undefined,
    registryUse: entry.registryUse,
    responseSourceType: entry.responseSourceType,
    evidenceStrength: entry.evidenceStrength,
    blocks: uniqueBlocks,
    warnings: uniqueWarnings,
    normalizedReference,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
    providerFree: true,
    rawFullTextIncluded: false,
  };
}

function validateCitationSource(
  entry: RagClinicalSourceRegistryEntry,
  policy: RagClinicalSourceFamilyPolicy | undefined,
  blocks: RagClinicalSourceRegistrySignal[],
): void {
  if (!entry.responseSourceType) {
    blocks.push(block("response_source_type_missing"));
    return;
  }

  if (entry.responseSourceType === "user_document") {
    blocks.push(block("user_document_promoted_as_science"));
  }

  if (policy && !policy.allowedResponseSourceTypes.includes(entry.responseSourceType)) {
    blocks.push(block("response_source_type_mismatch"));
  }

  if (policy?.citationRequired && !hasMinimumCitationMetadata(entry)) {
    blocks.push(block("citation_metadata_missing"));
  }
}

function buildSourceReferenceFromRegistryEntry(
  entry: RagClinicalSourceRegistryEntry,
): SourceReference | undefined {
  if (!entry.responseSourceType) {
    return undefined;
  }

  return {
    type: entry.responseSourceType,
    title: entry.citation.title,
    url: entry.citation.url,
    citation: buildCitationLabel(entry),
    retrievedAt: entry.citation.retrievedAt,
    evidenceStrength: entry.evidenceStrength,
  };
}

function hasMinimumCitationMetadata(entry: RagClinicalSourceRegistryEntry): boolean {
  const citation = entry.citation;
  const hasTitle = hasText(citation.title);
  const hasIssuer = hasText(citation.organizationOrJournal);
  const hasDate = hasText(citation.yearOrVersion);
  const hasLocator =
    hasText(citation.url) || hasText(citation.pmid) || hasText(citation.pmcid) || hasText(citation.doi);

  return hasTitle && hasIssuer && hasDate && hasLocator;
}

function buildCitationLabel(entry: RagClinicalSourceRegistryEntry): string | undefined {
  const citation = entry.citation;
  const parts = [citation.title, citation.organizationOrJournal, citation.yearOrVersion].filter(
    hasText,
  );
  const locator = citation.pmid ?? citation.pmcid ?? citation.doi ?? citation.url;

  if (locator) {
    parts.push(locator);
  }

  return parts.length > 0 ? parts.join(". ") : undefined;
}

function hasAnyExternalProviderCall(calls: RagClinicalExternalProviderCalls): boolean {
  return Object.values(calls).some((value) => value !== false);
}

function block(code: RagClinicalSourceRegistryBlockCode): RagClinicalSourceRegistrySignal {
  return {
    code,
    severity: blockSeverity(code),
    message: registrySignalMessage(code),
    requiredAction: registryRequiredAction(code),
  };
}

function warning(
  code: Exclude<
    RagClinicalSourceRegistrySignal["code"],
    RagClinicalSourceRegistryBlockCode
  >,
): RagClinicalSourceRegistrySignal {
  return {
    code,
    severity: "warning",
    message: registrySignalMessage(code),
  };
}

function blockSeverity(code: RagClinicalSourceRegistryBlockCode): "critical" | "high" {
  return code === "embedding_approval_requires_budget_gate" ? "high" : "critical";
}

function registrySignalMessage(code: RagClinicalSourceRegistrySignal["code"]): string {
  const messages: Record<RagClinicalSourceRegistrySignal["code"], string> = {
    source_family_not_whitelisted: "Source family is not present in the approved scientific RAG whitelist.",
    source_id_missing: "Source registry entry is missing a stable source id.",
    citation_metadata_missing: "Citation source is missing title, issuer, date, or stable locator metadata.",
    response_source_type_missing: "Citation source is missing response source type.",
    response_source_type_mismatch: "Source family cannot be used with the declared response source type.",
    discovery_source_used_as_citation: "Discovery-only source is being promoted to citation, full text, or embedding use.",
    review_not_approved_for_metadata: "Source has not been approved for metadata retrieval use.",
    full_text_license_not_approved: "Full-text use requires open access or public guideline license approval.",
    embedding_approval_requires_budget_gate: "Embedding approval requires explicit provider and budget gate.",
    raw_full_text_included: "Provider-free source registry entries must not include raw full text.",
    external_provider_call_present: "Source registry evaluation must not record real provider calls.",
    user_document_promoted_as_science: "User documents cannot be promoted as scientific RAG source evidence.",
    manual_review_required: "Source requires manual authority, scope, and freshness review.",
    metadata_only_source: "Source can be used only as metadata or discovery context at this stage.",
    weak_or_unknown_evidence: "Source evidence strength is weak or unknown.",
    not_approved_for_embedding: "Source is not approved for embeddings in the provider-free stage.",
  };

  return messages[code];
}

function registryRequiredAction(code: RagClinicalSourceRegistryBlockCode): string {
  const actions: Record<RagClinicalSourceRegistryBlockCode, string> = {
    source_family_not_whitelisted: "Add the source family to the whitelist through review before ingestion.",
    source_id_missing: "Assign a stable source id before registry use.",
    citation_metadata_missing: "Complete citation metadata before retrieval or citation.",
    response_source_type_missing: "Declare the response source type before citation use.",
    response_source_type_mismatch: "Map the source to an allowed source type or reject it.",
    discovery_source_used_as_citation: "Keep discovery-only sources out of citation, full-text, and embedding flows.",
    review_not_approved_for_metadata: "Complete metadata review before retrieval use.",
    full_text_license_not_approved: "Verify license/public guideline status before full-text use.",
    embedding_approval_requires_budget_gate: "Stop until embeddings provider, budget, and approval are explicit.",
    raw_full_text_included: "Remove raw full text and keep only approved metadata.",
    external_provider_call_present: "Keep registry evaluation provider-free and move provider calls to adapters.",
    user_document_promoted_as_science: "Keep user documents as context only, never scientific evidence.",
  };

  return actions[code];
}

function uniqueSignals(
  signals: readonly RagClinicalSourceRegistrySignal[],
): readonly RagClinicalSourceRegistrySignal[] {
  const byCode = new Map<string, RagClinicalSourceRegistrySignal>();

  for (const signal of signals) {
    byCode.set(signal.code, signal);
  }

  return Array.from(byCode.values());
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
