# AGENTS.md - Modulo WhatsApp

## Responsabilidade

Receber e enviar mensagens via provider WhatsApp, normalizando texto, audio, imagem, PDF e eventos de status para contratos internos.

## Pode fazer

- Definir interfaces de inbound/outbound.
- Validar assinatura de webhook quando houver provider oficial.
- Encaminhar midias para `files`.
- Publicar eventos em fila para processamento assincrono.
- Notificar bloqueio de trial, assinatura vencida e orientacoes nao clinicas.

## Nao pode fazer

- Executar raciocinio clinico diretamente.
- Persistir conteudo clinico bruto em logs.
- Ignorar consentimento ou status de assinatura.
- Usar provider nao oficial em producao sem decisao documentada.

## Arquivos sensiveis

- Credenciais de provider WhatsApp.
- Payloads de webhooks.
- Midias recebidas.
- Identificadores de telefone.

## Criterios de validacao

- Idempotencia por message id.
- Verificacao de assinatura ou token.
- Rate limits e retry seguro.
- Rejeicao de organizacao inativa ou trial vencido.

## Testes obrigatorios

- Webhook valido e invalido.
- Duplicidade de mensagem.
- Texto, audio, imagem e PDF.
- Bloqueio por trial vencido.
- Logs sem conteudo clinico sensivel.

## Riscos

- Bloqueio de conta em provider nao oficial.
- Vazamento de telefone e conteudo clinico.
- Processamento duplicado gerando consumo incorreto.
