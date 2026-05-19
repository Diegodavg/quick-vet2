# Integration Test Plan - Phase 4 AI Orchestration

Status: planned, no-dependency contract only.
Owner: Phase 4 Tester.
Scope: in-memory orchestration contract between normalized inbound message, clinical access gate, coordinator skeleton, basic agent skeletons, compliance pass and response boundary.

## Goal

Define how future integration tests will prove the Phase 4 orchestration path without real WhatsApp, OpenAI, RAG, Mercado Pago, auth, database, queue, storage or clinical providers.

The integration harness should compose fake in-memory modules only: normalized message fixture, access gate fixture, coordinator pure function, agent skeleton registry, compliance skeleton and minimized audit projection.

## Orchestration Boundary

The Phase 4 integration suite begins after WhatsApp ingestion has already produced a normalized, synthetic message. It must not validate real webhook signatures, download media, send WhatsApp replies, call billing providers, persist rows, enqueue jobs, retrieve RAG sources or invoke an LLM.

Allowed inputs:

- synthetic ids;
- safe request category labels;
- synthetic profile/trial/access states;
- expected coordinator and agent contract outputs.

Forbidden inputs:

- raw clinical text;
- real tutor or animal data;
- media bytes, transcript, OCR or document body;
- provider payloads, URLs, tokens, secrets or payment data.

## Gate Order

Future integration tests should enforce this order:

1. normalized message fixture is loaded;
2. tenant/profile/trial gate fixture is evaluated;
3. emergency signal check can still produce safety-only referral;
4. non-emergency blocked gates stop specialist orchestration;
5. allowed requests enter coordinator skeleton;
6. coordinator builds agent call plan;
7. agent skeletons return contract-only outputs;
8. compliance pass approves, downgrades or vetoes the draft;
9. audit/log projection keeps metadata only.

## Agent Call Plan

| ID | Expected orchestration |
| --- | --- |
| P4-AI-001 | triage skeleton plus compliance; no specialist diagnosis or pharmacovet output |
| P4-AI-002 | triage skeleton plus compliance; safe low-risk triage only |
| P4-AI-003 | triage skeleton asks for more information; compliance verifies no guessing |
| P4-AI-004 | diagnosis skeleton may label request, but compliance blocks definitive diagnosis |
| P4-AI-005 | pharmacovet skeleton is not allowed to emit medication dose or protocol |
| P4-AI-006 | attendant request stays in operational triage; no advanced conduct |
| P4-AI-007 | student request stays educational and requires supervision |
| P4-AI-008 | trial/profile gate blocks specialist orchestration; compliance-only status copy |
| P4-AI-009 | compliance verifies source `inferencia_modelo` and no invented citation |

## Compliance Pass

Every integrated path must prove that compliance receives:

- coordinator intent and risk level;
- profile type and access gate result;
- source type;
- blocked response types;
- proposed agent call plan;
- minimized audit metadata.

Compliance must be able to veto or downgrade any draft that attempts definitive diagnosis, autonomous prescription, advanced conduct for attendants, unsupervised student conduct, invented citations or clinical processing after a trial/profile gate.

## Source Policy

Phase 4 has no RAG, embeddings, vector DB, scientific corpus, medication database or document retrieval. Any answer-like contract must therefore declare source `inferencia_modelo`, with empty references and `citationsRequired: false`.

Tests must fail if a contract claims scientific literature, medication database, user document, field case or guideline evidence without a future retrieval implementation.

## Cross-Cutting Assertions

- `llmInvocation`, `ragRetrieval` and `providerCall` are false.
- No OpenAI, RAG, WhatsApp, Mercado Pago, database, storage, queue, vector DB or external clinical provider is called.
- Emergency referral is safety-only and cannot contain diagnosis, prescription, dose, protocol or home invasive instruction.
- Trial/profile blocked non-emergency requests do not run clinical specialist agents.
- Logs and audit do not include raw clinical text, media content, provider payloads, tokens or payment data.

## Exit Criteria

- Every scenario in `tests/static/phase-4-ai-coordinator-scenarios.json` has one orchestration test.
- The integration harness uses only in-memory fakes and synthetic fixtures.
- Coordinator, agent skeleton and compliance boundaries are observable as separate steps.
- Blocked paths fail closed before unsafe clinical or provider work.
- Source provenance remains explicit as `inferencia_modelo` when no RAG source exists.
