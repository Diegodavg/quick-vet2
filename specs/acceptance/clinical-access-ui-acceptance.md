# Clinical Access UI Acceptance

## Feature

Admin users need a static reference view that explains profile and role boundaries before clinical access enforcement is implemented.

## Acceptance criteria

1. The admin page includes a clinical access matrix.
2. The matrix is static and does not call API, auth, WhatsApp, billing, storage, database, or AI providers.
3. The matrix separates operational role from clinical authority.
4. The matrix states that owner/admin does not automatically grant clinical authority.
5. The matrix includes at least these profiles:
   - veterinarian;
   - student;
   - attendant;
   - unvalidated user.
6. Veterinarian access is shown as dependent on CRMV validation.
7. Student access is limited to education, guided reasoning, and safety alerts.
8. Attendant access is limited to operational triage, data collection, and escalation.
9. Unvalidated users are blocked from clinical interactions.
10. The UI states that emergency cases require immediate in-person veterinary care.
11. The UI does not contain autonomous prescription, dosage guidance, or definitive diagnosis language.
12. The UI is restrained, readable, responsive, and consistent with the current admin page.
13. All new copy remains ASCII.

## Rejection criteria

- The component uses `fetch`, API clients, cookies, auth provider SDKs, AI clients, or billing clients.
- The component implies that organization ownership is enough for clinical authority.
- The component gives medication instructions or clinical conduct recommendations.
- The component hides the limitation for students, attendants, or unvalidated users.
- The component replaces backend authorization or claims to be source of truth.

## Verification checklist

- `src/app/components/ClinicalAccessMatrix.tsx` exists.
- `src/app/admin/page.tsx` imports and renders `ClinicalAccessMatrix`.
- No owned file contains `fetch(`, `axios`, `openai`, `mercadopago`, `clerk`, `supabase`, `auth()` or provider-specific setup.
- No non-ASCII characters are present in the new owned files.
- Existing admin content remains intact.

## Future acceptance before production

Before production use, the matrix must be backed by executable policy tests and reviewed against the backend clinical-access policy. The UI can remain as explanatory documentation, but enforcement must happen in the application and API layers.
