# Feature Spec - Chat Assistant

## Objetivo

Processar mensagens da equipe autorizada com Coordenador AI e agentes especialistas para apoio ao primeiro atendimento.

## Regras

- Sempre classificar risco.
- Sempre passar por compliance.
- Responder para a equipe da clinica, nao diretamente para o tutor final.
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
