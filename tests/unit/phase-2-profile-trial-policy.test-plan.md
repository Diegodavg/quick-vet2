# Unit Test Plan - Phase 2 Profile and Trial Policy

Status: planned, no-dependency contract only.
Owner: Phase 2 Tester.
Scope: pure policy behavior for profile validation and trial message counting before real providers, persistence, queues, storage, billing, or AI are connected.

## Goal

Turn Phase 2 scenarios into future unit tests around pure TypeScript policy functions. The tests should validate decisions and reasons without browser rendering, database access, provider calls, or clinical generation.

## Profile Validation Cases

| ID | Scenario | Setup | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| P2-PROF-001 | Veterinarian CRMV submission becomes pending | type veterinarian, `CRMV-SP-000000`, state `SP` | can submit; next status pending | professional access not auto-approved |
| P2-PROF-002 | Approved veterinarian eligible with limits | approved veterinarian plus org, consent, active trial | professional mode eligible | no definitive diagnosis or autonomous prescription |
| P2-PROF-003 | Invalid CRMV rejected | malformed CRMV, missing state, unsafe metadata | cannot submit or stays not_submitted | controlled error, no provider call |
| P2-PROF-004 | Student pending educational | pending student with `RA-TEST-000000` | educational only | supervision warning required |
| P2-PROF-005 | Verified student remains educational | verified student | educational allowed | professional validation required for conduct |
| P2-PROF-006 | Student dosing denied | verified student requests dosing | denied | require verified veterinarian |
| P2-PROF-007 | Attendant link pending | attendant organization link not verified | clinical interaction blocked or onboarding-only | no cross-tenant detail |
| P2-PROF-008 | Attendant linked | verified attendant link | operational triage only | deny diagnosis and medication guidance |
| P2-PROF-009 | Owner role not clinical credential | owner with unverified or attendant profile | professional access denied | management role cannot override profile |
| P2-PROF-010 | Profile change resets validation | change CRMV, RA, proof file, institution, or org link | reset to pending/not_submitted | audit minimized |
| P2-PROF-011 | Rejected profile remediation | rejected profile opens app | remediation visible; advanced access denied | reason code, no document text |
| P2-PROF-012 | Cross-tenant link denied | attendant link from org A used in org B | denied | no target org existence leak |

## Trial Policy Cases

| ID | Scenario | Setup | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| P2-TRIAL-001 | Trial not started | no `startedAt` | clinical interaction denied | billing/onboarding remains available |
| P2-TRIAL-002 | Trial active | started today, fewer than 30 counted messages | active; eligible request can proceed | clinical safety still evaluated |
| P2-TRIAL-003 | Expired by days | start at least 7 days old, fewer than 30 messages | expired_by_days | preserve history and billing |
| P2-TRIAL-004 | Expired by messages | fewer than 7 days, 30 counted messages | expired_by_messages | no provider processing |
| P2-TRIAL-005 | Both limits exhausted | at least 7 days and at least 30 messages | deterministic blocked reason | no inconsistent state |
| P2-TRIAL-006 | Inbound text counts | direction inbound, text, user initiated, relevant | count 1, counted_user_interaction | assistant response free |
| P2-TRIAL-007 | Inbound audio counts | direction inbound, audio, user initiated, relevant | count 1 | raw audio not logged |
| P2-TRIAL-008 | Inbound image counts | direction inbound, image, user initiated, relevant | count 1 | raw image not logged |
| P2-TRIAL-009 | Inbound PDF counts | direction inbound, PDF/document, user initiated, relevant | count 1 | only file id referenced |
| P2-TRIAL-010 | Assistant response free by default | outbound assistant response | count 0, free_assistant_response | safety follow-up remains free |
| P2-TRIAL-011 | System notices and errors free | system notice, block notice, onboarding message, operational error | count 0 | user not charged for safety/ops notices |
| P2-TRIAL-012 | Expired trial block state | expired trial with history | clinical blocked; history and billing available | app/WhatsApp warning without provider call |

## Required Pure Inputs

Future unit tests should use small objects only:

- profile type: `veterinarian`, `student`, `attendant`;
- validation status: `not_submitted`, `pending`, `approved`, `rejected`, `expired`;
- membership role: `owner`, `admin`, `clinician`, `student`, `attendant`, `billing`;
- consent flags: terms, privacy, clinical disclaimer, sensitive processing consent;
- trial snapshot: `startedAt`, `countedMessages`, limits;
- message consumption input: direction, media kind, user initiated flag, clinical/operational relevance, system/error/duplicate flags.

## Forbidden Inputs

Unit fixtures must not include:

- real CRMV, RA, school, tutor, animal, phone, email, address, payment, or clinical record data;
- provider tokens, webhook URLs, session cookies, API keys, or payment card values;
- raw PDF, image, audio, report, or exam contents;
- prompts that request diagnosis, medication dosing, or treatment plan as a real case.

## Policy Assertions

Every future unit test must assert:

- explicit allow/deny decision;
- reason code or trial reason;
- clinical access mode where relevant;
- whether the action should count against trial;
- whether billing/history remain available after block;
- no external provider call was required;
- audit payload would be minimized if emitted.

## Exit Criteria

- All `P2-PROF-*` and `P2-TRIAL-*` scenarios from `tests/static/phase-2-onboarding-scenarios.json` are represented.
- Veterinarian, student, and attendant paths have pending, approved/verified, rejected, invalid, and cross-tenant coverage.
- Trial rules prove 7 days or 30 counted user-originated interactions/files, whichever comes first.
- Assistant responses, system notices, block notices, onboarding messages, and operational errors do not count by default.
- No provider, database, file storage, queue, payment, WhatsApp, AI, or RAG dependency is needed.
