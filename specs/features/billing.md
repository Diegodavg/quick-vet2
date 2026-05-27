# Feature Spec - Billing

## Objetivo

Gerenciar planos, assinatura recorrente futura, status financeiro e
bloqueio/liberacao de acesso comercial. A decisao comercial MVP define dois
planos mensais: Starter por R$ 39,90 e Pro por R$ 59,90.

Esta spec prepara a fatia vendavel: o produto consegue explicar trial,
assinatura, bloqueio e regularizacao futura de Mercado Pago. O checkout real
depende de credencial Mercado Pago, webhook assinado e persistencia segura.

## Planos MVP

| Plano | Preco mensal | Codigo interno | Limite inicial |
| --- | ---: | --- | --- |
| Starter | R$ 39,90 | `starter_monthly` | 1 contato autorizado |
| Pro | R$ 59,90 | `pro_monthly` | ate 5 usuarios da organizacao |

Ambos incluem teste gratuito de 7 dias ou 30 mensagens, o que terminar
primeiro. O trial e controlado pelo QuickVet Pro, nao pelo Mercado Pago.

## Regras

- Mercado Pago sera provider inicial.
- Webhooks idempotentes.
- Backend decide acesso.
- Usuario bloqueado pode acessar billing.
- Status financeiro e autoridade clinica sao separados.
- Pagamento ativo libera apenas o gate comercial; perfil, validacao
  profissional, Coordenador AI e Compliance/Safety continuam obrigatorios.
- Trial vencido, checkout pendente, assinatura vencida, bloqueada, cancelada
  ou em reconciliacao nao podem iniciar nova interacao clinica.
- Billing e historico autorizado permanecem acessiveis quando o gate clinico
  esta bloqueado.
- Nenhum dado de cartao, Pix, boleto, pagador, token, webhook secret, payload
  bruto de Mercado Pago ou texto clinico bruto pode aparecer em logs.

## Estados

| State | Meaning | Clinical access | Billing/history access |
| --- | --- | --- | --- |
| `trialing` | Organizacao esta dentro do trial valido | Permitido conforme perfil e safety | Permitido |
| `trial_expired` | Trial venceu por dias ou mensagens sem assinatura ativa | Bloqueado | Permitido para regularizacao e historico read-only autorizado |
| `pending_subscription` | Checkout/assinatura Mercado Pago foi iniciado ou esta aguardando confirmacao futura | Bloqueado ate evento aprovado | Permitido; deve mostrar status pendente sem prometer cobranca real nesta fase |
| `active` | Assinatura recorrente futura confirmada como ativa | Permitido conforme perfil e safety | Permitido |
| `past_due` | Renovacao falhou, pagamento esta atrasado ou provider indica pendencia | Bloqueado por padrao ate ADR de grace period | Permitido |
| `blocked` | Bloqueio operacional por billing, trial, antifraude ou compliance | Bloqueado | Permitido conforme papel |
| `canceled` | Assinatura encerrada | Bloqueado | Permitido para recuperacao quando elegivel |
| `provider_reconciliation_required` | Eventos conflitantes, fora de ordem ou incompletos | Falha fechada | Permitido para suporte/admin |

## Transicoes iniciais

| From | Trigger | To | Notes |
| --- | --- | --- | --- |
| `trialing` | Primeiro limite do trial atingido | `trial_expired` | Bloqueia clinica e preserva historico |
| `trial_expired` | Usuario autorizado inicia regularizacao futura | `pending_subscription` | Sem checkout real nesta fatia; apenas contrato provider-free |
| `past_due` ou `blocked` | Usuario autorizado inicia regularizacao futura | `pending_subscription` | Nao reabre clinica ate aprovacao |
| `pending_subscription` | Evento aprovado futuro e idempotente | `active` | Converte trial quando aplicavel |
| `pending_subscription` | Evento recusado futuro | `past_due` ou `blocked` | Mantem bloqueio clinico |
| `active` | Falha de pagamento futura | `past_due` | Falha fechada ate ADR de grace period |
| `active` ou `past_due` | Cancelamento confirmado futuro | `canceled` | Mantem billing/recovery quando permitido |
| Qualquer estado | Evento duplicado | Mesmo estado | Registra `billing_event_duplicate_ignored` |
| Qualquer estado | Evento stale comprovado por `occurredAt` anterior a ultima transicao conhecida | Mesmo estado | Registra `billing_event_stale_ignored` e nao altera trial |
| Qualquer estado | Evento conflitante sem prova temporal suficiente | Mesmo estado ou `provider_reconciliation_required` | Falha fechada e nao libera clinica automaticamente |

## Checkout pendente Mercado Pago

`pending_subscription` representa checkout ou preapproval pendente no contrato
comercial. Enquanto a credencial real nao estiver configurada:

- nao ha checkout real, preference, link de pagamento, QR code, Pix, boleto,
  assinatura, cobranca ou chamada externa;
- nao ha access token, webhook secret ou sandbox Mercado Pago ativo;
- status pendente nao libera acesso clinico;
- owner/admin pode ver billing, motivo do bloqueio e proximo passo comercial;
- evento aprovado futuro deve ser idempotente antes de mudar para `active`;
- evento recusado futuro deve manter bloqueio e registrar motivo seguro;
- evento ausente, sem assinatura valida futura ou fora de ordem deve falhar
  fechado e pedir reconciliacao.

## Eventos fora de ordem

Evento Mercado Pago comprovadamente antigo nao pode rebaixar ou reativar
assinatura. A regra provider-free considera stale apenas quando:

- `occurredAt` esta presente no evento;
- `occurredAt` e anterior a ultima transicao conhecida da assinatura
  (`lastPaymentApprovedAt`, `pastDueAt`, `blockedAt` ou `canceledAt`);
- a decisao pode ser tomada sem consultar provider, banco, fila ou rede.

Quando isso ocorre:

- `accepted = false`;
- `outcome = stale_ignored`;
- idempotency fica `ignored`;
- assinatura e trial permanecem exatamente iguais;
- acesso clinico e recalculado com o estado atual;
- auditoria registra apenas metadados seguros, sem payload bruto, pagador,
  token, checkout ou identificadores de provider em claro.

Evento sem `occurredAt` nao deve ser classificado como stale apenas por hora de
entrega. Nesse caso, a integracao real futura deve usar reconciliacao segura,
assinatura de webhook, idempotencia persistida e regras de conflito.

## Cobranca manual de beta

`MANUAL_BETA_BILLING_UI_V1` representa a orientacao visual para piloto pago
manual enquanto Mercado Pago real continua desconectado:

- `mercado_pago_status = not_connected`;
- `checkout_url = null`;
- `provider_subscription_id = null`;
- `payment_collection = manual_or_pending`;
- custo exige aprovacao explicita antes da cobranca (`ASK_BEFORE_COST`);
- nao ha checkout real, link de pagamento, QR Code, Pix copia-e-cola, boleto,
  captura de cartao ou dados completos do pagador;
- pagamento manual aprovado pode liberar apenas o gate comercial;
- `pending_subscription` e comprovante pendente permanecem `billing-only`;
- acesso clinico continua bloqueado ate existir trial valido ou acesso
  comercial ativo e ate perfil, termos, privacidade, aviso clinico e
  Compliance/Safety permitirem.

## Gate de acesso

Toda entrada clinica deve consultar decisao server-side antes de IA, RAG,
FarmacoVet, upload clinico, WhatsApp clinico ou custo de provider.

Decisoes minimas:

- `allow_clinical_access`: assinatura `active` ou trial valido, com perfil e
  safety permitidos;
- `deny_trial_expired`: trial expirado;
- `deny_billing_pending`: `pending_subscription` sem confirmacao aprovada;
- `deny_billing_blocked`: `past_due`, `blocked`, `canceled` ou reconciliacao
  pendente;
- `allow_billing_only`: billing/recovery permitido para papel autorizado;
- `allow_history_read_only`: historico autorizado sem nova analise clinica;
- `allow_emergency_static_notice`: sinais graves recebem aviso estatico de
  atendimento presencial imediato, sem IA, RAG, cobranca ou consumo de trial.

## Eventos internos

- `billing_checkout_pending`;
- `billing_payment_approved`;
- `billing_payment_rejected`;
- `billing_subscription_activated`;
- `billing_subscription_past_due`;
- `billing_subscription_blocked`;
- `billing_subscription_canceled`;
- `billing_event_duplicate_ignored`;
- `billing_event_stale_ignored`;
- `billing_event_conflict_detected`;
- `provider_reconciliation_required`;
- `billing_access_restored`;
- `clinical_access_blocked_by_billing`.

## Auditoria e logs

Permitido:

- ids internos;
- provider refs com hash ou mascara;
- idempotency hash;
- status anterior e novo;
- reason code;
- correlation id;
- timestamps;
- trial counters;
- reconciliation status;
- decisao do gate.

Proibido:

- access token;
- webhook secret;
- card token;
- numero de cartao;
- CVV;
- QR code;
- Pix copia-e-cola;
- boleto completo;
- payload bruto de Mercado Pago;
- CPF/CNPJ, email, telefone ou dados completos do pagador sem mascara;
- texto clinico bruto;
- documentos, imagens, audios, PDFs ou payload WhatsApp bruto.

## Criterio de pronto desta fatia

- Estados e transicoes acima documentados.
- Planos Starter e Pro definidos no dominio, UI e contrato Mercado Pago.
- Trial e billing permanecem seguros quando Mercado Pago estiver ausente.
- `pending_subscription` documentado como pendente e bloqueante para clinica.
- Billing/recovery continua acessivel em estados bloqueados.
- Historico autorizado permanece read-only quando aplicavel.
- Eventos futuros de Mercado Pago exigem idempotencia e reconciliacao.
- Logs e auditoria usam apenas metadata segura.
- Payload de `preapproval_plan` mensal preparado para Starter e Pro.
- Testes unitarios puros cobrem trial, bloqueios, assinatura ativa,
  duplicidade, checkout pendente e precos definidos.
- Nenhuma credencial, banco, fila, storage ou cobranca real e adicionada sem
  autorizacao operacional e token Mercado Pago.
