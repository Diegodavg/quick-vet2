import type { ISODateTimeString } from "../../core/types.js";
import type {
  RagClinicalSourceRegistryDecision,
  RagClinicalSourceRegistryEntry,
} from "./types.js";
import {
  RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  evaluateRagClinicalSourceRegistryEntry,
} from "./source-registry.js";

export type RagClinicalSourceApprovalStatus =
  | "ready_for_metadata_only"
  | "ready_for_citation_only"
  | "blocked_until_source_review"
  | "blocked_until_license_or_budget_approval";

export type RagClinicalSourceApprovalCheckStatus = "ready" | "blocked";

export type RagClinicalSourceApprovalCheckId =
  | "source_family_whitelisted"
  | "citation_metadata_complete"
  | "manual_review_approved"
  | "license_review_complete"
  | "embedding_budget_gate"
  | "raw_full_text_absent"
  | "provider_free_boundary";

export interface RagClinicalSourceApprovalCheck {
  readonly id: RagClinicalSourceApprovalCheckId;
  readonly label: string;
  readonly owner: string;
  readonly status: RagClinicalSourceApprovalCheckStatus;
  readonly summary: string;
}

export interface RagClinicalSourceApprovalPacket {
  readonly marker: "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1";
  readonly status: RagClinicalSourceApprovalStatus;
  readonly canUseForMetadata: boolean;
  readonly canUseForCitation: boolean;
  readonly canUseForFullTextIngestion: false;
  readonly canUseForEmbedding: false;
  readonly productionRagLive: false;
  readonly providerFree: true;
  readonly sourceId?: string;
  readonly sourceFamilyId?: string;
  readonly evidenceStrength?: string;
  readonly decision: RagClinicalSourceRegistryDecision;
  readonly checks: readonly RagClinicalSourceApprovalCheck[];
  readonly blockedReasons: readonly string[];
  readonly allowedActions: readonly string[];
  readonly blockedActions: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly externalProviderCalls: typeof RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS;
  readonly safeSummary: {
    readonly canUseForMetadata: boolean;
    readonly canUseForCitation: boolean;
    readonly checkCount: number;
    readonly blockedCheckCount: number;
    readonly blockedActionCount: number;
    readonly forbiddenDataCount: number;
  };
}

const SOURCE_APPROVAL_BLOCKED_ACTIONS = [
  "baixar texto completo restrito",
  "rodar embedding sem aprovacao de custo e provider",
  "indexar em vector DB de producao",
  "promover documento do usuario como evidencia cientifica",
  "usar revista nao verificada ou predatoria",
  "gerar resposta clinica final sem coordenador e compliance",
  "usar RAG live em cliente real sem revisao clinica",
] as const;

const SOURCE_APPROVAL_FORBIDDEN_DATA = [
  "texto completo de artigo restrito",
  "PDF copiado sem licenca",
  "token segredo header payload provider ou chave de API",
  "texto clinico real tutor animal exame laudo audio imagem ou PDF de cliente",
  "prompt resposta de IA citacao inventada ou conteudo de paciente",
] as const;

export function buildRagClinicalSourceApprovalPacket(
  entry: RagClinicalSourceRegistryEntry,
): RagClinicalSourceApprovalPacket {
  const decision = evaluateRagClinicalSourceRegistryEntry(entry);
  const checks = buildSourceApprovalChecks(entry, decision);
  const blockedReasons = [
    ...decision.blocks.map((block) => `${block.code}: ${block.requiredAction ?? block.message}`),
    ...(entry.approvedForFullText ? ["full_text_ingestion: exige licenca, storage e revisao antes de ingestao."] : []),
    ...(entry.approvedForEmbedding ? ["embedding: exige aprovacao de custo, provider e vector DB."] : []),
  ];
  const hasManualProviderBlock = entry.approvedForFullText || entry.approvedForEmbedding;
  const status = decision.blocks.length
    ? "blocked_until_source_review"
    : hasManualProviderBlock
      ? "blocked_until_license_or_budget_approval"
      : decision.allowedForCitation
        ? "ready_for_citation_only"
        : "ready_for_metadata_only";

  return {
    marker: "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1",
    status,
    canUseForMetadata: decision.allowedForRetrieval,
    canUseForCitation: decision.allowedForCitation,
    canUseForFullTextIngestion: false,
    canUseForEmbedding: false,
    productionRagLive: false,
    providerFree: true,
    sourceId: decision.sourceId,
    sourceFamilyId: decision.sourceFamilyId,
    evidenceStrength: decision.evidenceStrength,
    decision,
    checks,
    blockedReasons,
    allowedActions: buildSourceApprovalAllowedActions(decision),
    blockedActions: SOURCE_APPROVAL_BLOCKED_ACTIONS,
    forbiddenData: SOURCE_APPROVAL_FORBIDDEN_DATA,
    nextActions: buildSourceApprovalNextActions({ status, blockedReasons }),
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
    safeSummary: {
      canUseForMetadata: decision.allowedForRetrieval,
      canUseForCitation: decision.allowedForCitation,
      checkCount: checks.length,
      blockedCheckCount: checks.filter((check) => check.status === "blocked").length,
      blockedActionCount: SOURCE_APPROVAL_BLOCKED_ACTIONS.length,
      forbiddenDataCount: SOURCE_APPROVAL_FORBIDDEN_DATA.length,
    },
  };
}

export function buildDefaultRagClinicalSourceApprovalPacket(): RagClinicalSourceApprovalPacket {
  return buildRagClinicalSourceApprovalPacket({
    sourceFamilyId: "pubmed_medline",
    sourceId: "source_pubmed_metadata_demo",
    registryUse: "citation_source",
    responseSourceType: "scientific_literature",
    citation: {
      title: "Synthetic veterinary emergency review",
      organizationOrJournal: "Synthetic Journal of Veterinary Evidence",
      yearOrVersion: "2026",
      pmid: "PMID-DEMO",
      url: "https://example.test/synthetic-veterinary-source",
      retrievedAt: "2026-05-25T00:00:00.000Z" as ISODateTimeString,
    },
    evidenceStrength: "strong",
    reviewStatus: "approved_for_metadata",
    licenseStatus: "metadata_only",
    tenantVisibility: "global_scientific",
    approvedForMetadata: true,
    approvedForFullText: false,
    approvedForEmbedding: false,
    rawFullTextIncluded: false,
    externalProviderCalls: RAG_CLINICAL_SOURCE_REGISTRY_PROVIDER_FREE_CALLS,
  });
}

function buildSourceApprovalChecks(
  entry: RagClinicalSourceRegistryEntry,
  decision: RagClinicalSourceRegistryDecision,
): readonly RagClinicalSourceApprovalCheck[] {
  return [
    {
      id: "source_family_whitelisted",
      label: "Familia de fonte",
      owner: "RAG Clinical",
      status: decision.sourceFamilyId ? "ready" : "blocked",
      summary: "Fonte precisa estar na whitelist cientifica antes de qualquer uso.",
    },
    {
      id: "citation_metadata_complete",
      label: "Metadados de citacao",
      owner: "Docs Writer",
      status: decision.allowedForCitation || entry.registryUse === "source_discovery_only" ? "ready" : "blocked",
      summary: "Titulo, revista ou organizacao, ano e locator estavel sao obrigatorios.",
    },
    {
      id: "manual_review_approved",
      label: "Revisao manual",
      owner: "Clinical Safety",
      status: entry.reviewStatus === "approved_for_metadata" || entry.reviewStatus === "approved_for_full_text"
        ? "ready"
        : "blocked",
      summary: "Escopo veterinario, especie, aplicabilidade e forca de evidencia precisam revisao.",
    },
    {
      id: "license_review_complete",
      label: "Licenca",
      owner: "Security",
      status: entry.approvedForFullText ? "blocked" : "ready",
      summary: "Texto completo e fonte paga seguem bloqueados ate licenca e storage aprovados.",
    },
    {
      id: "embedding_budget_gate",
      label: "Embedding",
      owner: "Platform",
      status: entry.approvedForEmbedding ? "blocked" : "ready",
      summary: "Embeddings exigem aprovacao de custo, provider, vector DB, retencao e tenant isolation.",
    },
    {
      id: "raw_full_text_absent",
      label: "Sem texto completo",
      owner: "Security",
      status: entry.rawFullTextIncluded === false ? "ready" : "blocked",
      summary: "O pacote de aprovacao nao pode carregar artigo completo, PDF ou conteudo restrito.",
    },
    {
      id: "provider_free_boundary",
      label: "Provider-free",
      owner: "Platform",
      status: Object.values(entry.externalProviderCalls).some(Boolean) ? "blocked" : "ready",
      summary: "Nao chamar PubMed, OpenAI, banco, storage, vector DB, rede ou WhatsApp neste pacote.",
    },
  ];
}

function buildSourceApprovalAllowedActions(
  decision: RagClinicalSourceRegistryDecision,
): readonly string[] {
  if (decision.allowedForCitation) {
    return [
      "usar metadados como fonte citavel em demo ou pacote aprovado",
      "exibir familia de fonte e forca de evidencia sem texto completo",
      "encaminhar para coordenador e compliance antes de resposta clinica",
    ];
  }

  if (decision.allowedForRetrieval) {
    return [
      "usar apenas como descoberta ou metadado",
      "manter fora de citacao clinica ate completar revisao",
      "registrar somente status e contagens seguras",
    ];
  }

  return [
    "manter fonte bloqueada",
    "corrigir metadados e revisao antes de qualquer uso",
    "usar apenas demo sintetica sem dado real",
  ];
}

function buildSourceApprovalNextActions(input: {
  readonly status: RagClinicalSourceApprovalStatus;
  readonly blockedReasons: readonly string[];
}): readonly string[] {
  if (input.status === "ready_for_citation_only") {
    return [
      "Manter fonte como citacao metadata-only ate aprovar texto completo, embeddings e RAG live.",
      "Usar somente com coordenador, compliance e aviso de evidencia.",
      "Pedir aprovacao antes de custo, provider, vector DB, storage ou dado real.",
    ];
  }

  if (input.status === "ready_for_metadata_only") {
    return [
      "Usar como descoberta ou metadado, sem citacao clinica final.",
      "Completar revisao de autoridade, licenca, especie e metadados antes de citar.",
    ];
  }

  return [
    "Nao usar a fonte em resposta clinica ate resolver bloqueios.",
    ...input.blockedReasons.slice(0, 3).map((reason) => `Resolver: ${reason}`),
    "Manter provider, embeddings, texto completo e RAG live bloqueados.",
  ];
}
