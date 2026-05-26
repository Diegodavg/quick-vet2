# WhatsApp Trial Usage In-Memory Repository Report

## Purpose

This milestone adds the first executable local repository for WhatsApp trial usage counting.

It is intentionally in-memory and provider-free. It does not call Meta, Mercado Pago, OpenAI, RAG, Prisma, PostgreSQL, Redis, storage, queues, Netlify functions or any paid provider.

## Threads

| Thread | Agent | Result |
| --- | --- | --- |
| Trial counting | billing-specialist | Added a local counter for the 30-message trial rule. |
| Repository safety | security-reviewer | Blocked raw provider payloads, raw clinical text, contacts and payment data before local append. |
| WhatsApp runtime | builder | Added an append-only local event store with idempotency hash protection. |
| Clinical safety | clinical-safety-reviewer | Kept non-counted assistant replies out of trial consumption. |
| Tests | tester | Added unit tests for append, duplicate, skip, unsafe input, stale counter and limit reached cases. |

## What It Does

- accepts a ready counted usage contract;
- appends one local event;
- increments the local message counter by one;
- ignores repeated idempotency hashes;
- skips assistant replies and other non-counted events;
- blocks stale counter decisions;
- blocks usage after the local 30-message limit is reached;
- exposes only safe summaries.

## What It Does Not Do

- no database persistence;
- no Prisma Client;
- no migrations;
- no customer data;
- no production traffic;
- no provider calls;
- no payment calls;
- no WhatsApp send;
- no AI/RAG call.

## Safety Notes

The local repository stores only redacted metadata from the safe usage contract. It must not store:

- raw WhatsApp payloads;
- raw clinical text;
- tutor or professional phone numbers;
- payment payloads;
- credentials;
- media content;
- prompts or RAG snippets.

## Commercial Impact

This reduces one launch blocker by making trial usage behavior executable and testable. Public sale is still blocked until the same behavior is backed by real tenant-scoped persistence, authentication, Mercado Pago recurring subscriptions, legal/LGPD approval and clinical approval.

## Validation

Planned validation:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

## Next Step

Create the real persistence handoff map:

1. map this in-memory event shape to `TrialUsageEvent`;
2. map state to `TrialAccount`;
3. define the future Prisma transaction boundary;
4. keep production writes disabled until database and billing are explicitly approved.
