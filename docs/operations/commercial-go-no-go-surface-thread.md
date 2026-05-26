# Commercial Go/No-Go Surface Thread

COMMERCIAL_GO_NO_GO_SURFACE_THREAD_V1

Date: 2026-05-25
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Goal

Expose the provider-free launch go/no-go decision in the commercial readiness
surface so the app can show a sellable closed-beta status without enabling
public checkout, real WhatsApp traffic, live AI or production clinical use.

## Assigned Threads

| Thread | Agent | Responsibility | Output |
| --- | --- | --- | --- |
| Commercial Builder | Builder | Add a safe go/no-go summary to the commercial snapshot. | `src/modules/commercial/**` |
| UI Builder | Builder | Show the beta go/no-go decision in `/sales`. | `src/app/sales/page.tsx` |
| Runtime Tester | Tester | Cover default, ready and missing-prerequisite commercial snapshots. | `tests/unit/commercial-readiness.test.ts` |
| Docs Writer | Docs Writer | Register report, ADR and task trail. | `docs/**` |

## Contract

The commercial snapshot now carries:

- `LAUNCH_GO_NO_GO_REPORT_V1`;
- `go_closed_beta_manual_pre_activation` when manual beta prerequisites are
  satisfied;
- closed beta manual sale flag;
- public self-service sale flag;
- clinical production traffic flag;
- external approvals still required;
- operating limits.

## Sales UI

The `/sales` page now displays:

- `Go beta` when closed-beta manual pre-activation is allowed;
- public subscription blocked;
- clinical production traffic blocked;
- no public checkout;
- no automatic charge;
- no real provider activation.

## Provider-Free Boundaries

No Meta, WhatsApp send, Mercado Pago checkout, OpenAI call, RAG ingestion,
database write, storage write, deployment, credential entry, paid action, real
customer data, real patient data, legal approval or clinical approval is
performed in this thread.

## Validation Plan

- Unit tests for commercial readiness snapshot.
- Typecheck.
- ESLint.
- Sales MVP static check.
- Full static suite.
- Local browser verification of `/sales` if a dev server is available or can be
  started without external providers.
