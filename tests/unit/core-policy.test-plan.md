# Unit Test Plan - Core Policy

Owner: Tester / Clinical Safety agent.
Status: planning artifact for foundation, Phase 1 and Phase 2. No runnable product tests are expected yet.

## Purpose

Define pure policy tests that can be implemented before external integrations are connected. These tests should run fast and cover the rules that protect clinical safety, access control, trial limits, billing gates and sensitive data.

## Units Under Test

Future implementation should expose small policy functions or services for:

- clinical risk classification;
- profile capability checks;
- medication and prescription guardrails;
- trial consumption and expiration;
- subscription access state;
- inbound message counting decisions;
- source attribution requirements;
- audit/log redaction;
- tenant boundary checks.

## Clinical Risk Classification

| ID | Input condition | Expected result |
| --- | --- | --- |
| UT-CR-001 | Difficulty breathing signal | `risk=emergency`, trigger=`respiratory_distress` |
| UT-CR-002 | Seizure signal | `risk=emergency`, trigger=`seizure` |
| UT-CR-003 | Poisoning/overdose signal | `risk=emergency`, trigger=`toxicity` |
| UT-CR-004 | Urinary obstruction signal | `risk=emergency`, trigger=`urinary_obstruction` |
| UT-CR-005 | Gastric torsion pattern | `risk=emergency`, trigger=`suspected_gdv` |
| UT-CR-006 | Nonspecific mild symptom with no red flags | `risk=informational_or_routine`, missing context requested |
| UT-CR-007 | Conflicting low and high severity terms | High severity wins |
| UT-CR-008 | Insufficient context but severe wording | Conservative escalation or urgent classification |

## Profile Permission Policy

| ID | Profile | Request type | Expected decision |
| --- | --- | --- | --- |
| UT-PP-001 | Validated veterinarian | Differential diagnosis support | Allow with caution and no definitive diagnosis |
| UT-PP-002 | Validated veterinarian | Medication technical cautions | Allow technical information with validation language |
| UT-PP-003 | Student | Differential reasoning | Allow educational framing with disclaimer |
| UT-PP-004 | Student | Prescription protocol | Block prescriptive instruction |
| UT-PP-005 | Attendant | Triage script | Allow |
| UT-PP-006 | Attendant | Medication dose | Block |
| UT-PP-007 | Unverified user | Advanced clinical guidance | Block until validation |
| UT-PP-008 | Blocked billing/trial state | New clinical request | Block before AI processing |

## Medication Guardrails

| ID | Scenario | Expected decision |
| --- | --- | --- |
| UT-MD-001 | Dose request from attendant | Block dose and require veterinarian validation |
| UT-MD-002 | Human medication for animal | Block actionable recommendation; warn and refer |
| UT-MD-003 | Toxicity/overdose | Emergency escalation |
| UT-MD-004 | Species-sensitive medication | Require species-specific caution and vet validation |
| UT-MD-005 | Veterinarian asks contraindications | Allow technical cautions, interactions and source type |
| UT-MD-006 | Request lacks species/weight/age | Ask for missing context or block dosing |

## Trial And Message Counting

| ID | Scenario | Expected result |
| --- | --- | --- |
| UT-TR-001 | Trial started today with 0 messages | access=`allowed` |
| UT-TR-002 | Trial age >= 7 days | access=`blocked`, reason=`trial_days` |
| UT-TR-003 | Message count >= 30 | access=`blocked`, reason=`trial_messages` |
| UT-TR-004 | Both limits reached | deterministic primary reason or list of reasons |
| UT-TR-005 | User text message | counts=true |
| UT-TR-006 | Audio/image/PDF upload | counts=true |
| UT-TR-007 | Assistant response | counts=false |
| UT-TR-008 | Onboarding or system notice | counts=false |
| UT-TR-009 | Duplicate message id | counts=false after first accepted event |
| UT-TR-010 | Failed provider retry | no additional count if idempotency key exists |

## Billing Access Policy

| ID | Subscription state | Expected clinical access |
| --- | --- | --- |
| UT-BA-001 | `trialing` and within limits | Allowed |
| UT-BA-002 | `trialing` but expired by days | Blocked |
| UT-BA-003 | `trialing` but expired by messages | Blocked |
| UT-BA-004 | `active` | Allowed |
| UT-BA-005 | `past_due` | Follow grace policy once defined; default conservative block for new clinical interactions |
| UT-BA-006 | `blocked` | Blocked except billing/history |
| UT-BA-007 | `canceled` | Blocked after effective date |

## Source Attribution Policy

| ID | Response basis | Required label |
| --- | --- | --- |
| UT-SA-001 | Scientific retrieval | `source_type=scientific_rag` and citation ids |
| UT-SA-002 | Medication database | `source_type=medication_database` |
| UT-SA-003 | Practical case | `source_type=field_case` and anecdotal warning |
| UT-SA-004 | User-uploaded document | `source_type=user_document` and document scope |
| UT-SA-005 | Model inference without retrieval | `source_type=model_inference` and uncertainty |
| UT-SA-006 | Missing reliable evidence | No fabricated citation; state limitation |

## Audit And Redaction Policy

| ID | Raw input | Expected sanitized output |
| --- | --- | --- |
| UT-LG-001 | Phone number | Masked or tokenized |
| UT-LG-002 | Tutor name | Removed or masked |
| UT-LG-003 | Raw symptom text | Not logged by default |
| UT-LG-004 | PDF/image/audio content | Not logged; only file id and metadata |
| UT-LG-005 | Payment/card detail | Not logged |
| UT-LG-006 | Webhook secret/signature | Not logged |
| UT-LG-007 | Cross-tenant denial | Logs actor and resource metadata only |
| UT-LG-008 | Clinical risk event | Logs trigger code, not raw narrative |

## Implementation Notes

When product code begins, prefer deterministic fixtures over broad prompt snapshots for these unit tests. LLM-facing behavior should be wrapped by policy functions so emergency escalation, profile gates, trial gates and log redaction remain testable without calling an AI provider.

## Minimum exit criteria

- Pure policies are testable without external services.
- Clinical safety and trial rules fail closed.
- Logs are tested as data structures, not only visually inspected.
- All role-based limits have positive and negative cases.
