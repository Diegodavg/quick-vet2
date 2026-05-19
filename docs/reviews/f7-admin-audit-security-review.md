# F7 Admin, Audit And LGPD Security Review

Date: 2026-05-19
Reviewer: security-lgpd-reviewer
Scope: Phase 7 admin dashboard, logs and audit in provider-free mode. Clinical data, payment data, documents and audit logs are treated as sensitive.
Status: review artifact only; approves security direction and required controls, not live admin support tooling or production audit storage.

## Sources Reviewed

- `AGENTS.md`
- `src/modules/admin/AGENTS.md`
- `src/modules/audit/AGENTS.md`
- `src/app/admin/page.tsx`
- `specs/features/admin-dashboard.md`
- `specs/acceptance/security-compliance-acceptance.md`
- `specs/acceptance/audit-trial-invariants-acceptance.md`
- `docs/architecture/audit-event-policy.md`
- `docs/architecture/tenant-isolation-policy.md`
- `docs/architecture/data-retention-policy.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/security-test-matrix.md`
- `docs/architecture/threat-model.md`
- `docs/architecture/clinical-access-policy.md`
- `docs/reviews/f6-billing-payment-security-review.md`
- `tests/domain-scenarios/tenant-isolation-executable-scenarios.json`
- `tests/domain-scenarios/auth-org-profile-scenarios.json`
- `tests/security/phase-6-payment-security.test-plan.md`
- `package.json`

## Executive Review

Phase 7 may define admin dashboard, audit reads, operational logs and future internal support flows only as provider-free contracts. The current admin page is static and does not connect to a real auth provider, database, audit store, payment provider, WhatsApp provider, storage provider or observability provider.

The main security position is: admin visibility is not a shortcut around tenant isolation. Tenant admins may manage their own organization only. Internal support access is exceptional, must be tenant-scoped, time-bound, justified and audited by its own events. Audit logs are sensitive because they can reveal clinical, financial, identity and incident patterns even when redacted.

Administrative role and clinical authority remain separate. An owner, admin, support agent or billing user does not become a veterinarian, cannot bypass clinical profile validation, cannot unlock professional clinical mode, cannot approve autonomous prescribing and cannot override the AI Coordinator or Compliance/Safety gates.

## Findings

| ID | Severity | Area | Finding | Required Control |
| --- | --- | --- | --- | --- |
| F7-ADM-SEC-001 | Critical | Tenant isolation | Admin or audit reads could become cross-tenant list APIs. | Resolve tenant scope server-side; tenant admins read only their own organization; cross-tenant platform access requires a support grant. |
| F7-ADM-SEC-002 | Critical | Internal support | Support access without justification can become an internal backdoor. | Require support role, target organization, reason code, ticket/reference hash, time limit, least-privilege scope and audit for open, view and close. |
| F7-ADM-SEC-003 | Critical | Logs and audit content | Audit/log metadata could store raw clinical messages, prompts, files, payment payloads or provider payloads. | Use metadata allow-lists and redaction before persistence; reject or strip forbidden fields. |
| F7-ADM-SEC-004 | High | Audit integrity | Admin tooling could edit or delete audit history silently. | Audit is append-only by default; corrections are new events; retention/anonymization needs an approved policy path and its own audit. |
| F7-ADM-SEC-005 | High | Admin RBAC | A broad `admin` role could cover billing, users, support, audit and security with no separation. | Split capabilities by least privilege: tenant owner/admin, billing, audit reader, support, security and clinical roles. |
| F7-ADM-SEC-006 | High | Financial data | Billing views can expose card, payer, provider or document details. | Show only redacted commercial status, masked provider references and reason codes; no card, payer document, address, raw webhook or payment method details. |
| F7-ADM-SEC-007 | High | Cross-tenant denial | A denial response or audit event can reveal that another tenant, user, file or log exists. | Return generic denial; audit under actor tenant when safe; do not include foreign tenant ids, names, counts or target details. |
| F7-ADM-SEC-008 | High | Clinical authority | Owner/admin/support roles can be mistaken for veterinarian authority. | Clinical profile type and validation status remain separate gates; admin roles never grant professional clinical support by themselves. |
| F7-ADM-SEC-009 | Medium | Export | Future audit or tenant export can over-collect sensitive data. | Export requires tenant scope, purpose, permission, redacted fields, expiry, audit events and future legal/DPO approval. |
| F7-ADM-SEC-010 | Medium | Retention and deletion | Audit and logs can retain sensitive data longer than needed or erase security evidence incorrectly. | Apply `data-retention-policy.md`; delete raw/derived data when required while preserving minimal lawful audit where allowed. |
| F7-ADM-SEC-011 | Medium | Observability | Exceptions and debug logs can leak raw clinical or payment content. | Structured logs must use ids, reason codes, resource families and correlation ids only. |
| F7-ADM-SEC-012 | Medium | Provider-free drift | Real providers could enter through admin logs, audit exports or support tooling before review. | Phase 7 must not add SDKs, credentials, live provider calls, external log sinks, storage exports or production support integrations. |

## Required Controls

### Admin RBAC

Minimum capability split:

| Capability | Allowed for | Must not allow |
| --- | --- | --- |
| Tenant settings | organization owner/admin in the same tenant | Cross-tenant reads, clinical authority, payment instrument access |
| Member management | organization owner/admin with role-management permission | Self-escalation beyond policy, owner/admin assignment by unauthorized admins |
| Billing status | owner/admin or billing role in the same tenant | Card data, payer document, raw provider payload or clinical content |
| Tenant audit read | owner/admin or audit-reader role in the same tenant | Foreign tenant audit, global security audit, raw clinical payloads |
| Internal support | approved support/security role with active grant | Broad global search, unscoped clinical/document reads, permanent access |
| Clinical support | validated clinical profile and clinical policy | Any grant from admin, billing or support role alone |

### Internal Support Procedure

Support access must be requested and recorded before viewing tenant data.

Required fields:

- `supportActorId`;
- `targetOrganizationId`;
- `reasonCode`;
- `ticketRefHash` or approved incident reference;
- `scope`;
- `expiresAt`;
- `approvedBy` when approval is required;
- `correlationId`;
- `openedAt`, `viewedAt` and `closedAt` event timestamps.

Allowed reason codes:

- `customer_ticket`;
- `security_investigation`;
- `billing_dispute`;
- `data_subject_request`;
- `legal_request`;
- `incident_response`.

Free-text justification must not contain clinical narratives, payment details, raw document text, phone numbers, emails, CRMV/RA numbers or provider payload fragments. If more context is needed, store it in a separate controlled case system in a future approved design, not in application audit metadata.

### Audit Append-Only

Required behavior:

- tenant-scoped events require `organizationId`;
- global events are allowed only before tenant resolution or for approved security/system categories;
- audit records are created, not edited;
- corrections use `audit.correction_appended` or a domain-specific correction event;
- attempted tampering is itself auditable;
- retention and anonymization create explicit lifecycle events;
- admin UI reads projections and redacted metadata, not raw provider or clinical payloads.

### Data Minimization And Masking

Allowed audit/admin metadata:

- actor id;
- organization id when safe and tenant-scoped;
- action;
- target resource type and internal id;
- outcome;
- reason code;
- correlation id;
- role before/after when applicable;
- profile type and validation status;
- plan/subscription status;
- masked provider reference;
- risk trigger code;
- file purpose and sensitivity;
- export job id;
- support grant id and reason code.

Forbidden audit/admin metadata:

- raw clinical message, symptom narrative, prompt, model output or tool trace;
- image, audio, PDF, exam, laudo or validation document content;
- raw WhatsApp, Mercado Pago, auth, storage, LLM, embedding or observability payload;
- card data, payment method details, payer document, payer address or full payment profile;
- token, API key, JWT, cookie, password, one-time code, webhook secret or signature;
- full phone, email, CRMV, RA, CNPJ or document number unless an approved masked format is used;
- foreign tenant name, id, counts or target details in cross-tenant denial.

### Export, Retention And Deletion

Future exports must be asynchronous, tenant-scoped and short-lived. An export request must record purpose, requester, target organization, selected resource families, redaction profile, expiry and download audit. Export jobs must not include raw clinical content by default unless a later approved data-subject or legal workflow explicitly allows it.

Retention and deletion must follow `docs/architecture/data-retention-policy.md`. Deletion must cover primary records, storage files, derived summaries, chunks, embeddings, queues, caches and previews when applicable. Retained audit must be minimized and lawful; it must not keep raw clinical, payment or document contents as a workaround.

## Go/No-Go Position

Go for Phase 7 documentation, admin/audit contracts, RBAC planning, support justification flow, append-only audit policy and provider-free test planning.

No-go for:

- real internal support console;
- production audit store or log sink;
- raw clinical/document/payment log viewing;
- cross-tenant support access without active grant;
- audit editing or silent deletion;
- external provider SDKs, credentials, exports or network calls;
- admin roles that grant clinical authority.

## Pending Risks

- No executable admin or audit backend was reviewed in this task.
- No database constraint proves append-only audit yet.
- No support grant service exists yet.
- No redaction library or audit allow-list validator exists yet.
- Legal/DPO review is still required before export, deletion, retention and support workflows process real data.
- Final roles and permissions need approval before runtime implementation.
