# Git First Commit Guide

## Purpose

This document defines the safe sequence for the first QuickVet Pro commit.

The goal is to commit the foundation, documentation, contracts, UI shell, tests plans and operational guides without staging secrets, real patient data or machine-specific junk.

## Repository path

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
```

## Step 1 - Check Git status

```powershell
git status --short
git branch --show-current
```

Expected state before the first commit:

```text
Many project files may appear as untracked.
```

## Step 2 - Configure Git identity

Use repository-local identity if this project should not affect other Git repositories:

```powershell
git config user.name "Seu Nome"
git config user.email "seu-email@example.com"
```

Verify:

```powershell
git config --get user.name
git config --get user.email
```

Alternative: use global identity if this should apply to all repositories on the machine:

```powershell
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@example.com"
```

## Step 3 - Verify generated files before staging

After `npm install`, these files are expected:

```text
node_modules/
package-lock.json
```

`package-lock.json` should be committed.

`node_modules/` must not be committed.

Confirm `.gitignore` excludes dependency folders and local environment files:

```powershell
Get-Content .gitignore
```

## Step 4 - Run pre-commit checks

Run:

```powershell
npm run check
npm run typecheck
npm run lint
npm run build
```

If any command fails, do not create the first commit as "green". Either fix it in the correct thread or document the failure clearly in the commit/body only if the team intentionally accepts a foundation checkpoint.

## Step 5 - Secret and sensitive-data review

Before staging, inspect likely risk areas:

```powershell
git status --short
Select-String -Path ".env.example","AGENTS.md","README.md","docs/**/*.md","specs/**/*.md","src/**/*","tests/**/*","scripts/**/*" -Pattern "sk-proj|OPENAI_API_KEY|MERCADO_PAGO_ACCESS_TOKEN|WHATSAPP|access_token|client_secret|private_key" -CaseSensitive:$false
```

Allowed findings:

- placeholder variable names;
- policy text;
- documentation examples without real token values.

Forbidden findings:

- real tokens;
- private keys;
- real WhatsApp access tokens;
- real Mercado Pago credentials;
- real OpenAI API keys;
- real patient/tutor data;
- real clinical files or reports.

## Step 6 - Stage intentionally

For the first foundation commit:

```powershell
git add .
git status --short
```

Review staged files. If a sensitive or unwanted file appears, unstage it:

```powershell
git restore --staged "path\to\file"
```

## Step 7 - Create commit

Recommended commit:

```powershell
git commit -m "chore: bootstrap quick vet foundation"
```

Optional longer commit body:

```powershell
git commit -m "chore: bootstrap quick vet foundation" -m "Adds governance docs, module AGENTS, architecture specs, clinical safety policies, frontend shell, local auth contracts, persistence planning and project checks without real provider integrations."
```

## Step 8 - Confirm clean status

```powershell
git status --short
git log --oneline -1
```

Expected result:

```text
No unexpected tracked changes remain.
The latest commit is chore: bootstrap quick vet foundation.
```

## What should not be in the first commit

- `.env`;
- `node_modules/`;
- production credentials;
- real clinical documents;
- real WhatsApp exports;
- database dumps;
- Prisma migrations created before schema approval;
- generated Prisma client;
- local screenshots unless intentionally added to documentation;
- temporary logs from local tools.

## First commit readiness checklist

- [ ] Git identity configured.
- [ ] Dependencies installed.
- [ ] Lockfile reviewed.
- [ ] `npm run check` passed.
- [ ] `npm run typecheck` passed or follow-up created.
- [ ] `npm run lint` passed or follow-up created.
- [ ] `npm run build` passed or follow-up created.
- [ ] Secret scan reviewed.
- [ ] No real clinical data staged.
- [ ] Commit message follows project convention.
