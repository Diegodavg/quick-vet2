# Acceptance - Organizations

## Escopo

Criterios de aceite para organizacoes, membros, papeis e isolamento multi-tenant na Fase 1.1.

## Cenarios principais

### ORG-001 - Criar organizacao inicial

Dado um usuario autenticado sem organizacao ativa,
quando ele cria uma organizacao com nome valido,
entao o sistema cria a organizacao,
e cria uma membership `owner` ativa para esse usuario,
e registra `organization.created` com payload minimizado.

### ORG-002 - Nome obrigatorio

Dado um usuario autenticado,
quando ele tenta criar organizacao sem nome,
entao o sistema rejeita a acao com erro de validacao,
e nao cria membership parcial.

### ORG-003 - Listar organizacoes do usuario

Dado um usuario autenticado com duas memberships ativas,
quando ele consulta suas organizacoes,
entao apenas essas duas organizacoes sao retornadas,
e nenhuma organizacao de terceiro aparece.

### ORG-004 - Bloquear usuario sem membership

Dado um usuario autenticado sem membership na organizacao alvo,
quando ele tenta ler recurso tenant-scoped,
entao o sistema retorna `ORGANIZATION_NOT_FOUND` ou erro generico equivalente,
e registra `access.denied_cross_tenant` sem vazar dado do recurso.

### ORG-005 - Exigir organizationId

Dado uma acao tenant-scoped,
quando a chamada nao informa `organizationId`,
entao o sistema rejeita a chamada antes de consultar dados sensiveis.

### ORG-006 - Impedir duplicidade de membership

Dado um usuario que ja e membro ativo de uma organizacao,
quando a mesma membership e criada novamente,
entao o sistema nao duplica o registro,
e retorna a membership existente ou erro idempotente controlado.

### ORG-007 - Alterar papel de membro

Dado um `owner` ativo,
quando ele altera o papel de outro membro para um papel permitido,
entao a membership e atualizada,
e o evento `membership.role_changed` registra papel anterior e novo papel,
sem dados sensiveis.

### ORG-008 - Bloquear alteracao por papel insuficiente

Dado um membro `clinician`, `attendant`, `student` ou `viewer`,
quando ele tenta alterar papel de outro membro,
entao o sistema retorna `ROLE_NOT_ALLOWED`,
e nenhuma alteracao e aplicada.

### ORG-009 - Preservar ultimo owner

Dado uma organizacao com apenas um `owner` ativo,
quando alguem tenta remover, suspender ou rebaixar esse owner,
entao o sistema retorna `LAST_OWNER_REQUIRED`,
e a organizacao permanece com owner ativo.

### ORG-010 - Admin nao altera owner

Dado um membro `admin`,
quando ele tenta alterar papel ou status de um `owner`,
entao o sistema retorna `ROLE_NOT_ALLOWED`,
e registra tentativa sensivel com payload minimizado.

### ORG-011 - Suspender membro

Dado um `owner` ou `admin` autorizado,
quando ele suspende um membro nao-owner,
entao o membro perde acesso a recursos tenant-scoped,
e o evento `membership.suspended` e registrado.

### ORG-012 - Membership removida nao concede acesso

Dado uma membership com status `removed`,
quando o usuario tenta acessar a organizacao,
entao o acesso e negado,
e o sistema nao trata essa membership como ativa.

## Cenarios de separacao clinica

### ORG-013 - Role operacional nao aprova perfil clinico

Dado um usuario com membership `owner` ou `admin`,
quando ele ainda possui `ClinicalProfile.validationStatus = pending`,
entao o sistema nao concede acesso clinico completo.

### ORG-014 - Atendente continua limitado

Dado um usuario com `ClinicalProfile.profileType = attendant`,
quando ele e promovido para `admin` da organizacao,
entao ele continua bloqueado para recomendacoes clinicas avancadas,
e permanece limitado a triagem operacional futura.

### ORG-015 - Estudante continua em modo educacional

Dado um usuario com `ClinicalProfile.profileType = student`,
quando ele possui membership ativa,
entao respostas/recursos clinicos futuros devem permanecer em modo educacional,
sem prescricao autonoma ou diagnostico definitivo.

### ORG-016 - Veterinario pendente nao recebe acesso completo

Dado um usuario com perfil `veterinarian` e validacao `pending`,
quando ele tenta acessar recurso clinico avancado futuro,
entao a `AccessPolicy` retorna `limited` ou `blocked_by_profile`.

## Cenarios de auditoria e LGPD

### ORG-017 - Auditoria minimizada

Dado qualquer evento de organizacao ou membership,
quando o audit logger registra o evento,
entao o payload contem apenas ids, roles/status, timestamp, correlation id e severidade,
e nao contem token, senha, cookie, comprovante, texto clinico, audio, imagem, PDF ou dado de pagamento.

### ORG-018 - Erro cross-tenant nao revela existencia

Dado uma organizacao existente pertencente a outro tenant,
quando um usuario sem membership tenta acessa-la,
entao a resposta nao confirma se a organizacao existe.

### ORG-019 - Correlation id em acao sensivel

Dado uma alteracao de papel, suspensao ou remocao,
quando a acao e processada,
entao o evento de auditoria possui `correlationId`.

## Cenarios de integracao futura

### ORG-020 - Billing futuro usa organizationId

Dado o modulo de billing futuro,
quando ele for implementado,
entao assinatura e bloqueio financeiro devem ser associados a `organizationId`,
e nao apenas ao usuario individual.

### ORG-021 - WhatsApp futuro usa organizationId

Dado o modulo WhatsApp futuro,
quando uma mensagem for processada,
entao a mensagem deve ser associada a uma organizacao antes de qualquer fluxo clinico.

### ORG-022 - Files futuro usa organizationId

Dado o modulo de arquivos futuro,
quando PDF, imagem, audio ou comprovante for armazenado,
entao o arquivo deve carregar `organizationId` e respeitar isolamento tenant.

## Criterios globais de aceite

- Todos os endpoints/actions de organizacao exigem usuario autenticado.
- Toda query tenant-scoped filtra por `organizationId`.
- Toda decisao sensivel verifica membership ativa.
- Cross-tenant possui teste automatizado.
- Alteracao de role/status possui auditoria.
- Ultimo owner nao pode ser removido, suspenso ou rebaixado.
- Role operacional nao altera status de validacao clinica.
- Logs e auditoria nao contem dados sensiveis.
- Testes unitarios e de integracao relevantes passam.
- Documentacao da feature permanece alinhada com `specs/features/organizations.md`.
