# Acceptance - Phase 6 Billing, Trial and Mercado Pago

## General

- Phase 6 permanece documentacao/specification ate uma tarefa futura desbloquear implementacao.
- Nenhum provider real de Mercado Pago, checkout, webhook, banco, fila, storage, WhatsApp, IA, RAG, FarmacoVet ou billing runtime e conectado.
- Nenhuma credencial, token, segredo, access token, public key, webhook secret, dado de pagamento, dado clinico real ou dado de paciente e adicionado.
- O escopo preserva apoio clinico/triagem apenas, sem diagnostico definitivo e sem prescricao autonoma.

## Trial

- Trial de 7 dias esta documentado.
- Trial de 30 mensagens/interacoes relevantes esta documentado.
- Vence o primeiro limite atingido: dias ou mensagens.
- Mensagens de entrada relevantes e uploads que demandem processamento contam para trial.
- Respostas do assistente nao contam para trial.
- Eventos duplicados ou reprocessados nao consomem trial novamente.
- Trial vencido por dias gera `trial_expired_by_days`.
- Trial vencido por mensagens gera `trial_expired_by_messages`.
- Trial vencido bloqueia novas interacoes clinicas.
- Historico autorizado permanece preservado.

## Billing and Mercado Pago Future

- Mercado Pago esta documentado como provider inicial pretendido para assinatura recorrente futura.
- A spec deixa claro que nao ha provider real, checkout real, webhook real ou cobranca real nesta fase.
- Contrato provider-free inclui refs de customer, subscription, payment, event, plan, periodos, status, idempotencia e reconciliacao.
- Status de billing sao documentados: `trialing`, `trial_expired`, `pending_subscription`, `active`, `past_due`, `canceled`, `blocked` e `provider_reconciliation_required`.
- Backend futuro e a fonte de decisao de acesso.
- UI, WhatsApp e clients nao podem liberar acesso clinico sozinhos.

## Clinical Access Gate

- Gate de acesso clinico esta documentado antes de WhatsApp, chat web, upload, IA, RAG e FarmacoVet.
- Gate recebe organizacao, usuario/sender, perfil, validacao, billing state, trial status, canal, capacidade solicitada, risk flags e correlation id.
- Gate retorna decision, reason code, billing state, trial remaining, allowed capabilities, blocked capabilities e audit metadata.
- Trial vencido bloqueia nova interacao clinica.
- Billing bloqueado, cancelado, past due sem ADR de grace period ou reconciliacao pendente bloqueia nova interacao clinica.
- Billing-only access permanece permitido para owner/admin autorizado.
- Historico read-only permanece permitido quando autorizado.
- Aviso estatico de emergencia pode ser permitido em bloqueio, sem IA clinica, RAG, FarmacoVet ou consumo de trial.

## History Preservation

- Bloqueio por trial ou billing nao apaga historico.
- Historico autorizado pode ficar em modo leitura.
- Arquivos ja autorizados seguem politica de permissao, retencao, exclusao e exportacao futura.
- Nova analise clinica a partir de historico bloqueado permanece bloqueada.
- Auditoria de tentativa de acesso nao registra texto clinico bruto.

## Billing Screen

- Tela de billing futura fica acessivel para owner/admin em `trial_expired`, `blocked`, `past_due` e `canceled`.
- Usuario sem papel administrativo nao acessa billing administrativo.
- Tela pode mostrar status, motivo de bloqueio, trial remaining e caminho de regularizacao futura.
- Tela nao deve prometer checkout real nesta fase.
- Tela nao deve exibir dados completos de pagamento.
- Tela nao decide acesso clinico sozinha.

## Webhooks, Idempotency and Ordering

- Webhooks futuros exigem validacao de origem/assinatura quando provider real existir.
- Todo evento futuro tem `provider_event_ref` e idempotency key ou entra em reconciliacao.
- Evento duplicado gera `billing_event_duplicate_ignored`.
- Evento fora de ordem antigo gera `billing_event_stale_ignored` quando nao for transicao valida.
- Evento conflitante gera `billing_event_conflict_detected` ou `provider_reconciliation_required`.
- Eventos antigos nao podem reativar, cancelar, bloquear ou liberar assinatura sem transicao permitida.
- Payload bruto do provider nao e persistido.
- Reprocessamento manual e auditado por ids e hashes, nao por dados de pagamento.

## Audit, Logs and LGPD

- Logs registram somente ids, estados, counters, reason codes, provider refs mascarados, idempotency hash, timestamps, correlation id e reconciliation status.
- Logs nao registram access token, webhook secret, card token, numero de cartao, CVV, QR code, Pix copia-e-cola, boleto completo ou payload bruto de Mercado Pago.
- Logs nao registram CPF/CNPJ, email, telefone ou dados do pagador sem mascaramento e finalidade clara.
- Logs nao registram texto clinico bruto, documentos, imagens, audios, PDFs ou conteudo completo de WhatsApp.
- Auditoria preserva segregacao por organizacao/tenant.

## Non-Goals Enforcement

- Acceptance nao exige codigo executavel.
- Acceptance nao exige testes automatizados nesta entrega documental.
- Acceptance nao exige Mercado Pago real, sandbox, checkout, webhook, banco, filas, storage ou frontend.
- Acceptance nao exige cobranca, assinatura, invoice, Pix, boleto, cartao, chargeback ou reembolso real.
- Acceptance nao exige resposta clinica enviada a usuario.

## Documentation Readiness

- `docs/operations/phase-6-execution.md` documenta plano, limites, riscos, tarefas e criterio de pronto.
- `docs/operations/phase-6-report.md` documenta entrega, decisoes, fronteiras e proximos passos.
- `specs/features/phase-6-billing-mercado-pago.md` documenta feature spec de billing/trial/Mercado Pago.
- `specs/acceptance/phase-6-acceptance.md` documenta criterios de aceite.
- `docs/architecture/decisions.md` registra ADR curta para billing/trial provider-free.

## Done Criteria

- Escopo respeitado e limitado aos arquivos aprovados.
- Assinatura recorrente Mercado Pago futura documentada.
- Sem provider real, credenciais, checkout, webhooks reais ou cobranca.
- Trial de 7 dias ou 30 mensagens documentado.
- Gate de acesso clinico documentado.
- Bloqueio apos trial documentado.
- Preservacao de historico documentada.
- Tela de billing liberada para perfil autorizado documentada.
- Webhooks idempotentes e eventos fora de ordem documentados.
- Logs sem dados de pagamento documentados.
- Riscos e proximos passos documentados.
