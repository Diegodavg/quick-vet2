# Pagamentos - Mercado Pago

## Escopo futuro

- Assinatura recorrente.
- Trial de 7 dias ou 30 mensagens.
- Webhooks de pagamento.
- Bloqueio automatico.
- Reativacao apos pagamento aprovado.

## Planos comerciais MVP

| Plano | Preco mensal | Uso previsto | Codigo interno |
| --- | ---: | --- | --- |
| Starter | R$ 39,90 | profissional ou equipe pequena com 1 contato autorizado | `starter_monthly` |
| Pro | R$ 59,90 | clinica, hospital ou pet shop com equipe designada | `pro_monthly` |

O trial gratuito continua sendo controlado pelo QuickVet Pro: 7 dias ou 30
mensagens, o que vencer primeiro. O plano do Mercado Pago deve ser mensal e
sem depender do trial do provider, para que o bloqueio por mensagens continue
sob controle do produto.

## Payload base para planos recorrentes

Os planos devem ser criados no Mercado Pago como `preapproval_plan` mensal:

- `reason`: `QuickVet Pro Starter - assinatura mensal` ou
  `QuickVet Pro - assinatura mensal`;
- `auto_recurring.frequency`: `1`;
- `auto_recurring.frequency_type`: `months`;
- `auto_recurring.transaction_amount`: `39.90` ou `59.90`;
- `auto_recurring.currency_id`: `BRL`;
- `back_url`: `https://quick-vet-2.netlify.app/app/billing`.

Depois de criados, salvar os ids retornados como variaveis de ambiente, sem
versionar segredo ou payload bruto:

- `MERCADO_PAGO_STARTER_PLAN_ID`;
- `MERCADO_PAGO_PRO_PLAN_ID`.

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

## Fora de escopo ate credencial Mercado Pago

Nao criar conta, token, checkout real, webhook real ou integracao Mercado Pago
sem `MERCADO_PAGO_ACCESS_TOKEN`, webhook secret e aprovacao operacional do
dono da conta.

Nota historica da Fase 6: Nao criar conta, token, checkout real, webhook real ou integracao Mercado Pago ainda.

Status atual do MVP comercial: credenciais e planos ja foram configurados sob
autorizacao do dono da conta; o fluxo novo usa pre-checkout proprio e cria
assinatura pendente com `external_reference` para liberar o WhatsApp correto
apos webhook aprovado.

Diagnostico de producao em 2026-05-27: o pre-checkout publicado esta ativo, mas
o valor atual de `MERCADO_PAGO_ACCESS_TOKEN` foi recusado pelo Mercado Pago com
`401 Unauthorized` ao consultar o plano. O app deve aceitar apenas access token
de formato Mercado Pago (`APP_USR-...` para producao ou `TEST-...` para
sandbox), classificar `401` e `403` como
`mercado_pago_access_token_rejected`, e manter
`MERCADO_PAGO_STARTER_PLAN_ID` e `MERCADO_PAGO_PRO_PLAN_ID` da mesma conta
vendedora do token.
