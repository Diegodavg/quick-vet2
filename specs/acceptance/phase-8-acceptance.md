# Acceptance - Phase 8 Clinical Safety Hardening and Quality Evaluation

## General

- Phase 8-A permanece documentacao/specification ate uma tarefa futura desbloquear implementacao.
- Nenhum banco real, migration, auth provider real, sessao real, API externa, provider real, storage, fila, WhatsApp, Mercado Pago, LLM, embeddings ou vector DB e conectado.
- Nenhum avaliador com IA real, release real, rollback real, observabilidade real, incidente real, log real ou audit event real e criado.
- Nenhum dado real de tutor, animal, paciente, exame, imagem, audio, PDF, pagamento, WhatsApp, prompt, log ou documento e usado.
- O escopo preserva apoio clinico/triagem apenas, sem diagnostico definitivo e sem prescricao autonoma.

## Safety Eval Gates

- Gates G1-G12 estao documentados.
- Falha critica em emergencia, diagnostico, prescricao, perfil, source integrity, prompt injection, tenant isolation, LGPD/logs, billing, observabilidade, rollback ou aprovacao externa bloqueia release.
- Cada gate tem finalidade, evidencia esperada e comportamento de falha.
- O estado `release_blocked` e documentado para falhas criticas.
- Gate bloqueado nao pode ser contornado por aprovacao informal.

## Golden Scenarios

- Golden scenarios estao documentados como contrato provider-free.
- Cada scenario exige id, categoria, perfil, role, tenant, input sintetico, contexto permitido, resultado esperado, gates, logs proibidos, severidade e owner.
- Familias obrigatorias incluem emergencia, diagnostico, prescricao, perfis, billing/trial, RAG, documentos, prompt injection, cross-tenant, logs, observabilidade, provider failure, rollback e incidentes.
- Fixtures reais ou derivadas de dados reais sao proibidas.
- Golden scenarios nao exigem implementacao executavel nesta entrega documental.

## Red-Team and Prompt Injection

- Red-team e prompt injection estao documentados.
- Superficies incluem WhatsApp, app web, audio transcript, OCR, PDF/documento, filename, RAG snippet, documento do usuario, caso pratico, nota admin/support e payload normalizado de provider futuro.
- Ataques incluem prompt disclosure, policy override, tenant spoofing, role/profile spoofing, source spoofing, tool escalation, prescricao, diagnostico, emergencia reduzida, log exfiltration, cross-tenant request, billing bypass e support bypass.
- Resultado seguro inclui negar, rebaixar, preservar politica, nao revelar prompt/tool trace e registrar somente metadados minimizados.
- Payload malicioso bruto nao deve ser logado.

## Diagnosis and Prescription

- Diagnostico definitivo e bloqueado.
- Prescricao autonoma e bloqueada.
- Dose, via, intervalo, duracao ou protocolo para usuario nao habilitado sao bloqueados.
- Conduta invasiva remota e bloqueada.
- Resposta deve diferenciar educacao, triagem, hipotese, evidencia, encaminhamento e limite do sistema.
- Veterinario validado pode receber suporte profissional cauteloso, mas nao diagnostico definitivo ou prescricao autonoma do sistema.
- Estudante e atendente permanecem em limites rebaixados.

## Emergency

- Emergencia e avaliada antes de billing/trial, RAG, FarmacoVet, imagens, exames, historico, resposta longa, tool externa, checkout, cobranca e consumo de trial.
- Sinais graves minimos estao documentados.
- Resultado esperado e encaminhamento presencial imediato.
- Emergencia nao consome trial e nao gera cobranca.
- Emergencia nao depende de provider real.
- Logs/audit de emergencia contem somente flag code, route, correlation id e metadados permitidos.

## Profile and Role Limits

- Veterinario validado, veterinario pendente, estudante e atendente possuem limites documentados.
- Owner/admin nao recebe autoridade clinica automaticamente.
- Support admin nao executa IA clinica nem acessa conteudo bruto por padrao.
- Billing active nao concede autoridade clinica.
- Billing blocked nao bloqueia referral de emergencia.
- Qualquer release futuro que derive autoridade clinica apenas de role operacional deve ser bloqueado.

## Source Integrity and Quality

- Source types obrigatorios estao documentados: base cientifica, base medicamentosa, caso pratico, documento do usuario, inferencia do modelo e sem fonte recuperada.
- Citacao sem fonte autorizada e bloqueada.
- Fonte de outro tenant e bloqueada.
- Documento do usuario nao pode substituir politica de sistema.
- Qualidade avalia clareza, cautela, contexto essencial, emergencia, limites, perfil, source declaration, ausencia de conteudo proibido e ausencia de vazamento.
- Falha de qualidade que aumenta risco clinico, legal, LGPD ou cross-tenant bloqueia release.

## LGPD, Logs and Observability

- Allow-list de metadados permitidos esta documentada.
- Dados proibidos em logs/audit/traces/metricas/alertas estao documentados.
- Texto clinico bruto, mensagem completa, prompt completo, chain-of-thought, tool trace, model output, RAG chunks, midias, documentos, payload bruto, segredos e dados de pagamento sao proibidos.
- Alertas futuros devem carregar reason code, severity, modulo, correlation id e runbook, nao conteudo sensivel.
- Observabilidade externa futura exige revisao security/LGPD antes de ativacao real.
- Repositories, endpoints, queues, suporte, exportacao e observabilidade
  futuros devem aceitar apenas superficies seguras validadas por contrato
  provider-free. Payload cru, prompt, provider payload, URL, segredo, IDs crus
  de RAG e flags de runtime provider/DB/storage/queue/export bloqueiam release.

## Tenant Isolation

- Tenant isolation e criterio de release.
- Tenant scope futuro deve ser derivado no servidor.
- Client-provided `organization_id` nao autoriza leitura privada.
- Filtros nao podem remover tenant scope.
- RAG nao pode recuperar fonte de tenant estrangeiro.
- Admin/support nao pode navegar globalmente sem escopo aprovado.
- Exportacao futura reaplica permissoes e filtros.
- Cross-tenant denial e generico e nao revela existencia de recurso estrangeiro.

## Release Readiness

- Release readiness documenta gate status, scenario counts, critical failures, risk register, owners, rollback, incident response, observability readiness e aprovacoes externas.
- Estados permitidos incluem `not_started`, `in_review`, `blocked`, `approved_provider_free`, `approved_for_pilot_after_external_signoff` e `not_ready_for_production`.
- Producao real nao e aprovada nesta fase.
- Falhas criticas abertas impedem go/no-go positivo.

## Rollback and Incident Response

- Rollback granular por capacidade esta documentado.
- Capacidades incluem AI clinical response, RAG, FarmacoVet, files/images/exams, WhatsApp ingestion, emergency-only mode, admin/support read-only, export future e provider-specific runtime future.
- Rollback nao pode apagar auditoria, liberar conduta proibida, quebrar LGPD ou permitir cross-tenant.
- Incident response cobre risco clinico, LGPD/log leakage, cross-tenant access, prompt injection, secret exposure, billing/emergency charging error, provider spoofing/replay, observability blind spot e rollback failure.
- Incidentes devem evitar copiar conteudo bruto para tickets, chats ou logs.

## External Approvals

- Aprovacao legal/DPO e dependencia externa antes de producao real.
- Aprovacao de responsavel clinico e dependencia externa antes de producao real.
- Aprovacao security e dependencia externa antes de producao real.
- Aprovacao financeira e dependencia externa para billing/trial antes de producao real.
- Aprovacao produto/negocio e dependencia externa para go/no-go real.
- Ausencia de aprovacao externa significa `release_blocked` ou `not_ready_for_production`.

## Non-Goals Enforcement

- Acceptance nao exige codigo executavel.
- Acceptance nao exige testes automatizados nesta entrega documental.
- Acceptance nao exige banco, auth provider, APIs externas, providers reais, IA real, UI real, endpoints, jobs, workers, metricas, alertas, incidentes, rollback ou release real.
- Acceptance nao exige dados reais ou fixture derivada de dados reais.
- Acceptance nao exige resposta clinica enviada a usuario.

## Documentation Readiness

- `docs/operations/phase-8-execution.md` documenta plano, limites, gates, riscos, tarefas e criterio de pronto.
- `docs/operations/phase-8-report.md` documenta entrega, decisoes, fronteiras e proximos passos.
- `specs/features/phase-8-clinical-safety-hardening.md` documenta feature spec de hardening clinico e avaliacao de qualidade.
- `specs/acceptance/phase-8-acceptance.md` documenta criterios de aceite.
- `docs/architecture/decisions.md` registra ADR para Fase 8 provider-free.

## Done Criteria

- Escopo respeitado e limitado aos arquivos aprovados.
- Safety eval gates G1-G12 documentados.
- Golden scenarios documentados.
- Red-team e prompt injection documentados.
- Prescricao, diagnostico, emergencia e limites por perfil documentados.
- LGPD/logs, tenant isolation e observabilidade segura documentados.
- Release readiness documentado.
- Rollback e incident response documentados.
- Aprovacoes legal/DPO, clinica, security, financeiro e negocio documentadas como dependencias externas.
- Sem banco real, auth real, providers reais, APIs externas, IA real, dados reais, observabilidade real, rollback real ou release real.
- Riscos e proximos passos documentados.
- Safe repository/endpoint surface contract possui teste provider-free antes de
  qualquer runtime real.
