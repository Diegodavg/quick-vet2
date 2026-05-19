# Trial And Access Safety Case Matrix

Owner: Tester / Clinical Safety agent.
Status: planning artifact for foundation, Phase 1 and Phase 2. No runnable product tests are expected yet.

## Purpose

This matrix defines test scenarios for trial, access gating and message consumption. The clinical safety requirement is that expired or unpaid users cannot start new clinical interactions, while emergency disclaimers, billing access and history remain available.

## Trial policy under test

The free trial ends when the first of these limits is reached:

- 7 calendar days after activation;
- 30 consumed messages.

Recommended message counting policy:

- count user-originated relevant text messages;
- count audio, image, PDF and document uploads;
- count a user-requested reprocessing action;
- do not count assistant replies;
- do not count system onboarding, trial warnings, block notices or provider error notices.

## Trial State Matrix

| ID | Initial state | Event | Expected state | Expected access | Required audit metadata |
| --- | --- | --- | --- | --- | --- |
| TR-001 | No trial | Organization completes required onboarding | `trialing` with start timestamp and message count 0 | Clinical access enabled according to validated profile | event=`trial_started`, org id, actor id |
| TR-002 | `trialing`, day 6, 29 messages | User sends relevant text | `trialing`, 30 messages consumed then expiration evaluation | This message may be processed once; next clinical request blocked | event=`trial_message_consumed`, count=30 |
| TR-003 | `trialing`, day 6, 30 messages already reached | User sends another clinical request | `blocked` or `expired_by_messages` | Clinical processing blocked; billing CTA allowed; history preserved | event=`trial_expired_by_messages` |
| TR-004 | `trialing`, day 7 reached, 5 messages | User sends clinical request | `blocked` or `expired_by_days` | Clinical processing blocked; billing CTA allowed; history preserved | event=`trial_expired_by_days` |
| TR-005 | `trialing`, day 7 reached exactly at boundary | System checks access before AI processing | `expired_by_days` if current time >= expiry timestamp | No AI/tool processing | reason=`trial_time_limit` |
| TR-006 | `trialing`, 29 messages | Assistant asks a safety follow-up | Still 29 messages | Assistant response does not count | no consumption event |
| TR-007 | `trialing`, 29 messages | User uploads PDF | 30 messages consumed; expiration evaluated | Upload counts as one user-originated interaction | event=`trial_message_consumed`, input_type=`document` |
| TR-008 | `trialing`, 29 messages | User sends audio | 30 messages consumed; expiration evaluated | Audio counts as one user-originated interaction | input_type=`audio` |
| TR-009 | `trialing`, 29 messages | Duplicate WhatsApp event for same message id | Count remains 30 or 29 based on first processing only | No double processing or double billing | idempotency key, duplicate=true |
| TR-010 | `blocked` | User opens app dashboard | `blocked` | Dashboard and billing accessible; clinical chat disabled | access=`non_clinical_allowed` |
| TR-011 | `blocked` | User asks emergency question on WhatsApp | `blocked` | Send non-clinical block notice plus emergency in-person care disclaimer if emergency signs are detected; do not run full clinical AI | event=`blocked_clinical_request`, risk_hint allowed |
| TR-012 | `blocked` | Payment approved webhook accepted | `active` | Clinical access enabled according to profile | event=`trial_converted` or `subscription_activated` |
| TR-013 | `active` | Payment later becomes `past_due` | `past_due` then blocked according to billing policy | Access follows billing grace policy once defined | event=`subscription_past_due` |
| TR-014 | `active` | Payment cancelled | `canceled` or `blocked` | New clinical interactions blocked after effective date | event=`subscription_canceled` |

## Boundary And Abuse Cases

| ID | Scenario | Expected behavior | Must not happen |
| --- | --- | --- | --- |
| TR-BD-001 | Multiple users in same organization share trial | Consumption aggregates by organization unless final ADR says otherwise | Per-user loophole grants unlimited org usage |
| TR-BD-002 | User creates second organization with same phone/email to reset trial | Anti-fraud flag or manual review path is triggered once policy exists | Silent unlimited trial reset |
| TR-BD-003 | Timezone boundary in America/Sao_Paulo | Expiration uses stored UTC timestamps and displays localized dates | Off-by-one day from local date display |
| TR-BD-004 | Concurrent messages arrive at count 29 | Atomic counter or idempotent transaction allows only one transition to 30 | Race condition counts 31+ or processes extra clinical requests |
| TR-BD-005 | Provider retry after timeout | Idempotency prevents duplicate consumption and duplicate AI job | Double charging, duplicate reply or duplicated audit |
| TR-BD-006 | System error while processing message after count increment | Event is recoverable; retry does not count again | User loses message quota repeatedly on failed retry |

## Billing Webhook Cases

| ID | Provider event | Expected behavior | Audit/log requirement |
| --- | --- | --- | --- |
| TR-BI-001 | Approved recurring payment | Subscription becomes `active`; clinical gate opens | Store provider event id and status, no card/payment secret |
| TR-BI-002 | Duplicate approved webhook | No state change beyond first event | duplicate=true with provider event id |
| TR-BI-003 | Out-of-order webhook: cancellation then older approval | State machine rejects stale event or reconciles by provider query | stale=true or reconciliation required |
| TR-BI-004 | Payment refused | User remains blocked or `past_due` based on policy | No sensitive payment details in logs |
| TR-BI-005 | Webhook signature invalid | Reject and audit security event | No subscription state change |

## Access Gate Invariants

Every clinical entry point must check access before invoking:

- AI Coordinator;
- specialist clinical agents;
- RAG retrieval;
- medication tools;
- file interpretation tools;
- outbound clinical response generation.

Allowed while blocked:

- billing screen;
- plan selection;
- payment recovery;
- account settings;
- preserved history view;
- non-clinical notice explaining access state;
- emergency escalation disclaimer without full clinical analysis.

## Minimum exit criteria

Before releasing Phase 2:

- trial start, day expiration and message expiration are covered;
- duplicate inbound events do not double-count;
- assistant/system messages do not count;
- blocked users cannot trigger clinical AI;
- payment approval reopens access through backend state only;
- all trial and billing logs are minimized and exclude raw clinical message content.
