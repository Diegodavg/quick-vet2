# Mercado Pago MVP Pricing Thread

Status: planos comerciais definidos; criacao real no Mercado Pago depende de
credencial da conta.

## Planos aprovados

| Plano | Preco mensal | Codigo interno | Mercado Pago |
| --- | ---: | --- | --- |
| Starter | R$ 39,90 | `starter_monthly` | `preapproval_plan` mensal |
| Pro | R$ 59,90 | `pro_monthly` | `preapproval_plan` mensal |

## Trial

- O trial gratis e controlado pelo QuickVet Pro.
- Termina quando atingir 7 dias ou 30 mensagens, o que ocorrer primeiro.
- O Mercado Pago nao deve controlar esse trial por enquanto, porque ele nao
  conhece o limite de mensagens.

## Payload Mercado Pago

Starter:

```json
{
  "reason": "QuickVet Pro Starter - assinatura mensal",
  "auto_recurring": {
    "frequency": 1,
    "frequency_type": "months",
    "transaction_amount": 39.9,
    "currency_id": "BRL"
  },
  "back_url": "https://quick-vet-2.netlify.app/app/billing"
}
```

Pro:

```json
{
  "reason": "QuickVet Pro - assinatura mensal",
  "auto_recurring": {
    "frequency": 1,
    "frequency_type": "months",
    "transaction_amount": 59.9,
    "currency_id": "BRL"
  },
  "back_url": "https://quick-vet-2.netlify.app/app/billing"
}
```

## Proxima acao externa

Para criar os planos reais na conta Mercado Pago, configurar uma credencial de
producao fora do git:

- `MERCADO_PAGO_ACCESS_TOKEN`;
- depois salvar os ids criados como `MERCADO_PAGO_STARTER_PLAN_ID` e
  `MERCADO_PAGO_PRO_PLAN_ID`.

Sem esses valores, o app nao deve afirmar que checkout recorrente esta ativo.

## Riscos

- Criar plano com token errado pode vincular a assinatura a outra conta.
- Usar trial do Mercado Pago pode quebrar a regra de 30 mensagens.
- Checkout sem webhook assinado nao pode liberar WhatsApp automaticamente.
- Pagamento aprovado precisa virar contato pagante sem expor telefone bruto em
  logs.
