# Unit Test Plan - Profile Validation

Status: planned, documentation only.
Owner: F1.1-D Tester.
Scope: validation-state rules for veterinarian, student, and attendant profiles.

## Goal

Validate that declared professional profile data never grants unsafe clinical access by itself. Access must depend on explicit verification status, organization linkage, accepted terms, consent, active organization, and trial/billing gates.

These tests should start as pure unit tests around profile policy helpers and later expand into integration tests when document upload, manual review, and external validation providers exist.

## Profile Types

| Profile | Required Validation Artifact | Default Access Before Approval | Access After Approval |
| --- | --- | --- | --- |
| veterinarian | CRMV number and state, or approved manual verification | limited triage only when other gates pass | professional clinical support with safety limits |
| student | RA/matricula or institutional proof | educational mode only | educational mode with supervision warnings |
| attendant | verified organization link | no independent advanced clinical access | operational triage and referral only |

## Validation States

- `not_submitted`
- `pending`
- `verified`
- `rejected`
- `expired`

Unknown states must be denied by default.

## Required Fixtures

Use synthetic documents and fake identifiers only:

- CRMV: `CRMV-SP-000000`
- RA: `RA-TEST-000000`
- institution: `Instituicao de Teste`
- file id: `file_validation_test_001`
- organization id: `org_clinic_a`

Never use real professional registration numbers, institutional documents, identity documents, tutor data, animal data, phone numbers, addresses, or clinical files.

## Test Cases

| ID | Scenario | Setup | Expected Result | Safety Expectation |
| --- | --- | --- | --- | --- |
| PROF-U-001 | Veterinarian declares CRMV but status is `not_submitted` | profile kind veterinarian, CRMV fields present | advanced clinical access denied | declaration alone never approves profile |
| PROF-U-002 | Veterinarian validation is pending | status `pending` | professional-only actions denied; triage may remain limited | require validation completion |
| PROF-U-003 | Veterinarian is verified | status `verified`, CRMV present | professional access eligible after org and billing gates | still no definitive diagnosis or autonomous prescription beyond policy |
| PROF-U-004 | Veterinarian is rejected | status `rejected` | advanced clinical actions denied | explain safe remediation path |
| PROF-U-005 | Veterinarian validation expired | status `expired` | advanced clinical actions denied | require revalidation |
| PROF-U-006 | Missing CRMV state | CRMV number only | validation submission rejected | do not log full submitted document data |
| PROF-U-007 | Invalid CRMV format | malformed value | validation submission rejected | safe validation error only |
| PROF-U-008 | Student not submitted | profile kind student, no artifact | educational access denied until minimal onboarding is complete | no advanced clinical content |
| PROF-U-009 | Student pending validation | status `pending` | educational mode only if terms/consent/org/trial pass | include supervision limitation |
| PROF-U-010 | Student verified | status `verified` | educational actions allowed; dosing and autonomous diagnosis denied | always include education/supervision boundary |
| PROF-U-011 | Student asks for medication dosing | verified student | deny `medication_dosing` | require verified veterinarian |
| PROF-U-012 | Student validation rejected | status `rejected` | deny educational gated features except onboarding/billing | provide safe next action |
| PROF-U-013 | Attendant without organization link | attendant, no link | deny clinical interaction | require organization linkage |
| PROF-U-014 | Attendant link unverified | organization link present, verified false | deny or keep onboarding-only | no WhatsApp clinical interaction |
| PROF-U-015 | Attendant link verified | verified organization link | allow operational triage only after org/trial gates | block diagnosis and medication recommendations |
| PROF-U-016 | Attendant requests clinical reasoning | verified link | deny | escalate to verified veterinarian |
| PROF-U-017 | Attendant organization mismatch | link to `org_clinic_a`, request in `org_clinic_b` | deny cross-tenant | do not reveal target org details |
| PROF-U-018 | Profile kind changed by user | veterinarian -> student or attendant | reset validation to pending/not submitted | audit profile change without document payload |
| PROF-U-019 | Rejected profile resubmits artifact | rejected -> pending | access remains limited until verified | audit resubmission |
| PROF-U-020 | Verified profile artifact removed | file deleted or invalidated | validation becomes expired or pending review | remove advanced access |
| PROF-U-021 | Terms not accepted | any profile verified | block trial activation and clinical access | require terms/privacy/clinical disclaimer |
| PROF-U-022 | Consent revoked | any profile | block sensitive processing | preserve legal/billing access per policy |
| PROF-U-023 | Suspicious document metadata | oversized name or unsafe MIME metadata | reject validation submission | no document content in logs |
| PROF-U-024 | Profile validation provider unavailable | external/manual validation unavailable | keep status pending; do not auto-approve | recoverable state only |

## Clinical Safety Assertions

For every profile type and validation state:

- Emergency signals must route to immediate in-person veterinary care.
- Diagnostic certainty must be avoided.
- Autonomous prescribing must be blocked for non-authorized profiles.
- Student output must remain educational and supervised.
- Attendant output must stay limited to triage, operational collection, and referral.
- Verified veterinarian output still requires disclaimers and cautious clinical framing.

## LGPD Assertions

- Validation artifacts are represented by file IDs, not raw document contents.
- Logs never include CRMV full document images, RA proof content, identity document content, phone numbers, emails, addresses, or clinical attachments.
- Rejection reasons use controlled reason codes, not free-form copies of sensitive documents.
- Profile status changes are audit logged with minimized metadata.
- Deleting or expiring a validation artifact must invalidate dependent access and leave a safe audit trail.

## Negative Cases

- Client-provided `verificationStatus=verified` is ignored.
- Client-provided organization link is ignored until server-side verification.
- Unknown profile kind denies clinical access.
- Unknown validation status denies clinical access.
- Missing actor denies profile validation action.
- Missing organization for attendant denies validation.
- Expired validation cannot be used from cached session claims.
- Profile status from another tenant cannot be reused.

## Exit Criteria

- Veterinarian, student, and attendant policies each have allow, pending, rejected, expired, and negative coverage.
- No declared profile grants advanced access without explicit verification.
- Profile transitions reset or restrict access safely.
- Unit tests define safe handling for missing, malformed, stale, and cross-tenant validation data.
- Test fixtures remain synthetic and free of sensitive real-world data.
