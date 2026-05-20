# Feature Spec - Phase 7 Admin Dashboard, Logs and Audit

## Goal

Definir contratos e politicas para dashboard administrativo, gestao da clinica, usuarios, roles, audit logs, operational logs, filtros, suporte interno e exportacao futura no Quick Vet 2.

A feature deve permanecer provider-free: sem banco real, sem auth provider real, sem dados reais, sem APIs externas, sem providers reais e sem runtime administrativo real nesta entrega.

## Post-Phase 8 Provider-Free Hardening Scope

Esta rodada endurece a Fase 7 apenas em documentos/specs/operacoes. Nao cria
codigo, testes, banco, provider, storage, URL, arquivo real, suporte real,
observabilidade real ou exportacao real.

Contratos cobertos:

- `AdminDashboardReadContract`: projecao operacional tenant-scoped e redigida;
- `AuditReadContract`: leitura de auditoria tenant-scoped, paginada e redigida;
- `SupportAccessGrantContract`: suporte interno com justificativa, escopo,
  tenant alvo, expiracao e auditoria;
- `FutureRedactedExportContract`: export futuro redigido, sem provider/storage,
  sem URL real e sem arquivo real;
- `OperationalAdminLogContract`: logs minimizados por allow-list e reason code.

Invariantes obrigatorias:

- tenant scope e sempre derivado server-side;
- client-provided `organization_id`, role, support scope ou export target nao e
  autoridade;
- filtros sao aplicados depois do tenant scope e nao podem remove-lo;
- output administrativo e metadata-first e redigido por padrao;
- suporte interno e excepcional, justificado, time-bound e auditado;
- export futuro e manifesto/contrato, nao artefato real;
- role operacional nao cria autoridade clinica, nao valida perfil clinico e nao
  executa IA clinica por si so.

## Users and Profiles

| Actor | Admin access | Clinical boundary |
| --- | --- | --- |
| Organization owner | Gerencia organizacao, billing, usuarios e configuracoes permitidas | Nao recebe autoridade clinica automaticamente |
| Organization admin | Gerencia membros, roles, auditoria do tenant e configuracoes permitidas | Depende do perfil clinico para capacidades clinicas |
| Manager | Acompanha operacao da clinica e membros | Sem condutas clinicas avancadas por role |
| Veterinario validado | Usa capacidades clinicas permitidas pelo plano e safety | Pode nao ter acesso administrativo |
| Estudante | Educacao/triagem conforme limites | Sem prescricao autonoma ou autoridade administrativa por padrao |
| Atendente | Intake e triagem operacional | Sem diagnostico definitivo ou prescricao |
| Viewer | Leitura administrativa limitada | Sem acoes sensiveis |
| Support admin interno | Suporte com justificativa, escopo e expiracao | Nao executa conduta clinica nem acessa bruto por padrao |
| Security admin interno | Investigacao minimizada e auditada | Acesso ao minimo necessario |

Roles operacionais e perfis clinicos sao controles diferentes. Implementacoes futuras devem avaliar ambos.

## Admin Dashboard Contract

O dashboard futuro deve reunir visoes tenant-scoped:

- overview operacional da organizacao;
- dados basicos da organizacao e status;
- usuarios, memberships, convites e roles;
- status de validacao de perfis clinicos;
- trial/billing e bloqueios, conforme Fase 6;
- readiness de WhatsApp, arquivos, IA, RAG e FarmacoVet, sem providers reais;
- audit logs e operational logs minimizados;
- suporte interno e sessoes de acesso;
- configuracoes sensiveis com auditoria;
- exportacao futura redigida.

Campos conceituais de overview:

- `organization_id`;
- `organization_status`;
- `billing_state`;
- `trial_status`;
- `member_count`;
- `pending_validation_count`;
- `clinical_case_count`;
- `file_count`;
- `audit_event_count`;
- `last_activity_at`;
- `risk_flags`;
- `support_access_status`;
- `correlation_id`.

### Dashboard Read Decision

Entradas aceitas no contrato:

- `actor_user_id` resolvido no servidor;
- `actor_membership` resolvido no servidor;
- `target_organization_id` resolvido por rota confiavel ou recurso persistido;
- `requested_sections`;
- `filters`;
- `pagination`;
- `correlation_id`.

Saida permitida:

- status da organizacao;
- readiness operacional de billing, WhatsApp, files, IA, RAG, FarmacoVet e
  audit;
- contadores e timestamps minimizados;
- flags de risco como codigos;
- status de suporte do tenant atual;
- links conceituais para telas futuras, sem URL real de provider/storage.

Saida proibida:

- narrativa clinica, prompt, resposta de modelo, tool trace ou deliberacao;
- arquivo, imagem, audio, PDF, OCR, transcricao, laudo ou documento;
- payload bruto de provider;
- payment method, card, payer document ou webhook bruto;
- URL temporaria real, object key, bucket, path ou storage provider real;
- dados de outro tenant ou sinal de que outro tenant existe.

## Organizations

Organizacoes devem ser a fronteira principal de dados privados.

Regras:

- toda leitura administrativa privada exige `organization_id` derivado no servidor;
- client nao decide tenant scope;
- organizacao suspensa ou bloqueada nao libera novas interacoes clinicas;
- historico autorizado pode continuar read-only conforme politica;
- configuracoes sensiveis geram auditoria;
- erros nao revelam existencia de tenant estrangeiro;
- listagem cross-tenant e interna apenas para roles internos explicitamente autorizados, com justificativa e filtros.

Estados conceituais:

- `active`;
- `trialing`;
- `trial_expired`;
- `billing_blocked`;
- `suspended`;
- `security_review`;
- `pending_setup`;
- `archived_future`.

## Users, Memberships and Roles

Entidades conceituais:

- `User`;
- `OrganizationMembership`;
- `RoleAssignment`;
- `ClinicalProfile`;
- `SupportAccessSession`;

Membership deve carregar:

- `organization_id`;
- `user_id`;
- `role`;
- `membership_status`;
- `profile_type`;
- `profile_validation_status`;
- `invited_by_user_id`;
- `created_at`;
- `updated_at`;
- `last_seen_at`;

Role changes devem:

- exigir ator autorizado;
- validar tenant scope;
- impedir auto-escalation insegura;
- registrar role anterior e nova em metadata redigida;
- nao alterar perfil clinico automaticamente;
- gerar audit event.

## Role and Permission Matrix

| Capability | owner | admin | manager | member | viewer | support_admin |
| --- | --- | --- | --- | --- | --- | --- |
| View tenant overview | Yes | Yes | Yes | Limited | Limited | Scoped only |
| Manage organization settings | Yes | Limited | No | No | No | Scoped only |
| Invite members | Yes | Yes | Limited future | No | No | No |
| Change roles | Yes | Limited | No | No | No | No |
| View audit logs | Yes | Yes | Limited future | No | Limited future | Scoped only |
| View operational logs | Yes | Yes | Limited future | No | No | Scoped only |
| Request export future | Yes | Limited | No | No | No | Scoped only |
| Open support access | No | No | No | No | No | Requires approval/session |
| Execute clinical AI | By clinical profile | By clinical profile | By clinical profile | By clinical profile | No | No by default |

`Yes` significa elegivel por role, nao permissao absoluta. Billing/trial, perfil clinico, compliance, finalidade, tenant scope e safety ainda podem bloquear.

## Audit Log Contract

Audit logs devem ser tenant-scoped por padrao, append-only por padrao e minimizados.

Campos minimos:

- `audit_event_id`;
- `organization_id`;
- `actor_user_id`;
- `actor_role`;
- `action`;
- `target_type`;
- `target_id`;
- `outcome`;
- `reason_code`;
- `correlation_id`;
- `occurred_at`;
- `request_channel`;
- `metadata_redacted`;

Actions iniciais:

- `admin_dashboard_viewed`;
- `organization_viewed`;
- `organization_settings_changed_future`;
- `member_invited_future`;
- `member_role_changed_future`;
- `member_suspended_future`;
- `clinical_profile_status_viewed`;
- `audit_log_viewed`;
- `audit_log_filter_applied`;
- `operational_log_viewed`;
- `support_access_requested`;
- `support_access_opened`;
- `support_access_closed`;
- `support_access_denied`;
- `clinical_history_metadata_viewed`;
- `clinical_history_content_blocked`;
- `export_requested_future`;
- `export_redacted_future`;
- `cross_tenant_admin_denied`;

Read actions adicionais para hardening pos-Fase 8:

- `admin_dashboard_read_allowed`;
- `admin_dashboard_read_denied`;
- `audit_read_allowed`;
- `audit_read_denied`;
- `audit_filter_applied_redacted`;
- `support_access_expired`;
- `support_access_viewed_redacted`;
- `export_manifest_requested_future`;
- `export_manifest_denied`;
- `export_manifest_expired_future`;

Metadata permitida por padrao:

- `reasonCode`;
- `outcome`;
- `oldRole`;
- `newRole`;
- `profileType`;
- `validationStatus`;
- `organizationStatus`;
- `billingState`;
- `trialStatus`;
- `filterKeys`;
- `resultCount`;
- `supportReasonCode`;
- `supportSessionId`;
- `resourceStatus`;
- `riskTriggerCode`;
- `redactionApplied`;

Metadata proibida em qualquer audit/admin/log:

- texto clinico bruto, mensagem completa, resposta final, prompt, trace ou
  output de modelo;
- conteudo, caption, OCR, transcricao, imagem, audio, PDF, exame, laudo ou
  documento;
- payload bruto de WhatsApp, Mercado Pago, auth, storage, LLM, embeddings,
  vector DB, observability ou suporte;
- token, cookie, JWT, senha, one-time code, assinatura, segredo ou API key;
- URL temporaria, object key, bucket, path, CDN URL ou provider storage ref real;
- card, payer document, endereco, metodo de pagamento ou webhook bruto;
- tenant estrangeiro, nome, id, contagem, atributo ou existencia.

## Operational Log Contract

Operational logs devem ajudar diagnostico sem armazenar dados sensiveis.

Campos minimos:

- `log_event_id`;
- `organization_id` quando tenant-scoped;
- `level`;
- `module`;
- `event_name`;
- `outcome`;
- `reason_code`;
- `correlation_id`;
- `request_id`;
- `duration_ms`;
- `retry_count`;
- `occurred_at`;
- `metadata_redacted`;

Operational logs nao substituem audit logs. Acoes sensiveis precisam de auditoria mesmo quando tambem geram log tecnico.

## Filters

Filtros futuros devem ser aplicados no servidor.

Filtros permitidos:

- `organization_id` derivado;
- `from` e `to`;
- `module`;
- `action`;
- `event_name`;
- `actor_user_id`;
- `actor_role`;
- `target_type`;
- `target_id`;
- `outcome`;
- `severity`;
- `reason_code`;
- `correlation_id`;
- `request_channel`;
- `profile_type`;
- `support_session_id`;

Regras:

- tenant scope nao pode ser removido por filtro;
- busca textual livre nao acessa texto clinico bruto;
- filtros aplicados devem ser auditados em leitura sensivel;
- resultados devem ser paginados;
- erro deve ser generico em acesso cross-tenant;
- exportacao futura reaplica filtros e permissoes.

## Clinical History Metadata

Historico clinico administrativo deve ser metadata-first.

Permitido:

- `case_id`;
- `conversation_id`;
- `channel`;
- `created_at`;
- `last_activity_at`;
- `status`;
- `message_count`;
- `file_count`;
- `risk_level`;
- `risk_trigger_code`;
- `safety_decision`;
- `source_types`;
- `blocked_reason`;
- `assigned_user_id`;
- `correlation_id`.

Proibido:

- texto clinico bruto;
- mensagem completa;
- resposta final completa;
- prompt completo;
- deliberacao de agente;
- imagem, audio, PDF, exame ou laudo;
- payload bruto de WhatsApp ou provider;
- dado identificavel sem finalidade clara.

Abrir conteudo bruto no futuro exige spec propria, permissao granular, justificativa, consentimento/finalidade, mascaramento, auditoria e revisao LGPD/clinica.

## Support Access

`SupportAccessSession` futuro deve ter:

- `support_session_id`;
- `support_actor_user_id`;
- `organization_id`;
- `approved_by_user_id` quando aplicavel;
- `reason_code`;
- `scope`;
- `allowed_modules`;
- `starts_at`;
- `expires_at`;
- `closed_at`;
- `status`;
- `correlation_id`;

Regras:

- sem sessao aprovada, suporte interno nao acessa tenant;
- sessao deve expirar automaticamente;
- escopo deve limitar organizacao, modulo e acao;
- toda abertura, leitura sensivel e fechamento deve ser auditado;
- break-glass exige action propria, severidade alta e revisao posterior;
- suporte nao pode executar IA clinica, RAG, FarmacoVet ou export bruto por padrao.

### Support Grant Decision

A decisao de suporte deve retornar uma destas disposicoes:

- `support_grant_required`;
- `support_grant_allowed_redacted`;
- `support_grant_denied`;
- `support_grant_expired`;
- `support_grant_wrong_tenant`;
- `support_grant_wrong_scope`;
- `support_break_glass_review_required`.

Qualquer disposicao diferente de allowed deve falhar fechada. A mensagem de erro
deve ser generica e nao pode confirmar tenant, usuario, arquivo, evento,
pagamento, conversa ou recurso estrangeiro.

## Future Export

Exportacao futura deve ser redigida por padrao.

Tipos conceituais:

- `audit_log_export_redacted`;
- `operational_log_export_redacted`;
- `organization_summary_export`;
- `user_role_export`;
- `clinical_history_metadata_export`;

Nao permitido nesta fase:

- exportacao real;
- arquivo real;
- conteudo clinico bruto;
- prompts completos;
- payload bruto de provider;
- segredos;
- dados de outro tenant.

Requisitos futuros:

- autorizacao por role e tenant;
- justificativa e finalidade;
- filtros registrados;
- redaction obrigatoria por tipo;
- expiracao de arquivo;
- download auditado;
- trilha de quem solicitou, aprovou, gerou, baixou e expirou.

Contrato de manifesto futuro:

- `export_request_id`;
- `requester_user_id`;
- `organization_id` derivado no servidor;
- `export_type`;
- `purpose_code`;
- `filters_redacted`;
- `redaction_profile`;
- `resource_families`;
- `expires_at`;
- `status`;
- `correlation_id`;
- `audit_event_ids`;

Nao existe nesta fase:

- storage provider;
- bucket;
- object key;
- signed URL;
- download URL;
- byte stream;
- arquivo real;
- job em fila real;
- provider SDK;
- dado real exportado.

## Error and Disposition Model

Disposicoes iniciais:

- `admin_access_allowed`;
- `admin_access_denied`;
- `admin_cross_tenant_denied`;
- `role_change_allowed_future`;
- `role_change_denied`;
- `audit_read_allowed`;
- `audit_read_denied`;
- `audit_filter_applied`;
- `operational_log_read_allowed`;
- `support_access_requested`;
- `support_access_allowed`;
- `support_access_denied`;
- `support_access_expired`;
- `clinical_history_metadata_allowed`;
- `clinical_history_raw_content_blocked`;
- `export_requested_future`;
- `export_denied`;
- `redaction_required`;

## Non-Goals

Esta feature nao:

- implementa codigo;
- conecta banco real;
- cria migration;
- conecta auth provider real;
- cria sessoes reais;
- chama APIs externas;
- conecta WhatsApp, Mercado Pago, storage, filas, LLM, embeddings ou vector DB;
- cria logs reais ou audit events reais;
- cria exportacao real;
- usa dados reais;
- libera conteudo clinico bruto;
- altera regras clinicas, billing, WhatsApp, RAG, FarmacoVet ou IA.

## Tasks

1. Aprovar contrato do admin dashboard provider-free.
2. Aprovar matriz de roles operacionais e separacao de perfil clinico.
3. Aprovar registry inicial de audit actions e target types.
4. Aprovar allow-list de metadata redigida.
5. Aprovar filtros tenant-safe e paginacao.
6. Aprovar support access session com justificativa, escopo e expiracao.
7. Aprovar politica de historico clinico metadata-only.
8. Aprovar exportacao futura redigida e auditada.
9. Criar testes futuros para cross-tenant denial, redaction, support access e audit filters.
10. Revisar com security/LGPD antes de qualquer dado real ou provider real.
