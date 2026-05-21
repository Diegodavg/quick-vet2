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
- Nenhum log de auth contem token, cookie, subject cru, email, telefone,
  payload bruto, CRMV, RA ou dados clinicos.
- Eventos de auth usam perfil `AuthSafeMetadata` com apenas codigos, contagens,
  booleans e enums seguros.
