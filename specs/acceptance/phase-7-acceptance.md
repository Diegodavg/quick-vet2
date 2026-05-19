# Acceptance - Phase 7 Admin Dashboard, Logs and Audit

## General

- Phase 7-A permanece documentacao/specification ate uma tarefa futura desbloquear implementacao.
- Nenhum banco real, migration, auth provider real, sessao real, API externa, provider real, storage, fila, WhatsApp, Mercado Pago, LLM, embeddings ou vector DB e conectado.
- Nenhum usuario, organizacao, role, log, audit event, export ou arquivo real e criado.
- Nenhum dado real de tutor, animal, paciente, exame, imagem, audio, PDF, pagamento, WhatsApp ou documento e usado.
- O escopo preserva apoio clinico/triagem apenas, sem diagnostico definitivo e sem prescricao autonoma.

## Admin Dashboard

- Dashboard administrativo provider-free esta documentado.
- Areas de overview, organizacoes, usuarios, roles, perfis clinicos, billing/trial, WhatsApp readiness, arquivos/historico, audit logs, operational logs, suporte e configuracoes estao documentadas.
- Dashboard nao depende de banco real, auth real, API externa ou provider real.
- Dashboard nao exibe conteudo clinico bruto por padrao.
- Dashboard nao decide acesso clinico sozinho.

## Organizations and Tenant Isolation

- Organizacao e a fronteira principal de dados privados.
- Toda leitura administrativa privada exige tenant scope derivado no servidor em implementacao futura.
- Cliente nao pode decidir `organization_id`.
- Filtros nao podem remover tenant scope.
- Erros de acesso cross-tenant nao revelam existencia de outro tenant ou recurso.
- Logs, auditoria, suporte e exportacao futura preservam segregacao por organizacao.

## Users, Memberships and Roles

- Usuarios, memberships, roles e status de membership estao documentados.
- Roles operacionais iniciais estao documentadas: owner, admin, manager, member, viewer, support_admin e security_admin.
- Perfis clinicos permanecem separados de roles operacionais.
- Owner/admin nao recebe autoridade clinica automaticamente.
- Support admin nao executa conduta clinica, IA, RAG ou FarmacoVet por padrao.
- Mudanca futura de role exige autorizacao, tenant scope e audit event.

## Audit Logs

- Audit logs provider-free estao documentados.
- Audit logs devem ser append-only por padrao.
- Eventos tenant-scoped exigem `organization_id`.
- Actions iniciais de admin, organizacao, usuario, role, audit read, support access, clinical history metadata e export futura estao documentadas.
- Campos minimos incluem action, actor, target, outcome, reason code, correlation id, timestamp e metadata redigida.
- Leitura de audit logs deve ser tenant-scoped e auditada quando sensivel.

## Operational Logs

- Operational logs minimizados estao documentados.
- Operational logs nao substituem audit logs para acoes sensiveis.
- Logs permitidos incluem modulo, nivel, outcome, reason code, correlation id, request id, duracao, retry count e metadata redigida.
- Logs nao registram texto clinico bruto, prompts completos, tool traces completos, respostas completas de modelo, midias, PDFs, documentos, payloads brutos, tokens, cookies, secrets ou dados de pagamento.
- Logs nao devem confirmar existencia de tenant estrangeiro.

## Filters

- Filtros tenant-safe estao documentados.
- Filtros cobrem data, modulo, action/event, actor, role, target, outcome, severity, reason code, correlation id, request channel, profile type e support session.
- Filtros sao server-side em implementacao futura.
- Filtros aplicados em auditoria sensivel tambem geram audit event minimizado.
- Busca textual livre nao pesquisa conteudo clinico bruto.
- Resultados devem ter paginacao e limites seguros.

## Clinical History Metadata

- Historico clinico administrativo sem conteudo bruto esta documentado.
- Metadados permitidos incluem case id, conversation id, canal, timestamps, status, contadores, risk code, safety decision, source types, blocked reason e correlation id.
- Conteudo bruto e bloqueado: narrativa clinica completa, mensagem completa, resposta completa, prompt, deliberacao de agentes, imagens, audios, PDFs, exames, laudos e payloads de provider.
- Qualquer abertura futura de conteudo bruto exige spec propria, permissao granular, justificativa, finalidade/consentimento, mascaramento, auditoria e revisao LGPD/clinica.

## Support and Internal Admin

- Suporte/admin interno provider-free esta documentado.
- Support admin nao acessa tenant automaticamente.
- Acesso futuro exige permissao explicita, justificativa, escopo temporal, tenant scope e audit event.
- Sessoes de suporte devem ter inicio, expiracao e fechamento auditados.
- Break-glass exige severidade alta, action propria e revisao posterior.
- Suporte nao pode exportar dados, executar IA clinica, RAG, FarmacoVet ou reprocessamento clinico sem spec aprovada.

## Future Export

- Exportacao futura esta documentada, mas nao implementada.
- Export administrativo deve ser redigido por padrao.
- Export deve reaplicar tenant scope, filtros, permissoes e finalidade.
- Arquivos futuros de export devem expirar e download deve ser auditado.
- Export nao pode incluir segredos, tokens, payload bruto de provider, prompts completos, conteudo clinico bruto ou dados de outro tenant.
- Export clinico bruto exige spec propria e revisao LGPD/clinica.

## Non-Goals Enforcement

- Acceptance nao exige codigo executavel.
- Acceptance nao exige testes automatizados nesta entrega documental.
- Acceptance nao exige banco, auth provider, APIs externas, providers reais, UI real, endpoints, jobs, workers ou export real.
- Acceptance nao exige dados reais ou fixture derivada de dados reais.
- Acceptance nao exige resposta clinica enviada a usuario.

## Documentation Readiness

- `docs/operations/phase-7-execution.md` documenta plano, limites, riscos, tarefas e criterio de pronto.
- `docs/operations/phase-7-report.md` documenta entrega, decisoes, fronteiras e proximos passos.
- `specs/features/phase-7-admin-audit-dashboard.md` documenta feature spec de admin dashboard/logs/auditoria.
- `specs/acceptance/phase-7-acceptance.md` documenta criterios de aceite.
- `docs/architecture/decisions.md` registra ADR curta para admin/auditoria provider-free.

## Done Criteria

- Escopo respeitado e limitado aos arquivos aprovados.
- Dashboard administrativo provider-free documentado.
- Organizacoes, usuarios, memberships e roles documentados.
- Separacao entre role operacional e perfil clinico documentada.
- Tenant isolation para dashboard, logs, suporte, filtros e exportacao documentado.
- Audit logs e operational logs minimizados documentados.
- Filtros tenant-safe documentados.
- Suporte/admin interno com justificativa, escopo e expiracao documentado.
- Historico clinico metadata-only documentado.
- Exportacao futura redigida e auditada documentada.
- Sem banco real, auth real, providers reais, APIs externas, dados reais ou export real.
- Riscos e proximos passos documentados.
