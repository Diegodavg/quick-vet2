# Phase 1.3 Execution - Environment, Checks and First Commit

Date: 2026-05-19

## Objective

Phase 1.3 turns the foundation created in Phases 1.1 and 1.2 into a reproducible local project baseline.

This phase is focused on environment readiness, Git hygiene, dependency installation, project checks, and the first commit. It must not connect real providers, create production credentials, run database migrations, configure Mercado Pago, configure WhatsApp, or implement AI features.

## Current state

- Git repository exists locally.
- Most files are still untracked and should be reviewed before the first commit.
- Git identity is not configured for this repository, so commits fail until `user.name` and `user.email` are set.
- `package.json` exists with scripts for development, build, lint, typecheck and local project checks.
- Only a bundled `node.exe` from the Codex desktop app is visible in the current PATH.
- `npm`, `pnpm`, `yarn` and `tsc` are not currently visible in PATH.
- Prisma schema exists as a planning artifact, but migrations and generated Prisma client are intentionally absent.

## Scope

### In scope

1. Document exact local setup commands.
2. Document Git identity commands.
3. Document dependency installation commands.
4. Document checks and build commands.
5. Document first commit sequence.
6. Define thread ownership for Phase 1.3.
7. Preserve a clear no-provider boundary.

### Out of scope

1. Machine-wide installation performed by Codex.
2. Installing or configuring real auth providers.
3. Creating database migrations.
4. Running real WhatsApp, Mercado Pago, storage, LLM, embedding or RAG integrations.
5. Adding production secrets.
6. Implementing product features.

## Execution threads

| Thread | Agent | Ownership | Deliverables | Status |
| --- | --- | --- | --- | --- |
| F1.3-A | Environment/Git Planner | `docs/operations/phase-1-3-execution.md`, `docs/operations/environment-setup.md`, `docs/operations/git-first-commit.md` | Environment setup, Git identity, install/check/build/commit instructions | In progress |
| F1.3-B | Explorer/Reviewer | Future ownership to be assigned | Confirm package scripts, runtime availability, Git state and untracked file inventory | Pending |
| F1.3-C | Builder/Tooling | Future ownership to be assigned | Adjust project scripts only if checks prove current scripts are broken | Pending |
| F1.3-D | Tester | Future ownership to be assigned | Convert existing check plans into first executable unit tests after dependencies work | Pending |
| F1.3-E | Security Reviewer | Future ownership to be assigned | Check for secrets, sensitive data and unsafe logs before first commit | Pending |
| F1.3-F | Coordinator | Future ownership to be assigned | Run final checks and prepare first commit summary | Pending |

## Recommended order

1. Configure Git identity for this repository.
2. Install Node.js LTS 20 or newer locally on the machine if needed.
3. Reopen the terminal so PATH includes `node` and `npm`.
4. Install project dependencies from `package.json`.
5. Run project checks.
6. Run TypeScript check.
7. Run lint.
8. Run Next.js build.
9. Review Git status.
10. Create the first commit.

## Commands summary

Run these from:

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
```

Check current tools:

```powershell
node --version
npm --version
git --version
git config --get user.name
git config --get user.email
```

Configure Git identity for this repository:

```powershell
git config user.name "Seu Nome"
git config user.email "seu-email@example.com"
```

Install dependencies:

```powershell
npm install
```

Run checks:

```powershell
npm run check
npm run typecheck
npm run lint
npm run build
```

Create first commit:

```powershell
git status --short
git add .
git status --short
git commit -m "chore: bootstrap quick vet foundation"
```

## Acceptance criteria

Phase 1.3 is ready when:

1. Git identity is configured.
2. Dependencies install successfully.
3. `npm run check` passes.
4. `npm run typecheck` passes or a precise remediation task is opened.
5. `npm run lint` passes or a precise remediation task is opened.
6. `npm run build` passes or a precise remediation task is opened.
7. Git status is reviewed before commit.
8. No secrets, clinical dumps, tokens, real patient files or provider credentials are staged.
9. The first commit includes only intended foundation artifacts.

## Known blockers

### Missing Node package manager in PATH

The current environment exposes a bundled Codex `node.exe`, but not `npm`, `pnpm`, `yarn` or `tsc`. The user should install Node.js LTS 20 or newer or repair PATH, then reopen the terminal.

### Missing Git identity

Git is initialized, but the repository cannot create commits until `user.name` and `user.email` are configured.

### Prisma validation deferred

`prisma/schema.prisma` exists, but Prisma CLI is not listed in the current `package.json`. Prisma validation should be run in a future persistence/tooling thread after deciding whether to add `prisma` and `@prisma/client`.

## Handoff

After this thread, the safest next execution is:

1. F1.3-B Explorer/Reviewer confirms the real runtime after the user installs Node/npm.
2. F1.3-C Tooling fixes any script issues found by checks.
3. F1.3-E Security Reviewer performs a pre-commit secret and sensitive-data review.
4. F1.3-F Coordinator creates the first commit.
