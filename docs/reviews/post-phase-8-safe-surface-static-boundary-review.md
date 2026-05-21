# Review - Safe Surface Static Boundary Check

Date: 2026-05-20
Reviewer stance: technical, security and clinical-safety boundary review.

## Findings

No blocking findings for the provider-free scope.

## Positive Checks

- The check is driven by an explicit expected JSON file, not hardcoded only in
  script logic.
- Each safe-surface file has its own relative import allow-list.
- Provider/runtime fragments are blocked before the chain can import database,
  storage, queue, auth, observability, provider or AI modules.
- Runtime markers such as provider clients, `fetch(` and `process.env` are
  blocked from the safe-surface chain.
- Non-executing flags are asserted to stay false.
- The check is wired into the aggregate static suite.

## Residual Risk

- Static scanning does not replace runtime unit tests, integration tests,
  typecheck, lint, build, browser/e2e tests, clinical safety evals or legal/DPO
  review.
- The regex-based import extraction is sufficient for the current files but
  should be revisited if the chain begins using unusual multi-line import
  syntax.
- Future approved provider-backed layers must live outside this provider-free
  chain or receive a separate ADR and test boundary.

## Recommendation

Keep this guard in the static suite while the next milestone designs a real
local fake runtime or repository/endpoint adapters under a new ADR.
