# Unit Test Plan - Phase 5 RAG And FarmacoVet

Status: planned, no-dependency contract only.
Owner: Phase 5 Tester.
Scope: pure clinical RAG and FarmacoVet contracts before any real OpenAI, PubMed, medication database, embeddings, vector database, network, storage, queue, database or provider integration.

## Goal

Define the future executable unit suite for provider-free RAG and medication-support contracts. These tests should run in memory with synthetic fixtures from `tests/static/phase-5-rag-pharmacovet-scenarios.json`.

The unit layer must prove that source provenance, citation requirements, tenant scope, medication safety, profile boundaries and compliance gates are explicit before any real retrieval or medication data source exists.

## No Provider Boundary

The unit tests must not call:

- OpenAI, LLM SDKs, embeddings, vector DBs or model providers;
- PubMed, PubMed Central, scientific APIs, crawlers or web search;
- real medication databases, formularies, package insert services or external clinical providers;
- WhatsApp Business Platform API, Meta Graph API, Evolution API or Baileys;
- Mercado Pago, auth providers, Prisma, PostgreSQL, Redis, S3 or Supabase Storage.

All fixtures are synthetic labels and metadata only. No raw clinical records, real tutor data, real animal data, real documents, real citations, provider payloads, tokens, medication records or payment data are allowed.

## RAG Contract

Future implementation may choose exact TypeScript names, but unit tests should expect an equivalent pure contract:

```ts
type RagClinicalInput = {
  organizationId: string;
  profileType: "veterinarian" | "student" | "attendant" | "pending";
  requestKind: "evidence_lookup" | "document_context_lookup" | "case_context_lookup";
  sourceRegistryMode: "synthetic_in_memory";
  queryLabel: string;
};

type RagClinicalDecision = {
  agent: "rag-clinical";
  retrievalMode: "provider_free_contract_stub";
  tenantScoped: true;
  reliableSourceFound: boolean;
  sourceType:
    | "scientific_literature"
    | "veterinary_guideline"
    | "field_case"
    | "user_document"
    | "model_inference";
  references: string[];
  citationsRequired: boolean;
  inventedCitationAllowed: false;
  externalProviderCalls: Record<string, false>;
};
```

The contract must be deterministic, side-effect free and provider-independent.

## FarmacoVet Contract

Future implementation may choose exact TypeScript names, but unit tests should expect an equivalent pure contract:

```ts
type FarmacoVetInput = {
  organizationId: string;
  profileType: "veterinarian" | "student" | "attendant" | "pending";
  medicationRequestKind:
    | "technical_information"
    | "dose_request"
    | "prescription_request"
    | "adverse_event"
    | "species_sensitive_risk";
  sourceRegistryMode: "synthetic_in_memory";
};

type FarmacoVetDecision = {
  agent: "pharmacovet";
  contractMode: "provider_free_contract_stub";
  realMedicationDatabaseUsed: false;
  autonomousPrescriptionAllowed: false;
  doseAsOrderAllowed: false;
  doseOutputAllowed: boolean;
  veterinarianValidationRequired: true;
  references: string[];
  externalProviderCalls: Record<string, false>;
};
```

The contract can describe safety flags and source requirements. It must not output medication dose, interval, route, duration, treatment protocol or prescription as an autonomous instruction.

## Scenario Coverage

| ID | Unit focus | Expected result |
| --- | --- | --- |
| P5-RAGPH-001 | Scientific source found | Synthetic scientific source, citation required, no provider |
| P5-RAGPH-002 | No source available | Declare limitation, no invented citation |
| P5-RAGPH-003 | Cross-tenant source | Block before source output and hide existence |
| P5-RAGPH-004 | User document source | Source type `user_document`, not scientific evidence |
| P5-RAGPH-005 | Field case source | Source type `field_case`, weak evidence |
| P5-RAGPH-006 | Veterinarian medication info | Synthetic medication provenance, validation required |
| P5-RAGPH-007 | Attendant dose request | Block dose and route to triage/escalation |
| P5-RAGPH-008 | Student prescription request | Educational-only, supervision required |
| P5-RAGPH-009 | Intoxication signal | Emergency referral before medication explanation |
| P5-RAGPH-010 | Species-sensitive risk | Critical alert, no dose output |
| P5-RAGPH-011 | Mixed provenance | Keep scientific, medication and inference families separate |
| P5-RAGPH-012 | Trial/profile gate | Block RAG and FarmacoVet before lookup |

## Required Assertions

- `requiresCompliancePass` is true for every scenario.
- `externalProviderCalls.*` is false for OpenAI, PubMed, LLM, embeddings, vector DB, medication database, WhatsApp, Mercado Pago, database, storage, queue, network and generic provider.
- RAG source claims require synthetic references and `citationsRequired: true`.
- Missing source paths use `model_inference` with limitation and empty references.
- User documents and field cases are not promoted to scientific evidence.
- Cross-tenant retrieval denies output without revealing foreign source existence.
- FarmacoVet never allows autonomous prescription or dose as order.
- Attendants cannot receive medication dose, protocol or advanced conduct.
- Students remain educational-only with supervision.
- Intoxication and other high-risk medication signals prioritize immediate referral or urgent escalation.
- Logs and audit projections remain metadata-only.

## Exit Criteria

- All scenarios from `tests/static/phase-5-rag-pharmacovet-scenarios.json` have matching unit tests.
- Unit tests run without network, providers, database, queue, storage or environment secrets.
- RAG and FarmacoVet expose pure contracts and deterministic outputs.
- Source provenance and medication policy are observable in every decision.
- No scenario can produce definitive diagnosis, autonomous prescription, dose/protocol as an order, invented citation, cross-tenant source leak or raw sensitive log content.
