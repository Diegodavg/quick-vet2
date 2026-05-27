# WhatsApp MVP Trial Auto Reply

Status: implemented for the official WhatsApp Netlify Function.

## Escopo entregue

- Contato autorizado recebe auto-resposta pelo WhatsApp oficial.
- Trial gratis com limite de 7 dias ou 30 mensagens por contato.
- Primeiro limite atingido bloqueia respostas clinicas comuns.
- Casos graves ainda recebem encaminhamento presencial imediato sem consumir trial.
- Contatos pagantes podem ser liberados por `WHATSAPP_PAID_CONTACTS`.
- Contagem do trial usa Netlify Blobs com chave hash, sem telefone bruto no storage.

## Variaveis usadas

- `WHATSAPP_PILOT_ALLOWED_CONTACTS`: quem pode conversar com a IA no piloto.
- `WHATSAPP_PAID_CONTACTS`: contatos que ja pagaram e nao consomem trial.
- `WHATSAPP_TRIAL_STORE_SALT`: sal para hash dos contatos no armazenamento.
- `WHATSAPP_SEND_ENABLED`: precisa estar `true` para enviar resposta real.

## Limites atuais

- Ainda nao existe painel real para editar `WHATSAPP_PAID_CONTACTS`.
- Mercado Pago ainda nao grava assinante ativo automaticamente.
- O trial e por contato de WhatsApp, nao por organizacao.
- A resposta automatica usa coordenador, triagem e compliance deterministicos; OpenAI/RAG live ficam para a proxima fatia.

## Proxima fatia

Criar a camada Mercado Pago:

1. planos Starter R$ 39,90 e Pro R$ 59,90.
2. checkout recorrente.
3. webhook assinado.
4. registro de pagamento aprovado.
5. liberacao automatica do contato em `paid`.
6. painel simples para ver ativo, trial, bloqueado e pago.
