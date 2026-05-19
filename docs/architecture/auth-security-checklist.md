# Auth Security Checklist

Status: inicial, documentacao apenas.
Escopo: Fase 1.1, autenticacao, sessoes, organizacoes, papeis, validacao de perfil, auditoria e dados sensiveis.
Responsavel conceitual: security-reviewer.

Este checklist deve ser usado antes de considerar pronta qualquer tarefa que toque auth, usuarios, organizacoes, memberships, profile validation, documentos de validacao ou logs de acesso.

## Principios

- Negar por padrao quando identidade, organizacao ativa, papel, status de validacao, trial ou assinatura nao puderem ser confirmados.
- Separar autenticacao, autorizacao, validacao profissional e regras clinicas.
- Nunca confiar em `organizationId`, `role`, `profileType` ou `validationStatus` vindos do cliente sem recomputar no servidor.
- Toda leitura e escrita de dado privado deve ser escopada por organizacao.
- Logs e auditoria devem registrar metadados suficientes sem conteudo clinico bruto.
- Documentos de validacao profissional devem ser tratados como dados sensiveis.

## Checklist de Provider de Auth

- [ ] Provider aprovado por ADR em `docs/architecture/decisions.md` antes de producao.
- [ ] Adapter interno definido para evitar acoplamento direto a Clerk, Supabase Auth ou Auth.js.
- [ ] IDs externos do provider tratados como identificadores opacos.
- [ ] Tokens, refresh tokens, cookies de sessao e webhooks de auth nunca aparecem em logs.
- [ ] Webhooks/eventos de auth possuem verificacao de autenticidade, idempotencia e auditoria.
- [ ] Falha do provider nao concede acesso por fallback permissivo.
- [ ] Fluxo de logout invalida sessao local e, quando aplicavel, sessao do provider.
- [ ] Plano para rotacao de secrets e webhook secrets documentado antes de producao.

## Checklist de Sessoes

- [ ] Sessao tem `userId` interno resolvido no servidor.
- [ ] Sessao nao carrega permissoes permanentes sem revalidacao server-side.
- [ ] Organizacao ativa e membership sao resolvidas no servidor a cada operacao sensivel.
- [ ] Troca de organizacao ativa exige membership valido.
- [ ] Sessao de usuario removido, suspenso ou sem membership valido perde acesso.
- [ ] Sessao de admin/suporte tem duracao mais restrita ou revalidacao reforcada quando viavel.
- [ ] Cookies usam flags seguras em producao: `HttpOnly`, `Secure`, `SameSite` apropriado e escopo minimo.
- [ ] Falha de sessao gera evento minimizado, sem token bruto.

## Checklist de Usuarios, Organizacoes e Memberships

- [ ] Usuario autenticado sem organizacao nao acessa area clinica.
- [ ] Criacao de organizacao define um owner inicial auditado.
- [ ] Membership possui `organizationId`, `userId`, `role`, `status`, `createdAt` e `updatedAt`.
- [ ] Roles operacionais sao distintas de perfil clinico declarado.
- [ ] Remocao ou suspensao de membership bloqueia acesso imediato.
- [ ] Mudanca de role exige ator autorizado dentro da mesma organizacao.
- [ ] Convites, aceite, rejeicao, expiracao e revogacao sao auditados.
- [ ] Uma organizacao nao consegue consultar membros, convites, billing, arquivos, conversas ou logs de outra.

## Checklist de Papeis e Perfis Clinicos

Roles operacionais iniciais:

- `owner`
- `admin`
- `veterinarian`
- `student`
- `attendant`
- `billing`
- `support`

Perfis clinicos iniciais:

- `veterinarian`
- `student`
- `attendant`

Validacoes obrigatorias:

- [ ] Role operacional nao substitui validacao clinica.
- [ ] Perfil clinico declarado nao e considerado aprovado automaticamente.
- [ ] Veterinario so acessa recursos clinicos completos quando validacao estiver aprovada.
- [ ] Estudante recebe limites educacionais e necessidade de supervisao.
- [ ] Atendente fica restrito a triagem, coleta de dados, orientacao operacional e encaminhamento.
- [ ] Usuario com validacao pendente, rejeitada ou expirada recebe acesso reduzido.
- [ ] Mudanca de perfil clinico reinicia ou revisa o estado de validacao.
- [ ] Acesso clinico avancado exige checagem conjunta de profile type, validation status, organization membership, trial/billing e policy clinica.

## Checklist de Documentos de Validacao

Inclui CRMV, RA, matricula, comprovante institucional, vinculo com clinica, documentos profissionais e metadados de revisao.

- [ ] Coletar apenas o necessario para validar o perfil declarado.
- [ ] Declarar finalidade antes do upload ou submissao.
- [ ] Armazenar documentos em bucket privado ou mecanismo equivalente.
- [ ] Usar URLs temporarias e autorizadas para visualizacao.
- [ ] Nao enviar documentos de validacao para LLM, RAG ou ferramentas de IA sem finalidade aprovada.
- [ ] Nao logar nome de arquivo sensivel, conteudo, imagem, PDF, numero completo de documento ou dados brutos.
- [ ] Registrar hash/checksum e metadados minimizados quando necessario para auditoria.
- [ ] Permitir reenvio, expiracao, rejeicao com motivo padronizado e exclusao conforme politica de retencao.
- [ ] Acesso de reviewer humano exige role autorizada, justificativa e auditoria.
- [ ] Validacao manual ou automatica nunca deve liberar acesso clinico sem evento auditavel.

## Checklist de Tenant Isolation

- [ ] Toda entidade privada possui `organizationId` ou referencia equivalente a tenant.
- [ ] Toda query privada recebe tenant scope do servidor, nao do cliente.
- [ ] Endpoints recusam operacoes sem organizacao resolvida quando o recurso for privado.
- [ ] Storage usa caminho/metadata com organizacao e controle de autorizacao.
- [ ] Filas e jobs carregam `organizationId`, `actorId`, `correlationId` e idempotency key quando aplicavel.
- [ ] RAG e vector search filtram por `organizationId`, collection e permissao antes de recuperar dados privados.
- [ ] Audit logs registram tenant do evento e nao vazam eventos entre tenants.
- [ ] Testes cross-tenant cobrem leitura, escrita, listagem, update, delete, export, storage, fila e RAG.
- [ ] RLS ou mecanismo equivalente deve ser avaliado para PostgreSQL antes de producao.

## Checklist de Auditoria

Campos permitidos/recomendados:

- `eventId`
- `timestamp`
- `actorUserId`
- `actorRole`
- `organizationId`
- `action`
- `resourceType`
- `resourceId`
- `outcome`
- `reasonCode`
- `severity`
- `correlationId`
- `ipHash` quando necessario
- `userAgentSummary` quando necessario

Eventos obrigatorios:

- [ ] Login bem-sucedido e falha relevante de login.
- [ ] Logout.
- [ ] Criacao de organizacao.
- [ ] Convite, aceite, rejeicao, expiracao e revogacao de membership.
- [ ] Mudanca de role.
- [ ] Submissao, aprovacao, rejeicao, expiracao e exclusao de validacao de perfil.
- [ ] Tentativa de acesso negado por tenant, role, status de validacao, trial ou assinatura.
- [ ] Acesso admin/suporte a dados sensiveis.
- [ ] Exportacao, exclusao ou restauracao de dados.
- [ ] Rotacao de secrets ou mudanca de configuracao sensivel.

Proibido em auditoria:

- texto clinico bruto;
- prompt completo;
- resposta clinica completa;
- documento, imagem, audio ou PDF;
- token, cookie, refresh token, API key ou webhook secret;
- numero completo de documento pessoal/profissional quando mascara for suficiente.

## Checklist de Dados Sensiveis

- [ ] PII e dados clinicos sao classificados antes de persistencia.
- [ ] Campos sensiveis possuem mascaramento em logs e erros.
- [ ] Dados de tutor, profissional, animal, exames, imagens, audios e conversas nao aparecem em analytics sem redacao.
- [ ] Mensagens de erro ao usuario nao revelam se um email, telefone, CRMV ou RA pertence a outra organizacao.
- [ ] Exports exigem autorizacao, auditoria e escopo por organizacao.
- [ ] Exclusao remove ou anonimiza derivados quando aplicavel: caches, filas, arquivos, chunks e embeddings.
- [ ] Backups e retencao seguem `docs/architecture/data-retention-policy.md`.

## Checklist de Testes Obrigatorios

- [ ] Usuario sem sessao nao acessa area privada.
- [ ] Usuario autenticado sem organizacao nao acessa area clinica.
- [ ] Usuario de uma organizacao nao le recurso de outra.
- [ ] Usuario com role insuficiente nao altera membership.
- [ ] Usuario com validacao pendente nao acessa recurso clinico completo.
- [ ] Estudante e atendente recebem politicas limitadas.
- [ ] Documento de validacao enviado fica privado e nao aparece em logs.
- [ ] Mudanca de role e validacao gera auditoria minimizada.
- [ ] Sessao antiga perde acesso apos revogacao de membership.
- [ ] Tentativas cross-tenant geram evento de seguranca sem payload sensivel.

## Bloqueadores Antes de Producao

- Provider de auth sem ADR aprovada.
- Falta de isolamento multi-tenant testado.
- Acesso clinico completo para perfil nao validado.
- Logs com tokens, documentos de validacao, texto clinico bruto ou payloads completos.
- Ausencia de auditoria para mudanca de role, validacao de perfil e acesso admin.
- Storage de documento sensivel publico ou sem autorizacao.
- Webhooks de auth sem autenticidade e idempotencia.
- Falta de processo de resposta a incidente e contato do encarregado/DPO.

## Referencias

- LGPD, Lei 13.709/2018, texto compilado: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- ANPD, Comunicacao de Incidente de Seguranca: https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis
- ANPD, Guia Orientativo de Seguranca da Informacao para Agentes de Tratamento de Pequeno Porte: https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-de-seguranca-para-agentes-de-tratamento-de-pequeno-porte
