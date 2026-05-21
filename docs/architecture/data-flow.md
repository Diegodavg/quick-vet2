# Data Flow

## Entrada WhatsApp da IA

O fluxo correto separa o tutor da IA:

1. Tutor chega presencialmente, liga ou manda mensagem para a clinica.
2. Atendente ou medico veterinario coleta o contexto inicial.
3. Equipe consulta a IA especializada pelo WhatsApp contratado da organizacao.
4. IA responde para a equipe.
5. Equipe orienta o tutor, encaminha presencialmente ou escala para veterinario.

## Processamento da consulta interna

1. Provider recebe mensagem da equipe autorizada.
2. Backend valida webhook.
3. Evento e normalizado.
4. Billing verifica trial/assinatura.
5. Midias sao enviadas para storage.
6. Evento entra em fila.
7. Coordenador AI processa.
8. Compliance aprova, ajusta ou bloqueia.
9. Resposta volta pelo provider para a equipe da clinica.
10. Auditoria registra metadados.

## Entrada app web

1. Usuario autenticado acessa app.
2. API valida organizacao ativa e papel.
3. Acoes sensiveis geram audit log.
4. Uploads passam por validacao e storage.

## Dados que nao devem ir para logs brutos

- Conteudo integral de conversa.
- Imagens clinicas.
- Audios.
- PDFs/laudos.
- Dados pessoais de tutor.
- Tokens e segredos.
