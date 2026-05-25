# Acceptance - WhatsApp

- Webhook invalido e rejeitado.
- Mensagem duplicada nao consome trial duas vezes.
- Texto, audio, imagem e PDF sao normalizados.
- Trial vencido bloqueia interacao clinica e envia aviso.
- Logs nao armazenam conteudo clinico bruto.
- Auto-resposta real de piloto oficial exige `WHATSAPP_SEND_ENABLED=true`,
  contato presente em `WHATSAPP_PILOT_ALLOWED_CONTACTS` e nao expõe telefone
  bruto em status, resposta, log seguro ou teste.
- Lista de piloto vazia, contato ausente ou contato fora da lista aceita o
  webhook sem iniciar IA clinica, RAG, billing, banco ou envio WhatsApp.
