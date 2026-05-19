# Feature Spec - Billing

## Objetivo

Gerenciar planos, assinatura recorrente, status financeiro e bloqueio/liberacao.

## Regras

- Mercado Pago sera provider inicial.
- Webhooks idempotentes.
- Backend decide acesso.
- Usuario bloqueado pode acessar billing.

## Estados

- `trialing`.
- `active`.
- `past_due`.
- `blocked`.
- `canceled`.
