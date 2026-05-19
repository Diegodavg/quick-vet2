# Feature Spec - Trial

## Objetivo

Controlar uso gratuito por 7 dias ou 30 mensagens, o que vencer primeiro.

## Regras

- Ativar trial uma vez por organizacao ou criterio antifraude definido.
- Contar mensagens de entrada relevantes.
- Bloquear novas interacoes clinicas apos limite.
- Preservar historico.
- Permitir assinatura.

## Eventos

- `trial_started`.
- `trial_message_consumed`.
- `trial_expired_by_days`.
- `trial_expired_by_messages`.
- `trial_converted`.
