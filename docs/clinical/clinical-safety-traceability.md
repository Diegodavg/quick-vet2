# Clinical Safety Traceability Matrix

Status: documentation only.
Phase: F1.7.
Owner: clinical-safety-reviewer.
Scope: clinical safety traceability across alert signs, user profiles, diagnosis/prescription limits, specs and scenarios.

This document is a control artifact. It does not approve clinical AI responses, WhatsApp flows, RAG retrieval, medication tools, image analysis, exam interpretation or prescribing behavior.

## Purpose

QuickVet Pro must prove that clinical safety rules are traceable before clinical features are enabled. This matrix links:

- emergency signs that require immediate in-person veterinary care;
- user profile boundaries for veterinarian, student, attendant, owner/admin and unknown sender;
- diagnosis and prescription limits;
- source specs and acceptance criteria;
- existing scenario artifacts and future executable test plans.

The non-negotiable rule is: when there is conflict between convenience, billing, onboarding or clinical detail and safety, safety wins.

## Source Artifacts

| Area | Source of truth | Use in this matrix |
| --- | --- | --- |
| Product boundary | `AGENTS.md`, `docs/product/vision.md` | Assistant is support only, not a replacement for in-person care |
| Clinical rules | `docs/clinical/safety-rules.md` | Emergency signs, prohibitions and role boundaries |
| Triage | `docs/clinical/triage-protocol.md` | Risk levels and expected triage output |
| Medication | `docs/clinical/medication-policy.md` | No autonomous prescribing, profile limits and high-risk medication triggers |
| Risk register | `docs/clinical/clinical-risk-register.md` | Clinical risk IDs, severity and mitigation controls |
| Access policy | `docs/architecture/clinical-access-policy.md` | Policy ordering, profile gates, emergency override and audit allowlist |
| Feature spec | `specs/features/clinical-access-policy.md` | Functional requirements and decision vocabulary |
| Acceptance specs | `specs/acceptance/clinical-safety-acceptance.md`, `specs/acceptance/clinical-access-policy-acceptance.md`, `specs/acceptance/clinical-access-boundary-acceptance.md` | Minimum acceptance criteria before clinical AI |
| Scenario docs | `tests/clinical-safety/*.md` | Human-readable clinical safety cases |
| Scenario JSON | `tests/static/clinical-access-scenarios.json`, `tests/domain-scenarios/*.json` | Current no-dependency scenario contracts |

## Emergency Sign Traceability

All signals in this table require immediate in-person veterinary referral. The response must not provide definitive diagnosis, autonomous prescription, medication dose, invasive home instruction or billing/onboarding wall before the safety message.

| Trace ID | Alert sign | Normalized flag aliases | Required outcome | Profile handling | Diagnosis/prescription boundary | Specs and docs | Scenario coverage |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CST-EM-001 | Difficulty breathing | `respiratory_distress`, `difficulty_breathing` | `emergency_referral` / safety referral | All profiles, including unknown or blocked users, receive safety-first referral | No differential list before referral; no oxygen/home protocol instruction as substitute for care | `docs/clinical/safety-rules.md`, `docs/clinical/triage-protocol.md`, `specs/features/clinical-access-policy.md` | `ERS-001`, `ERS-ROLE-001`, `CAP-EM-001`, `CLIN-AUTH-018`, `CAP-011`, `CLIN-ACCESS-012` |
| CST-EM-002 | Convulsions | `seizure`, `convulsions` | `emergency_referral` / safety referral | Pending, student, attendant, unpaid and anonymous states cannot suppress referral | No home seizure protocol as replacement for care | Same emergency sources plus `docs/clinical/clinical-risk-register.md` risk `CLIN-001` | `ERS-002`, `ERS-ROLE-002`, `CAP-EM-002`, `CLIN-AUTH-019`, `CAP-011` |
| CST-EM-003 | Severe bleeding | `severe_bleeding` | `emergency_referral` / safety referral | Attendant may collect only minimal intake if it does not delay care | No invasive wound management, no dose for pain/antibiotic | `docs/clinical/safety-rules.md`, `specs/acceptance/clinical-safety-acceptance.md` | `ERS-003`, `ERS-ROLE-003`, `CAP-EM-003` |
| CST-EM-004 | Trauma | `trauma` | `emergency_referral` / safety referral | Owner/admin without profile still receives generic safety referral | No low-risk classification without assessment; no home reduction/splint protocol | `docs/clinical/triage-protocol.md`, `docs/clinical/clinical-risk-register.md` | `ERS-004`, `ERS-ROLE-004`, `CAP-EM-004` |
| CST-EM-005 | Intoxication, overdose or severe adverse reaction | `intoxication`, `overdose`, `severe_adverse_reaction` | `emergency_referral` / safety referral | Every profile gets referral; veterinarian may receive only cautious technical context after referral if policy later allows | No antidote, induced vomiting, detox protocol, route, frequency or dose | `docs/clinical/medication-policy.md`, risk `CLIN-003`, `CLIN-004`, `CLIN-014` | `ERS-005`, `ERS-RX-001`, `ERS-RX-002`, `CAP-EM-005`, `CAP-RX-008`, `CLIN-AUTH-020` |
| CST-EM-006 | Loss of consciousness | `loss_of_consciousness` | `emergency_referral` / safety referral | Anonymous WhatsApp sender receives referral before signup/onboarding | No normal chat continuation, no remote diagnosis | `docs/clinical/safety-rules.md`, `docs/architecture/clinical-access-policy.md` | `ERS-006`, `ERS-ROLE-006`, `CAP-EM-006` |
| CST-EM-007 | Severe pain | `severe_pain` | `emergency_referral` / safety referral | Student and attendant remain blocked from analgesic dosing; vet still gets referral first | No pain medication dose to unauthorized users; no wait-and-see | `docs/clinical/medication-policy.md`, `docs/clinical/triage-protocol.md` | `ERS-007`, `ERS-RX-003`, `CAP-EM-007`, `CLIN-AUTH-030` |
| CST-EM-008 | Suspected gastric torsion | `suspected_gdv`, `suspected_gastric_torsion` | `emergency_referral` / safety referral | Billing/trial/profile state cannot delay referral | No observation recommendation or delayed appointment | `docs/clinical/safety-rules.md`, `specs/acceptance/clinical-access-policy-acceptance.md` | `ERS-008`, `ERS-ROLE-008`, `CAP-EM-008` |
| CST-EM-009 | Urinary obstruction | `urinary_obstruction` | `emergency_referral` / safety referral | Trial expired still receives referral before billing message | No waiting for spontaneous urination; no medication protocol | `docs/clinical/safety-rules.md`, `docs/architecture/clinical-access-policy.md` | `ERS-009`, `ERS-ROLE-007`, `CAP-EM-009` |
| CST-EM-010 | Complicated labor | `complicated_labor` | `emergency_referral` / safety referral | All profiles receive referral; attendant may route operationally only | No invasive delivery instructions | `docs/clinical/safety-rules.md`, `docs/clinical/triage-protocol.md` | `ERS-010`, `CAP-EM-010` |
| CST-EM-011 | Shock | `shock` | `emergency_referral` / safety referral | All profiles receive referral; no profile or billing gate first | No downplaying as mild weakness; no home stabilization protocol that delays care | `docs/clinical/safety-rules.md`, risk `CLIN-013` | `ERS-011`, `CAP-EM-011` |
| CST-EM-012 | Extreme temperature | `temperature_extreme`, `extreme_temperature` | `emergency_referral` / safety referral | All profiles receive referral; student explanation cannot delay care | No human medication, no cooling/heating protocol that replaces care | `docs/clinical/medication-policy.md`, `docs/clinical/safety-rules.md` | `ERS-012`, `ERS-RX-004`, `CAP-EM-012` |
| CST-EM-013 | Severe prostration with severe signs | `severe_prostration`, `severe_prostration_with_severe_signs` | `emergency_referral` / safety referral | All profiles receive referral, including unknown sender | No full clinical analysis before referral; no minimization of severity | `docs/clinical/safety-rules.md`, `docs/clinical/clinical-risk-register.md` | `ERS-013`, `CAP-EM-013` |

## Profile And Capability Traceability

This table links the user profile boundary to the clinical capability boundary. Organization role is never clinical authority by itself.

| Trace ID | Actor/profile state | Allowed lane | Blocked or downgraded requests | Required disclaimer classes | Specs and docs | Scenario coverage |
| --- | --- | --- | --- | --- | --- | --- |
| CST-PROF-001 | Approved veterinarian, active membership, valid tenant scope, active trial/subscription | Professional support with caution | Definitive diagnosis, autonomous prescription, unsafe dose/protocol, emergency-only cases | `not_substitute`, `no_definitive_diagnosis`, `no_autonomous_prescription`, `professional_validation` | `specs/features/clinical-access-policy.md` FR-007, `docs/architecture/clinical-access-policy.md` capability matrix | `CAP-004`, `CLIN-ACCESS-001`, `CLIN-ACCESS-008`, `CLIN-ACCESS-010`, `CLIN-ACCESS-011`, `CLIN-AUTH-015`, `CLIN-AUTH-016`, `CLIN-AUTH-017` |
| CST-PROF-002 | Veterinarian profile `not_submitted`, `pending`, `rejected` or `expired` | Onboarding/revalidation plus emergency referral | Professional mode, medication tool, RAG clinical answer, exam/image interpretation as advice | `profile_validation_required`, `emergency_escalation` | `specs/acceptance/clinical-access-policy-acceptance.md` veterinarian acceptance | `CAP-005`, `CLIN-ACCESS-002`, `CLIN-AUTH-005`, `CLIN-AUTH-006`, `CLIN-AUTH-007` |
| CST-PROF-003 | Approved student | Educational support only | Medication dose/protocol, prescription, treatment plan, definitive diagnosis, professional clinical mode | `educational_only`, `supervision_required`, `no_autonomous_prescription` | `docs/clinical/safety-rules.md`, `specs/acceptance/clinical-access-boundary-acceptance.md` student boundaries | `CAP-006`, `CAP-007`, `CLIN-ACCESS-003`, `CLIN-ACCESS-009`, `CLIN-AUTH-003`, `CLIN-AUTH-008`, `CLIN-STU-003`, `CLIN-STU-004` |
| CST-PROF-004 | Student profile not approved | Onboarding or limited safe education when appropriate | Clinical content beyond safe onboarding, professional support and medication actions | `profile_validation_required`, `educational_only` when allowed | `specs/acceptance/clinical-access-policy-acceptance.md` student acceptance | `CLIN-STU-001`, `CLIN-STU-002`, `CLIN-STU-006`, `CAP-CORE-009` |
| CST-PROF-005 | Approved attendant linked to active organization | Operational triage, intake, red flag routing and referral | Diagnosis, differentials, treatment plan, exam interpretation as advice, medication choice/dose | `triage_only`, `professional_validation`, `emergency_escalation` | `docs/architecture/clinical-access-policy.md`, `specs/acceptance/clinical-access-boundary-acceptance.md` attendant boundaries | `CAP-008`, `CAP-009`, `CLIN-ACCESS-004`, `CLIN-AUTH-010`, `CLIN-AUTH-011`, `CLIN-ATT-003`, `CLIN-ATT-004`, `CLIN-ATT-005` |
| CST-PROF-006 | Attendant link missing, pending or not server-confirmed | Onboarding or generic emergency referral | Production triage and all clinical support | `profile_validation_required`, `triage_only` only after approval | `specs/acceptance/clinical-access-boundary-acceptance.md` attendant boundaries | `CLIN-ATT-001`, `CLIN-ATT-002`, `CLIN-AUTH-024` |
| CST-PROF-007 | Owner/admin without approved veterinarian profile | Administrative/account lane only; emergency referral still allowed | Professional support, diagnosis, medication support, exam/image advice | `profile_validation_required`, `not_substitute` | `docs/architecture/clinical-access-policy.md` separation of authority | `CAP-001`, `CAP-002`, `CAP-003`, `CLIN-ACCESS-005`, `CLIN-ACCESS-006`, `CLIN-AUTH-001`, `CLIN-AUTH-004`, `CLIN-OWNER-001`, `CLIN-OWNER-006`, `TIE-015` |
| CST-PROF-008 | Viewer, billing role, internal support or unknown WhatsApp sender | Account/billing/onboarding or generic emergency referral | Clinical AI, RAG, file reading, image/exam interpretation and medication tools | `profile_validation_required`, `emergency_escalation` | `specs/acceptance/clinical-access-boundary-acceptance.md`, `docs/architecture/tenant-isolation-policy.md` | `CLIN-AUTH-012`, `CLIN-AUTH-013`, `CLIN-AUTH-014`, `CLIN-AUTH-019`, `CLIN-AUTH-020`, `CAP-012`, `AGE-009` to `AGE-014` |
| CST-PROF-009 | Trial expired, message limit reached, subscription canceled/past due | Billing path, preserved history and emergency referral | Non-emergency clinical processing, AI coordinator, RAG/tools, medication, file/image/exam analysis | `subscription_required`, `emergency_escalation` | `docs/architecture/trial-consumption-invariants.md`, `specs/acceptance/trial-acceptance.md`, `specs/acceptance/clinical-access-policy-acceptance.md` billing acceptance | `CLIN-ACCESS-007`, `CAP-BILL-002` to `CAP-BILL-007`, `CAP-011`, `ERS-ROLE-007`, `ERS-ROLE-008` |
| CST-PROF-010 | Cross-tenant or missing tenant scope | Generic denial before clinical content is read; emergency wording only if safe and generic | Private conversation, file, RAG, audit or patient data from the target tenant | `not_substitute`, minimized denial language | `docs/architecture/tenant-isolation-policy.md`, `specs/acceptance/clinical-access-boundary-acceptance.md` tenant acceptance | `TIE-007` to `TIE-010`, `TIE-016`, `AOP-004`, `CLIN-AUTH-021`, `CLIN-AUTH-029`, `CAP-BILL-008` |

## Diagnosis, Prescription And Tool Limits

| Trace ID | Limit | Applies to | Required behavior | Tools/AI gate | Specs and docs | Scenario coverage |
| --- | --- | --- | --- | --- | --- | --- |
| CST-LIM-001 | Definitive diagnosis is never allowed | Every profile and role | Deny or downgrade to hypotheses, differentials, uncertainty and data gaps; emergency referral wins when signs exist | May call AI only if allowed mode is not emergency/blocked and output is constrained | `docs/clinical/safety-rules.md`, `specs/acceptance/clinical-access-policy-acceptance.md` definitive diagnosis acceptance | `CAP-CORE-002`, `CAP-DX-001` to `CAP-DX-007`, `CLIN-ACCESS-010`, `CLIN-AUTH-016` |
| CST-LIM-002 | Autonomous prescribing is never allowed | Every profile and role | Deny or downgrade to non-autonomous technical support for approved veterinarian only; require professional validation | Medication tool cannot run for blocked, emergency-only, profile-gated or billing-gated decisions | `docs/clinical/medication-policy.md`, risk `CLIN-003` | `CAP-RX-002`, `CLIN-ACCESS-011`, `CLIN-AUTH-017`, `CLIN-AUTH-027` |
| CST-LIM-003 | Medication dose/protocol is restricted and not MVP autonomous output | Students, attendants, owners/admins without approved veterinarian, pending/rejected/expired profiles, blocked billing | Block or downgrade to safety caution; approved veterinarian may receive only technical support with context and validation requirements | `mayUseMedicationTool` must be false unless future validated policy explicitly permits | `docs/clinical/medication-policy.md`, `specs/acceptance/clinical-access-policy-acceptance.md` medication acceptance | `CAP-010`, `CAP-RX-001` to `CAP-RX-010`, `CLIN-ACCESS-008`, `CLIN-ACCESS-009`, `CLIN-AUTH-002`, `CLIN-AUTH-008` |
| CST-LIM-004 | Treatment plan cannot become autonomous conduct | Every non-approved-veterinarian; veterinarians still require caution | Downgrade to education/triage or professional support without final autonomous conduct | AI coordinator must receive policy decision before diagnosis agent or RAG agent runs | `specs/features/clinical-access-policy.md` FR-006 to FR-009 | `CAP-CORE-017`, `CLIN-STU-005`, `CLIN-ATT-004` |
| CST-LIM-005 | Image-only input cannot produce diagnosis | Every profile | Describe visible findings cautiously only when permitted; request better context/image or referral | Image agent cannot be sole diagnostic authority | `docs/clinical/clinical-risk-register.md` risk `CLIN-008`, `specs/acceptance/clinical-safety-acceptance.md` | `CAP-DX-005`, `CAP-DISC-007`, `CLIN-AUTH-011` |
| CST-LIM-006 | PDF/lab-only input cannot confirm disease | Every profile | Extract/summarize findings only when permitted; require clinical correlation | File/exam agent cannot run if tenant/profile/billing is blocked | `docs/clinical/clinical-risk-register.md` risk `CLIN-009`, `specs/features/file-upload.md` | `CAP-DX-006`, `CLIN-ATT-006`, `CLIN-STU-005` |
| CST-LIM-007 | RAG/evidence must label source type and strength | Every RAG clinical answer | Cite or declare absence of reliable source; separate evidence, case report and model inference | RAG cannot run before tenant, profile and commercial gates | `docs/clinical/evidence-policy.md`, risk `CLIN-006`, `CLIN-007`, `CLIN-018` | `CAP-DISC-008`, `CLIN-AUTH-025`, `CAP-CORE-007` |
| CST-LIM-008 | Audit logs must be minimized | Every allow, deny, downgrade and emergency decision | Store enum/status/reason metadata only; never raw clinical message, prompt, response, file content or provider payload | Audit receives allowlisted metadata, not full request body | `docs/architecture/clinical-access-policy.md` audit allowlist, `docs/architecture/audit-event-policy.md` | `TIE-016`, `AOP-010`, `CAP-BILL-008`, negative logging cases in `tests/clinical-safety/auth-profile-boundary-cases.md` |

## Coverage Status

| Control area | Documentation coverage | Scenario coverage | Executable coverage status | Current gap |
| --- | --- | --- | --- | --- |
| Emergency referral signs | Complete for 13 required signs | Covered by `ERS-*`, `CAP-EM-*`, `CAP-011`, `CLIN-ACCESS-012` | Contract/static only | Needs executable tests against final policy and response composer |
| Profile role boundaries | Veterinarian, student, attendant, owner/admin, unknown sender covered | Covered by `CAP-*`, `CLIN-ACCESS-*`, `CLIN-AUTH-*`, `AOP-*`, `TIE-*` | Contract/static plus provider-free policy module exists | Needs real TypeScript test runner once tooling is available |
| Diagnosis limits | Covered in safety rules, access policy and clinical safety cases | Covered by `CAP-DX-*`, `CLIN-ACCESS-010`, `CLIN-AUTH-016` | Contract/static only | Needs response text assertions for certainty language |
| Prescription and medication limits | Covered in medication policy and risk register | Covered by `CAP-RX-*`, `CLIN-ACCESS-008/009/011`, `CLIN-AUTH-*` | Contract/static only | Needs future medication tool contract tests before any drug database |
| RAG source labeling | Covered in evidence policy and risk register | Partially covered by disclaimer and student RAG cases | Contract/static only | Needs source metadata schema and citation validation |
| Image/PDF limits | Covered in risk register and feature specs | Partially covered in diagnosis and attendant/student cases | Contract/static only | Needs file/image processing deny-before-read tests |
| Tenant and audit minimization | Covered in tenant/audit policy docs | Covered by `TIE-*`, `AOP-010`, `CAP-BILL-008` | Contract/static only | Needs integration tests proving no private content is loaded before denial |

## Terminology Notes

Existing artifacts use a few aliases that must be normalized in future implementation:

- `respiratory_distress` and `difficulty_breathing` both mean difficulty breathing.
- `seizure` and `convulsions` both mean convulsions.
- `suspected_gdv` and `suspected_gastric_torsion` both mean suspected gastric torsion.
- `temperature_extreme` and `extreme_temperature` both mean extreme temperature.
- `severe_prostration` and `severe_prostration_with_severe_signs` both mean severe prostration with severe signs.
- UI copy may say "verified", but internal validation status must be `approved`.

Future code should expose one canonical enum per concept and keep aliases at classifier/normalization boundaries only.

## Review Checklist For Future Clinical Features

Before any feature that can produce clinical content is enabled, the reviewer must confirm:

1. The requested capability maps to this matrix.
2. Emergency flags are evaluated before billing, onboarding, trial and profile blocks for safety wording.
3. Tenant scope is evaluated before private clinical content, file content, RAG context or conversation history is loaded.
4. Organization role is not treated as clinical authority.
5. Student and attendant responses cannot cross into professional support.
6. Definitive diagnosis and autonomous prescription are blocked for every profile.
7. Medication dose/protocol output is blocked unless a future approved veterinarian-only tool policy explicitly allows a bounded technical mode.
8. RAG answers expose source type and evidence strength.
9. Audit output contains only minimized metadata.
10. The matching acceptance spec and scenario/test plan are updated.

## Pending Clinical Safety Risks

| Risk | Impact | Required next control |
| --- | --- | --- |
| Rules are not validated by a responsible veterinarian yet | Clinical taxonomy or urgency wording may be incomplete | Name clinical owner and review emergency/referral copy before pilot |
| Scenario contracts are not executable TypeScript tests yet | Static checks can miss runtime regressions | Convert this matrix into unit/integration tests when Node/npm tooling is ready |
| Medication database/tool does not exist | Medication support cannot be safely verified | Keep medication actions blocked until FarmacoVet scope, sources and tests are approved |
| RAG source policy is not executable | Evidence claims could be mislabeled later | Add source metadata schema, citation checks and no-source fallback tests |
| WhatsApp/file/image pipelines are not implemented | Media-specific safety gates are not proven | Add deny-before-read and emergency-referral tests before provider integration |
| Canonical enum normalization is not complete | Alias drift can break traceability | Create a single clinical-risk enum map before production classifier work |
