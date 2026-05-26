# Environment Setup

## Purpose

This document explains how to make the local QuickVet Pro workspace runnable without connecting real providers or installing production credentials.

All commands assume this project path:

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
```

## Required local tools

| Tool | Required version | Why it is needed |
| --- | --- | --- |
| Git | Current stable | Local version control and first commit |
| Node.js | 20 or newer | Next.js, TypeScript and project scripts |
| npm | Bundled with Node.js | Dependency installation and scripts |

Optional later tools:

| Tool | When needed |
| --- | --- |
| PostgreSQL | Only when persistence work starts |
| Redis | Only when queue work starts |
| Prisma CLI | Only when migrations/client generation are approved |

## Current blocker

The current terminal sees only a bundled Codex Node executable:

```text
C:\Program Files\WindowsApps\OpenAI.Codex_...\resources\node.exe
```

It does not currently expose:

```text
npm
pnpm
yarn
tsc
```

That means project dependencies cannot be installed or checked from this terminal until Node.js/npm are available in PATH.

## Install or repair Node.js

Recommended option: install Node.js LTS 20 or newer from the official installer, then reopen PowerShell.

If using Windows package manager, the user may run this in a normal PowerShell session:

```powershell
winget install OpenJS.NodeJS.LTS
```

After installation, close and reopen the terminal, then verify:

```powershell
node --version
npm --version
```

Expected result:

```text
node >= 20.x
npm is available
```

## Install dependencies

The current project uses `package.json` scripts and does not include a lockfile yet. Use npm for the first install unless a future ADR chooses another package manager.

```powershell
cd "C:\Users\jihan\OneDrive\Documents\QUICKVET PRO"
npm install
```

Expected result:

```text
node_modules/ created
package-lock.json created
```

The lockfile should be committed after review because it makes installs reproducible.

## Run local checks

Run the custom foundation checks first:

```powershell
npm run check
```

Then run TypeScript:

```powershell
npm run typecheck
```

Then lint:

```powershell
npm run lint
```

Then build:

```powershell
npm run build
```

## If a command fails

Do not paper over failures. Capture the exact failing command and create a follow-up task.

Recommended routing:

| Failure | Next agent |
| --- | --- |
| `npm install` fails | Environment/Git Planner or Tooling Builder |
| `npm run check` fails | Tester or Builder |
| `npm run typecheck` fails | Builder |
| `npm run lint` fails | Tooling Builder |
| `npm run build` fails | Frontend Builder |
| Prisma validation needed | Persistence Planner |

## Prisma note

Do not run migrations yet.

The current Prisma schema is a planning artifact. Once Prisma is approved for implementation, a future thread should add the needed dependencies and run:

```powershell
npx prisma validate
```

Only after the schema is approved should the project create migrations.

## Provider boundary

The environment setup must not create or require:

- Clerk secrets;
- Supabase secrets;
- Auth.js secrets;
- Mercado Pago tokens;
- WhatsApp tokens;
- OpenAI API keys;
- storage credentials;
- real clinical files.

The current phase validates only local structure, TypeScript, frontend build readiness and provider-neutral contracts.
