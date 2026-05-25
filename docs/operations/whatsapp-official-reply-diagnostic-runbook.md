# WhatsApp Official Reply Diagnostic Runbook

WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_V1

Data: 2026-05-25

Status: provider-free, sem chamada externa, sem segredo e sem telefone bruto.

## Objetivo

Separar "configuracao parece verde" de "a resposta automatica deveria chegar".
Quando o numero recebe mensagem e nao responde, a causa normalmente esta antes
da IA: deploy publico desatualizado, assinatura `messages` ausente na Meta,
evento nao chegando ao webhook, envio outbound pendente ou contato fora da
allow-list do piloto.

## Ordem correta de diagnostico

1. Confirmar deploy publico atual.
2. Confirmar numero ativo no WhatsApp.
3. Confirmar webhook subscribed em `messages` na Meta.
4. Confirmar evento inbound nos logs da funcao publica.
5. Confirmar envio habilitado e outbound pronto.
6. Confirmar allow-list de piloto configurada.
7. Confirmar contato profissional de teste autorizado.
8. Confirmar que nao existe incidente ou revisao externa aberta.
9. So depois testar a auto-resposta segura de piloto.
10. Depurar IA apenas em outro marco, depois que o transporte estiver provado.

## Estados do pacote

| Estado | Significado |
| --- | --- |
| `blocked_until_deploy_current` | Status publico nao comprova que o ultimo codigo esta no ar. |
| `blocked_until_whatsapp_number_active` | Numero ainda nao esta conversavel no WhatsApp. |
| `blocked_until_meta_messages_subscription` | Meta pode nao estar enviando eventos `messages`. |
| `blocked_until_inbound_event_seen` | Nenhuma mensagem chegou ao webhook publico. |
| `blocked_until_outbound_config` | Envio real ou configuracao outbound ainda nao esta pronta. |
| `blocked_until_pilot_allow_list` | Webhook aceita evento, mas nao responde contato fora da lista. |
| `paused_until_incident_or_external_review` | Teste vivo pausado por incidente, bloqueio externo ou revisao pendente. |
| `ready_for_live_reply_test` | Todos os gates estao prontos para teste vivo controlado. |

## Evidencia permitida

Pode registrar:

- status booleano dos gates;
- status publico redigido;
- presenca de evento nos logs;
- quantidade de contatos autorizados, sem listar telefone;
- horario do teste;
- resultado operacional sem payload.

Nao registrar:

- access token;
- app secret;
- verify token;
- telefone bruto;
- payload do webhook;
- texto da mensagem clinica;
- nome de contato;
- dado de tutor, animal, arquivo ou pagamento.

## Criterio de pronto

Uma resposta automatica so deve ser esperada quando o pacote retornar
`ready_for_live_reply_test`. Qualquer outro estado permite apenas correcao do
gate indicado, sem depurar IA, RAG, billing ou trial.

Mesmo em `ready_for_live_reply_test`, a primeira prova deve ser a auto-resposta
segura de piloto. A IA clinica nao deve ser depurada como causa de silencio ate
o transporte WhatsApp estar comprovado com evento recebido e resposta estatica.
