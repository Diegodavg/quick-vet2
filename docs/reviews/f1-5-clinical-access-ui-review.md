# F1.5 Clinical Access UI Review

## Scope

Thread F1.5-E added a static frontend surface for clinical access boundaries in the admin area.

Files in scope:

- `src/app/components/ClinicalAccessMatrix.tsx`
- `src/app/admin/page.tsx`
- `docs/reviews/f1-5-clinical-access-ui-review.md`
- `specs/acceptance/clinical-access-ui-acceptance.md`

## What changed

- Added `ClinicalAccessMatrix` as a static component.
- Included the matrix on the admin page after the auth readiness panel.
- Documented profile and role boundaries for veterinarian, student, attendant, and unvalidated users.
- Kept the UI aligned with the existing admin style: restrained surfaces, compact badges, simple table, and clear guardrail copy.

## Boundaries shown in the UI

- Operational role is not the same as clinical authority.
- Owner/admin does not automatically become a clinical authority.
- Veterinarian access depends on CRMV validation.
- Student access is educational and limited.
- Attendant access is operational and focused on triage and escalation.
- Unvalidated profiles cannot access clinical interactions.
- Emergency cases must be referred for immediate in-person veterinary care.

## Safety review

The component does not provide clinical advice. It only displays expected access boundaries for future policy implementation.

The wording avoids:

- definitive diagnosis;
- autonomous prescription;
- dosage guidance;
- medication recommendations;
- claims that role or ownership grants clinical authority.

## Technical review

The component is static and local to the frontend.

Confirmed design intent:

- no API calls;
- no `fetch`;
- no cookies;
- no auth provider;
- no database access;
- no WhatsApp integration;
- no AI or model invocation;
- no Mercado Pago integration.

## UX notes

- The matrix is visible in the admin area where access governance naturally belongs.
- The table is horizontally scrollable for smaller screens.
- Copy is explicit enough for internal operators without acting as end-user clinical guidance.
- The component uses ASCII text and follows the existing visual language.

## Risks

- The UI can be mistaken for enforced authorization if future implementation does not clearly connect it to executable policy.
- The static matrix must not drift from backend clinical-access rules once those rules exist.
- Future copy updates must keep clinical limits explicit for student and attendant profiles.

## Follow-up

- Implement a pure `clinical-access` policy module.
- Add executable tests for role/profile combinations.
- Add a static check that admin UI labels match clinical-access policy cases.
- Replace static rows with policy-derived readonly data only after auth, organization, and profile validation are real.
