# Manual Beta Billing UI Thread

MANUAL_BETA_BILLING_UI_THREAD_V1

Data: 2026-05-25
Trilha: L2.8 - Billing manual de beta provider-free
Worker: Billing UI Worker
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar uma superficie local e verificavel para explicar como vender piloto pago
manual enquanto Mercado Pago recorrente continua desconectado. A entrega deve
ajudar a operacao comercial sem criar cobranca, checkout, link, QR Code, Pix,
boleto, captura de cartao, provider real ou liberacao clinica insegura.

## Agentes designados

| Subtrilha | Agente responsavel | Entrega |
| --- | --- | --- |
| L2.8-A | Billing Builder | Componente `MANUAL_BETA_BILLING_UI_V1` em `/billing` |
| L2.8-B | Security Reviewer | Garantir ausencia de dados de pagamento, segredo e provider |
| L2.8-C | Clinical Safety Reviewer | Manter gate clinico separado do pagamento manual |
| L2.8-D | Tester | Atualizar check UI para marcadores provider-free |
| L2.8-E | Docs Writer | Atualizar specs e runbooks de venda beta |

## Decisao operacional

O QuickVet Pro pode orientar beta pago manual antes do Mercado Pago real quando:

- o usuario aprovou qualquer custo antes da cobranca (`ASK_BEFORE_COST`);
- a cobranca ocorre fora do app e por processo operacional aprovado;
- o app nao coleta dados financeiros;
- o app mostra Mercado Pago como `not_connected`;
- `checkout_url = null` e `provider_subscription_id = null`;
- comprovante pendente ou pagamento nao reconciliado ficam em
  `pending_subscription` e `billing-only`;
- pagamento manual aprovado libera apenas o gate comercial, nao substitui
  validacao de perfil, consentimento, Compliance/Safety ou revisao clinica.

## O que fica proibido

- Checkout real.
- Link de pagamento real.
- QR Code.
- Pix copia-e-cola.
- Boleto emitido pelo app.
- Dados de cartao.
- Dados completos do pagador.
- Token, segredo ou payload bruto de provider.
- Liberar clinica por comprovante pendente.
- Cobrar sem aprovacao explicita do usuario.

## Contrato visual

`src/app/components/ManualBetaBillingPanel.tsx` deve deixar visivel:

- fluxo manual de plano beta, pagamento confirmado, ativacao revisada e
  reconciliacao;
- estado provider-free com `mercado_pago_status = not_connected`,
  `checkout_url = null`, `provider_subscription_id = null` e
  `payment_collection = manual_or_pending`;
- bloqueios obrigatorios;
- separacao entre pagamento manual aprovado e acesso clinico real.

## Validacao

`scripts/check-ui-contracts.mjs` deve exigir os marcadores:

- `MANUAL_BETA_BILLING_UI_V1`;
- `pagamento manual aprovado`;
- `sem checkout real`;
- `sem link de pagamento`;
- `sem QR Code`;
- `sem Pix copia-e-cola`;
- `sem dados de cartao`;
- `Mercado Pago not_connected`;
- `ASK_BEFORE_COST`;
- `MUST_BE_MANUAL`;
- `billing-only`;
- `nao libera clinica sem acesso ativo`.

## Fora de escopo

Esta trilha nao conecta Mercado Pago, nao cria API, nao cria banco, nao cria
webhook, nao envia WhatsApp, nao chama IA, nao processa dado real e nao define
preco publico.

## Riscos remanescentes

- Beta pago manual ainda exige controle operacional externo e registro seguro.
- Venda publica automatica segue bloqueada ate Mercado Pago real, webhooks,
  persistencia, tenant isolation, suporte, aprovacoes clinicas/juridicas e
  auditoria persistente.
- Qualquer segredo ja exposto antes deve ser rotacionado antes de trafego real.
