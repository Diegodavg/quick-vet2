# Acceptance - Billing

- Webhook de pagamento aprovado ativa assinatura.
- Webhook duplicado nao altera estado incorretamente.
- Webhook stale comprovado por `occurredAt` anterior a ultima transicao conhecida
  deve ser ignorado sem alterar assinatura, trial ou liberar/bloquear clinica
  indevidamente.
- Evento sem `occurredAt` nao deve ser tratado como stale apenas por horario de
  entrega.
- Pagamento recusado mantem ou aplica bloqueio conforme estado.
- Tela de billing fica acessivel para usuario bloqueado.
- Dados sensiveis de pagamento nao aparecem em logs.
- Planos comerciais MVP existem como Starter R$ 39,90 e Pro R$ 59,90.
- Payloads Mercado Pago de assinatura mensal usam `preapproval_plan`, BRL,
  frequencia mensal e valores 39.90/59.90.
- Trial gratis continua sendo 7 dias ou 30 mensagens, controlado pelo
  QuickVet Pro.

## Cobranca manual de beta

- Tela de billing exibe `MANUAL_BETA_BILLING_UI_V1`.
- A tela informa que Mercado Pago esta `not_connected`.
- A tela mantem `checkout_url = null` e `provider_subscription_id = null`.
- A tela informa `ASK_BEFORE_COST` antes de qualquer custo.
- A tela proibe checkout real, link de pagamento, QR Code, Pix copia-e-cola e
  dados de cartao.
- Pagamento manual pendente permanece `billing-only`.
- Pagamento manual aprovado nao libera clinica sem acesso ativo, perfil,
  termos, privacidade, aviso clinico e Compliance/Safety.
