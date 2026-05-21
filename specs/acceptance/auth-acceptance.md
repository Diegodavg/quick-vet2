# Acceptance - Auth

- Usuario consegue criar conta e encerrar sessao.
- Usuario sem organizacao nao acessa area clinica.
- Usuario nao consegue acessar organizacao de terceiros.
- Perfil clinico nao e considerado aprovado apenas por cadastro.
- Eventos sensiveis geram auditoria minimizada.
- Subject de provider real so gera candidato de identidade interna quando vem
  de fonte server-side confiavel.
- Email, telefone, nome, role e metadata editavel do provider nao viram
  `UserId`, permissao, tenant, billing ou perfil clinico.
- Provider real indisponivel ou mapping falho nao cai para fixture `local_dev`.
- Repository de identidade provider-free bloqueia provider nao suportado,
  subject ausente, subject vindo do cliente, lookup sem hash, link ausente,
  link ambiguo, link obsoleto, link bloqueado, tenant nao resolvido no servidor,
  membership ausente e RBAC nao declarado.
- Repository de identidade so produz entrada para mapping quando existe link
  interno unico, organizacao ativa server-side, membership ativa, RBAC
  declarado e perfil clinico carregado do estado interno do Quick Vet.
- Repository de identidade nao retorna subject cru, `Membership`,
  `ClinicalProfile`, token, cookie, payload bruto, email, telefone, CRMV, RA ou
  dados clinicos.
- Nenhum log de auth contem token, cookie, subject cru, email, telefone,
  payload bruto, CRMV, RA ou dados clinicos.
- Eventos de auth usam perfil `AuthSafeMetadata` com apenas codigos, contagens,
  booleans e enums seguros.
- Eventos de auditoria de auth usam contrato provider-free, mapeiam somente
  subconjunto seguro para `AuditSafeMetadata`, permanecem append-only e nao
  persistem evento real neste marco.
- Auditoria de auth bloqueia metadata proibida, desconhecida, nao minimizada,
  subject cru, payload bruto, PII, dados clinicos, credenciais, custo, dados
  reais e producao antes de construir evento.
- `auth.logout` e eventos tenant-scoped exigem tenant resolvido no servidor;
  eventos pre-tenant nao podem revelar existencia de usuario, organizacao,
  telefone, email, subject ou provider payload.
- Sessao com `issuedAt`, `expiresAt` ou `now` malformado falha fechado com
  `malformed_session_timestamp` antes de tenant, membership ou RBAC.
- Sessao revogada ou expirada nega acesso mesmo quando contem membership cacheada
  aparentemente ativa.
- Claims do provider ou do cliente nao autorizam tenant, role, permissao,
  billing, CRMV, RA, perfil clinico, WhatsApp ou IA clinica sem recomputacao
  server-side pelo estado interno.
- Membership removida, suspensa, convidada, ausente, desconhecida ou pertencente
  a outro usuario bloqueia acesso mesmo quando a sessao antiga ainda trazia
  membership ativa.
