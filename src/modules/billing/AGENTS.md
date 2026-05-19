# AGENTS.md - Modulo Billing

## Responsabilidade

Gerenciar trial, planos, assinatura Mercado Pago, webhooks de pagamento, status financeiro e bloqueio/liberacao de interacoes clinicas.

## Pode fazer

- Calcular fim de trial por 7 dias ou 30 mensagens, o que ocorrer primeiro.
- Processar webhooks idempotentes.
- Bloquear novas interacoes clinicas quando trial ou assinatura vencer.
- Liberar acesso apos pagamento aprovado.

## Nao pode fazer

- Confiar somente no frontend para bloqueios.
- Registrar dados completos de pagamento em logs.
- Permitir interacao clinica sem direito de acesso.
- Alterar consumo de mensagens sem trilha de auditoria.

## Arquivos sensiveis

- IDs de assinatura.
- Eventos de pagamento.
- Chaves de webhook.
- Historico de consumo.

## Criterios de validacao

- Idempotencia de webhook.
- Trial encerra no primeiro limite atingido.
- Historico permanece acessivel apos bloqueio.
- Tela de assinatura permanece acessivel.

## Testes obrigatorios

- 7 dias atingidos.
- 30 mensagens atingidas.
- Pagamento aprovado.
- Pagamento recusado.
- Webhook duplicado.

## Riscos

- Acesso indevido sem pagamento.
- Bloqueio incorreto de usuario ativo.
- Inconsistencia por webhook duplicado ou fora de ordem.
