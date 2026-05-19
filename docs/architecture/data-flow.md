# Data Flow

## Entrada WhatsApp

1. Provider recebe mensagem.
2. Backend valida webhook.
3. Evento e normalizado.
4. Billing verifica trial/assinatura.
5. Midias sao enviadas para storage.
6. Evento entra em fila.
7. Coordenador AI processa.
8. Compliance aprova, ajusta ou bloqueia.
9. Resposta volta pelo provider.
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
