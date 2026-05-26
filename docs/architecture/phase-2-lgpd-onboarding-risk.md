# Phase 2 LGPD And Onboarding Risk Model

Date: 2026-05-19
Owner: clinical-security-reviewer
Status: architecture risk model for Phase 2; documentation only.

## Purpose

This document defines the LGPD, consent, profile validation, trial and clinical-safety risk model for Phase 2. It is intended to guide implementation of the commercial landing page, onboarding flow, profile validation and trial activation without allowing premature clinical AI usage.

This is not legal advice. Final wording, legal basis, records of processing and incident procedures require legal/DPO review before production.

## Phase 2 Data Classes

| Data Class | Examples | Sensitivity | Phase 2 Rule |
| --- | --- | --- | --- |
| Account identity | name, email, auth id, phone if collected | high | Collect minimum required for account and organization management. |
| Organization data | clinic name, type, members, roles, plan intent | medium/high | Scope every record to `organizationId`; do not trust client-provided tenant alone. |
| Professional profile | veterinarian, student, attendant | high | Use for access policy only after server-side persistence and validation state. |
| Validation proof | CRMV, RA, matricula, institutional proof, vinculo proof | high | Store as private, tenant-scoped validation material with restricted review access. |
| Consent records | terms version, privacy version, clinical disclaimer version, timestamp | high | Required before trial activation and sensitive data processing. |
| Trial state | activation, expiry, message count, usage events | medium/high | Server-side source of truth; not derived from UI counters. |
| Clinical onboarding copy | limits, disclaimers, emergency guidance | high impact | Must be accurate, conservative and reviewed by clinical/legal owners. |

## Mandatory Consent Bundle

Before Phase 2 activates trial or accepts sensitive validation documents, the product must record:

- terms of use version;
- privacy policy version;
- clinical responsibility disclaimer version;
- processing purpose summary;
- actor user id;
- organization id when already created;
- timestamp supplied by trusted server;
- source route or channel;
- consent outcome;
- correlation id.

Consent records must not include raw clinical text, uploaded document content, full document numbers, raw WhatsApp payloads, prompts, provider tokens or payment data.

## Clinical Disclaimer Minimums

Landing and onboarding must clearly state that QuickVet Pro:

- supports veterinary triage, reasoning and evidence lookup;
- does not replace in-person veterinary consultation;
- does not issue definitive diagnosis;
- does not prescribe autonomously;
- requires immediate in-person veterinary care for emergency signs;
- applies different access limits for veterinarian, student and attendant profiles;
- may block non-emergency clinical use when trial or subscription is inactive.

The disclaimer must be visible before clinical data collection and must be accepted before trial activation.

## Profile Validation Risk Model

| Profile | Required Proof | Allowed Before Approval | Blocked Before Approval |
| --- | --- | --- | --- |
| Veterinarian | CRMV and state, plus any required review metadata | Account/org setup, billing, emergency referral, validation status | Professional clinical support, medication technical support, exam/image interpretation, RAG clinical answer |
| Student | RA, matricula or institutional proof | Educational onboarding, emergency referral, billing/status | Professional support, prescription, dose/protocol, definitive diagnosis |
| Attendant | Organization vinculo and role membership | Operational onboarding, emergency referral, limited triage setup | Diagnosis, medication selection, dose/protocol, advanced clinical recommendations |
| Owner/admin without approved clinical profile | Organization/billing/admin setup | Admin and billing tasks, emergency referral | Clinical authority based only on admin role |

## Trial Risk Model

The Phase 2 trial gate must follow these invariants:

- trial is scoped to an organization;
- trial ends on the first limit reached: 7 days or 30 counted user-originated interactions;
- assistant replies, onboarding messages, warnings and block notices do not count in MVP;
- clinical processing is blocked after trial expiration, except generic emergency referral;
- billing, subscription and preserved history remain accessible after expiration;
- trial state must be read from trusted server state, not frontend counters;
- duplicate provider or worker events must not double-count usage when Phase 3 arrives.

## Required Server-Side Gate

The future implementation must evaluate this order before any non-emergency clinical processing:

```text
session
  -> tenant scope
  -> consent bundle
  -> profile validation
  -> trial/subscription state
  -> clinical access policy
  -> coordinator/agent/tool permission
```

No frontend screen, route, CTA, selected profile option or self-declared CRMV/RA can authorize clinical features by itself.

## Audit Allowlist For Phase 2

Allowed audit fields:

- `event_id`;
- `timestamp`;
- `actor_user_id`;
- `organization_id`;
- `action`;
- `resource_type`;
- `resource_id`;
- `outcome`;
- `reason_code`;
- `profile_type`;
- `validation_status`;
- `terms_version`;
- `privacy_version`;
- `clinical_disclaimer_version`;
- `trial_status`;
- `messages_consumed_before`;
- `messages_consumed_after`;
- `correlation_id`.

Forbidden audit fields:

- raw clinical text;
- symptom narrative;
- uploaded document content;
- file names containing personal or clinical details;
- full CRMV, RA, matricula, CPF, CNPJ, email or phone when not masked;
- raw provider payload;
- prompt, tool trace or model output;
- token, cookie, webhook secret or API key.

## Risk Register

| ID | Risk | Impact | Likelihood Before Controls | Required Control | Release Gate |
| --- | --- | --- | --- | --- | --- |
| P2-LGPD-001 | Trial starts without valid consent bundle. | High | Medium | Consent record required before activation. | Block release. |
| P2-LGPD-002 | Validation documents are logged or stored too broadly. | High | Medium | Private storage, retention rule, audit minimization. | Block release. |
| P2-LGPD-003 | Client-forged profile grants clinical authority. | High | Medium | Server-side profile status and policy gate. | Block release. |
| P2-LGPD-004 | Owner/admin role is treated as veterinarian authority. | High | Medium | Separate operational role from clinical profile. | Block release. |
| P2-LGPD-005 | Trial active state bypasses profile or consent gate. | High | Medium | Combine commercial gate with consent/profile/tenant policy. | Block release. |
| P2-LGPD-006 | Emergency referral is hidden behind onboarding or billing. | High | Low/Medium | Emergency referral path before commercial blocks. | Block release. |
| P2-LGPD-007 | Landing promises more than allowed clinical scope. | Medium | Medium | Copy review for no diagnosis/no prescription/no replacement. | Block release if misleading. |
| P2-LGPD-008 | Trial messages count assistant replies or safety warnings. | Medium | Medium | Count only user-originated relevant interactions. | Block release. |
| P2-LGPD-009 | Cross-tenant membership or validation proof leaks. | High | Low/Medium | Tenant-derived server checks and generic denial messages. | Block release. |
| P2-LGPD-010 | Consent revocation has no effect. | High | Medium | Revocation path blocks further processing and triggers retention workflow. | Must be planned before pilot; block production. |

## Required Evidence Before Phase 2 Done

- Screens show clinical limits before CTA or data collection.
- Consent acceptance stores versioned records.
- Pending, rejected and expired profiles stay limited.
- Trial activation cannot happen before minimum onboarding gates.
- Trial active cannot unlock clinical mode without approved policy decision.
- Emergency referral copy is available even when profile/trial/billing is incomplete.
- Logs and audit snapshots contain only allow-listed metadata.
- Validation document handling has retention and deletion plan.

## External Reference Notes

The risk model is aligned with LGPD principles of purpose, necessity, transparency, security and accountability, and with ANPD guidance that security controls should be proportional to risk and protect personal data from unauthorized or improper processing. The final legal interpretation must be validated by counsel or the appointed privacy owner.
