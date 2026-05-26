# Local Tooling Runbook

## Purpose

This runbook defines the safe local setup path for QuickVet Pro before the first release checkpoint.

It covers Git identity, Node/npm readiness, dependency installation, local checks and secret hygiene. It must not connect real providers, create production credentials or run a commit.

## Scope

Allowed in this runbook:

- configure local Git identity with placeholders;
- verify Node.js and npm availability;
- install dependencies when npm is available;
- run local static checks;
- inspect files before staging or committing;
- protect secrets and clinical data.

Not allowed in this runbook:

- creating a commit;
- pushing to remote;
- connecting WhatsApp, Mercado Pago, storage, auth, OpenAI or vector providers;
- creating Prisma migrations;
- adding real clinical files, patient data, tutor data or production credentials.

## Repository path

All commands assume PowerShell and this workspace:

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
```

## 1. Configure Git identity

Prefer repository-local identity first, so this project can use the correct author without changing other repositories.

```powershell
git config user.name "SEU_NOME_AQUI"
git config user.email "seu-email@example.com"
git config --get user.name
git config --get user.email
```

Use global identity only if this should apply to every repository on this machine.

```powershell
git config --global user.name "SEU_NOME_AQUI"
git config --global user.email "seu-email@example.com"
git config --global --get user.name
git config --global --get user.email
```

## 2. Verify local tools

```powershell
git --version
node --version
npm --version
```

Expected:

- Git is available.
- Node.js is version 20 or newer.
- npm is available.

If npm is not available, do not fake the install. Record the blocker and use the Codex bundled Node only for dependency-free checks.

Bundled Node fallback for static checks:

```powershell
& "C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts/check-static-suite.mjs
```

## 3. Install dependencies when npm is available

Run this only after `npm --version` works.

```powershell
npm install
```

Expected after install:

- `node_modules/` exists locally and stays ignored by Git.
- `package-lock.json` is created or updated.
- lockfile changes are reviewed before the first commit.

Do not install with multiple package managers in the same checkpoint. Use npm unless a future ADR changes the package manager.

## 4. Run checks

Run the dependency-free static suite first:

```powershell
node scripts/check-static-suite.mjs
```

When npm and installed dependencies are available, run:

```powershell
npm run check
npm run typecheck
npm run lint
npm run build
```

If a check fails:

- stop the release path;
- capture the failing command;
- capture the short error summary;
- create a follow-up task for the right agent;
- do not hide the failure in a commit.

## 5. Verify files before staging

Show every untracked or modified file:

```powershell
git status --short --untracked-files=all
```

Preview what would be staged without staging it:

```powershell
git add --dry-run .
```

Review ignored files:

```powershell
git status --ignored --short
```

Confirm local dependency and environment files are ignored:

```powershell
Get-Content .gitignore
```

Files that must not be staged:

- `.env`;
- `node_modules/`;
- real provider credentials;
- private keys;
- real WhatsApp exports;
- real Mercado Pago payloads;
- real tutor, patient, animal or clinical files;
- database dumps;
- temporary logs with clinical content;
- local screenshots unless intentionally documented.

## 6. Secret and sensitive-data scan

Run a broad local scan before staging:

```powershell
Get-ChildItem -Recurse -File -Include *.md,*.ts,*.tsx,*.js,*.mjs,*.json,*.toml,*.env,*.example |
  Where-Object { $_.FullName -notmatch "\\.git\\|\\node_modules\\" } |
  Select-String -Pattern "sk-proj|OPENAI_API_KEY|MERCADO_PAGO|WHATSAPP|access_token|client_secret|private_key|BEGIN PRIVATE KEY|DATABASE_URL|SUPABASE|CLERK|AUTH_SECRET" -CaseSensitive:$false
```

Allowed findings:

- placeholder variable names;
- documentation examples without real values;
- `.env.example` entries with empty or fake values.

Forbidden findings:

- real API keys;
- real access tokens;
- real private keys;
- real webhook signing secrets;
- real database URLs with credentials;
- real clinical text, images, exams, reports or tutor data.

If a secret is found, do not commit. Remove it, rotate it if it was real, and document the incident in a security task.

## 7. Provider boundary

Local setup must stay provider-neutral in this phase.

Do not create or request:

- WhatsApp Business Platform tokens;
- Evolution API credentials;
- Mercado Pago access tokens;
- OpenAI API keys;
- Clerk secrets;
- Supabase keys;
- S3 credentials;
- production database URLs.

Use placeholders only and keep the real integration setup for future approved implementation phases.

## 8. Readiness output

Before handing off, record:

- Git identity status;
- npm availability;
- dependency install status;
- checks executed;
- checks blocked;
- secret scan status;
- files that would be staged;
- unresolved risks.

This runbook prepares the repository for a safe first commit, but it does not authorize running `git commit`.
