# Commercial Billing Task Thread

Date: 2026-05-25
Agent: Billing/Trial Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objective

Prepare a credential-free commercial billing slice for sales readiness:

- clear subscription and trial states;
- clinical blocks for expired trial, pending checkout and blocked billing;
- Mercado Pago checkout pending contract without real provider calls;
- definition of done and validation evidence.

## Scope Control

Owned writes in this thread:

- `specs/features/billing.md`
- `specs/features/trial.md`
- `src/modules/billing/types.ts`
- `src/modules/billing/billing-policy.ts`
- `tests/unit/trial-billing-policy.test.ts`
- `docs/operations/commercial-billing-task-thread.md`

Observed parallel work not changed by this thread:

- `src/app/components/AppShell.tsx`
- `src/app/dashboard/page.tsx`
- `tsconfig.unit.json`
- `netlify/functions/commercial-readiness.ts`
- `src/app/api/commercial/`
- `src/modules/commercial/`
- `tests/unit/commercial-readiness.test.ts`

These parallel files were left intact.

## Contract Delivered

Billing spec now documents:

- `trialing`;
- `trial_expired`;
- `pending_subscription`;
- `active`;
- `past_due`;
- `blocked`;
- `canceled`;
- `provider_reconciliation_required`;
- billing/history access while clinical access is blocked;
- backend-only clinical gate;
- provider-free Mercado Pago pending checkout;
- audit-safe metadata only;
- no credentials, checkout, webhook, charge, database, queue, storage, UI route
  or real provider integration.

Trial spec now documents:

- first limit wins: 7 days or 30 relevant messages;
- what counts and what does not count;
- assistant responses, system notices, billing notices, duplicates and blocked
  emergency static notices do not consume trial;
- expired trial blocks new clinical processing but preserves billing and
  authorized history.

Pure billing code now includes:

- `pending_subscription` as a billing subscription status;
- `subscription_pending` as an access-denial reason;
- `pending_subscription` as a transition outcome;
- `payment_pending` provider-free events move non-active subscriptions into
  pending status;
- pending checkout blocks clinical interactions but keeps billing and history
  reachable.

## Validation

Attempted:

- `npm run test:unit` failed because `npm` is not available in this shell PATH.
- `npm run check:phase-6` failed for the same PATH reason.

Validated with the bundled Codex Node runtime:

- `node scripts/run-unit-tests.mjs` passed: 513 tests, 61 suites, 0 failures.
- `node scripts/check-phase-6.mjs` passed: 1932 assertions, 12 scenarios.
- `node node_modules/eslint/bin/eslint.js . --max-warnings=0` passed.

Full typecheck:

- `node node_modules/typescript/bin/tsc --noEmit` failed in parallel work outside
  this thread scope:
  - `src/modules/commercial/commercial-readiness.ts:63`
  - `src/modules/commercial/commercial-readiness.ts:76`
- Error class: unbranded string assigned to `ISODateTimeString`.
- This thread did not edit `src/modules/commercial`.

Runtime used:

- `C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`

## Risks

- `pending_subscription` is now executable in the provider-free billing module,
  but no database schema, UI, route or Mercado Pago provider exists yet.
- Full repo typecheck is blocked by an unrelated commercial-readiness thread.
- Future real Mercado Pago work still needs secure credentials, signature/replay
  verification, persistence, idempotency store and LGPD/security review.
- Grace period for `past_due` remains undecided and should stay fail-closed
  until an ADR approves otherwise.

## Next Steps

1. Commercial-readiness thread should fix the `ISODateTimeString` branding
   errors before a full repo typecheck can be green.
2. Approve or adjust the `pending_subscription` semantics before wiring any UI
   or route.
3. Add ADR/update to architecture decisions in a dedicated governance thread if
   this pending-checkout state becomes the canonical commercial state.
4. Only after approval, create provider integration specs for Mercado Pago
   sandbox with secrets outside the repository.

## Follow-up - Stale Mercado Pago Event Contract

Date: 2026-05-25
Agent: Billing/Trial Builder + Reviewer + Tester

Delivered after the original billing thread:

- provider-free stale event gate in `applyBillingProviderEvent`;
- `isBillingProviderEventStale` pure helper;
- `stale_ignored` transition outcome;
- unit coverage for an old rejected payment arriving after a newer approved
  transition;
- unit coverage that missing `occurredAt` is not classified as stale by
  delivery time alone.

Rule:

- stale is only true when the provider event has `occurredAt` and it is older
  than the latest known subscription transition timestamp;
- stale events are `accepted = false`, idempotency `ignored`, and leave
  subscription/trial references untouched;
- current clinical access is recalculated from the current state;
- audit metadata stays safe and does not include raw provider identifiers.
