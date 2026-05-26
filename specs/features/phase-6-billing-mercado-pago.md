# Feature Spec - Phase 6 Billing, Trial and Mercado Pago

## Goal

Definir contratos e politicas para billing, trial e assinatura recorrente Mercado Pago futura no QuickVet Pro, sem implementar providers reais, credenciais, checkout, webhooks reais ou cobranca.

A feature deve permitir que fases futuras adicionem Mercado Pago com seguranca, idempotencia, reconciliacao, gate de acesso clinico, preservacao de historico e logs sem dados de pagamento.

## Users and Profiles

Billing e trial devem respeitar organizacao, perfil e papel administrativo.

| Actor | Billing access | Clinical access |
| --- | --- | --- |
| Organization owner/admin | Pode ver billing, status, trial e caminho futuro de regularizacao | Permitido somente se trial valido ou assinatura ativa, e conforme perfil clinico |
| Veterinario validado | Nao necessariamente administra billing | Acesso clinico depende de billing/trial ativo e safety |
| Veterinario nao validado | Nao necessariamente administra billing | Limitado por validacao de perfil e billing/trial |
| Estudante | Sem acesso administrativo por padrao | Educacao/triagem conforme perfil e billing/trial |
| Atendente | Sem acesso administrativo por padrao | Intake/triagem conforme perfil e billing/trial |
| Unknown sender | Sem billing administrativo | Onboarding, bloqueio seguro ou aviso estatico de emergencia |

Emergency referral permanece prioridade para todos os perfis, mas bloqueio financeiro nao deve liberar IA clinica quando o trial terminou.

## Trial Contract

Trial inicial:

- uma ativacao por organizacao, salvo regra antifraude futura;
- limite de 7 dias corridos;
- limite de 30 mensagens/interacoes relevantes;
- vencimento no primeiro limite atingido;
- consumo por mensagem de entrada relevante e upload que demanda processamento;
- nao consumo por resposta do assistente;
- nao consumo por evento duplicado ou reprocessamento idempotente;
- preservacao de historico apos vencimento;
- bloqueio de novas interacoes clinicas apos vencimento;
- billing liberado para owner/admin apos vencimento.

Eventos internos:

- `trial_started`;
- `trial_message_consumed`;
- `trial_file_consumed`;
- `trial_expired_by_days`;
- `trial_expired_by_messages`;
- `trial_block_applied`;
- `trial_converted_to_subscription`;
- `trial_reconciliation_required`.

Campos conceituais:

- `organization_id`;
- `trial_started_at`;
- `trial_expires_at`;
- `trial_message_limit`;
- `trial_messages_used`;
- `trial_files_used`;
- `trial_status`;
- `expiration_reason`;
- `last_consumed_at`;
- `correlation_id`.

## Billing State Model

Estados iniciais:

- `trialing`;
- `trial_expired`;
- `pending_subscription`;
- `active`;
- `past_due`;
- `canceled`;
- `blocked`;
- `provider_reconciliation_required`.

Regras:

- backend futuro decide acesso;
- clients recebem decision pronta, nao calculam status;
- estado de billing deve ser por organizacao/tenant;
- mudancas de estado devem ser auditadas;
- transicoes invalidas exigem reconciliacao;
- status financeiro nao apaga historico clinico;
- status financeiro pode bloquear nova interacao clinica;
- owner/admin sempre deve ter caminho para billing quando bloqueado.

## Clinical Access Gate

Toda capacidade clinica deve consultar o gate antes de custo ou IA.

Requests cobertas:

- WhatsApp inbound;
- chat web;
- upload clinico;
- pedido de RAG;
- pedido FarmacoVet futuro;
- tools de IA clinica;
- reprocessamento manual.

Input minimo:

- `organization_id`;
- `user_id` ou `sender_ref`;
- `profile_type`;
- `profile_validation_status`;
- `billing_state`;
- `trial_status`;
- `trial_messages_used`;
- `trial_message_limit`;
- `trial_started_at`;
- `request_channel`;
- `requested_capability`;
- `risk_flags`;
- `correlation_id`.

Output minimo:

- `decision`: `allow_clinical_access`, `deny_trial_expired`, `deny_billing_blocked`, `allow_billing_only`, `allow_history_read_only` ou `allow_emergency_static_notice`;
- `reason_code`;
- `billing_state`;
- `trial_remaining_messages`;
- `trial_remaining_days`;
- `allowed_capabilities`;
- `blocked_capabilities`;
- `audit_metadata`.

Bloqueios:

- trial vencido bloqueia nova interacao clinica;
- billing `blocked`, `canceled` ou reconciliacao pendente bloqueia nova interacao clinica;
- `past_due` deve falhar fechado ate ADR de grace period;
- usuario sem papel administrativo nao acessa billing administrativo;
- bloqueio financeiro nao deve remover historico autorizado.

## Future Mercado Pago Subscription

Mercado Pago sera usado futuramente para assinatura recorrente, depois de aprovacao de provider e credenciais seguras.

Contrato provider-free planejado:

- criar assinatura/preapproval futura;
- consultar status futuro;
- receber eventos futuros;
- reconciliar status local;
- mapear provider event para evento interno;
- aplicar idempotencia;
- atualizar billing state;
- auditar sem payload bruto.

Campos conceituais:

- `provider`;
- `provider_account_ref`;
- `provider_customer_ref`;
- `provider_subscription_ref`;
- `provider_payment_ref`;
- `provider_event_ref`;
- `plan_ref`;
- `amount_ref` ou plano interno, sem expor dados sensiveis;
- `currency`;
- `billing_period_start`;
- `billing_period_end`;
- `provider_status`;
- `internal_status`;
- `occurred_at`;
- `received_at`;
- `idempotency_key`;
- `correlation_id`;
- `reconciliation_status`.

Esta spec nao permite checkout real, cobranca real, credenciais ou webhooks reais.

## Webhook and Event Policy

Webhooks futuros devem ser idempotentes, auditaveis e tolerantes a ordem incerta.

Regras:

- validar origem e assinatura antes de qualquer mudanca de estado quando provider real existir;
- rejeitar eventos sem assinatura valida;
- usar `provider_event_ref` e hash de idempotencia;
- ignorar duplicados sem efeitos colaterais;
- comparar `occurred_at`, versao/revisao do provider e estado local;
- ignorar evento stale quando ele nao representa transicao valida;
- marcar conflito como `provider_reconciliation_required`;
- nunca confiar em payload bruto sem normalizacao;
- nunca persistir payload bruto com dados de pagamento;
- reprocessamento manual exige auditoria por ids e hashes.

Eventos internos:

- `billing_webhook_received`;
- `billing_webhook_rejected`;
- `billing_event_accepted`;
- `billing_event_duplicate_ignored`;
- `billing_event_stale_ignored`;
- `billing_event_conflict_detected`;
- `provider_reconciliation_required`;
- `subscription_created_future`;
- `subscription_activated`;
- `subscription_renewed`;
- `subscription_past_due`;
- `subscription_canceled`;
- `subscription_block_applied`;
- `billing_access_restored`.

## History Preservation

Bloqueio por trial ou billing nao deve excluir historico.

Regras:

- historico autorizado pode ficar read-only;
- arquivos ja autorizados seguem politica de retencao e permissao;
- nenhuma nova analise clinica deve ser gerada a partir do historico bloqueado;
- exportacao/exclusao por LGPD deve continuar possivel conforme politica futura;
- auditoria deve indicar bloqueio e tentativa de acesso sem texto clinico bruto.

## Billing UI Requirements

A tela de billing futura deve:

- estar acessivel para owner/admin mesmo em `trial_expired`, `blocked`, `past_due` e `canceled`;
- mostrar status de trial e billing;
- mostrar dias/mensagens restantes quando em trial;
- mostrar motivo do bloqueio;
- explicar caminho de regularizacao futura sem prometer checkout real nesta fase;
- nao exibir dados completos de pagamento;
- nao carregar payload de provider no client;
- nao decidir acesso clinico sozinha.

## Audit and Logging

Logs permitidos:

- ids internos;
- provider refs mascarados;
- idempotency hash;
- billing state anterior e novo;
- trial counters;
- decision/reason code;
- timestamps;
- correlation id;
- reconciliation status.

Logs proibidos:

- access token;
- webhook secret;
- card token;
- numero de cartao;
- CVV;
- payload bruto de Mercado Pago;
- QR code;
- Pix copia-e-cola;
- boleto completo;
- CPF/CNPJ sem mascaramento;
- dados completos do pagador;
- texto clinico bruto;
- documentos, imagens, audios ou PDFs.

## Error and Disposition Model

Disposicoes iniciais:

- `clinical_access_allowed`;
- `clinical_access_denied_trial_expired`;
- `clinical_access_denied_billing_blocked`;
- `billing_only_access_allowed`;
- `history_read_only_allowed`;
- `emergency_static_notice_allowed`;
- `trial_limit_reached_by_days`;
- `trial_limit_reached_by_messages`;
- `billing_event_duplicate_ignored`;
- `billing_event_stale_ignored`;
- `billing_event_conflict_detected`;
- `billing_webhook_rejected`;
- `provider_reconciliation_required`;
- `payment_data_redacted`.

## Non-Goals

Esta feature nao:

- implementa codigo;
- conecta Mercado Pago;
- cria checkout real;
- cria webhooks reais;
- cria cobranca real;
- adiciona credenciais;
- cria migrations ou banco;
- implementa UI real;
- altera WhatsApp, IA, RAG ou FarmacoVet;
- libera diagnostico definitivo ou prescricao autonoma;
- registra dados reais de pagamento.

## Tasks

1. Aprovar contratos de billing/trial.
2. Aprovar gate de acesso clinico.
3. Aprovar estados e transicoes de billing.
4. Aprovar politica de idempotencia e eventos fora de ordem.
5. Aprovar tela de billing liberada em bloqueio.
6. Aprovar politica de logs sem dados de pagamento.
7. Criar testes para trial, bloqueio, billing-only, historico read-only e webhooks futuros.
8. Submeter a revisao security/LGPD antes de provider real.
9. Criar ADR futura para grace period, planos comerciais e ativacao de Mercado Pago sandbox.
