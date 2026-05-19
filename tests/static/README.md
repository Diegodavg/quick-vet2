# Static Checks

These checks run with plain Node.js and no external packages. They exist because the current environment does not expose `npm`, `pnpm`, `yarn`, or `tsc` in PATH.

## Scripts

- `scripts/check-foundation.mjs`
- `scripts/check-source-contracts.mjs`
- `scripts/check-prisma-schema.mjs`
- `scripts/check-ui-contracts.mjs`

## Purpose

- Validate required files exist.
- Validate important source and documentation markers.
- Catch accidental real-provider integration before the project is ready.
- Keep Prisma planning artifacts free from migrations and generated clients.

These scripts do not replace TypeScript, Prisma CLI, lint, unit tests, e2e tests, or browser QA.
