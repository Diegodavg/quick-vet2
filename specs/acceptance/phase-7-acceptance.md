# Acceptance - Phase 7 Admin Dashboard, Logs and Audit

## General

- Phase 7-A nasceu como documentacao/specification; marcos pos-Fase 8 podem
  criar contratos TypeScript e testes unitarios provider-free sem desbloquear
  runtime real.
- Nenhum banco real, migration, auth provider real, sessao real, API externa, provider real, storage, fila, WhatsApp, Mercado Pago, LLM, embeddings ou vector DB e conectado.
- Nenhum usuario, organizacao, role, log, audit event, export ou arquivo real e criado.
- Nenhum dado real de tutor, animal, paciente, exame, imagem, audio, PDF, pagamento, WhatsApp ou documento e usado.
- O escopo preserva apoio clinico/triagem apenas, sem diagnostico definitivo e sem prescricao autonoma.

## Post-Phase 8 Hardening Acceptance

- O hardening admin/audit permanece provider-free.
- Contratos TypeScript e testes unitarios provider-free podem ser criados.
- Nenhum endpoint, worker, migration, provider SDK, credencial,
  storage, URL, arquivo real, observability sink ou suporte real e criado.
- Dashboard admin, audit read, support access e export futuro possuem contratos
  provider-free documentados.
- Todo contrato exige tenant scope derivado server-side.
- Client-provided `organization_id`, role, support scope, filter ou export target
  nao e autoridade.
- Filtros sao server-side e nao removem tenant scope.
- Todas as projecoes administrativas e de auditoria sao redigidas por padrao.
- Logs e auditoria usam allow-list de metadata, reason codes e correlation ids.
- Admin operacional, billing, audit reader, support e security continuam
  separados de autoridade clinica.
- Suporte interno exige justificativa, tenant alvo, escopo, expiracao e auditoria
  append-only.
- Export futuro e redigido por padrao e nao cria arquivo, storage object, bucket,
  object key, signed URL, download URL, provider job ou byte stream real.
- Testes unitarios devem cobrir tenant scope, bloqueio cross-tenant,
  justificativa/expiracao de suporte, separacao entre admin e autoridade
  clinica, export futuro bloqueado e metadata segura.

## Safe Metadata Central Helper Acceptance

- O marco Safe Metadata Central Helper permanece provider-free: os slices atuais
  implementam helper compartilhado, integracao de auditoria, billing, quality,
  files e WhatsApp, e testes unitarios, sem provider real, banco, storage, fila,
  observabilidade ou dados reais.
- `docs/architecture/safe-metadata-redaction.md` documenta perfis de redaction
  e allow-list para logs, auditoria, admin projection, audit read, suporte,
  WhatsApp, files, billing, RAG, AI/agents, qualidade e export futuro.
- A adocao completa futura deve exigir `redaction_profile`, `redaction_version`,
  `event_family`, action/event allow-listed, outcome, reason code,
  correlation id e tenant scope quando aplicavel.
- Evento tenant-scoped sem `organization_id` confiavel falha fechado.
- `organization_id`, role, support scope, billing status, provider status,
  filter, export target ou autoridade clinica vindos do cliente nao sao fonte de
  autoridade.
- Perfil desconhecido, familia de evento desconhecida ou metadata key
  desconhecida em caminho sensivel falha fechado.
- Logs e auditoria devem usar somente campos allow-listed, reason codes,
  contadores, hashes escopados, buckets, flags e ids seguros.
- Dados proibidos incluem texto clinico bruto, prompt, model output, tool trace,
  chunks RAG, embeddings, midia, PDF, laudo, OCR, transcricao, filename livre,
  URL, path, bucket, object key, provider payload bruto, header, assinatura,
  token, cookie, segredo, dado de pagamento e detalhe cross-tenant estrangeiro.
- WhatsApp registra somente provider/profile, message id hash, idempotency hash,
  media family, size bucket, status e signature state; numero, nome, mensagem,
  caption, header, signature value e payload bruto ficam proibidos.
- WhatsApp usa o helper central para produzir `metadataRedacted` em ingestion e
  webhook security, redigindo token/URL/assinatura mesmo quando tentarem entrar
  por chave permitida.
- Files registra somente file id, kind, mime family, size bucket, lifecycle,
  consent/purpose flags, retention/deletion codes e URL contract state; bytes,
  URL, path, object key, filename livre, OCR/transcricao e preview ficam
  proibidos.
- Files usa o helper central para produzir `metadataRedacted` em upload/intake,
  access/download/delete, mantendo object key, URL, nome original, base64, token
  e conteudo bruto fora da projecao persistivel.
- Billing registra provider, event id hash, status/plano seguro,
  duplicate/stale flags e trial counters; payer data, checkout URL, payment
  details, webhook secret e payload bruto ficam proibidos.
- Billing usa o helper central para redigir valores inseguros mesmo em chaves
  permitidas, como URL de checkout ou token em campo de outcome/status.
- RAG registra source type, source id hash, collection scope, evidence class,
  citation count e permission outcome; query text, chunk text, private document
  content, embedding e prompt injection text ficam proibidos.
- RAG clinico usa o helper central para produzir `metadataRedacted` no safe log
  provider-free, expondo somente status, contagens, outcome de source policy e
  buckets de evidencia; pergunta, termos de busca, chunks, excerpts, findings,
  URL de fonte e document id privado ficam fora da projecao persistivel.
- AI Coordinator usa o helper central para produzir `metadataRedacted` na
  auditoria segura provider-free, expondo somente decisao, canal, tipo,
  contagens, intencao, risco, rota, agentes planejados, disclaimers e familias
  de fonte; texto clinico bruto, draft final, model output, tool trace, prompt
  e texto de dose/protocolo ficam proibidos.
- FarmacoVet, triagem, diagnostico e compliance usam o helper central para
  produzir `metadataRedacted` nos safe logs provider-free, expondo somente
  outcome/mode/classification, contagens, codigos primarios e flags
  provider-free; sintomas, resumo clinico, achados, medicamentos, dose,
  protocolo, prescription text, field names, draft final, model output e tool
  trace ficam proibidos.
- Admin dashboard, admin decisions, support access, cross-tenant blocks and
  future export contracts usam `metadataRedacted` provider-free com
  `governance_surface_safe`, expondo somente surface, action, permissao, outcome,
  reason codes, contagens, flags e estado de runtime provider-free.
- Audit read decisions e projections usam `metadataRedacted` provider-free com
  contagens de projection/filtros, page limit, page walking, support grant
  status/scope count e flags que confirmam ausencia de raw payload, prompt,
  conteudo clinico, pagamento, segredo, URL, provider, banco e dado real.
- Leitura de registro persistido deve passar por `projectAuditReadRecord` ou
  contrato equivalente que reaplique redaction no tempo de leitura antes de
  expor `metadataRedacted`.
- Ticket de suporte nao pode ser persistido como texto livre em metadata de
  admin/audit; ate existir hash tenant-scoped aprovado, o contrato provider-free
  usa apenas `supportTicketIdPresent`.
- Quality registra gate id, result, blocker codes, severity, provider-free flag
  e approval state; raw eval transcript, prompt, model output, provider
  credential e dado clinico real ficam proibidos.
- Quality usa o helper central para redigir token, URL, assinatura e segredo
  quando tentarem entrar em metadados de readiness.
- Audit read deve reaplicar projection redigida no momento da leitura, mesmo se
  o evento armazenado declarar `metadata_redacted=true`.
- Suporte interno deve passar por profile proprio com reason code, ticket hash,
  tenant alvo, scope, expiracao e auditoria; free text clinico/pagamento/provider
  fica proibido.
- Export futuro continua manifesto/contrato redigido, sem arquivo, storage
  object, bucket, object key, signed URL, download URL, byte stream, provider job
  ou dado real.
- Validacao final completa do primeiro slice deve ser registrada no relatorio
  operacional antes do commit.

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
- Audit read nao pode virar caminho de exportacao, suporte amplo ou busca
  cross-tenant.
- Audit read nao retorna raw provider payload, prompt, texto clinico, arquivo,
  pagamento, segredo, URL, path, bucket ou object key.

## Audit Read Provider-Free Next Milestone

- O marco de audit read permanece contrato/teste provider-free.
- Nenhum endpoint, audit store, provider, suporte real, storage, arquivo, URL,
  byte stream, job, dado real ou export real e criado.
- Tenant scope e derivado server-side antes de filtros, projection ou paginacao.
- Client-provided `organization_id`, role, support scope, cursor, offset,
  target tenant ou filter nao e autoridade.
- Filtros so reduzem o conjunto tenant-scoped e nao podem amplia-lo.
- Filtro de target exige mapeamento confiavel para o mesmo tenant antes de
  planejar linhas.
- Busca textual livre sobre texto clinico, prompt, arquivo, payload de provider,
  pagamento ou nota de suporte fica fora de escopo.
- Toda leitura possui page size default seguro, maximo de politica e ordenacao
  deterministica.
- Cursor/offset deve estar vinculado ao mesmo ator, tenant, filtros, sort e
  correlation context.
- Pagina sem limite, janela total ou page walking acima do threshold deve negar
  ou direcionar para contrato futuro de manifesto de export.
- Projection de audit read e allow-list redigida por familia de evento.
- Familia de evento desconhecida, metadata key desconhecida ou falha de redacao
  falha fechado ou retorna projection vazia segura.
- Read-time redaction revalida `metadata_redacted` antes de resposta.
- Suporte interno com grant ausente, expirado, fechado, wrong-tenant,
  wrong-scope, sem expiracao valida ou sem autorizacao exigida falha fechado
  antes de planejar linhas.
- Grant de suporte para billing/status ou dashboard/status nao permite audit
  read sem `audit.read_redacted`.
- Denials de suporte wrong-scope usam mensagem generica e reason code seguro,
  sem revelar recurso ou tenant estrangeiro.
- Export futuro continua manifesto/contrato: reaplica tenant scope, filtros,
  redaction profile e expiracao sem criar arquivo, storage object, object key,
  signed URL, download URL, byte stream, provider job ou dado real.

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
- Limites de paginacao devem impedir audit read sem limite ou exportacao
  implicita.
- Filtros sensiveis devem ser auditados por chaves/codigos seguros, nao valores
  brutos sensiveis.

## Audit Read Cursor Binding

- Cursor de audit read deve ser opaco para o cliente e nao deve aparecer cru em
  decision, query contract, metadata, logs ou projection.
- Cursor aceito deve estar vinculado ao mesmo tenant, ator, correlation id,
  filtros normalizados, projection e order deterministicos.
- Cursor malformado deve falhar fechado antes de query/projection.
- Cursor reutilizado com outro filtro, ator, tenant, projection, order ou
  correlation id deve falhar fechado antes de query/projection.
- Metadata segura pode expor apenas estado minimizado do cursor:
  `cursorRequested`, `cursorValid`, `cursorOutcome` e `cursorBound`.
- Query contract pode expor somente hash tenant-scoped do cursor, nunca envelope
  ou conteudo decodificado.
- A implementacao atual e provider-free; salt real, signing production-ready,
  rotacao e storage de segredo exigem ADR/spec antes de endpoint real. O gate
  provider-free de salt readiness deve negar producao enquanto houver salt
  placeholder, manager desconhecido ou politica de rotacao ausente.
- Endpoint ou repository futuro de admin/audit deve validar safe surface
  contract antes de retornar ou persistir payload. Payload cru, IDs crus de
  RAG, provider payload, prompt, URL, segredo, flags de provider runtime e
  ausencia de tenant/correlation devem falhar fechado.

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
- Suporte sem grant ativo, expirado, wrong-tenant, wrong-scope ou sem autorizacao
  falha fechado.
- Toda visualizacao sensivel por suporte deve gerar audit event minimizado.
- Justificativa de suporte usa reason code e ticket hash; free text clinico,
  pagamento, provider payload ou documento bruto continua proibido.

## Future Export

- Exportacao futura esta documentada, mas nao implementada.
- Export administrativo deve ser redigido por padrao.
- Export deve reaplicar tenant scope, filtros, permissoes e finalidade.
- Arquivos futuros de export devem expirar e download deve ser auditado.
- Export nao pode incluir segredos, tokens, payload bruto de provider, prompts completos, conteudo clinico bruto ou dados de outro tenant.
- Export clinico bruto exige spec propria e revisao LGPD/clinica.
- Export futuro nesta fase e apenas manifesto/contrato.
- Export futuro nao cria storage real, provider job, URL temporaria, download URL
  ou arquivo real.
- Export deve registrar request, create, download e expiry como eventos futuros
  auditaveis, mas sem executar nenhum deles nesta entrega.

## Non-Goals Enforcement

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
- Relatorio e review pos-Fase 8 de admin/audit registram limites, riscos,
  comandos executados e proximos passos.
- Safe Metadata Central Helper possui helper provider-free compartilhado,
  integracao inicial de auditoria, billing, quality, files e WhatsApp, testes
  unitarios, arquitetura, ADR, aceite, registro operacional e review de
  seguranca documentados.
- Hash tenant-scoped e cursor seguro de audit read possuem contratos
  provider-free, testes unitarios e documentacao de aceite.
