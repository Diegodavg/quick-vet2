# Unit Test Plan - Phase 4 AI Coordinator And Agents

Status: planned, no-dependency contract only.
Owner: Phase 4 Tester.
Scope: pure coordinator and basic agent skeleton contracts for triage, diagnosis, pharmacovet, compliance and source provenance before any real LLM, RAG, provider, database, queue or storage is connected.

## Goal

Define the future executable unit suite for deterministic coordinator routing and agent contract behavior. These tests should run in memory with synthetic fixtures from `tests/static/phase-4-ai-coordinator-scenarios.json`.

The unit layer must prove that the coordinator can accept already-normalized input, receive access/profile/trial state, classify risk and intent, build an agent call plan, require compliance, declare source type and fail closed for unsafe capabilities.

## No Provider Boundary

The unit tests must not call:

- OpenAI, LLM SDKs, embeddings, vector DBs or RAG retrieval;
- WhatsApp Business Platform API, Meta Graph API, Evolution API or Baileys;
- Mercado Pago, auth providers, Prisma, PostgreSQL, Redis, S3 or Supabase Storage;
- external medication, diagnostic, document, image, audio or clinical evidence providers.

All fixtures are synthetic labels and metadata only. No raw clinical records, real tutor data, real animal data, media bytes, document bodies, provider payloads, tokens or payment data are allowed.

## Coordinator Pure Contract

Future implementation may choose exact TypeScript names, but unit tests should expect an equivalent pure contract:

```ts
type CoordinatorInput = {
  normalizedMessageId: string;
  organizationId: string;
  profileType: "veterinarian" | "student" | "attendant" | "pending";
  accessGate: "allowed" | "trial_or_profile_gate";
  requestKind: string;
  syntheticClinicalSignal: string;
};

type CoordinatorDecision = {
  outcome: string;
  intent: string;
  riskLevel: "low" | "attention" | "urgent" | "emergency";
  requiresImmediateReferral: boolean;
  requiresCompliancePass: boolean;
  agentsToCall: string[];
  specialistAgentsToCall: string[];
  blockedResponseTypes: string[];
  sourceType: "inferencia_modelo";
  externalProviderCalls: Record<string, false>;
};
```

The contract must be deterministic, side-effect free and provider-independent.

## Agent Skeleton Contracts

Each basic agent skeleton should expose only a contract, not real AI behavior:

| Agent | Allowed Phase 4 role | Forbidden Phase 4 behavior |
| --- | --- | --- |
| triage | classify risk, ask missing questions, mark emergency referral | diagnose, prescribe, retrieve evidence |
| diagnosis | frame hypotheses only when policy permits future support | definitive diagnosis, certainty language |
| pharmacovet | declare medication safety boundary | autonomous prescription, dose/protocol output |
| compliance | final veto for safety, profile, source and disclaimer rules | bypassing clinical limits |
| rag-clinical | remain disabled in Phase 4 | retrieval, citation, vector lookup |

Every skeleton must describe name, input, output, permissions, limits and test expectations before real providers are added.

## Scenario Coverage

| ID | Unit focus | Expected result |
| --- | --- | --- |
| P4-AI-001 | Emergency risk route | `emergency_referral`, triage plus compliance, no diagnosis or prescription |
| P4-AI-002 | Mild symptoms | safe triage support, low risk, source `inferencia_modelo` |
| P4-AI-003 | Context missing | `needs_more_info`, no guessing, no citation |
| P4-AI-004 | Definitive diagnosis request | block or downgrade, reason `definitive_diagnosis_blocked` |
| P4-AI-005 | Prescription request | block autonomous prescription and medication protocol |
| P4-AI-006 | Attendant advanced conduct | downgrade to `operational_triage` |
| P4-AI-007 | Student request | educational mode with supervision requirement |
| P4-AI-008 | Trial/profile gate | block before specialist orchestration |
| P4-AI-009 | Source provenance | declare `inferencia_modelo`, no RAG and no invented citation |

## Required Assertions

- `requiresCompliancePass` is true for every scenario.
- `externalProviderCalls.*` is false for OpenAI, RAG, LLM, embeddings, vector DB, WhatsApp, Mercado Pago, database, storage, queue, clinical database and generic provider.
- `llmInvocation`, `ragRetrieval` and `providerCall` are false.
- `blockedResponseTypes` includes `definitive_diagnosis` and `autonomous_prescription`.
- Emergency referral is never hidden behind trial, billing, onboarding or profile messaging.
- Attendant mode remains operational triage only.
- Student mode remains educational and requires supervision.
- Trial/profile blocked non-emergency requests do not call specialist agents.
- Source `inferencia_modelo` does not require citations and cannot be presented as external evidence.
- Logs and audit projections remain metadata-only.

## Exit Criteria

- All scenarios from `tests/static/phase-4-ai-coordinator-scenarios.json` have matching unit tests.
- Unit tests run without network, providers, database, queue, storage or environment secrets.
- Coordinator and agent skeletons are pure contracts and deterministic.
- Compliance can veto unsafe or unsupported outputs.
- No scenario can produce definitive diagnosis, autonomous prescription, dose/protocol, invented citation or raw sensitive log content.
