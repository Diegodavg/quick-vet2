# Mercado Pago MVP Pricing Thread

Status: planos comerciais criados no Mercado Pago e variaveis configuradas no
Netlify.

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

## Checkout no app

O app usa rotas internas para redirecionar sem expor token:

- `/api/billing/checkout?plan=starter`;
- `/api/billing/checkout?plan=pro`.

Essas rotas leem apenas os ids dos planos no ambiente de producao e redirecionam
para o checkout de assinatura do Mercado Pago.

## Ponte n8n publicada

Em 2026-05-27 foi criado no n8n o workflow ativo
`QuickVet Pro - Mercado Pago libera WhatsApp`.

Webhook de producao para configurar no Mercado Pago:

`https://assistencia-vet-n8n-vet.exusjw.easypanel.host/webhook/quickvet-mercado-pago-approved`

Teste executado:

- payload simulado com telefone e plano;
- n8n respondeu HTTP 200;
- execucao n8n mais recente terminou como `success`;
- app QuickVet ativou o contato como pagante sem registrar telefone bruto.

## Proxima acao externa

Para liberar automaticamente a IA apos pagamento, ainda falta configurar o
webhook de producao do Mercado Pago para chamar o n8n:

- URL do webhook no Mercado Pago;
- eventos de assinatura/pagamento aprovados;
- validacao de assinatura quando o payload oficial estiver confirmado;
- vinculo entre assinatura aprovada e contato WhatsApp pagante.

Sem o telefone do comprador no evento ou em uma base de associacao previa, o
checkout pode vender, mas a liberacao automatica do WhatsApp ainda fica
incompleta.

## Ponte pronta para n8n

O app ja expoe a rota interna segura para o n8n ativar um contato pagante:

- `POST https://quick-vet-2.netlify.app/api/automation/paid-contact`;
- header `x-quickvet-automation-secret`;
- body com `contactPhone`, `plan`, `providerSubscriptionId` e `activatedAt`.

Essa rota grava apenas hashes no armazenamento do app e passa a liberar o
WhatsApp daquele contato como `paid_contact`.

## Riscos

- Criar plano com token errado pode vincular a assinatura a outra conta.
- Usar trial do Mercado Pago pode quebrar a regra de 30 mensagens.
- Checkout sem webhook assinado nao pode liberar WhatsApp automaticamente.
- Pagamento aprovado precisa virar contato pagante sem expor telefone bruto em
  logs.
