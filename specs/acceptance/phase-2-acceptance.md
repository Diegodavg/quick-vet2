# Acceptance - Phase 2 Landing, Onboarding, Validation and Trial

## General

- Phase 2 does not connect real WhatsApp, Mercado Pago, CRMV, RA, storage, database, LLM or RAG providers.
- Product behavior remains local, mock or contract-based where providers do not exist.
- No real clinical data, real documents, real exams, real images or real audios are required for acceptance.
- Clinical safety boundaries remain visible in UI copy and enforced in access gates.

## Landing

- Landing page has a clear QuickVet Pro value proposition.
- Landing page explains that the assistant supports veterinary reasoning and triage.
- Landing page states that it does not replace in-person veterinary care.
- Landing page states that it does not issue definitive diagnosis.
- Landing page states that it does not prescribe autonomously.
- Landing page includes CTA to start the free trial.
- Landing page includes sections for WhatsApp support, evidence-based AI, safety limits, plans/pricing, FAQ, terms, privacy and clinical disclaimer.
- Pricing values are either approved or clearly marked as placeholders.

## Onboarding

- User can start onboarding from landing CTA.
- User can create or select an organization in local state.
- User can select one of the supported profiles: veterinarian, student or attendant.
- Onboarding requires terms acceptance before trial activation.
- Onboarding requires privacy acceptance before trial activation.
- Onboarding requires clinical disclaimer acceptance before trial activation.
- Onboarding shows clear pending or limited state when validation is not approved.
- Attendant onboarding requires organization link metadata.
- Student onboarding shows educational limitations.
- Veterinarian onboarding shows CRMV validation requirement.

## Validation

- CRMV validation can be represented as local status without external lookup.
- RA/student validation can be represented as local status without external lookup.
- Institutional link validation can be represented as local status without external lookup.
- Supported statuses include `not_started`, `pending`, `approved`, `rejected`, `needs_review` and `expired`.
- Rejected validation includes a reason code without exposing sensitive document contents.
- Validation transitions produce audit-safe events.
- Raw document content is not logged.
- Unknown or unvalidated profiles cannot access advanced clinical capabilities.

## Trial

- Trial starts only after minimum onboarding requirements are complete.
- Trial records activation timestamp.
- Trial expires after 7 days.
- Trial expires after 30 consumed user-originated interactions.
- Trial expires when the first limit is reached.
- User text events count as consumption.
- User audio events count as consumption.
- User image events count as consumption.
- User PDF/document events count as consumption.
- Assistant responses do not count in the initial model.
- Duplicate delivery retries do not count twice.
- Expired trial blocks new clinical interactions.
- Expired trial preserves history.
- Expired trial allows subscription/billing screen access.

## Profile Gates

- Approved veterinarian profile can access full clinical support gates, still without definitive diagnosis or autonomous prescription.
- Pending veterinarian profile receives limited access.
- Student profile receives educational warnings and limited access.
- Attendant profile receives triage and operational guidance only.
- Unknown profile receives onboarding or validation prompt.
- Expired trial overrides profile capability for new clinical interactions.

## Security and LGPD

- Logs do not include raw clinical text, documents, images, audios, secrets or full identifiers.
- Audit events include minimal metadata needed for traceability.
- Organization/tenant scope is preserved in all modeled states.
- Consent, privacy and clinical disclaimer acceptance are recorded before trial activation.
- Upload placeholders do not invite real sensitive files before storage, retention and deletion rules exist.

## Test and Build

- Relevant unit tests cover trial policy and validation transitions.
- Relevant UI/static tests cover landing and onboarding copy.
- Relevant clinical safety tests cover profile limits and emergency disclaimer presence.
- `npm run check` passes.
- Typecheck passes.
- Lint passes.
- Build passes.

## Phase 3 Handoff

- Phase 3 receives documented gates for WhatsApp ingestion.
- WhatsApp events can map to trial consumption without redefining trial rules.
- Provider adapters can call existing onboarding, profile, trial and audit contracts.
- Remaining risks are documented before WhatsApp implementation starts.
