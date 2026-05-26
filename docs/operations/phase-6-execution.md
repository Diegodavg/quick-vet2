# Phase 6 Execution - Billing, Trial and Mercado Pago Planning

## Objective

Preparar a Fase 6 de billing, trial e Mercado Pago para QuickVet Pro sem implementar provider real, sem credenciais, sem checkout real, sem webhooks reais e sem cobranca.

Esta fase define o desenho operacional para assinatura recorrente futura, trial de 7 dias ou 30 mensagens, gate de acesso clinico, bloqueio apos fim do trial, preservacao de historico, tela de billing sempre acessivel, webhooks idempotentes, tratamento de eventos fora de ordem e auditoria sem dados de pagamento.

## Product and Clinical Boundary

QuickVet Pro apoia raciocinio veterinario, triagem e consulta de evidencias. O sistema nao substitui consulta veterinaria presencial, nao emite diagnostico definitivo e nao prescreve de forma autonoma.

Billing nao pode contornar seguranca clinica. O gate financeiro deve ser aplicado antes de novas interacoes clinicas, WhatsApp, Coordenador AI, RAG e FarmacoVet futuro. Mesmo quando a organizacao estiver bloqueada, a aplicacao deve preservar historico e permitir acesso a billing para regularizacao.

Sinais graves continuam exigindo encaminhamento presencial imediato. Em bloqueio financeiro, a experiencia futura pode exibir orientacao estatica de emergencia e instruir atendimento presencial, mas nao deve liberar raciocinio clinico, IA, RAG, FarmacoVet ou consumo de trial.

## Inputs From Earlier Phases

A Fase 6 parte destes contratos e limites ja definidos:

- trial termina no primeiro limite atingido: 7 dias ou 30 mensagens/interacoes relevantes;
- mensagens de entrada relevantes e uploads contam para consumo inicial, nao respostas do assistente;
- WhatsApp deve checar organizacao, perfil e trial antes de acionar IA;
- Coordenador AI nao deve produzir resposta clinica se o gate de acesso bloquear;
- RAG/FarmacoVet futuro depende de perfil, tenant scope, Compliance/Safety e citacao;
- logs nao devem conter texto clinico bruto, documentos, imagens, audios, dados pessoais sensiveis ou dados de pagamento.

## Scope

Fase 6 define:

- modelo conceitual de status de billing e trial;
- contrato provider-free para assinatura recorrente futura via Mercado Pago;
- gate de acesso clinico para WhatsApp, app web, upload, IA, RAG e FarmacoVet futuro;
- politica de bloqueio apos trial vencido;
- preservacao e leitura segura de historico quando bloqueado;
- liberacao permanente da tela de billing para usuarios autorizados;
- modelo de eventos de billing e trial;
- politica de webhooks idempotentes e eventos fora de ordem;
- auditoria segura sem dados de pagamento;
- riscos, criterios de pronto e tarefas futuras.

## Non-Goals

Phase 6 must not:

- criar checkout real;
- criar link de pagamento real;
- conectar Mercado Pago real, sandbox ou producao;
- adicionar credenciais, tokens, access tokens, public keys, client secrets ou webhook secrets;
- receber, validar ou responder webhooks reais;
- criar cobranca, assinatura, preapproval, invoice, chargeback ou reembolso real;
- armazenar cartao, token de cartao, QR code, boleto, Pix copia-e-cola, CPF/CNPJ de pagamento ou payload bruto do provider;
- implementar migrations, tabelas, filas, jobs, frontend real ou provider adapter real nesta entrega;
- bloquear dados historicos ja existentes por regra financeira;
- alterar regras clinicas, RAG, WhatsApp ou IA fora da especificacao documental.

## Billing and Trial States

Estados conceituais iniciais:

| State | Meaning | Clinical access |
| --- | --- | --- |
| `trialing` | Organizacao dentro de 7 dias e abaixo de 30 mensagens relevantes | Permitido conforme perfil e safety |
| `trial_expired` | Trial venceu por dias ou mensagens e nao ha assinatura ativa | Bloqueado para novas interacoes clinicas |
| `pending_subscription` | Usuario iniciou fluxo futuro de assinatura, mas provider ainda nao confirmou | Bloqueado ou limitado, conforme policy futura |
| `active` | Assinatura recorrente futura confirmada como ativa | Permitido conforme perfil e safety |
| `past_due` | Provider futuro indica pagamento pendente ou falha renovavel | Politica futura decide grace period; default bloqueio conservador |
| `canceled` | Assinatura cancelada ou encerrada | Bloqueado para novas interacoes clinicas |
| `blocked` | Bloqueio operacional aplicado por trial, billing, antifraude ou compliance | Bloqueado para novas interacoes clinicas |
| `provider_reconciliation_required` | Eventos conflitantes, ausentes ou fora de ordem exigem reconciliacao | Falha fechada para novas interacoes pagas |

O backend futuro deve ser a fonte de decisao de acesso. UI, WhatsApp e clients nao podem decidir liberacao clinica sozinhos.

## Trial Policy

O trial inicial deve:

- ativar uma vez por organizacao, salvo regra antifraude futura;
- iniciar com `trial_started`;
- terminar no primeiro evento entre 7 dias corridos ou 30 mensagens/interacoes relevantes;
- contar mensagens de entrada do usuario e uploads de arquivos que demandem processamento;
- nao contar respostas do assistente;
- nao contar reprocessamentos idempotentes;
- manter historico, auditoria e arquivos permitidos para leitura autorizada;
- bloquear novas mensagens clinicas, uploads clinicos, Coordenador AI, RAG e FarmacoVet apos vencimento;
- manter billing acessivel para owner/admin da organizacao;
- registrar motivo de expiracao: `trial_expired_by_days` ou `trial_expired_by_messages`.

Mensagens de emergencia apos bloqueio nao devem liberar IA clinica. A experiencia futura pode responder com orientacao estatica de procurar atendimento presencial imediato, sem consumir provider, sem RAG e sem prescricao.

## Clinical Access Gate

Toda entrada que possa gerar suporte clinico deve passar por `clinical_access_gate` antes de qualquer custo, IA ou retrieval.

Entradas cobertas:

- mensagem WhatsApp;
- chat web;
- upload de exame, imagem, audio ou PDF;
- pedido de RAG;
- pedido FarmacoVet futuro;
- execucao de tool de IA clinica;
- reprocessamento manual por admin.

Decisoes iniciais:

| Decision | When | Result |
| --- | --- | --- |
| `allow_clinical_access` | Billing ativo ou trial valido, perfil permitido e safety aprovado | Pode seguir para modulo clinico |
| `deny_trial_expired` | Trial vencido sem assinatura ativa | Bloqueia nova interacao clinica e orienta billing |
| `deny_billing_blocked` | Status `blocked`, `canceled`, `past_due` sem grace period ou reconciliacao pendente | Bloqueia nova interacao clinica |
| `allow_billing_only` | Usuario autorizado precisa regularizar plano | Libera tela de billing e historico permitido |
| `allow_history_read_only` | Organizacao bloqueada mas usuario autorizado consulta historico | Permite leitura sem nova analise clinica |
| `allow_emergency_static_notice` | Sinal grave detectado em contexto bloqueado | Exibe encaminhamento presencial estatico, sem IA |

O gate deve carregar `organization_id`, `user_id`, perfil, billing state, trial counters, decision, reason code, correlation id e audit-safe metadata.

## Future Mercado Pago Contract

Mercado Pago e o provider inicial pretendido para assinatura recorrente, mas a Fase 6 so define contrato provider-free.

Capacidades futuras planejadas:

- criar assinatura recorrente/preapproval;
- consultar status da assinatura;
- receber eventos de assinatura e pagamento;
- diferenciar ativacao, renovacao, falha, cancelamento e expiracao;
- reconciliar estado local com estado do provider;
- mapear evento provider para evento interno;
- aplicar idempotencia por evento;
- atualizar billing state sem expor dados de pagamento em logs.

Campos conceituais permitidos:

- `provider`: `mercado_pago`;
- `provider_account_ref`;
- `provider_customer_ref`;
- `provider_subscription_ref`;
- `provider_payment_ref`;
- `provider_event_ref`;
- `plan_ref`;
- `billing_period_start`;
- `billing_period_end`;
- `status`;
- `occurred_at`;
- `received_at`;
- `idempotency_key`;
- `correlation_id`;
- `reconciliation_status`.

Campos proibidos em logs e auditoria:

- access token;
- webhook secret;
- card token;
- numero de cartao;
- CVV;
- QR code;
- Pix copia-e-cola;
- boleto completo;
- payload bruto do provider;
- dados completos do pagador;
- CPF/CNPJ sem mascaramento;
- email ou telefone completos quando nao forem estritamente necessarios e mascarados.

## Webhook Idempotency and Out-of-Order Events

Webhooks futuros devem ser tratados como eventos nao confiaveis ate validacao.

Regras:

- todo evento tem `provider_event_ref` e `idempotency_key`;
- evento repetido nao pode duplicar assinatura, cobranca, trial conversion, auditoria sensivel ou consumo de trial;
- evento sem chave confiavel entra em `provider_reconciliation_required`;
- assinatura local muda apenas por transicao permitida;
- eventos fora de ordem sao comparados por `occurred_at`, versao/revisao do provider e status local atual;
- evento mais antigo nao pode reabrir assinatura cancelada, reativar bloqueio vencido incorretamente ou desfazer pagamento confirmado sem reconciliacao;
- eventos conflitantes devem gerar `billing_event_conflict_detected`;
- falha de validacao deve gerar `billing_webhook_rejected`;
- payload bruto nao deve ser persistido;
- reprocessamento manual deve ser auditado por ids e hashes, nao por dados de pagamento.

Disposicoes iniciais:

- `billing_event_accepted`;
- `billing_event_duplicate_ignored`;
- `billing_event_stale_ignored`;
- `billing_event_conflict_detected`;
- `billing_webhook_signature_missing`;
- `billing_webhook_rejected`;
- `provider_reconciliation_required`;
- `subscription_activated`;
- `subscription_past_due`;
- `subscription_canceled`;
- `subscription_block_applied`;

## Billing Screen Access

A tela de billing futura deve permanecer acessivel mesmo quando a organizacao estiver bloqueada.

Regras:

- owner/admin da organizacao pode acessar billing em `trial_expired`, `blocked`, `past_due` e `canceled`;
- usuario nao autorizado nao acessa billing administrativo;
- tela de billing nao deve exibir dados completos de pagamento;
- tela pode mostrar status, plano, motivo de bloqueio, data de trial, contadores de uso e caminho de regularizacao futura;
- historico clinico autorizado permanece em modo leitura quando aplicavel;
- a UI nao deve prometer checkout real ate provider ser implementado e aprovado.

## Audit and Logging

Logs e auditoria devem registrar somente o minimo necessario:

- ids internos;
- organization id;
- user id quando necessario;
- billing state anterior e novo;
- trial counters;
- reason code;
- event type;
- provider refs mascarados;
- idempotency key hash;
- correlation id;
- timestamps;
- decision do gate;
- reconciliation status.

Nao registrar:

- dados de cartao;
- tokens de pagamento;
- payload bruto de Mercado Pago;
- dados completos do pagador;
- texto clinico bruto;
- documentos, imagens, audios ou PDFs;
- conteudo completo de mensagens WhatsApp;
- deliberacao interna de agentes.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F6-A | Architect/Planner | Definir billing/trial/Mercado Pago provider-free, gates, acceptance e ADR | Este documento, feature spec, acceptance spec, report e ADR |
| F6-B | Billing Domain Designer | Futuro contrato de estados, transicoes e entidade billing sem provider real | Posterior, apos aprovacao |
| F6-C | Trial Gate Builder | Futuro gate de acesso clinico e counters provider-free | Posterior, apos aprovacao |
| F6-D | Mercado Pago Adapter Planner | Futuro adapter sandbox-readiness sem credenciais reais nesta fase | Posterior, apos aprovacao |
| F6-E | Webhook Idempotency Tester | Futuro plano/testes para duplicidade, fora de ordem e reconciliacao | Posterior, apos aprovacao |
| F6-F | Security/LGPD Reviewer | Revisao de logs, dados de pagamento, billing access e historico | Posterior, apos aprovacao |
| F6-G | Integrator | Handoff para implementacao provider-free controlada | Posterior, apos aprovacao |

## Tasks for Future Work

1. Aprovar esta documentacao de Fase 6.
2. Definir modelo provider-free de billing account, subscription, trial usage e access decision.
3. Criar matriz de transicoes permitidas para estados de billing.
4. Definir contrato de `clinical_access_gate`.
5. Definir contrato de eventos internos de billing/trial.
6. Definir politica de idempotencia e reconciliacao para webhook futuro.
7. Criar testes estaticos/unitarios para trial, bloqueio, billing-only access, duplicidade e eventos fora de ordem.
8. Submeter logs e auditoria a revisao LGPD/security antes de qualquer provider real.
9. Somente depois, avaliar Mercado Pago sandbox com credenciais fora do repositorio e webhook secret seguro.

## Risks

- Bloqueio financeiro pode impedir orientacao de emergencia se a UI nao separar aviso estatico de IA clinica.
- Eventos fora de ordem podem liberar ou bloquear acesso indevidamente se transicoes nao forem estritas.
- Webhooks duplicados podem causar conversao, cobranca ou auditoria duplicada se idempotencia for fraca.
- Logs de provider podem vazar dados de pagamento se payload bruto for persistido.
- Trial pode ser fraudado se contadores, organizacao e identidade nao forem consistentes.
- Historico pode ser apagado ou ocultado indevidamente se bloqueio financeiro for tratado como exclusao.
- UI de billing pode parecer checkout real antes de provider estar aprovado.

## Definition of Done for Phase 6 Planning

- escopo limitado a documentacao/specs/ADR;
- sem provider real, credenciais, checkout, webhooks reais ou cobranca;
- assinatura recorrente Mercado Pago futura documentada;
- trial de 7 dias ou 30 mensagens documentado;
- gate de acesso clinico documentado;
- bloqueio apos trial documentado;
- preservacao de historico documentada;
- tela de billing liberada em bloqueio para perfil autorizado;
- webhooks idempotentes e eventos fora de ordem documentados;
- logs sem dados de pagamento documentados;
- tarefas futuras e criterios de aceite definidos;
- docs atualizados nos arquivos aprovados.
