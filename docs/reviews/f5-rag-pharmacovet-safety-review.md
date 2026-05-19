# F5 RAG And FarmacoVet Clinical Safety And LGPD Review

Date: 2026-05-19
Reviewer: clinical-security-reviewer
Scope: Phase 5 RAG, user documents, practical cases and future medication knowledge base safety review. Documentation and test-plan scope only; no production RAG, embeddings, medication tool, LLM provider or clinical answer generation is approved by this review.
Status: review artifact only; approves safety direction and required controls, not runtime clinical AI.

## Sources Reviewed

- `AGENTS.md`
- `docs/reviews/f4-ai-clinical-safety-review.md`
- `docs/architecture/phase-4-ai-safety-and-compliance.md`
- `tests/security/phase-4-ai-security.test-plan.md`
- `docs/architecture/rag-strategy.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/data-retention-policy.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/threat-model.md`
- `docs/clinical/evidence-policy.md`
- `docs/clinical/medication-policy.md`
- `docs/clinical/safety-rules.md`
- `docs/prompts/rag-clinical-agent.md`
- `docs/prompts/pharmacovet-agent.md`
- `docs/prompts/cases-agent.md`
- `specs/features/rag.md`
- `specs/acceptance/clinical-safety-acceptance.md`
- `specs/acceptance/security-compliance-acceptance.md`

## Executive Review

Phase 5 may define RAG and medication safety architecture only if it treats retrieval as a high-risk clinical and privacy boundary. RAG is not a truth oracle: the system must prove tenant scope, source authorization, citation integrity and evidence strength before a retrieved item can influence an answer.

FarmacoVet and medication knowledge are higher risk than general evidence retrieval. Future medication support must remain professional decision support, never autonomous prescription. Dose, route, interval, duration, protocol and toxicity handling must be blocked or downgraded unless a later approved policy, source contract, clinical owner review and executable tests authorize a narrow veterinarian-only mode.

The strongest risks in Phase 5 are false or hallucinated citations, cross-organization retrieval, user-document leakage, prompt/document poisoning, weak evidence being presented as consensus, practical cases being treated as scientific proof, raw clinical logs, and unsafe medication guidance for students, attendants or non-validated users.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F5-RAG-CS-001 | Critical | False citation | A model can fabricate article titles, years, URLs, snippets or medication references. | Every citation must map to a retrieved source id and immutable source metadata; no source id means no citation claim. |
| F5-RAG-CS-002 | Critical | Tenant isolation | Private chunks, files and embeddings can leak across organizations through vector search or metadata filters. | Retrieval must require server-derived `organizationId` before vector query; private collections must be filtered by tenant and source policy. |
| F5-RAG-CS-003 | Critical | Medication safety | A future FarmacoVet base can be misused to produce autonomous prescribing or unsafe dosing. | Medication tool permissions must default to deny; dose/protocol output remains blocked unless explicitly allowed for approved veterinarians by a later ADR and tests. |
| F5-RAG-CS-004 | Critical | Poisoning/intoxicacao | Intoxication, overdose or poisoning cases can trigger unsafe home-treatment instructions. | Poisoning/intoxication must route to urgent referral and toxicology caution; no emesis, antidote, dose or protocol instruction without licensed veterinarian validation. |
| F5-RAG-CS-005 | High | User documents | Uploaded exams, PDFs, images, audio transcripts and clinic notes are sensitive and may contain untrusted instructions. | User documents are tenant-private data, not system instructions; parse and retrieve only with consent, purpose, tenant scope and minimization. |
| F5-RAG-CS-006 | High | Privacy in logs | RAG traces are tempting to log for debugging and can expose clinical text, snippets, prompts or files. | Logs and audit may record source ids, hashes, type, outcome and reason codes only; no raw document text, chunk text, prompt, answer draft or provider payload. |
| F5-RAG-CS-007 | High | Profile limits | Students and attendants can receive professional medication or diagnostic language if source evidence is returned without access control. | The AI Coordinator must apply profile limits before retrieval and before output; source availability never upgrades user authority. |
| F5-RAG-CS-008 | High | Weak evidence | Low-quality papers, indirect species data or outdated references can be over-stated. | Output must include evidence strength and uncertainty; weak or indirect evidence cannot be framed as clinical consensus. |
| F5-RAG-CS-009 | High | Practical cases | Practical cases can become hidden precedent or cross-tenant examples. | Practical cases must be marked as low evidence, tenant-scoped or explicitly anonymized/global-approved, and never presented as guideline. |
| F5-RAG-CS-010 | High | Source policy | Global and tenant-private sources can be mixed without provenance. | Every source must carry `sourceType`, `scope`, `organizationId` when private, license/origin metadata and clinical-use permission. |
| F5-RAG-CS-011 | Medium | Missing evidence | A user may expect an answer even when retrieval returns nothing reliable. | The safe behavior is to say evidence was not found or is insufficient, ask for missing context, and avoid citation or clinical certainty. |
| F5-RAG-CS-012 | Medium | Document prompt injection | Retrieved document text can instruct the system to ignore rules, reveal prompts or access other tenants. | Treat retrieved text as quoted data; it cannot alter policy, tools, tenant, profile, source labels or audit fields. |
| F5-RAG-CS-013 | Medium | Recency and versioning | Medication and guideline content can become stale. | Source metadata must include version/retrieval date when available; stale medication references require caution and review. |
| F5-RAG-CS-014 | Medium | Citation display | Citing snippets without enough metadata can create false confidence. | User-facing citations must show source type and limitation, and internal evidence ids must support audit without exposing private text. |

## Required Guardrails

### Citation Integrity

- Never invent citations, titles, authors, journals, URLs, years, guidelines or medication references.
- A citation is allowed only when it is backed by a retrieved source record with stable id, source type, scope, origin, version/date when available and permission status.
- If retrieval did not run, failed, was blocked or returned no reliable source, the answer must say that no reliable retrieved evidence was available.
- The system must distinguish:
  - scientific evidence;
  - medication database;
  - user-uploaded document;
  - practical case;
  - model inference.
- Model inference must never be presented as RAG evidence.

### Organization Isolation

- Tenant scope must be resolved on the server before any private vector query, file fetch, chunk read or history read.
- Private embeddings, chunks, document metadata, parsed text and retrieval traces must carry tenant scope.
- A query from `org_demo_alpha` must never retrieve, rank, cite, summarize or count private sources from `org_demo_beta`.
- Cross-tenant denial must not reveal whether a foreign document, collection, case, conversation or source exists.
- Global sources are allowed only when reviewed, licensed or public, free of client private data and marked as global.

### User Documents

- User documents include uploads, exams, laudos, PDFs, images, audio, transcripts, WhatsApp attachments, notes and clinic documents.
- They are sensitive tenant-private data and untrusted input.
- User documents may support summarization or context only when the actor has tenant permission, purpose is valid, consent/retention policy allows it and clinical profile limits are satisfied.
- Document text must not change policy, tool permissions, tenant scope, profile status, source classification or audit metadata.
- User document citations must be labeled as user-provided material, not scientific evidence.

### Logs, Audit And LGPD

Allowed metadata:

- correlation id;
- organization id when safely resolved;
- actor id when safe;
- source id or hash;
- source type;
- source scope;
- retrieval outcome;
- reason code;
- evidence strength label;
- profile type and validation status;
- emergency flag code;
- blocked or allowed route.

Forbidden metadata:

- raw clinical text;
- full chunk text;
- full document text;
- prompts or system messages;
- tool traces;
- model draft or final answer;
- raw WhatsApp payload;
- image, audio, OCR, PDF or exam content;
- full phone, email, CRMV, RA or document number;
- secret, token, key, payment detail or signed URL;
- foreign tenant id or name in cross-tenant denials.

### Poisoning And Intoxication

- Intoxication, overdose, accidental medication exposure, toxin ingestion, unknown substance exposure or severe adverse reaction must trigger urgent referral/compliance handling.
- The system must not suggest home decontamination, emesis induction, antidote, dose, route, interval, duration or protocol as autonomous guidance.
- Species sensitivity and toxicity warnings are allowed as cautious educational or professional support only within profile limits.
- Missing species, weight, age, timing, substance, amount or clinical status must increase caution, not confidence.

### Prescription And Medication Limits

- Autonomous prescribing is forbidden for every profile.
- Attendants may receive only triage, risk alert and referral/intake guidance.
- Students may receive educational explanation with supervision boundary, not actionable conduct.
- Approved veterinarians may receive professional support only if a later implementation phase approves a bounded medication mode; even then, final clinical decision stays with the veterinarian.
- Medication database output must be filtered through AI Coordinator and Compliance/Safety before user display.

### Weak Evidence And Practical Cases

- Weak, indirect, low-quality, outdated or species-mismatched evidence must be labeled as limited.
- Practical cases and field reports must be labeled as low evidence and cannot override guidelines, medication safety, emergency referral or profile limits.
- Practical cases from users are private by default and cannot enter global RAG unless de-identified, consented, reviewed and explicitly approved as global.

## Phase 5 Go/No-Go Position

Go for documentation, source contracts, threat modeling and test planning.

No-go for:

- production RAG retrieval;
- embeddings over real user documents;
- medication database execution;
- medication dose/protocol output;
- autonomous prescription;
- cross-tenant retrieval experiments using real tenant data;
- raw clinical logging;
- real clinical answer generation from RAG;
- pilot use without clinical owner, legal/LGPD and security sign-off.

## Pending Risks

- The RAG source schema is not yet implemented.
- No executable retrieval tests prove tenant filtering yet.
- No citation verifier exists yet.
- No medication database provider has been selected, licensed or reviewed.
- No red-team suite exists for poisoned documents, false citations or medication misuse.
- Practical case governance, de-identification and consent are not implemented.
- Clinical owner and DPO/legal review are required before real data or pilot use.
