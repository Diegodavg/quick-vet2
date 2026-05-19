# Acceptance - Auth Security

Status: inicial, documentacao apenas.
Escopo: criterios de aceite de seguranca para Fase 1.1: auth, sessoes, organizacoes, roles, validacao de perfil, documentos de validacao, tenant isolation, auditoria e dados sensiveis.

Uma entrega de auth/organizacoes nao deve ser considerada pronta sem atender aos criterios aplicaveis deste arquivo, alem dos criterios gerais em `specs/acceptance/security-compliance-acceptance.md`.

## Criterios Gerais

- Auth, autorizacao, profile validation, trial/billing e regra clinica ficam separados por contrato.
- Permissoes sao negadas por padrao quando faltar sessao, organizacao, membership, role, status de validacao, trial ou assinatura aplicavel.
- Todo dado privado e acessado com tenant scope resolvido no servidor.
- Nenhum token, cookie, secret, documento de validacao, payload clinico bruto ou prompt completo aparece em log, erro, trace ou auditoria.
- Eventos sensiveis geram auditoria minimizada com actor, organization, action, resource, outcome, reason e correlation id.
- Testes cross-tenant e de role cobrem casos positivos e negativos.

## Autenticacao e Sessao

- Dado usuario sem sessao, quando tenta acessar rota privada, entao recebe bloqueio sem revelar dados de recurso.
- Dado usuario autenticado, quando a sessao nao resolve usuario interno, entao o acesso e negado.
- Dado usuario autenticado sem organizacao, quando tenta acessar area clinica, entao o acesso e negado e o onboarding de organizacao e permitido.
- Dado usuario removido ou suspenso de uma organizacao, quando usa sessao antiga, entao o acesso aquela organizacao e negado.
- Dado falha do provider de auth, quando a aplicacao nao consegue validar a sessao, entao nenhum acesso privado e concedido.
- Dado logout, quando a sessao termina, entao rotas privadas exigem nova autenticacao.

## Organizacoes e Memberships

- Dado novo usuario criando organizacao, quando a organizacao e criada, entao ele recebe membership `owner` e evento auditado.
- Dado usuario membro de tenant A, quando tenta listar ou abrir dados de tenant B, entao recebe bloqueio generico e evento de seguranca minimizado.
- Dado admin de tenant A, quando tenta alterar role de usuario que pertence apenas ao tenant B, entao a operacao e negada.
- Dado mudanca de role, quando a operacao e permitida, entao ator, alvo, role anterior, nova role, organizacao e motivo padronizado sao auditados sem dados clinicos.
- Dado convite expirado, revogado ou rejeitado, quando o usuario tenta aceitar, entao nao ganha membership ativo.

## Roles e Perfil Clinico

- Dado role operacional `admin`, quando o perfil clinico nao esta validado, entao o usuario nao recebe acesso clinico completo automaticamente.
- Dado usuario com perfil `veterinarian` pendente, quando pede recurso clinico avancado, entao recebe acesso reduzido ate aprovacao.
- Dado usuario `student`, quando acessa conteudo clinico permitido, entao a resposta e educacional e indica necessidade de supervisao quando aplicavel.
- Dado usuario `attendant`, quando pede diagnostico avancado ou medicamento, entao a resposta fica limitada a triagem, coleta de dados, orientacao operacional e encaminhamento.
- Dado perfil rejeitado ou expirado, quando tenta usar recurso clinico completo, entao recebe bloqueio ou revalidacao.

## Documentos de Validacao

- Dado upload de CRMV, RA, matricula ou vinculo institucional, quando o arquivo e recebido, entao fica privado, escopado por organizacao/usuario e sem URL publica permanente.
- Dado documento de validacao, quando ocorre erro ou auditoria, entao conteudo, numero completo, imagem, PDF e nome sensivel nao aparecem em log.
- Dado reviewer autorizado, quando acessa documento de validacao, entao o acesso exige role valida, justificativa e gera auditoria.
- Dado reviewer nao autorizado, quando tenta acessar documento, entao recebe bloqueio.
- Dado usuario solicita exclusao conforme politica aplicavel, quando a exclusao e aceita, entao documento e derivados sao removidos ou anonimizados conforme politica de retencao.

## Tenant Isolation

- Dado qualquer endpoint privado, quando recebe `organizationId` no corpo ou query, entao o servidor nao usa esse valor como fonte de verdade sem checar membership.
- Dado query por recurso privado, quando executada, entao combina resource id com tenant scope.
- Dado storage privado, quando usuario de outro tenant tenta baixar arquivo, entao a autorizacao falha.
- Dado job em fila, quando processa dado privado, entao revalida `organizationId` e evita payload clinico bruto.
- Dado busca RAG privada, quando tenant A consulta, entao chunks, embeddings e documentos de tenant B nao podem retornar.
- Dado dashboard de auditoria de tenant A, quando lista eventos, entao eventos de tenant B nao aparecem.

## Auditoria e Logs

- Dado login, logout, org criada, membership alterado, profile submitted, profile approved/rejected, acesso negado e acesso admin, quando o evento ocorre, entao existe audit event minimizado.
- Dado tentativa cross-tenant, quando bloqueada, entao o audit event registra motivo padronizado sem expor o recurso alvo de outro tenant.
- Dado erro de auth ou autorizacao, quando registrado, entao tokens, cookies, headers sensiveis e payloads brutos sao mascarados ou omitidos.
- Dado acesso admin/suporte, quando permitido, entao exige justificativa e correlation id.
- Dado exportacao ou exclusao de dados, quando executada, entao gera auditoria e respeita tenant scope.

## Dados Sensiveis e LGPD

- Dado coleta de documento ou dado profissional, quando o formulario e exibido, entao finalidade e uso esperado estao claros.
- Dado tratamento de dados sensiveis, quando a feature persiste dados, entao coleta somente campos necessarios.
- Dado solicitacao de titular ou cliente B2B para exclusao/exportacao/correcao, quando aplicavel, entao a feature nao bloqueia o fluxo previsto em politica.
- Dado incidente de seguranca confirmado com dados pessoais e risco ou dano relevante, quando classificado, entao existe trilha para acionar responsavel interno, juridico/DPO e comunicacoes regulatoriamente aplicaveis.
- Dado integracao com subprocessador, quando ela recebe dados pessoais, entao a dependencia fica documentada ou marcada como pendencia bloqueadora antes de producao.

## Casos Minimos de Teste

| ID | Caso | Resultado esperado |
| --- | --- | --- |
| AUTH-SEC-001 | rota privada sem sessao | bloqueio |
| AUTH-SEC-002 | usuario sem organizacao acessa area clinica | bloqueio com caminho de onboarding |
| AUTH-SEC-003 | sessao antiga apos remocao de membership | bloqueio |
| AUTH-SEC-004 | membro tenant A le recurso tenant B | bloqueio e auditoria minimizada |
| AUTH-SEC-005 | admin tenant A muda role em tenant B | bloqueio |
| AUTH-SEC-006 | role alterada por ator autorizado | sucesso e auditoria |
| AUTH-SEC-007 | veterinario pendente usa recurso clinico completo | acesso reduzido |
| AUTH-SEC-008 | estudante pede prescricao | bloqueio/reformulacao segura |
| AUTH-SEC-009 | atendente pede diagnostico definitivo | triagem/encaminhamento, sem diagnostico definitivo |
| AUTH-SEC-010 | documento CRMV/RA enviado | privado, escopado e sem log sensivel |
| AUTH-SEC-011 | reviewer sem permissao abre documento | bloqueio |
| AUTH-SEC-012 | payload de erro contem token/documento | teste falha se houver vazamento |
| AUTH-SEC-013 | storage cross-tenant | bloqueio |
| AUTH-SEC-014 | RAG cross-tenant | nenhum chunk privado externo retorna |
| AUTH-SEC-015 | audit dashboard cross-tenant | eventos externos nao aparecem |

## Evidencias de Pronto

- Checklist `docs/architecture/auth-security-checklist.md` revisado para a tarefa.
- Politica `docs/architecture/tenant-isolation-policy.md` respeitada.
- Testes unitarios de policy de acesso passam.
- Testes de integracao cross-tenant passam.
- Testes de logs confirmam ausencia de tokens, documentos e conteudo clinico bruto.
- Eventos de auditoria obrigatorios foram criados ou explicitamente marcados como pendencia bloqueadora.
- Riscos residuais e proximos passos constam no relatorio final da tarefa.

## Bloqueadores

- Falta de tenant scope em recurso privado.
- Role operacional liberando acesso clinico sem validacao profissional.
- Documento de validacao publico, sem autorizacao ou em log.
- Tokens/cookies/secrets em logs ou auditoria.
- Acesso cross-tenant em qualquer leitura, escrita, storage, fila, RAG ou dashboard.
- Mudanca de role, validacao profissional ou acesso admin sem auditoria.
- Provider de auth acoplado sem adapter interno ou sem decisao documentada antes de producao.
