# First Commit Checklist

## Purpose

This checklist defines the release-review gate for the first QuickVet Pro commit.

The first commit should capture the foundation, governance, specs, runbooks, static checks and non-production scaffolding only. It must not include secrets, real provider connections, real clinical data or unfinished production behavior.

Do not execute the commit as part of this checklist unless the user explicitly asks for it in a separate step.

## 1. Repository state

- [ ] Current directory is the project root.
- [ ] Git repository exists.
- [ ] Branch name is known.
- [ ] Working tree has only expected project files.
- [ ] No unrelated local files are mixed into the commit.

Commands:

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
git status --short --untracked-files=all
git branch --show-current
```

## 2. Git identity

- [ ] Repository-local `user.name` is configured, or global identity is intentionally used.
- [ ] Repository-local `user.email` is configured, or global identity is intentionally used.
- [ ] Placeholder values have been replaced before any real commit.

Commands with placeholders:

```powershell
git config user.name "SEU_NOME_AQUI"
git config user.email "seu-email@example.com"
git config --get user.name
git config --get user.email
```

Optional global setup:

```powershell
git config --global user.name "SEU_NOME_AQUI"
git config --global user.email "seu-email@example.com"
```

## 3. Tooling readiness

- [ ] Git is available.
- [ ] Node.js 20 or newer is available.
- [ ] npm is available, or blocker is documented.
- [ ] Dependencies are installed only if npm is available.
- [ ] `node_modules/` is ignored.
- [ ] `package-lock.json` is reviewed if created.

Commands:

```powershell
git --version
node --version
npm --version
npm install
```

If npm is not available, use only dependency-free checks:

```powershell
& "C:\Users\jihan\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" scripts/check-static-suite.mjs
```

## 4. Checks before commit

- [ ] Static suite passes.
- [ ] Traceability check passes.
- [ ] Domain scenario check passes.
- [ ] TypeScript check passes when dependencies are installed.
- [ ] Lint passes when dependencies are installed.
- [ ] Build passes when dependencies are installed.
- [ ] Any blocked check has a clear reason and follow-up task.

Commands:

```powershell
node scripts/check-static-suite.mjs
node scripts/check-traceability.mjs
node scripts/check-domain-scenarios.mjs
npm run typecheck
npm run lint
npm run build
```

Expected minimum for the current docs-first foundation:

```powershell
node scripts/check-static-suite.mjs
```

## 5. Secret and LGPD gate

- [ ] `.env` is not staged.
- [ ] `.env.example` contains placeholders only.
- [ ] No real WhatsApp, Mercado Pago, OpenAI, Clerk, Supabase, S3 or database credentials are present.
- [ ] No private keys are present.
- [ ] No real clinical documents, tutor data, animal data, exams, images, audio files or reports are present.
- [ ] Logs do not expose clinical text or sensitive metadata.

Secret scan:

```powershell
Get-ChildItem -Recurse -File -Include *.md,*.ts,*.tsx,*.js,*.mjs,*.json,*.toml,*.env,*.example |
  Where-Object { $_.FullName -notmatch "\\.git\\|\\node_modules\\" } |
  Select-String -Pattern "sk-proj|OPENAI_API_KEY|MERCADO_PAGO|WHATSAPP|access_token|client_secret|private_key|BEGIN PRIVATE KEY|DATABASE_URL|SUPABASE|CLERK|AUTH_SECRET" -CaseSensitive:$false
```

Review ignored and staged-risk files:

```powershell
git status --ignored --short
git add --dry-run .
```

## 6. File review before staging

- [ ] Documentation files are expected.
- [ ] Specs and acceptance files are expected.
- [ ] Static check scripts are expected.
- [ ] Source scaffolding is expected.
- [ ] No generated dependency folder is included.
- [ ] No production artifacts are included.

Commands:

```powershell
git status --short --untracked-files=all
git diff --stat
git diff --check
```

After staging in a future commit step, review again:

```powershell
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
```

## 7. Clinical safety gate

- [ ] AGENTS.md clinical boundaries are present.
- [ ] Emergency referral rules are documented.
- [ ] Role-based access distinctions are documented.
- [ ] Student and attendant limitations are documented.
- [ ] No autonomous prescription behavior is implemented.
- [ ] No definitive diagnosis behavior is implemented.
- [ ] No clinical automation is connected to real users.

Relevant checks:

```powershell
node scripts/check-clinical-access.mjs
node scripts/check-domain-scenarios.mjs
```

## 8. Commit command for later use

Do not run this command in this task. It is documented here for the future first commit step only.

```powershell
git add .
git status --short
git commit -m "chore: bootstrap quick vet foundation"
```

Optional longer form:

```powershell
git commit -m "chore: bootstrap quick vet foundation" -m "Adds governance docs, module ownership, architecture specs, clinical safety policies, traceability checks and provider-neutral scaffolding without real integrations."
```

## 9. Stop conditions

Stop before commit if any item below is true:

- Git identity is still missing.
- A real secret is detected.
- Real clinical data is detected.
- `.env` would be staged.
- `node_modules/` would be staged.
- Static checks fail.
- The staged set contains files outside the approved foundation scope.
- The commit would imply real WhatsApp, Mercado Pago, AI, RAG or production auth integration.

## 10. Release reviewer sign-off

Before the first commit, the reviewer should report:

- files staged or intended for staging;
- commands executed;
- checks passed;
- checks blocked;
- secret scan result;
- LGPD and clinical-safety risks;
- remaining blockers;
- exact commit message proposed.

This checklist is complete only when the first commit is ready to be executed by explicit user request.
