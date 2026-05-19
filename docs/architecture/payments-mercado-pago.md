# Pagamentos - Mercado Pago

## Escopo futuro

- Assinatura recorrente.
- Trial de 7 dias ou 30 mensagens.
- Webhooks de pagamento.
- Bloqueio automatico.
- Reativacao apos pagamento aprovado.

## Estados de assinatura

- `trialing`.
- `active`.
- `past_due`.
- `blocked`.
- `canceled`.
- `expired`.

## Regras

- Webhooks devem ser idempotentes.
- Mudancas financeiras devem gerar auditoria.
- Backend deve ser fonte de verdade para acesso.
- Nunca confiar apenas no frontend para bloquear uso.

## Fora de escopo nesta etapa

Nao criar conta, token, checkout real, webhook real ou integracao Mercado Pago ainda.
