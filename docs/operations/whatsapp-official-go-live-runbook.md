# WhatsApp Official Go-Live Runbook

WHATSAPP_OFFICIAL_GO_LIVE_RUNBOOK_V1

Date: 2026-05-24
Status: controlled pilot send gate approved by user; production/customer launch remains blocked until credential rotation, persistence, billing, clinical/legal approval and full AI/RAG gates.

## Purpose

This runbook turns the WhatsApp official integration into a short execution path for the first paid pilot.

The codebase already has local readiness endpoints and the simulator panel. What remains is provider setup in Meta and a public HTTPS callback. No real WhatsApp send should be enabled until the cost gate is approved.

## Current Local Assets

| Asset | Path |
| --- | --- |
| Simulator UI | `/whatsapp/simulator` |
| Official status endpoint | `/api/whatsapp/official/status` |
| Official webhook endpoint | `/api/whatsapp/official/webhook` |
| Official send-test endpoint | `/api/whatsapp/official/send-test` |
| Netlify public webhook callback | `https://quick-vet-2.netlify.app/api/whatsapp/official/webhook` |
| Domain contract module | `src/modules/whatsapp/official-cloud-api.ts` |
| Runtime route adapter | `src/app/api/whatsapp/official/_runtime.ts` |
| Netlify callback adapter | `netlify/functions/whatsapp-official-webhook.ts` |
| Netlify status adapter | `netlify/functions/whatsapp-official-status.ts` |

## Required Environment Variables

These values must be stored only in ignored local env, deployment env, or a secret manager. They must not be committed.

| Variable | Source | Required for |
| --- | --- | --- |
| `WHATSAPP_GRAPH_API_VERSION` | Engineering decision | All official calls |
| `WHATSAPP_ACCESS_TOKEN` | Meta app/system user | Real outbound send |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp number | Real outbound send |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Meta WABA | Account traceability |
| `WHATSAPP_VERIFY_TOKEN` | Chosen by us and entered in Meta | Webhook setup handshake |
| `WHATSAPP_APP_SECRET` | Meta app | Runtime webhook signature validation |
| `WHATSAPP_PUBLIC_WEBHOOK_URL` | Deployment/tunnel/domain | Meta callback URL |
| `WHATSAPP_SEND_ENABLED` | Explicit cost gate | Real outbound send |
| `WHATSAPP_PILOT_ALLOWED_CONTACTS` | Secret environment allow-list | Closed pilot auto-replies |

If an app secret, access token or permanent token appears in chat, print,
screen recording, support ticket or shared doc, treat it as exposed. It may be
used only for a short local setup window, and must be regenerated in Meta before
production traffic.

## Number Purchase Guidance

Buying a number online is acceptable only if it meets the production criteria below.

Preferred options:

- new business SIM/eSIM from a carrier;
- number acquired through a trusted telephony provider that can receive SMS or voice verification;
- number provisioned through a WhatsApp Business Platform BSP when using that provider is an explicit business decision.

Avoid for production:

- cheap disposable virtual numbers;
- reused numbers with unknown WhatsApp history;
- numbers that cannot receive SMS or voice calls reliably;
- numbers already registered in WhatsApp or WhatsApp Business App unless the migration path is clear.

Production criteria:

- number can receive Meta verification by SMS or voice;
- number ownership is controlled by the company;
- number can remain dedicated to Quick Vet customer service;
- billing and recovery access are under the company, not an employee personal account;
- number is not used in Baileys or unofficial session tooling for production traffic.

## Meta Setup Steps

1. Create or select the Meta Business portfolio.
2. Create or select the WhatsApp Business Account.
3. Add the phone number and complete verification.
4. Create or select the Meta app with WhatsApp product enabled.
5. Generate the access token using the approved production credential flow.
6. Configure the webhook callback URL to the deployed public HTTPS endpoint ending in `/api/whatsapp/official/webhook`.
7. Enter the same `WHATSAPP_VERIFY_TOKEN` in Meta and in the deployment environment.
8. Configure webhook subscriptions for messages and statuses.
9. Validate webhook verification.
10. Keep `WHATSAPP_SEND_ENABLED=false` until the first cost-approved send test.
11. Configure `WHATSAPP_PILOT_ALLOWED_CONTACTS` with only the professional
    test numbers approved for the closed pilot.

## Number Activation Gate

Use `docs/operations/whatsapp-official-number-activation-runbook.md` before
debugging webhook or AI behavior.

Verification by SMS/voice proves number ownership, but it does not by itself
prove that the number is active and reachable as a WhatsApp account. If
`https://wa.me/<numero_em_E164>` does not open a conversation from another
WhatsApp account, classify the state as `VERIFIED_NOT_ACTIVE` and resolve it in
WhatsApp Manager > Phone numbers first.

Do not repeat callback URL, verify token, webhook subscription or AI debugging
while the number is not reachable in WhatsApp. The required state for first real
pilot is `ACTIVE_ON_WHATSAPP_REQUIRED`: number reachable by `wa.me`, listed in
the correct WABA, active/connected/pronto for messages, and tested from a
different WhatsApp account.

Update 2026-05-24: the user explicitly approved the real send gate for a
controlled pilot. `WHATSAPP_SEND_ENABLED=true` is allowed only for pilot traffic
to validate inbound WhatsApp -> safe auto-reply behavior. This does not approve
customer-facing clinical use.

Update 2026-05-25: pilot auto-replies must also pass the
`WHATSAPP_PILOT_ALLOWED_CONTACTS` allow-list. If the list is empty or the sender
is not authorized, the webhook accepts the event but does not send a WhatsApp
reply. The allow-list belongs only in ignored local env, Netlify env or a secret
manager; it must not be committed, logged or shown in support output.

For the current Netlify site, use:

| Meta field | Value |
| --- | --- |
| Callback URL | `https://quick-vet-2.netlify.app/api/whatsapp/official/webhook` |
| Verify token | Same value stored as `WHATSAPP_VERIFY_TOKEN` |
| Webhook fields | `messages` and `message_template_status_update` only if needed; start with `messages` |

Do not paste access tokens or app secrets into Meta callback fields. Those stay
only in Netlify environment variables or local ignored `.env.local`.

## No-Cost Test Path

Use this path before touching production traffic:

1. Open `/whatsapp/simulator`.
2. Confirm the WhatsApp official panel appears.
3. Confirm missing Meta variables are listed.
4. Call `/api/whatsapp/official/status` locally.
5. Post a synthetic official-style payload to `/api/whatsapp/official/webhook`.
6. Confirm the webhook returns `accepted=true` and does not echo raw text in audit fields.
7. Call `/api/whatsapp/official/send-test` with synthetic input and confirm it returns the cost gate while `WHATSAPP_SEND_ENABLED=false`.

## First Real Send Gate

Before the first real WhatsApp send, confirm:

- cost approval is explicit;
- destination number is a controlled test number;
- `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` are in env only;
- `WHATSAPP_APP_SECRET` is configured;
- webhook signature validation is passing;
- no raw clinical content is logged;
- message content is non-clinical test copy;
- `WHATSAPP_SEND_ENABLED=true` is set only for the controlled test window.
- the destination/sender is present in `WHATSAPP_PILOT_ALLOWED_CONTACTS`.

## Production Blockers

Do not route real customer messages until all blockers are cleared:

- credentials are configured in secret storage;
- public HTTPS webhook is deployed;
- signature validation is enforced;
- organization/channel mapping is implemented;
- closed pilot allow-list is replaced by tenant/channel mapping before scale;
- idempotency persists outside memory;
- trial and subscription gates are connected;
- clinical access policy is connected;
- audit logs are minimized and tenant-scoped;
- clinical/legal review approves the live-facing wording.

## Cost And Approval Rules

Ask before:

- buying a number;
- enabling paid Meta traffic;
- sending a real WhatsApp message;
- deploying a public production webhook;
- entering credentials into a browser flow;
- routing real clinical users to AI.

No need to ask before:

- local docs;
- local fake payload tests;
- status endpoint checks;
- build/lint/typecheck/unit tests;
- UI changes that do not transmit data externally.
