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

O app usa um pre-checkout proprio antes de enviar o comprador ao Mercado Pago:

- `/assinar/starter`;
- `/assinar/pro`;
- `POST /api/billing/precheckout`.

Esse passo coleta nome do responsavel, e-mail de cobranca, WhatsApp autorizado e
aceite de termos. O app cria um `checkoutIntentId`, salva apenas hashes de
contato/e-mail/nome e cria uma assinatura pendente no Mercado Pago usando o
`preapproval_plan_id` do plano e `external_reference = checkoutIntentId`.

A rota antiga `/api/billing/checkout?plan=...` passa a redirecionar para
`/assinar/...`, evitando checkout sem WhatsApp previamente vinculado.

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

Para liberar automaticamente a IA apos pagamento, configurar no Mercado Pago o
webhook de producao chamando o n8n:

- URL do webhook no Mercado Pago;
- eventos de assinatura/pagamento aprovados;
- validacao de assinatura quando o payload oficial estiver confirmado.

O vinculo com o WhatsApp agora nao depende de telefone dentro do webhook do
Mercado Pago: o n8n pode enviar `providerSubscriptionId`, e o app resolve o
`checkoutIntentId` por hash interno antes de liberar o contato.

## Ponte pronta para n8n

O app ja expoe a rota interna segura para o n8n ativar um contato pagante:

- `POST https://quick-vet-2.netlify.app/api/automation/paid-contact`;
- header `x-quickvet-automation-secret`;
- body com `providerSubscriptionId` e `activatedAt`.

Tambem continua aceitando `contactPhone` para operacao manual assistida, mas o
fluxo comercial recomendado e usar `providerSubscriptionId` ou
`checkoutIntentId` para evitar trafegar telefone bruto pelo n8n.

Essa rota grava apenas hashes no armazenamento do app e passa a liberar o
WhatsApp daquele contato como `paid_contact`.

## Riscos

- Criar plano com token errado pode vincular a assinatura a outra conta.
- Usar trial do Mercado Pago pode quebrar a regra de 30 mensagens.
- Checkout sem webhook assinado pode sofrer chamada falsa se o segredo interno
  vazar; manter segredo forte e rotacionavel.
- Pagamento aprovado precisa virar contato pagante sem expor telefone bruto em
  logs.
