# WhatsApp Simulator Trial Counter Report

## Purpose

This milestone makes the WhatsApp simulator more useful for sales and product validation by showing the local 30-message trial counter in the UI.

The counter is a browser-local simulator control only. It does not write to a database, does not call Meta, does not call Mercado Pago and does not send WhatsApp messages.

## Threads

| Thread | Agent | Result |
| --- | --- | --- |
| Sales demo | builder | Added a visible `Trial simulado` panel with consumed/limit state. |
| Billing/trial | billing-specialist | Added local 30-message blocking behavior when trial is active and the counter reaches the limit. |
| Clinical safety | clinical-safety-reviewer | Emergency referrals and blocked prescription requests do not consume trial quota in the simulator. |
| Security | security-reviewer | No clinical text, provider payload or payment data is persisted by this UI. |
| QA | tester | Verified typecheck, production build and local page render. |

## What Changed

- The simulator now shows `0/30` style trial consumption.
- The user can consume one simulated counted message.
- The user can reset the simulated trial.
- Once 30 messages are consumed in active trial mode, the preview uses the subscription/trial block path.
- Emergency-only safety referral, payment/trial block and autonomous prescription block do not consume simulated quota.

## Validation

- `npm run typecheck`
- `npm run build`
- Browser page load confirmed at `http://localhost:3000/whatsapp/simulator`
- Browser DOM confirmed the `Trial simulado`, `0/30`, `Consumir mensagem` and `Reiniciar trial` UI exists.

## Browser QA Note

The in-app browser loaded the updated page and confirmed the new UI text. React click-state automation was not reliable in this run, so the dynamic increment path is covered by code review and build validation, not full automated browser interaction.

## Remaining Production Gap

This is still not production billing. Public sale still requires:

- real tenant-scoped persistence;
- Mercado Pago recurring subscription;
- real auth and user approval states;
- server-side WhatsApp trial counting;
- legal, LGPD and clinical approval.
