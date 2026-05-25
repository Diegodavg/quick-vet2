# WhatsApp Official Number Activation Runbook

WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_RUNBOOK_V1

Data: 2026-05-25

Status: operacional, sem chamada externa e sem segredo.

Contrato executavel: `WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_V1`.

## Objetivo

Evitar retrabalho quando o numero oficial foi verificado por codigo na Meta,
mas ainda nao aparece como WhatsApp no celular. Esse estado deve ser tratado
como `VERIFIED_NOT_ACTIVE`, nao como falha do webhook, da IA ou do billing.
Regra de diagnostico: `DO_NOT_DEBUG_WEBHOOK_FIRST`.

## Regra principal

Antes de investigar webhook, token, IA, RAG, trial ou resposta automatica,
confirme que o numero abre uma conversa normal no WhatsApp.

Status esperado para piloto real:

- `ACTIVE_ON_WHATSAPP_REQUIRED`: o numero abre conversa por `wa.me`;
- aparece em WhatsApp Manager > Phone numbers;
- status do numero esta conectado, ativo ou pronto para mensagens;
- o teste e feito a partir de outro WhatsApp, nao do proprio numero oficial.

## Trilhas e agentes

| Trilha | Agente | Responsabilidade |
| --- | --- | --- |
| W1 - Diagnostico de numero | whatsapp-specialist | Separar verificacao por codigo de ativacao real no WhatsApp. |
| W2 - Seguranca operacional | security-reviewer | Impedir exposicao de token, app secret, telefone bruto e payload. |
| W3 - Produto piloto | commercial-agent | Garantir que venda beta nao prometa WhatsApp ativo sem esse gate. |
| W4 - Suporte | operator | Registrar status, hora, print sem segredo e proximo passo manual. |

## Checklist de diagnostico

1. Abrir `https://wa.me/<numero_em_E164>` no celular ou navegador.
2. Usar um WhatsApp diferente do numero oficial.
3. Se abrir conversa, seguir para teste de webhook.
4. Se aparecer convite, erro ou contato inexistente, manter
   `VERIFIED_NOT_ACTIVE`.
5. Abrir WhatsApp Manager > Phone numbers.
6. Confirmar se o numero esta na WABA correta.
7. Confirmar se o status esta conectado, ativo ou pronto.
8. Confirmar se o nome comercial nao esta bloqueando a ativacao.
9. Confirmar assinatura do evento `messages` somente depois do numero ativo.
10. Nao alterar codigo da IA enquanto esse gate estiver vermelho.

## Estados do pacote

| Estado | Significado | Proxima acao |
| --- | --- | --- |
| `blocked_until_number_added_to_waba` | Phone Number ID, WABA ou listagem do numero ainda nao esta segura. | Corrigir configuracao na Meta e ambiente secreto. |
| `verified_not_active` | Codigo foi validado, mas o numero ainda nao abre conversa no WhatsApp. | Resolver ativacao em WhatsApp Manager > Phone numbers. |
| `blocked_until_manager_status_ready` | Numero aparece, mas status operacional ainda nao esta pronto. | Aguardar/corrigir status ate connected, active ou ready. |
| `blocked_until_manual_check` | Faltou prova manual de conversa por outro WhatsApp. | Repetir checklist sem logar telefone bruto. |
| `active_on_whatsapp_ready_for_webhook_test` | Numero esta conversavel e pronto para teste controlado de webhook. | Testar webhook publico e manter envio real em allow-list. |

O pacote e provider-free: nao chama Meta, nao envia mensagem, nao le token,
nao loga telefone bruto e nao habilita auto-resposta real. Ele apenas transforma
o checklist manual em status seguro para UI, teste e suporte.

## O que nao fazer

- Nao colar token, app secret ou telefone real em documento versionado.
- Nao trocar callback URL repetidamente se o numero nem abre no WhatsApp.
- Nao testar pelo proprio numero oficial como remetente.
- Nao prometer piloto real ao cliente enquanto o status esta
  `VERIFIED_NOT_ACTIVE`.
- Nao interpretar "codigo SMS recebido" como "numero pronto para conversar".

## Evidencia permitida

Pode registrar:

- status operacional, como `verified_not_active` ou `active_on_whatsapp`;
- horario do teste;
- WABA/app sem segredo;
- print recortado sem token, telefone bruto ou dado pessoal;
- decisao de proximo passo.

Nao registrar:

- access token;
- app secret;
- PIN;
- telefone bruto de cliente ou tutor;
- payload do provider;
- texto clinico real.

## Saida esperada

Quando o numero estiver ativo:

- o link `wa.me` abre conversa;
- o WhatsApp Manager mostra o numero pronto para mensagens;
- o webhook publico pode ser testado;
- a allow-list de piloto pode ser configurada em ambiente secreto;
- a primeira mensagem real continua exigindo aprovacao de custo e contato
  autorizado.
