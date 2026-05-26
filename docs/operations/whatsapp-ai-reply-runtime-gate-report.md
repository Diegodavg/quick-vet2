# WhatsApp AI Reply Runtime Gate Report

## Purpose

This milestone adds a safe runtime gate for future OpenAI-powered WhatsApp replies.

It does not call OpenAI. It only reports whether the server has the required configuration and whether the cost gate has been explicitly approved.

## Threads

| Thread | Agent | Result |
| --- | --- | --- |
| AI runtime | architect | Added `whatsapp_ai_reply_runtime_v1`. |
| Cost control | billing-specialist | OpenAI WhatsApp replies remain blocked until `WHATSAPP_AI_COST_APPROVED=true`. |
| Security | security-reviewer | Status output exposes booleans only, never the API key. |
| WhatsApp | builder | Official status endpoints now include safe `aiReply` readiness. |
| Tests | tester | Added unit coverage for deterministic default, missing key, missing cost approval and ready state. |

## Runtime Modes

- `deterministic`: current no-cost safe reply path.
- `openai`: future real model reply path; requires `OPENAI_API_KEY` and `WHATSAPP_AI_COST_APPROVED=true`.
- `disabled`: no AI reply expected.

## Safety Boundary

The gate reports:

- selected mode;
- whether OpenAI key is configured;
- whether cost approval is enabled;
- whether OpenAI reply is ready;
- selected model name.

The gate does not report:

- API key values;
- WhatsApp tokens;
- phone numbers;
- provider payloads;
- clinical messages;
- payment data.

## Validation

Planned validation:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

## Next Step

After explicit cost approval, implement the actual OpenAI WhatsApp reply adapter behind this gate and keep deterministic emergency/compliance fallback active.
