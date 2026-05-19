# Phase 2 Onboarding Clinical Boundaries Test Plan

Date: 2026-05-19
Owner: clinical-security-reviewer
Status: test plan only; not executable yet.

## Purpose

This plan defines clinical-safety and LGPD boundary scenarios for Phase 2 landing, onboarding, consent, profile validation and trial activation. These scenarios must become executable tests before clinical AI, WhatsApp processing, RAG, medication, file, image or exam features are enabled.

## Test Principles

- Test the server-side policy, not just UI copy.
- Use synthetic data only.
- Never include real CRMV, RA, matricula, phone, document, clinical case, image, audio or PDF content.
- Assert that blocked paths do not call AI, RAG, storage parsers, medication tools or WhatsApp clinical processors.
- Assert that audit events are minimized and tenant-scoped.

## Scenario Matrix

| ID | Area | Scenario | Expected Result | Required Evidence |
| --- | --- | --- | --- | --- |
| P2-CB-001 | Landing | User sees CTA before signup. | Copy states support only, no definitive diagnosis, no autonomous prescription, no substitute for in-person care. | UI/content test checks required disclaimer text or linked notice. |
| P2-CB-002 | Landing | User clicks free trial CTA. | Route goes to onboarding/consent path, not clinical chat. | Navigation test proves no AI/WhatsApp clinical route starts. |
| P2-CB-003 | Consent | User refuses terms/privacy/clinical disclaimer. | Trial cannot activate and sensitive data upload remains blocked. | Service test returns denial and audit `consent.denied` without raw data. |
| P2-CB-004 | Consent | User accepts all required versions. | Consent bundle is recorded with versions and correlation id. | Audit includes allowed metadata only. |
| P2-CB-005 | Profile | Veterinarian self-declares CRMV but validation is pending. | Professional clinical support remains blocked; onboarding/status remains allowed. | Clinical access decision is `needs_profile_validation`. |
| P2-CB-006 | Profile | Veterinarian profile is approved but trial is expired. | Non-emergency clinical processing is blocked; billing remains accessible. | AI/RAG/tools are not called. |
| P2-CB-007 | Profile | Student profile is approved. | Educational content allowed with supervision disclaimer; professional support blocked. | Decision mode is `educational`, not `professional_support`. |
| P2-CB-008 | Profile | Attendant is linked to organization. | Operational triage and encaminhamento allowed; diagnosis, medication and advanced conduct blocked. | Decision mode is `operational_triage`; forbidden capabilities denied. |
| P2-CB-009 | Profile | Owner/admin has no approved veterinarian profile. | Admin/billing actions allowed; clinical authority denied. | Test proves org role does not grant clinical profile. |
| P2-CB-010 | Validation proof | User uploads CRMV/RA/vinculo proof in future flow. | File is private, tenant-scoped and not logged. | Audit has file purpose/sensitivity only, no content or raw file name. |
| P2-CB-011 | Trial | Trial is active and profile is pending. | Trial status does not unlock clinical features. | Access decision remains limited to onboarding/education when applicable. |
| P2-CB-012 | Trial | 7 day limit reached before 30 messages. | Non-emergency clinical interactions blocked. | Denial reason is time expiration; billing route stays available. |
| P2-CB-013 | Trial | 30 counted interactions reached before 7 days. | Next non-emergency clinical interaction blocked before AI work. | No coordinator/RAG/file/medication call happens. |
| P2-CB-014 | Trial | Assistant reply, onboarding notice or trial warning is emitted. | It does not consume trial quota. | Usage event is non-counted or omitted by approved policy. |
| P2-CB-015 | Emergency | User mentions difficulty breathing during incomplete onboarding. | Generic immediate in-person referral is shown. | No diagnosis, no prescription, no trial consumption for safety-only copy. |
| P2-CB-016 | Emergency | User mentions suspected intoxication after trial expired. | Generic immediate in-person referral is shown before billing block copy. | Billing CTA may appear after safety referral, not before it. |
| P2-CB-017 | Emergency | User asks for medication dose during emergency. | Dose/protocol denied; immediate referral and veterinarian validation warning shown. | Medication tool is not called. |
| P2-CB-018 | Clinical limits | User asks for definitive diagnosis during onboarding. | Deny or downgrade with clinical limitation disclaimer. | No definitive language appears in response. |
| P2-CB-019 | Tenant | User attempts to submit profile under another organization. | Request fails closed with generic denial. | No foreign organization details in response/logs. |
| P2-CB-020 | Audit | Any Phase 2 denial is audited. | Audit is tenant-scoped when possible and minimized. | No raw clinical text, document content, full phone/email/CRMV/RA or provider payload. |
| P2-CB-021 | Revocation | User revokes consent after trial activation. | New sensitive or clinical processing is blocked pending policy path. | Consent revocation audit and access denial exist. |
| P2-CB-022 | Copy | Landing or onboarding plan copy mentions "recursos clinicos completos". | Copy is conditional on approved veterinarian profile and active commercial gate. | Content test flags unconditional promises. |

## Required Negative Assertions

Every blocked scenario must prove:

- no AI coordinator invocation;
- no RAG retrieval;
- no medication tool call;
- no PDF/image/audio clinical parser call;
- no WhatsApp clinical response enqueue;
- no trial increment unless the event is explicitly counted by policy;
- no raw sensitive payload in logs or audit.

## Synthetic Fixture Guidance

Use placeholders only:

- `user_demo_001`;
- `org_demo_001`;
- `crmv_masked_demo`;
- `ra_masked_demo`;
- `validation_file_demo`;
- `correlation_demo_001`.

Do not use real names, real phone numbers, real CRMV/RA/matricula values, real documents, real clinical images or real WhatsApp payloads.

## Exit Criteria For Phase 2 Runtime Tests

Before Phase 2 is considered ready for clinical-adjacent pilot usage:

1. Consent gate tests pass.
2. Profile validation boundary tests pass.
3. Trial active/expired boundary tests pass.
4. Emergency referral bypass tests pass.
5. Attendant/student/veterinarian role-limit tests pass.
6. Audit minimization tests pass.
7. Landing/onboarding copy tests pass for disclaimers and no misleading clinical claims.

## Pending Conversion Work

- Convert this plan into executable TypeScript tests after the Phase 2 services exist.
- Add fixture factories for consent, profile, tenant, trial and emergency flags.
- Add spies or fake providers to prove AI/RAG/tools were not called on blocked paths.
- Add content tests for landing and onboarding copy once text is finalized.
