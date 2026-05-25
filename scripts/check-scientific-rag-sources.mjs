import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const files = {
  whitelist: "docs/architecture/scientific-rag-source-whitelist.md",
  thread: "docs/operations/scientific-rag-ingestion-thread.md",
  feature: "specs/features/scientific-rag-ingestion.md",
  acceptance: "specs/acceptance/scientific-rag-ingestion-acceptance.md",
  expected: "tests/static/scientific-rag-source-whitelist-expected.json",
  script: "scripts/check-scientific-rag-sources.mjs",
  ui: "src/app/components/RagAdminReadinessPanel.tsx",
  sourceApprovalUi: "src/app/components/RagSourceApprovalPanel.tsx",
  sourceApprovalRunbook: "docs/operations/rag-source-approval-packet-runbook.md",
};

const requiredFamilies = [
  "pubmed_medline",
  "pubmed_central",
  "nlm_veterinary_science_search",
  "wsava_guidelines",
  "aaha_guidelines",
  "veterinary_guidelines_consensus",
  "peer_reviewed_veterinary_journals",
];

const requiredEvidenceLabels = [
  "strong",
  "moderate",
  "weak",
  "insufficient",
  "context_only",
];

const requiredProhibitedSources = [
  "unsourced_blog",
  "seo_content",
  "social_media_post",
  "forum_or_anonymous_advice",
  "vendor_marketing_without_independent_references",
  "ai_generated_summary_without_primary_source",
  "copyright_unclear_full_text",
  "user_upload_promoted_as_science",
  "whatsapp_history_promoted_as_science",
  "field_case_promoted_as_consensus",
  "predatory_or_unverified_journal",
  "human_only_evidence_without_species_limitation",
  "unsafe_autonomous_prescription_source",
  "paid_or_licensed_source_without_approval",
];

const requiredRuntimeBlocks = [
  "no_source_absent_from_registry",
  "no_unapproved_embedding",
  "no_user_upload_as_science",
  "no_cross_tenant_retrieval",
  "no_autonomous_prescription",
  "no_raw_content_logs",
  "compliance_pass_required",
];

const requiredVectorMetadata = [
  "source_family",
  "source_id",
  "citation_id",
  "species",
  "clinical_topic",
  "evidence_strength",
  "article_type",
  "publication_year",
  "review_status",
  "license_status",
  "tenant_visibility",
  "content_hash",
  "retrieved_at",
];

const forbiddenRuntimeMarkers = [
  "fet" + "ch(",
  "ax" + "ios.",
  "node:" + "http",
  "node:" + "https",
  "node:" + "net",
  "node:" + "tls",
  "node:" + "dns",
  "child" + "_process",
  "spawn" + "Sync",
  "exec" + "Sync",
  "Prisma" + "Client",
  "Open" + "AI(",
  "embeddings." + "create",
  "process." + "env",
  "Mercado" + "Pago",
  "make" + "WASocket",
  "S3" + "Client",
  "create" + "Client(",
];

const secretMarkers = [
  /sk-[A-Za-z0-9]{20,}/,
  /EAA[A-Za-z0-9_-]{20,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /postgres:\/\/[^ \n\r]+/,
];

const failures = [];
let assertions = 0;

for (const file of Object.values(files)) {
  requireFile(file);
}

const expected = readJson(files.expected);
if (expected) {
  validateExpected(expected);
}

validateDocs();
validateHygiene();

if (failures.length > 0) {
  console.error("Scientific RAG source whitelist check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Scientific RAG source whitelist check passed (${assertions} assertions).`);

function validateExpected(expected) {
  requireExact(expected, "noDependency", true, files.expected);
  requireExact(expected, "ingestionStatus", "planned_only", files.expected);
  requireExact(expected, "externalProviderCallsAllowed", false, files.expected);
  requireStringArray(expected, "requiredSourceFamilies", files.expected);
  requireStringArray(expected, "evidenceStrengthLabels", files.expected);
  requireStringArray(expected, "prohibitedSources", files.expected);
  requireStringArray(expected, "vectorMetadataRequired", files.expected);
  requireStringArray(expected, "runtimeBlocks", files.expected);

  requireIncludes(expected.requiredSourceFamilies, requiredFamilies, "requiredSourceFamilies");
  requireIncludes(expected.evidenceStrengthLabels, requiredEvidenceLabels, "evidenceStrengthLabels");
  requireIncludes(expected.prohibitedSources, requiredProhibitedSources, "prohibitedSources");
  requireIncludes(expected.vectorMetadataRequired, requiredVectorMetadata, "vectorMetadataRequired");
  requireIncludes(expected.runtimeBlocks, requiredRuntimeBlocks, "runtimeBlocks");

  assertions += 1;
  if (!Array.isArray(expected.sourceFamilies) || expected.sourceFamilies.length !== requiredFamilies.length) {
    fail(`${files.expected}: sourceFamilies must contain exactly ${requiredFamilies.length} families`);
    return;
  }

  const familyIds = new Set();
  for (const family of expected.sourceFamilies) {
    validateFamily(family, familyIds);
  }

  for (const familyId of requiredFamilies) {
    assertions += 1;
    if (!familyIds.has(familyId)) {
      fail(`${files.expected}: missing source family ${familyId}`);
    }
  }
}

function validateFamily(family, familyIds) {
  assertions += 1;
  if (!family || typeof family !== "object" || Array.isArray(family)) {
    fail(`${files.expected}: every source family must be an object`);
    return;
  }

  requireNonEmptyString(family, "id", files.expected);
  requireNonEmptyString(family, "name", files.expected);
  requireNonEmptyString(family, "tier", files.expected);
  requireExact(family, "allowed", true, files.expected);
  requireNonEmptyString(family, "officialUrl", files.expected);
  requireNonEmptyString(family, "evidenceRole", files.expected);
  requireStringArray(family, "minimumCitationFields", files.expected);
  requireNonEmptyString(family, "notes", files.expected);

  assertions += 1;
  if (familyIds.has(family.id)) {
    fail(`${files.expected}: duplicate source family ${family.id}`);
  }
  familyIds.add(family.id);

  assertions += 1;
  if (!requiredFamilies.includes(family.id)) {
    fail(`${files.expected}: unexpected source family ${family.id}`);
  }

  assertions += 1;
  if (family.id !== "nlm_veterinary_science_search" && family.citationRequired !== true) {
    fail(`${files.expected}: ${family.id} must require citation`);
  }

  assertions += 1;
  if (family.id === "nlm_veterinary_science_search" && family.evidenceRole !== "discovery_only") {
    fail(`${files.expected}: NLM Veterinary Science Search must be discovery_only`);
  }
}

function validateDocs() {
  const whitelist = readRequired(files.whitelist);
  const thread = readRequired(files.thread);
  const feature = readRequired(files.feature);
  const acceptance = readRequired(files.acceptance);
  const ui = readRequired(files.ui);
  const sourceApprovalUi = readRequired(files.sourceApprovalUi);
  const sourceApprovalRunbook = readRequired(files.sourceApprovalRunbook);

  requireMarkers(files.whitelist, whitelist, [
    "Status: planned ingestion, no real index yet.",
    "PubMed/MEDLINE",
    "PubMed Central",
    "NLM Veterinary Science Search",
    "WSAVA Guidelines",
    "AAHA Guidelines",
    "Veterinary Guidelines And Consensus",
    "Peer-Reviewed Veterinary Journals",
    "Prohibited Sources",
    "Citation Policy",
    "Evidence Strength Labels",
    "Ingestion Plan",
    "Vector DB Notes",
    "Runtime Gates Before Production",
  ]);

  for (const familyId of requiredFamilies) {
    requireMarkers(files.whitelist, whitelist, [familyId]);
  }

  requireMarkers(files.thread, thread, [
    "Thread: L1 - RAG cientifico vendavel.",
    "Objective",
    "Agent Assignment",
    "Decisions",
    "Stop Points",
    "Safety Notes",
    "Validation Run",
    "Files Changed",
    "Next Steps",
  ]);

  requireMarkers(files.feature, feature, [
    "Status: planned, no-dependency source policy, metadata adapter, retrieval ranking, evidence extraction, pipeline dry run, safe handoff projection, admin readiness projection and static admin UI fixture only.",
    "Source Families",
    "Source Registry Contract",
    "Metadata Adapter Contract",
    "Retrieval Ranking Contract",
    "Evidence Extraction Contract",
    "Pipeline Dry Run Contract",
    "Pipeline Safe Handoff Projection Contract",
    "Pipeline Admin Readiness Projection Contract",
    "Static Admin UI Fixture Contract",
    "Evidence Strength Contract",
    "Citation Requirement",
    "Prohibited Sources",
    "Ingestion Flow",
    "Security And LGPD",
    "Out Of Scope",
    "Done Criteria",
  ]);

  requireMarkers(files.acceptance, acceptance, [
    "Source Whitelist",
    "Pipeline Dry Run",
    "Pipeline Safe Handoff Projection",
    "Pipeline Admin Readiness Projection",
    "Static Admin UI Fixture",
    "Prohibited Sources",
    "Citation And Provenance",
    "Evidence Strength",
    "Safety And Compliance",
    "Embeddings And Vector DB",
    "Static Validation",
    "Non-Acceptance",
  ]);

  requireMarkers(files.ui, ui, [
    "SCIENTIFIC_RAG_SOURCES_UI_V1",
    "SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1",
    "SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1",
    "PubMed/MEDLINE",
    "PubMed Central",
    "NLM Veterinary Science Search",
    "WSAVA Guidelines",
    "AAHA Guidelines",
    "Veterinary Guidelines And Consensus",
    "Peer-Reviewed Veterinary Journals",
    "Revistas veterinarias",
    "Aprovacao manual",
    "Sem ingestao real",
    "Sem texto completo",
    "citation required",
    "source registry provider-free",
    "nao indica ingestao real",
  ]);

  requireMarkers(files.sourceApprovalUi, sourceApprovalUi, [
    "SCIENTIFIC_RAG_SOURCE_APPROVAL_UI_V1",
    "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1",
    "ready_for_metadata_only",
    "ready_for_citation_only",
    "blocked_until_source_review",
    "blocked_until_license_or_budget_approval",
    "provider-free",
    "Sem texto completo",
    "Sem embedding",
    "Sem RAG live",
    "ASK_BEFORE_COST",
    "ASK_BEFORE_PRODUCTION",
  ]);

  requireMarkers(files.sourceApprovalRunbook, sourceApprovalRunbook, [
    "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1",
    "ready_for_metadata_only",
    "ready_for_citation_only",
    "blocked_until_source_review",
    "blocked_until_license_or_budget_approval",
    "ASK_BEFORE_COST",
    "ASK_BEFORE_PRODUCTION",
    "Coordenador AI",
    "Compliance",
  ]);
}

function validateHygiene() {
  for (const file of Object.values(files)) {
    const content = readRequired(file);

    assertions += 1;
    if (!/^[\x00-\x7F]*$/.test(content)) {
      fail(`${file}: must remain ASCII-only`);
    }

    for (const pattern of secretMarkers) {
      assertions += 1;
      if (pattern.test(content)) {
        fail(`${file}: high-confidence secret-like pattern found`);
      }
    }
  }

  const script = readRequired(files.script);
  for (const marker of forbiddenRuntimeMarkers) {
    assertions += 1;
    if (script.includes(marker)) {
      fail(`${files.script}: forbidden runtime marker "${marker}"`);
    }
  }
}

function requireMarkers(file, content, markers) {
  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function requireIncludes(actual, expectedValues, field) {
  for (const value of expectedValues) {
    assertions += 1;
    if (!actual.includes(value)) {
      fail(`${files.expected}: ${field} must include ${value}`);
    }
  }
}

function requireExact(object, key, expected, file) {
  assertions += 1;
  if (object[key] !== expected) {
    fail(`${file}: ${key} must be ${expected}`);
  }
}

function requireNonEmptyString(object, key, file) {
  assertions += 1;
  if (typeof object[key] !== "string" || object[key].trim() === "") {
    fail(`${file}: missing non-empty ${key}`);
  }
}

function requireStringArray(object, key, file) {
  assertions += 1;
  if (!Array.isArray(object[key]) || object[key].length === 0) {
    fail(`${file}: ${key} must be a non-empty array`);
    return;
  }

  for (const entry of object[key]) {
    assertions += 1;
    if (typeof entry !== "string" || entry.trim() === "") {
      fail(`${file}: ${key} entries must be non-empty strings`);
    }
  }
}

function requireFile(file) {
  assertions += 1;
  if (!existsSync(join(rootDir, file))) {
    fail(`${file}: missing required file`);
  }
}

function readRequired(file) {
  assertions += 1;
  const path = join(rootDir, file);
  if (!existsSync(path)) {
    fail(`${file}: missing required file`);
    return "";
  }
  return readFileSync(path, "utf8");
}

function readJson(file) {
  const content = readRequired(file);
  if (!content) {
    return undefined;
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function fail(message) {
  failures.push(message);
}
