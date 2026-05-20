# Post-Phase 8 Audit Read Provider-Free Review

Date: 2026-05-20
Reviewer: audit-read-docs-security-reviewer
Scope: audit read filters, pagination, projection redaction, support
wrong-scope and export limits in provider-free code/test/documentation mode.
Status: provider-free review artifact only; no live audit read, support tool, storage,
provider, export artifact or real data is enabled or created by this review.

## Review Position

The milestone is acceptable as provider-free contract hardening. Audit read
remains a sensitive tenant-scoped investigation view, not a generic log browser,
support backdoor or export path.

The required implementation posture for future code is fail closed: derive
tenant scope first, normalize filters by allow-list, bind pagination to the same
context, redact projections at read time and deny support grants that do not
match the requested audit scope.

## Findings

| ID | Severity | Area | Finding | Required control |
| --- | --- | --- | --- | --- |
| AR-PF-001 | Critical | Tenant scope | Audit filters can leak cross-tenant data if tenant is taken from client input. | Derive tenant scope server-side before filters and reject filters that widen scope. |
| AR-PF-002 | High | Pagination | Unbounded reads or page walking can turn audit read into export. | Require safe page size, maximum limit, deterministic sort and export-like threshold denial. |
| AR-PF-003 | High | Projection | Metadata can leak sensitive context even without raw content. | Use allow-listed projection and revalidate redaction profile at read time. |
| AR-PF-004 | High | Support scope | Internal support can over-read audit events when scope is broad or wrong. | Require explicit `audit.read_redacted` and event-family scope; deny wrong-scope before row planning. |
| AR-PF-005 | High | Export boundary | Audit read can bypass future export controls through broad filters. | Treat all-time windows, excessive page walking and bulk reads as export-like attempts. |
| AR-PF-006 | Medium | Test alignment | First provider-free unit coverage exists for this slice, but endpoint/store enforcement is still future. | Keep these contracts in front of any endpoint, store, support tool, storage or export work. |

## Go/No-Go

Go for:

- docs/spec/acceptance hardening;
- provider-free policy design;
- provider-free unit tests;
- report and operational registry updates.

No-go for:

- real endpoint;
- real audit store;
- real support access;
- real provider or observability sink;
- real export, file, storage object, URL, byte stream or job;
- real tenant, clinical, payment, document, message or audit data.

## Residual Risks

- Runtime enforcement through endpoint, repository, database and auth is still
  future.
- Central redaction helpers are still pending.
- Cursor signing/binding is still a future endpoint concern.
- Final support capability names still need product/security approval before any
  support workflow exists.
