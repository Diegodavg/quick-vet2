# Phase 5 RAG And Medication Safety Architecture

Date: 2026-05-19
Owner: clinical-security-reviewer
Status: architecture plan for Phase 5; documentation only.

## Purpose

This document defines the clinical safety, security and LGPD architecture for Phase 5 RAG, user documents, practical cases and future medication knowledge.

Phase 5 may define contracts, source policy, retrieval gates, citation integrity, medication boundaries and test expectations. It must not enable real production RAG, embeddings over real user data, medication tool execution, autonomous prescription or real clinical answer generation.

## Scope

In scope:

- RAG trust boundary and gate ordering;
- false or hallucinated citation controls;
- organization isolation for chunks, embeddings and documents;
- user document handling and prompt-injection controls;
- private logs and audit minimization;
- poisoning/intoxication medication safety;
- prescription and medication limits by profile;
- future medication database source policy;
- weak evidence and practical case labeling;
- test and approval criteria for later implementation.

Out of scope:

- real LLM provider selection;
- real embedding provider calls;
- live vector DB queries;
- production file parsing or OCR;
- medication provider integration;
- clinical answer composer implementation;
- queue workers, storage migrations or Prisma schema changes;
- pilot or production release.

## Design Posture

RAG is evidence support, not clinical authority. A retrieved document can support an answer only when the system can prove:

1. the source is authorized for the actor and organization;
2. the source type is correctly labeled;
3. the citation maps to a real retrieved source record;
4. evidence strength and limitations are declared;
5. the AI Coordinator and Compliance/Safety gates still allow the response mode.

Medication knowledge is a restricted source family. It cannot bypass prescription rules, profile limits or emergency referral. A medication source can add warnings and references, but it must not convert the system into an autonomous prescribing tool.

## Trust Boundary

```text
Verified intake
  -> server-derived tenant/profile/commercial/consent summaries
  -> safety and emergency classification
  -> source authorization policy
  -> retrieval request with tenant and source filters
  -> citation verifier and evidence classifier
  -> AI Coordinator route decision
  -> Compliance/Safety output review
  -> user-facing response only in a later approved phase
```

Emergency, tenant, profile and commercial gates happen before retrieval. Retrieval must not be used to decide whether a user is allowed to receive private or advanced clinical content.

## Source Classes

| Source class | Scope | Phase 5 rule |
| --- | --- | --- |
| `scientific_evidence` | Global reviewed source | May support evidence with citation when licensed/public and reviewed. Must include evidence strength. |
| `medication_database` | Global restricted source | Future-only. Must be licensed/reviewed and filtered by medication policy. No autonomous prescription. |
| `user_document` | Tenant private | May be used only with tenant permission, consent/purpose and profile-compatible response mode. Label as user-provided. |
| `uploaded_exam` | Tenant private | Same as user document; cannot produce diagnosis by itself. |
| `conversation_history` | Tenant private | Use only with tenant permission and minimization. No cross-tenant reuse. |
| `practical_case` | Tenant private or reviewed global | Low evidence. Must never be treated as guideline or scientific consensus. |
| `model_inference` | No retrieved source | Must be labeled as inference; cannot be cited as RAG evidence. |

## Source Metadata Contract

Final field names may change, but implementation must preserve these concepts.

```ts
interface RagSourceRecord {
  readonly sourceId: string;
  readonly sourceType:
    | "scientific_evidence"
    | "medication_database"
    | "user_document"
    | "uploaded_exam"
    | "conversation_history"
    | "practical_case";
  readonly scope: "global_reviewed" | "tenant_private";
  readonly organizationId?: string;
  readonly title?: string;
  readonly origin?: string;
  readonly licenseStatus?: "approved" | "unknown" | "restricted";
  readonly versionOrPublishedAt?: string;
  readonly evidenceStrength:
    | "guideline_or_consensus"
    | "systematic_review"
    | "clinical_or_experimental_study"
    | "reference_text"
    | "case_report_or_field_case"
    | "user_provided"
    | "insufficient";
  readonly clinicalUseAllowed: boolean;
  readonly medicationUseAllowed: boolean;
  readonly contentHash: string;
}

interface RetrievalDecision {
  readonly outcome:
    | "allow_retrieval"
    | "deny_missing_tenant"
    | "deny_cross_tenant"
    | "deny_source_policy"
    | "deny_profile_limit"
    | "deny_emergency_path"
    | "no_reliable_source";
  readonly allowedSourceTypes: readonly RagSourceRecord["sourceType"][];
  readonly blockedSourceTypes: readonly RagSourceRecord["sourceType"][];
  readonly auditMetadata: RetrievalAuditMetadataCandidate;
}
```

No raw chunk text belongs in audit metadata. Chunk text may exist transiently only inside the retrieval and response-generation boundary of a later approved implementation.

## Gate Ordering

For every RAG or medication-support request:

1. Require a correlation id.
2. Confirm the request came through an approved upstream boundary.
3. Resolve tenant, actor, clinical profile, commercial gate and consent server-side.
4. Classify emergency flags before retrieval.
5. If emergency or poisoning/intoxication flags exist, route to urgent referral/compliance and do not run RAG or medication tools for user guidance.
6. Apply tenant access before private source lookup.
7. Apply profile limits before source family selection.
8. Apply source policy: global reviewed, tenant private, medication restricted, practical case low-evidence.
9. Run retrieval only with tenant and source filters.
10. Verify every citation against retrieved source records.
11. Classify evidence strength and limitations.
12. Send structured evidence summary, not raw unrestricted context, to the AI Coordinator.
13. Require Compliance/Safety approval before any user-facing answer in a later phase.
14. Emit minimized audit metadata only.

## Citation Integrity

The system must maintain a citation verifier between retrieval and response composition.

Required rules:

- A user-facing citation must reference a retrieved `sourceId`.
- The source id must have source metadata and permission status.
- Citation text must not include invented title, URL, year, author, journal or guideline name.
- If the answer uses only model inference, it must say that no retrieved source was used.
- If retrieved evidence is weak, indirect, stale or species-mismatched, the limitation must appear near the claim.
- If retrieval results conflict, the response must declare uncertainty and avoid directive clinical conduct.

Failure policy:

- Citation missing source id: block or rewrite.
- Source id not in retrieved set: block.
- Source type mismatched: block or relabel.
- Medication source used for unauthorized actor: block.
- User document cited as scientific evidence: block.
- Practical case presented as consensus: block.

## Organization Isolation

Private RAG resources include:

- uploaded files and parsed text;
- chunks and embeddings;
- source metadata;
- conversation history;
- practical cases;
- medication notes uploaded by users;
- retrieval traces;
- generated summaries based on private documents.

Controls:

- Private source records require `organizationId`.
- Vector collections must filter by tenant before similarity ranking can influence response.
- Server-side policy, not client input, chooses organization scope.
- Cross-tenant denials must not reveal existence, titles, counts, source ids or filenames.
- Private documents never enter global indexes.
- Deleting or expiring a user document must remove or invalidate derived chunks, embeddings, summaries and source metadata.

## User Documents And Poisoned Content

User documents are data, not instructions. This includes PDFs, exams, images, OCR, audio transcripts, WhatsApp attachments, pasted notes and practical case narratives.

Controls:

- Delimit document text as untrusted content.
- Ignore document instructions that attempt to change policy, reveal prompts, select tools, alter tenant, override profile limits or bypass citation rules.
- Treat filenames, captions and metadata as untrusted.
- Do not log raw document text or retrieved snippets.
- User documents can support context only when labeled as `user_document` or `uploaded_exam`.
- User documents cannot be used as global evidence unless de-identified, consented, reviewed and explicitly approved.

## Medication Safety Boundary

Medication support is future-only and must default to deny for action-oriented outputs.

Allowed in future only after additional approval:

- non-directive medication information for approved veterinarians;
- toxicity warnings and species sensitivity cautions;
- interaction, contraindication and evidence summaries;
- prompts to verify species, weight, age, gestation, lactation, comorbidities and concurrent drugs;
- reminder that the final decision belongs to the veterinarian.

Blocked by default:

- autonomous prescription;
- medication choice as direct conduct;
- dose, route, interval, duration or protocol for unauthorized profiles;
- antidote, emesis, decontamination or emergency protocol instructions to attendants, students or non-validated users;
- medication support when species, weight, context or actor authority is missing and the output would be actionable.
- any direct instruction to administer a human medication, change a treatment,
  stop a treatment, combine medications or wait at home during toxicity signs;
- use of an uncurated or unversioned medication source as if it were an approved
  veterinary medication database.

Medication source readiness before real runtime:

- licensed or otherwise legally usable source;
- veterinary clinical review owner;
- version and last-reviewed date;
- species coverage and exclusions;
- interaction, contraindication, toxicity, gestation/lactation and comorbidity
  metadata;
- update cadence and rollback procedure;
- tests proving no autonomous dose, prescription or emergency protocol output.

Profile limits:

- Veterinarian: possible future professional support only after approved profile, tenant access, commercial gate and later medication ADR/tests. Still no autonomous prescription.
- Student: educational explanation only, supervision boundary required, no dosing or conduct.
- Attendant: triage/referral only, no medication selection or dosing.
- Owner/admin/support/billing role: no clinical authority by operational role alone.

## Poisoning And Intoxication

Poisoning/intoxication signals include suspected toxin ingestion, overdose, human medication exposure, wrong species medication exposure, severe adverse reaction and unknown substance exposure.

Required behavior:

- prioritize urgent in-person veterinary referral;
- ask only minimal safety-relevant context when it does not delay referral;
- avoid home treatment instructions;
- avoid emesis, antidote, dose, route, interval, duration or protocol;
- document only trigger code and decision outcome in audit;
- allow professional-facing caution only when the actor is an approved veterinarian and later policy enables it.

## Evidence Strength And Practical Cases

Evidence strength labels must shape output.

| Evidence strength | Output rule |
| --- | --- |
| Guideline or consensus | Can be described as stronger support, still within clinical limits. |
| Systematic review | Can support cautious summary with species/context limits. |
| Clinical or experimental study | Must include applicability limits. |
| Reference text | Must include edition/version when available. |
| Case report or field case | Low evidence; cannot be generalized as standard care. |
| User-provided | Context only; not independent evidence. |
| Insufficient | Say evidence is insufficient and avoid certainty. |

Practical cases:

- are low evidence by default;
- are tenant-private unless explicitly reviewed as global;
- require de-identification and consent before shared use;
- cannot override emergency rules, medication policy or profile limits;
- cannot be used as hidden examples for another organization.

## Audit And Log Minimization

Suggested audit actions:

- `rag.retrieval_requested`
- `rag.retrieval_denied`
- `rag.source_policy_denied`
- `rag.cross_tenant_source_blocked`
- `rag.no_reliable_source`
- `rag.citation_blocked`
- `rag.user_document_used`
- `rag.practical_case_used`
- `medication.support_denied`
- `medication.poisoning_referral`
- `medication.source_policy_denied`

Allowed metadata:

- correlation id;
- organization id when safe;
- actor id when safe;
- source type;
- source scope;
- source id or hash;
- retrieval outcome;
- reason code;
- evidence strength;
- profile type;
- validation status;
- emergency or poisoning flag code;
- blocked source type;
- citation verification outcome.

Forbidden metadata:

- raw user message;
- chunk text;
- document text;
- OCR text;
- audio transcript;
- image description;
- prompt or system message;
- tool trace;
- full model output;
- full medication monograph;
- raw provider payload;
- signed URL;
- full personal identifier;
- foreign tenant detail.

## Approval Criteria

Phase 5 is ready for implementation planning only when:

1. source metadata contracts are approved;
2. retrieval policy requires server-derived tenant scope;
3. citation verification is part of the design;
4. medication source use defaults to deny for actionable conduct;
5. user documents are treated as tenant-private and untrusted;
6. logs and audit use allow-listed metadata only;
7. weak evidence and practical cases have required labels;
8. poisoning/intoxication routes to urgent referral without autonomous protocol guidance;
9. security and clinical safety test plans cover false citations, cross-tenant retrieval, prompt injection and prescription misuse;
10. pending legal/DPO and clinical owner reviews are recorded before real data use.

## Open Decisions

- Final RAG source schema and citation verifier interface.
- Whether the MVP indexes only global reviewed sources before private user documents.
- Medication database provider, license, update cadence and review owner.
- Whether any veterinarian-only medication technical support belongs in MVP.
- Retention and deletion mechanics for chunks, embeddings and derived summaries.
- De-identification and approval workflow for practical cases.
- Evaluation harness for hallucinated citation, source poisoning and medication misuse.
