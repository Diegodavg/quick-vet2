# F2 Clinical And Security Review

Date: 2026-05-19
Reviewer: clinical-security-reviewer
Scope: Phase 2 landing, onboarding, profile validation, consent and trial readiness.
Status: review artifact only; no product code, API, provider, payment, WhatsApp or AI implementation approved by this document.

## Sources Reviewed

- `src/app/page.tsx`
- `src/app/onboarding/page.tsx`
- `specs/features/onboarding.md`
- `specs/features/trial.md`
- `specs/acceptance/onboarding-acceptance.md`
- `docs/product/pricing-and-trial.md`
- `docs/clinical/disclaimers.md`
- `docs/architecture/clinical-access-policy.md`
- `docs/architecture/trial-consumption-invariants.md`
- `docs/architecture/security-test-matrix.md`
- `docs/architecture/data-retention-policy.md`

## Executive Review

Phase 2 can proceed only as a gated onboarding and commercial surface. It must not unlock clinical AI, RAG, medication, exam, image or WhatsApp clinical processing until consent, tenant scope, profile validation, trial state and clinical access policy are enforced server-side.

The current static landing and onboarding screens are acceptable as placeholders because they do not submit data, upload documents, start trial consumption or call providers. The main risk is that future builders may treat visible copy as sufficient control. It is not. Every clinical and sensitive-data decision must be enforced in server-side policy and covered by tests.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F2-CS-001 | High | Consent | Onboarding lists consent before trial, but there is no executable consent gate yet. | Trial activation, file upload, WhatsApp routing, RAG and clinical processing must require accepted terms, privacy notice and clinical disclaimer versions. |
| F2-CS-002 | High | Professional profile | Veterinarian, student and attendant profiles are visible in UI, but future forms can be forged by clients. | Server must derive effective clinical authority from trusted profile records, validation status and tenant membership, not client-provided values. |
| F2-CS-003 | High | Clinical safety | Commercial onboarding and trial walls can accidentally delay emergency guidance. | Emergency referral copy must be available before billing, trial, profile or onboarding completion, without exposing tenant-private data. |
| F2-CS-004 | High | Trial | Trial activation must not grant clinical access by itself. | Active trial is only a commercial gate. It must be combined with consent, tenant access and profile policy before clinical capabilities run. |
| F2-CS-005 | High | Attendant access | Copy correctly limits attendants, but implementation could accidentally map org role to clinical authority. | Operational role and clinical profile must remain separate. Attendants can receive triage and encaminhamento only, never advanced clinical recommendations. |
| F2-CS-006 | Medium | LGPD minimization | CRMV, RA, matricula and vinculo documents are sensitive and likely unnecessary in raw form after validation. | Store only required proof metadata when possible; protect raw proof files with retention, access control and no logging. |
| F2-CS-007 | Medium | Landing copy | The landing states value and limits, but legal/compliance links are not yet a mandatory conversion path. | Production CTA must expose terms, privacy policy and clinical responsibility notice before collecting sensitive data or activating trial. |
| F2-CS-008 | Medium | Trial counter | The landing preview shows sample usage. Future UI must avoid treating demo counters as source of truth. | Trial usage must come from server-side trial state and append-only usage events; assistant replies remain non-counted for MVP. |
| F2-CS-009 | Medium | Audit | Onboarding needs auditable events but must not log raw documents or clinical text. | Use allow-listed audit metadata for consent, profile submission, validation status and trial activation. |
| F2-CS-010 | Medium | RAG/data reuse | Phase 2 may collect organization and profile data before RAG exists. | Data collected during onboarding must not be used for RAG, training, evaluation or cross-tenant examples without explicit approved basis. |

## Phase 2 Go/No-Go Gate

Phase 2 is allowed to implement:

- landing CTA and pricing/trial explanation;
- account and organization onboarding shell;
- consent capture contract;
- declared profile submission contract;
- document upload contract for validation only;
- trial activation contract after minimum onboarding gates;
- dashboard status views that clearly show pending validation and limited access.

Phase 2 is not allowed to implement or imply:

- definitive diagnosis;
- autonomous prescription;
- medication dose/protocol;
- clinical AI response before policy gate;
- file, PDF, image or audio clinical analysis;
- RAG over private user data;
- WhatsApp clinical processing;
- trial bypass based on frontend state.

## Required Order Of Gates

For non-emergency clinical capability:

1. Auth/session state.
2. Tenant scope and membership.
3. Terms, privacy and clinical disclaimer consent.
4. Profile type and validation status.
5. Trial or subscription state.
6. Clinical access policy.
7. Only then AI coordinator, RAG, files, medication, image or exam agents.

For emergency signals:

1. Provide generic immediate in-person veterinary referral.
2. Do not run diagnosis, medication, RAG or file interpretation if gates are missing.
3. Do not reveal tenant-private data.
4. Do not consume trial quota for safety-only block/referral copy.

## Evidence Of Current Safety

- `src/app/onboarding/page.tsx` uses disabled controls and says no real submission exists.
- Landing copy states the product does not replace in-person consultation.
- Existing architecture separates clinical profile, validation status, tenant access and commercial gate.
- Trial invariants already state assistant replies, onboarding messages, trial warnings and block notices do not count by default.
- Security matrix already requires consent before sensitive clinical, file, WhatsApp or RAG processing.

## Required Changes Before Product Release

- Add executable consent acceptance and revocation model.
- Add server-side profile validation workflow for CRMV, RA/matricula and organization vinculo.
- Add terms/privacy/clinical disclaimer versioning.
- Add audit events for consent, profile submission, validation decision, trial activation and trial block.
- Add tests proving pending/rejected/expired profiles cannot access advanced clinical modes.
- Add tests proving trial expiration blocks non-emergency clinical work before AI/RAG/files/tools.
- Add tests proving emergency referral is still shown when onboarding, billing or profile is incomplete.

## Pending Risks

- Legal basis and final consent wording need legal review.
- Clinical disclaimer wording needs veterinarian-responsible review.
- CRMV verification source and manual review workflow are not defined.
- Student proof and organization vinculo proof acceptance rules are not defined.
- Retention and deletion automation for validation documents are not implemented.
- No executable runtime tests exist for Phase 2 gates yet.
- Auth provider and storage provider decisions still affect LGPD implementation details.

## Final Reviewer Position

Phase 2 may proceed to implementation only as gated onboarding, landing, consent and trial foundation. It must keep clinical capability blocked until the server-side clinical access policy, LGPD controls and trial invariants are executable and tested.
