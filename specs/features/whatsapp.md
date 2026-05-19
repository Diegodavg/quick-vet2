# Feature Spec - WhatsApp

## Objetivo

Receber e responder mensagens via WhatsApp com idempotencia, seguranca e suporte a midias.

## Entradas

- Texto.
- Audio.
- Imagem.
- PDF/documento.
- Status de entrega.

## Regras

- Validar webhook.
- Normalizar evento.
- Checar trial/assinatura antes de processamento clinico.
- Enviar midia para storage.
- Publicar fila para processamento.

## Fora de escopo inicial

- Integracao real antes da decisao tecnica final.
