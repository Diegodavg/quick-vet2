# Precheckout Billing Intent Thread

Status: implementado e validado localmente em 2026-05-27.

## Objetivo

Criar a camada comercial minima para vender assinatura sem perder o vinculo entre
pagamento aprovado e WhatsApp que deve conversar com a IA.

## Trilha e agentes

| Trilha | Agente | Entrega |
| --- | --- | --- |
| UX comercial | UI/UX Builder | Paginas `/assinar`, `/assinar/starter` e `/assinar/pro` com formulario simples antes do pagamento. |
| Billing | Billing Builder | `checkoutIntentId`, preapproval pendente Mercado Pago e associacao por hash. |
| Automacao | n8n Integration Builder | Endpoint de ativacao aceita `providerSubscriptionId` sem telefone bruto. |
| Seguranca | Security Reviewer | Dados sensiveis minimizados; telefone, e-mail e nome ficam apenas como hashes. |
| Testes | Tester | Unit, typecheck, lint, build e release check verdes. |

## Fluxo atual

1. Usuario escolhe Starter ou Pro.
2. App coleta nome, e-mail, WhatsApp e aceite de responsabilidade clinica.
3. App cria um `checkoutIntentId` e armazena apenas hashes.
4. App cria assinatura pendente no Mercado Pago com `preapproval_plan_id` do
   plano escolhido e `external_reference = checkoutIntentId`.
5. Mercado Pago redireciona o usuario ao checkout.
6. Webhook aprovado chega ao n8n.
7. n8n chama `POST /api/automation/paid-contact` com `providerSubscriptionId`.
8. App resolve o intent interno, ativa o contato pagante e remove o bloqueio do
   trial para aquele WhatsApp.

## Controles de seguranca

- Sem token Mercado Pago no cliente.
- Sem telefone bruto duravel no app.
- Sem e-mail bruto duravel no intent.
- Sem nome bruto duravel no intent.
- A rota de automacao exige `x-quickvet-automation-secret`.
- A liberacao usa hash do contato e hash da assinatura.
- A rota antiga `/api/billing/checkout?plan=...` redireciona para o
  pre-checkout e evita venda sem WhatsApp vinculado.

## Arquivos principais

- `src/app/assinar/page.tsx`
- `src/app/assinar/starter/page.tsx`
- `src/app/assinar/pro/page.tsx`
- `src/app/assinar/CheckoutStartPage.tsx`
- `src/modules/billing/checkout-intent.ts`
- `src/modules/billing/precheckout-runtime.ts`
- `src/modules/billing/mercado-pago-contracts.ts`
- `src/app/api/billing/precheckout/route.ts`
- `netlify/functions/billing-precheckout.ts`
- `src/app/api/automation/paid-contact/route.ts`
- `netlify/functions/automation-paid-contact.ts`

## Validacao

- `npm run test:unit`
- `npm run typecheck`
- `npm run lint`
- `npm run build:netlify-public`
- `npm run check:ui`
- `npm run check:netlify-public`

## Diagnostico de producao em 2026-05-27

- O endpoint publicado `/api/billing/precheckout` recebe o formulario e nao
  expoe WhatsApp, e-mail, nome ou token em erros.
- A chamada ao Mercado Pago foi bloqueada por credencial: a consulta segura ao
  plano com o valor configurado como `MERCADO_PAGO_ACCESS_TOKEN` retornou
  `401 Unauthorized`.
- O app agora valida o formato do token antes da chamada viva e retorna
  `mercado_pago_access_token_invalid_shape` quando o valor nao parece ser um
  access token Mercado Pago (`APP_USR-...` para producao ou `TEST-...` para
  sandbox).
- Quando o formato passa mas o Mercado Pago recusa a credencial com `401` ou
  `403`, o app retorna `mercado_pago_access_token_rejected`.
- Para liberar venda automatizada, trocar no Netlify o valor de
  `MERCADO_PAGO_ACCESS_TOKEN` por um access token valido da mesma conta Mercado
  Pago que criou os planos Starter e Pro.

## Riscos restantes

- Falta confirmar no ambiente real se o webhook oficial do Mercado Pago envia o
  mesmo identificador de assinatura usado como `providerSubscriptionId`.
- Falta configurar/confirmar assinatura do webhook Mercado Pago em producao.
- Falta teste de compra controlada com valor real ou ambiente sandbox aprovado.
- Falta rotacao final de credenciais antes de abrir venda ampla.
