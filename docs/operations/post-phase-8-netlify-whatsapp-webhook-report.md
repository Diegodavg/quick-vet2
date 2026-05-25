# Post-Phase 8 Report - Netlify WhatsApp Webhook Callback

Date: 2026-05-24
Status: completed as controlled pilot WhatsApp send foundation.

## Scope

This milestone creates the public callback adapter required for Meta webhook
verification on the temporary Netlify site, then enables the user-approved real
send gate for a controlled pilot. It does not call OpenAI, does not store
clinical payloads and does not provide full multiagent/RAG clinical operation.

## Delivered

- Added a Netlify function at `/api/whatsapp/official/webhook`.
- Added a Netlify status function at `/api/whatsapp/official/status`.
- Added Meta challenge verification using `WHATSAPP_VERIFY_TOKEN`.
- Added POST signature validation using `WHATSAPP_APP_SECRET`.
- Added payload-size guard and safe event summarization.
- Added a controlled pilot auto-reply when `WHATSAPP_SEND_ENABLED=true`.
- Added emergency-signal handling that sends immediate presencial-referral
  wording without diagnosis or prescription.
- Added tests for challenge success, missing verify token, missing signature and
  safe logging without raw clinical text.
- Added tests proving the pilot auto-reply sends through Graph API only when the
  real send gate is enabled.
- Updated the WhatsApp official go-live runbook with the current callback URL.
- Published the callback to the existing Netlify site.
- Configured `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_PUBLIC_WEBHOOK_URL`,
  `WHATSAPP_GRAPH_API_VERSION` and `WHATSAPP_SEND_ENABLED=true` in Netlify after
  explicit user approval.
- Configured `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`,
  `WHATSAPP_APP_SECRET` and `WHATSAPP_ACCESS_TOKEN` as Netlify environment
  variables without recording their values in this report.
- Confirmed Netlify runtime reads all WhatsApp official variables after aligning
  scopes with the manual deploy path.

## Safety Notes

- Raw message text is not echoed in the callback response.
- The function rejects inbound POST events when signature validation is not
  configured or not valid.
- The pilot auto-reply response is generated from deterministic safety rules and
  does not include the inbound raw clinical text in the webhook response.
- Access token and app secret must remain in ignored env/deployment secrets.
- Credentials exposed in screenshots or chat must be regenerated before
  production traffic.
- For the current fast pilot setup, the exposed access token and app secret were
  added as temporary deployment environment variables to unblock verification.
  They must be rotated and re-added through a masked production secret path
  before any customer-facing launch.
- The status endpoint returns booleans only and must not expose provider ids,
  app secrets or access tokens.
- Netlify Functions read runtime variables with `process.env` first, matching
  Netlify's serverless functions documentation, and fall back to `Netlify.env`.

## Remaining Blockers

- Regenerate exposed Meta app secret/access token before production traffic.
- Confirm Meta webhook subscription includes `messages`.
- Send a real WhatsApp text to the official number and confirm the pilot
  auto-reply arrives.
- Connect inbound events to organization, trial, subscription, profile, audit,
  persistence and AI/RAG gates before customer-facing clinical use.

## Validation

- `tsc --noEmit` passed through the bundled Node runtime.
- Unit tests passed: 509 tests, 60 suites.
- ESLint passed with zero warnings.
- `next build` passed.
- Netlify deploy `6a0fcccf54032614c7d11d72` is ready.
- Public callback check passed:
  - correct verify token returns `200` and echoes the challenge;
  - wrong verify token returns `403`.
- Netlify deploy `6a0fe6450f2ca8440df43f7a` confirmed all official WhatsApp
  runtime variables configured with `productionReady=true` and
  `sendEnabled=false`.
- Signed synthetic webhook POST returned `accepted=true` without echoing raw
  message text.
- `tsc --noEmit` passed after pilot auto-reply changes.
- Unit tests passed after pilot auto-reply changes: 512 tests, 61 suites.
- ESLint passed with zero warnings after pilot auto-reply changes.
- `next build` passed after pilot auto-reply changes.
- Netlify deploy `6a13ad358a3bc8691f566371` is ready.
- Public status check confirmed `productionReady=true`, `sendEnabled=true` and
  no missing WhatsApp config.
