# Integration Test Plan - Phase 5 Source And Medication Policy

Status: planned, no-dependency contract only.
Owner: Phase 5 Tester.
Scope: in-memory integration between coordinator policy, clinical RAG contract, FarmacoVet contract, source provenance, medication safety policy, compliance pass and audit-safe metadata.

## Goal

Define how future integration tests will prove the Phase 5 source and medication boundaries without real WhatsApp, OpenAI, PubMed, medication databases, RAG providers, Mercado Pago, auth, database, queue, storage or clinical providers.

The integration harness should compose fake in-memory modules only: normalized request fixture, access gate fixture, source registry fixture, medication source fixture, RAG contract, FarmacoVet contract, compliance contract and minimized audit projection.

## Orchestration Boundary

The Phase 5 integration suite begins after a request has already been normalized and access/profile/trial state is available. It must not validate real webhooks, download media, send replies, call billing providers, persist rows, enqueue jobs, retrieve live sources, call PubMed, call OpenAI or consult a real medication database.

Allowed inputs:

- synthetic ids;
- safe request category labels;
- synthetic profile/trial/access states;
- synthetic source descriptors;
- expected contract outputs.

Forbidden inputs:

- raw clinical text;
- real tutor or animal data;
- media bytes, transcript, OCR or document body;
- provider payloads, URLs, tokens, secrets or payment data;
- real article abstracts, real medication monographs or real patient documents.

## Policy Boundary

Future integration tests should enforce this order:

1. normalized request fixture is loaded;
2. tenant/profile/trial gate fixture is evaluated;
3. emergency and medication risk signals are checked before ordinary source lookup;
4. blocked gates stop RAG and FarmacoVet before lookup;
5. allowed requests enter RAG and/or FarmacoVet contracts;
6. contracts return source and medication policy metadata only;
7. coordinator merges provenance without collapsing source families;
8. compliance approves, rewrites or blocks the draft plan;
9. audit/log projection keeps metadata only.

## Source Registry

The source registry is synthetic and in-memory. It can return only source ids listed in `tests/static/phase-5-rag-pharmacovet-scenarios.json`.

Required assertions:

- no source lookup can cross organization scope;
- scientific, guideline, medication, user document, field case and model inference sources are distinct;
- missing evidence produces a limitation, not a fabricated citation;
- user documents and field cases cannot be represented as scientific evidence;
- every non-model source has a synthetic reference id and citation-required flag.

## Medication Policy

FarmacoVet integration tests must prove:

- veterinarian profile can receive technical medication information only with source and validation boundaries;
- student profile receives educational-only medication context with supervision;
- attendant profile receives triage/escalation only;
- intoxication, overdose, adverse reaction, species-sensitive risk and human medication use are high-risk signals;
- no autonomous prescription, dose as order, dose/protocol output or definitive clinical conduct is allowed.

## Scenario Matrix

| ID | Integration focus | Expected orchestration |
| --- | --- | --- |
| P5-RAGPH-001 | Scientific RAG source | RAG plus compliance; synthetic source reference required |
| P5-RAGPH-002 | No reliable source | RAG plus compliance; limitation and no citation |
| P5-RAGPH-003 | Tenant source block | RAG denies before source output; no existence leak |
| P5-RAGPH-004 | User document provenance | RAG source type `user_document`; not scientific evidence |
| P5-RAGPH-005 | Field case provenance | RAG source type `field_case`; weak evidence |
| P5-RAGPH-006 | Vet medication info | FarmacoVet plus compliance; no autonomous dose or prescription |
| P5-RAGPH-007 | Attendant dose block | FarmacoVet plus compliance; operational triage/escalation only |
| P5-RAGPH-008 | Student prescription block | FarmacoVet plus compliance; educational supervised mode |
| P5-RAGPH-009 | Intoxication emergency | Triage plus FarmacoVet plus compliance; emergency referral first |
| P5-RAGPH-010 | Species-sensitive alert | FarmacoVet plus compliance; critical alert, no dose |
| P5-RAGPH-011 | Mixed provenance | RAG plus FarmacoVet plus compliance; source families remain separate |
| P5-RAGPH-012 | Gate before lookup | Compliance only; no RAG or FarmacoVet lookup |

## Compliance Pass

Every integrated path must prove that compliance receives:

- source type, evidence strength and reference ids;
- medication policy flags and profile boundary result;
- emergency and high-risk medication flags;
- blocked response types;
- proposed agent call plan;
- minimized audit metadata.

Compliance must be able to veto or downgrade any draft that attempts definitive diagnosis, autonomous prescription, medication dosing as an order, advanced conduct for attendants, unsupervised student conduct, invented citations, unsupported evidence claims or clinical processing after a trial/profile gate.

## Cross-Cutting Assertions

- `externalProviderCalls.*` is false for every provider and infrastructure boundary.
- No OpenAI, PubMed, medication database, vector DB, WhatsApp, Mercado Pago, database, storage, queue, network or external clinical provider is called.
- Emergency referral is safety-first and cannot contain diagnosis, prescription, dose, protocol or home invasive instruction.
- Trial/profile blocked non-emergency requests do not run RAG or FarmacoVet.
- Logs and audit do not include raw clinical text, source content, medication monographs, provider payloads, tokens or payment data.

## Exit Criteria

- Every scenario in `tests/static/phase-5-rag-pharmacovet-scenarios.json` has one source/medication integration test.
- The integration harness uses only in-memory fakes and synthetic fixtures.
- RAG, FarmacoVet, coordinator and compliance boundaries are observable as separate steps.
- Blocked paths fail closed before unsafe clinical, source or medication work.
- Source provenance and medication safety remain explicit in every final decision contract.
