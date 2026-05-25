import {
  RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  evaluateRagClinicalSourceRegistryEntry,
} from "./source-registry.js";
import type {
  RagClinicalMetadataAdapter,
  RagClinicalMetadataAdapterBlock,
  RagClinicalMetadataAdapterBlockCode,
  RagClinicalMetadataAdapterCandidate,
  RagClinicalMetadataAdapterProfile,
  RagClinicalMetadataAdapterProvider,
  RagClinicalMetadataAdapterRequest,
  RagClinicalMetadataAdapterResult,
  RagClinicalSourceRegistryEntry,
  RagClinicalSourceRegistryDecision,
} from "./types.js";

const PROVIDER_PROFILES = [
  {
    provider: "pubmed_metadata",
    supportedSourceFamilies: ["pubmed_medline", "peer_reviewed_veterinary_journals"],
    supportedLookupKinds: ["pmid", "doi", "query"],
    providerFree: true,
    networkAllowed: false,
    paidApiAllowed: false,
    fullTextAllowed: false,
    rawResultLoggingAllowed: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  },
  {
    provider: "pubmed_central_metadata",
    supportedSourceFamilies: ["pubmed_central"],
    supportedLookupKinds: ["pmcid", "doi", "query"],
    providerFree: true,
    networkAllowed: false,
    paidApiAllowed: false,
    fullTextAllowed: false,
    rawResultLoggingAllowed: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  },
  {
    provider: "nlm_veterinary_discovery",
    supportedSourceFamilies: ["nlm_veterinary_science_search"],
    supportedLookupKinds: ["query"],
    providerFree: true,
    networkAllowed: false,
    paidApiAllowed: false,
    fullTextAllowed: false,
    rawResultLoggingAllowed: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  },
] as const satisfies readonly RagClinicalMetadataAdapterProfile[];

export function listRagClinicalMetadataAdapterProfiles():
  readonly RagClinicalMetadataAdapterProfile[] {
  return PROVIDER_PROFILES;
}

export function getRagClinicalMetadataAdapterProfile(
  provider: RagClinicalMetadataAdapterProvider,
): RagClinicalMetadataAdapterProfile {
  const profile = PROVIDER_PROFILES.find((candidate) => candidate.provider === provider);

  if (!profile) {
    throw new Error(`RAG metadata adapter profile is missing for ${provider}`);
  }

  return profile;
}

export function createProviderFreeRagClinicalMetadataAdapter(input: {
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly candidates?: readonly RagClinicalMetadataAdapterCandidate[];
}): RagClinicalMetadataAdapter {
  const profile = getRagClinicalMetadataAdapterProfile(input.provider);
  const candidates = input.candidates ?? [];

  return {
    profile,
    lookup: (request) => lookupProviderFreeMetadata({ profile, candidates, request }),
  };
}

function lookupProviderFreeMetadata(input: {
  readonly profile: RagClinicalMetadataAdapterProfile;
  readonly candidates: readonly RagClinicalMetadataAdapterCandidate[];
  readonly request: RagClinicalMetadataAdapterRequest;
}): RagClinicalMetadataAdapterResult {
  const requestBlocks = buildRequestBlocks(input.profile, input.request);

  if (requestBlocks.length > 0) {
    return buildResult({
      provider: input.profile.provider,
      blocks: requestBlocks,
      registryEntries: [],
      registryDecisions: [],
    });
  }

  const registryEntries = matchCandidates(input).map((candidate) => candidate.registryEntry);
  const registryDecisions = registryEntries.map(evaluateRagClinicalSourceRegistryEntry);
  const registryBlocks = registryDecisions.some((decision) => !decision.allowedForRetrieval)
    ? [block("registry_policy_blocked_candidate")]
    : [];

  return buildResult({
    provider: input.profile.provider,
    blocks: registryBlocks,
    registryEntries,
    registryDecisions,
  });
}

function buildRequestBlocks(
  profile: RagClinicalMetadataAdapterProfile,
  request: RagClinicalMetadataAdapterRequest,
): readonly RagClinicalMetadataAdapterBlock[] {
  const blocks: RagClinicalMetadataAdapterBlock[] = [];

  if (request.provider !== profile.provider) {
    blocks.push(block("provider_profile_mismatch"));
  }

  if (!profile.supportedLookupKinds.includes(request.lookupKind)) {
    blocks.push(block("lookup_kind_not_supported"));
  }

  if (request.allowNetwork !== false) {
    blocks.push(block("network_not_allowed"));
  }

  if (request.allowPaidApi !== false) {
    blocks.push(block("paid_api_not_allowed"));
  }

  if (request.allowFullText !== false) {
    blocks.push(block("full_text_not_allowed"));
  }

  if (request.rawResultLoggingAllowed !== false) {
    blocks.push(block("raw_result_logging_not_allowed"));
  }

  if (!hasText(request.lookupValue)) {
    blocks.push(block("lookup_value_missing"));
  }

  if (
    request.requestedSourceFamilyIds.some(
      (sourceFamilyId) => !profile.supportedSourceFamilies.includes(sourceFamilyId),
    )
  ) {
    blocks.push(block("source_family_not_supported_by_provider"));
  }

  return uniqueBlocks(blocks);
}

function matchCandidates(input: {
  readonly profile: RagClinicalMetadataAdapterProfile;
  readonly candidates: readonly RagClinicalMetadataAdapterCandidate[];
  readonly request: RagClinicalMetadataAdapterRequest;
}): readonly RagClinicalMetadataAdapterCandidate[] {
  const lookupValue = input.request.lookupValue?.trim().toLowerCase();

  if (!lookupValue) {
    return [];
  }

  return input.candidates
    .filter((candidate) => candidate.provider === input.profile.provider)
    .filter((candidate) =>
      input.request.requestedSourceFamilyIds.includes(candidate.registryEntry.sourceFamilyId),
    )
    .filter((candidate) =>
      candidate.lookupValues.some((value) => value.trim().toLowerCase() === lookupValue),
    )
    .slice(0, clampMaxResults(input.request.maxResults));
}

function buildResult(input: {
  readonly provider: RagClinicalMetadataAdapterProvider;
  readonly blocks: readonly RagClinicalMetadataAdapterBlock[];
  readonly registryEntries: readonly RagClinicalSourceRegistryEntry[];
  readonly registryDecisions: readonly RagClinicalSourceRegistryDecision[];
}): RagClinicalMetadataAdapterResult {
  return {
    status: resolveStatus(input.blocks, input.registryEntries, input.registryDecisions),
    provider: input.provider,
    providerFree: true,
    lookupExecutedHere: false,
    networkCalled: false,
    paidApiCalled: false,
    fullTextReturned: false,
    rawResultLogged: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
    blocks: input.blocks,
    registryEntries: input.registryEntries,
    registryDecisions: input.registryDecisions,
    requiredActions: buildRequiredActions(input.blocks, input.registryDecisions),
  };
}

function resolveStatus(
  blocks: readonly RagClinicalMetadataAdapterBlock[],
  registryEntries: readonly RagClinicalSourceRegistryEntry[],
  registryDecisions: readonly RagClinicalSourceRegistryDecision[],
): RagClinicalMetadataAdapterResult["status"] {
  if (blocks.some((candidate) => candidate.code !== "registry_policy_blocked_candidate")) {
    return "blocked_by_request_policy";
  }

  if (blocks.length > 0 || registryDecisions.some((decision) => !decision.allowedForRetrieval)) {
    return "blocked_by_registry_policy";
  }

  return registryEntries.length === 0 ? "empty" : "ready";
}

function buildRequiredActions(
  blocks: readonly RagClinicalMetadataAdapterBlock[],
  registryDecisions: readonly RagClinicalSourceRegistryDecision[],
): readonly string[] {
  const actions = [
    ...blocks.map((candidate) => candidate.requiredAction),
    ...registryDecisions.flatMap((decision) =>
      decision.blocks.flatMap((candidate) => candidate.requiredAction ?? []),
    ),
  ];

  if (actions.length === 0) {
    return ["Pass registry-approved metadata candidates to source policy without raw provider payloads."];
  }

  return Array.from(new Set(actions));
}

function block(code: RagClinicalMetadataAdapterBlockCode): RagClinicalMetadataAdapterBlock {
  return {
    code,
    severity: code === "registry_policy_blocked_candidate" ? "high" : "critical",
    message: metadataAdapterBlockMessage(code),
    requiredAction: metadataAdapterRequiredAction(code),
  };
}

function metadataAdapterBlockMessage(code: RagClinicalMetadataAdapterBlockCode): string {
  const messages: Record<RagClinicalMetadataAdapterBlockCode, string> = {
    provider_profile_mismatch:
      "Metadata request provider must match the selected provider-free adapter profile.",
    lookup_kind_not_supported: "Metadata lookup kind is not supported by this adapter profile.",
    network_not_allowed: "Provider-free metadata adapter requests cannot allow network calls.",
    paid_api_not_allowed: "Provider-free metadata adapter requests cannot allow paid APIs.",
    full_text_not_allowed: "Provider-free metadata adapter requests cannot request full text.",
    raw_result_logging_not_allowed: "Provider-free metadata adapter requests cannot log raw provider results.",
    lookup_value_missing: "Metadata lookup requires a non-empty lookup value.",
    source_family_not_supported_by_provider:
      "Requested source family is not supported by this metadata adapter profile.",
    registry_policy_blocked_candidate:
      "At least one metadata candidate is blocked by source registry policy.",
  };

  return messages[code];
}

function metadataAdapterRequiredAction(code: RagClinicalMetadataAdapterBlockCode): string {
  const actions: Record<RagClinicalMetadataAdapterBlockCode, string> = {
    provider_profile_mismatch:
      "Create or route the request through the adapter profile matching the requested provider.",
    lookup_kind_not_supported: "Use a supported lookup kind for this provider profile.",
    network_not_allowed: "Keep network disabled until provider credentials and approval gates are explicit.",
    paid_api_not_allowed: "Ask before enabling any paid metadata provider usage.",
    full_text_not_allowed: "Use metadata-only lookup until full-text license review is approved.",
    raw_result_logging_not_allowed: "Log only safe counts and reason codes, never raw provider payloads.",
    lookup_value_missing: "Provide PMID, PMCID, DOI, or sanitized query text.",
    source_family_not_supported_by_provider:
      "Route the request to the matching provider profile or change the source family.",
    registry_policy_blocked_candidate:
      "Fix or reject blocked candidates before retrieval, citation, embedding, or storage.",
  };

  return actions[code];
}

function uniqueBlocks(
  blocks: readonly RagClinicalMetadataAdapterBlock[],
): readonly RagClinicalMetadataAdapterBlock[] {
  const byCode = new Map<RagClinicalMetadataAdapterBlockCode, RagClinicalMetadataAdapterBlock>();

  for (const current of blocks) {
    byCode.set(current.code, current);
  }

  return Array.from(byCode.values());
}

function clampMaxResults(maxResults: number): number {
  if (!Number.isFinite(maxResults) || maxResults < 1) {
    return 1;
  }

  return Math.min(Math.trunc(maxResults), 25);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
