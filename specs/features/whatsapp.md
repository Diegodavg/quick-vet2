# Feature Spec - WhatsApp

## Objetivo

Receber consultas da equipe autorizada pelo WhatsApp da IA e responder para a equipe com idempotencia, seguranca e suporte a midias.

## Entradas

- Texto.
- Audio.
- Imagem.
- PDF/documento.
- Status de entrega.

## Regras

- Validar webhook.
- Normalizar evento.
- Confirmar que a mensagem veio de membro autorizado da equipe/organizacao.
- Checar trial/assinatura antes de processamento clinico.
- Enviar midia para storage.
- Publicar fila para processamento.

## Fora de escopo inicial

- Integracao real antes da decisao tecnica final.
