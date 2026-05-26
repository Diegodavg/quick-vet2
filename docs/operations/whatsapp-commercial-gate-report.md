# WhatsApp Commercial Gate Report

Date: 2026-05-26

## Summary

This milestone adds a provider-free commercial gate before WhatsApp clinical processing.
It does not connect Mercado Pago, database persistence, RAG, OpenAI, vector search or medication tools.

The live official WhatsApp path now separates:

- authorized pilot contact access;
- billing/trial/subscription decision when available;
- emergency referral override;
- non-counted safety or billing notices;
- full clinical AI permission, still blocked in the live pilot until tenant billing and profile records are resolved server-side.

## Assigned Threads And Agents

| Thread | Agent | Result |
| --- | --- | --- |
| WhatsApp ingress gate | whatsapp-specialist | Added `official_whatsapp_commercial_gate_v1` and wired it into the official webhook. |
| Billing/trial boundary | billing-specialist | Reused `BillingClinicalAccessDecision` instead of inventing a second billing policy. |
| Clinical safety | clinical-safety-reviewer | Preserved emergency referral before billing block when contact is authorized. |
| Privacy/security | security-reviewer | Kept phone, raw message, provider ids and secrets out of gate summaries. |
| Test validation | tester | Added unit coverage for pilot, active subscription, expired billing, emergency override and unauthorized contacts. |

## Runtime Behavior

Current live pilot behavior:

- authorized allow-list contact can receive the deterministic first-attendance reply;
- the gate labels this as `paid_pilot_authorized`;
- full clinical AI, RAG and medication tools remain disabled;
- trial usage is not counted in this provider-free live pilot because there is no tenant persistence yet.

Future billing behavior when connected:

- active subscription or active trial returns `allow_subscription_or_trial`;
- expired trial, inactive subscription or pending payment returns `blocked_until_subscription`;
- billing notice may be sent without consuming trial quota;
- emergency signs return `emergency_referral_only` and do not consume trial quota.

## Safety Controls

- Unknown or non-authorized contacts do not receive pilot replies.
- Billing blocks do not call AI, RAG, file, image, exam or medication tools.
- Emergency referral does not unlock full clinical AI.
- Assistant replies, billing notices and safety-only emergency messages are non-counted by default.
- Safe summaries expose only booleans, enum states and counts.

## Files Changed

- `src/modules/whatsapp/official-commercial-gate.ts`
- `src/modules/whatsapp/index.ts`
- `netlify/functions/whatsapp-official-webhook.ts`
- `tests/unit/official-whatsapp-commercial-gate.test.ts`
- `tests/unit/netlify-whatsapp-official-webhook.test.ts`

## Validation

Commands executed:

- `npm run typecheck`
- `npm run test:unit`
- `npm run build`

Result:

- TypeScript passed.
- Unit suite passed: 622 tests.
- Next production build passed.
- Netlify production deploy is ready: `6a15e3ca7d88aba160bc7681`.
- Public WhatsApp status endpoint reports production-ready official configuration, outbound enabled, allow-list configured and missing config count `0`.

## Remaining Risks

- The current live WhatsApp path still uses an allow-list and not real tenant billing records.
- Real Mercado Pago subscription enforcement still needs provider credentials, webhook validation and persistence.
- Secrets exposed during setup must be rotated before broad sale.
- Legal/LGPD/clinical approval is still required before public self-service sale.

## Next Recommended Thread

Implement tenant-aware contact resolution:

1. map WhatsApp sender to organization and authorized user;
2. resolve clinical profile and membership server-side;
3. resolve active trial/subscription;
4. persist idempotent usage events;
5. keep emergency referral available without exposing raw clinical content.
