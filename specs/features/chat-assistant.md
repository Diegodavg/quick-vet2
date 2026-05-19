# Feature Spec - Chat Assistant

## Objetivo

Processar mensagens do usuario com Coordenador AI e agentes especialistas.

## Regras

- Sempre classificar risco.
- Sempre passar por compliance.
- Citar fontes quando usar RAG.
- Informar limites clinicos.
- Adaptar resposta ao perfil.

## Estados

- `received`.
- `queued`.
- `processing`.
- `needs_more_info`.
- `answered`.
- `blocked_by_safety`.
- `blocked_by_billing`.
