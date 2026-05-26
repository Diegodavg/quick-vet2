# Feature Spec - Organizations

## Objetivo

Permitir que o QuickVet Pro opere como SaaS multi-tenant, onde clinicas, hospitais veterinarios, pet shops e grupos profissionais sejam representados por organizacoes isoladas, com membros, papeis, perfis e auditoria.

## Escopo da Fase 1.1

- Criar organizacao inicial para usuario autenticado.
- Associar usuario criador como `owner`.
- Manter membership por usuario e organizacao.
- Listar organizacoes acessiveis ao usuario autenticado.
- Alterar papel de membro com permissao adequada.
- Bloquear acesso cross-tenant.
- Separar membership role de clinical profile.
- Emitir eventos de auditoria minimizados.

## Fora de escopo

- Convites por email reais.
- SSO empresarial.
- Billing real.
- Trial completo.
- WhatsApp.
- IA, RAG ou resposta clinica.
- Validacao automatica de CRMV/RA.
- Upload real de comprovantes.

## Entidades conceituais

### Organization

Campos minimos:

- `id`;
- `name`;
- `slug`;
- `type`: `clinic`, `hospital`, `pet_shop`, `professional`, `education`, `other`;
- `status`: `active`, `suspended`, `closed`;
- `createdByUserId`;
- `createdAt`;
- `updatedAt`.

### Membership

Campos minimos:

- `id`;
- `organizationId`;
- `userId`;
- `role`;
- `status`;
- `createdAt`;
- `updatedAt`.

Roles permitidas:

- `owner`;
- `admin`;
- `clinician`;
- `attendant`;
- `student`;
- `viewer`.

Statuses permitidos:

- `active`;
- `invited`;
- `suspended`;
- `removed`.

### UserProfile

Campos minimos para relacao com organizacao:

- `userId`;
- `displayName`;
- `email`;
- `phone`;
- `preferredLocale`;
- `timezone`.

### ClinicalProfile

Campos minimos:

- `userId`;
- `profileType`: `veterinarian`, `student`, `attendant`;
- `validationStatus`;
- `validationReference`;
- `submittedAt`;
- `reviewedAt`.

## Regras de negocio

1. Toda organizacao deve ter pelo menos um `owner` ativo.
2. O criador de uma organizacao vira `owner` ativo.
3. Um usuario pode pertencer a varias organizacoes.
4. Um usuario nao pode ter duas memberships ativas duplicadas na mesma organizacao.
5. Toda consulta de dados tenant-scoped exige `organizationId`.
6. Toda acao tenant-scoped exige membership ativa do ator.
7. `owner` pode gerenciar membros e papeis dentro da organizacao.
8. `admin` pode gerenciar membros, exceto remover ultimo `owner`.
9. `clinician` pode acessar recursos clinicos futuros apenas se o perfil clinico permitir.
10. `attendant` fica limitado a triagem operacional e encaminhamento futuro.
11. `student` fica limitado a modo educacional futuro.
12. `viewer` nao executa acoes sensiveis.
13. Membership role nao aprova CRMV, RA ou vinculo profissional.
14. Mudanca de papel deve gerar auditoria.
15. Tentativa cross-tenant deve falhar sem revelar existencia do recurso.

## Permissoes iniciais

| Acao | owner | admin | clinician | attendant | student | viewer |
| --- | --- | --- | --- | --- | --- | --- |
| Ver organizacao | Sim | Sim | Sim | Sim | Sim | Sim |
| Editar organizacao | Sim | Sim | Nao | Nao | Nao | Nao |
| Gerenciar membros | Sim | Sim | Nao | Nao | Nao | Nao |
| Alterar owner | Sim | Nao | Nao | Nao | Nao | Nao |
| Ver billing futuro | Sim | Sim | Nao | Nao | Nao | Nao |
| Ver auditoria basica | Sim | Sim | Nao | Nao | Nao | Nao |
| Acessar recurso clinico futuro | Condicional | Condicional | Condicional | Limitado | Limitado | Nao |

## Estados de erro

| Codigo | Quando ocorre |
| --- | --- |
| `ORGANIZATION_NOT_FOUND` | Organizacao inexistente ou inacessivel para o usuario |
| `MEMBERSHIP_REQUIRED` | Usuario nao possui membership ativa |
| `ROLE_NOT_ALLOWED` | Papel do usuario nao permite a acao |
| `LAST_OWNER_REQUIRED` | Acao removeria o ultimo owner ativo |
| `DUPLICATE_MEMBERSHIP` | Usuario ja pertence a organizacao |
| `INVALID_ORGANIZATION_STATUS` | Organizacao suspensa/fechada recebe acao indevida |
| `INVALID_ROLE_CHANGE` | Mudanca de papel nao permitida |

## Auditoria

Eventos obrigatorios:

- `organization.created`;
- `organization.updated`;
- `membership.created`;
- `membership.role_changed`;
- `membership.suspended`;
- `membership.removed`;
- `access.denied_cross_tenant`;
- `access.denied_role`.

Payload permitido:

- ids internos;
- role anterior e nova role;
- status anterior e novo status;
- correlation id;
- timestamp;
- actor user id;
- organization id.

Payload proibido:

- senha;
- token;
- cookie;
- comprovante;
- texto clinico bruto;
- audio, imagem ou PDF;
- dado de pagamento.

## Requisitos de seguranca

1. Todas as APIs tenant-scoped devem validar `organizationId`.
2. O backend nao deve confiar apenas no frontend ou no active organization do provider.
3. Cross-tenant deve retornar erro generico.
4. Logs devem ser minimizados.
5. Alteracoes sensiveis devem ter `correlationId`.
6. Recursos futuros de arquivos, WhatsApp, billing, RAG e auditoria devem referenciar organizacao explicitamente.

## Requisitos de seguranca clinica

1. Organizacao/membership nao libera acesso clinico completo.
2. Perfil clinico e validacao precisam ser consultados pela `AccessPolicy`.
3. Estudante e atendente continuam limitados mesmo sendo `admin` ou `owner`.
4. O dashboard nao deve sugerir diagnostico, prescricao ou substituicao de consulta presencial.

## Testes obrigatorios

- Criacao de organizacao cria membership `owner`.
- Usuario lista apenas as proprias organizacoes.
- Usuario nao acessa organizacao de terceiro.
- Admin nao remove ultimo owner.
- Mudanca de role gera auditoria.
- Membership role nao altera validation status.
- Payload de auditoria nao contem dados sensiveis.
- Access policy limita estudante e atendente.

## Dependencias

- Auth skeleton para identidade autenticada.
- Users module para perfil local.
- Audit module para eventos minimizados.
- Profile validation skeleton para limites clinicos.

## Criterio de pronto

A feature de organizations esta pronta para Fase 1.1 quando:

1. contratos de organizacao e membership existem;
2. criacao inicial esta implementada ou especificada para implementacao imediata;
3. todas as consultas exigem `organizationId`;
4. cross-tenant tem teste;
5. roles operacionais nao se confundem com perfil clinico;
6. auditoria minimizada existe;
7. criterios de aceite em `specs/acceptance/organizations-acceptance.md` passam.
