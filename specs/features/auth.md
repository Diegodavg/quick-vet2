# Feature Spec - Auth

## Objetivo

Permitir cadastro, login, sessao segura e associacao do usuario a uma organizacao.

## Escopo inicial

- Login e logout.
- Sessao protegida.
- Convite para organizacao.
- Separacao entre identidade e perfil clinico.
- Mapeamento provider -> identidade interna deve passar por subject verificado
  no servidor, link interno, tenant server-side, membership ativa e RBAC
  declarado.
- Link provider -> usuario interno deve passar por contrato de repository
  provider-free antes de qualquer query real. O contrato deve usar hash ou
  fingerprint do subject, bloquear subject cru, bloquear link ausente,
  ambiguo, obsoleto ou bloqueado, e nunca retornar `Membership` ou
  `ClinicalProfile`.
- Eventos e logs de auth devem passar por `AuthSafeMetadata`, expondo apenas
  codigos, contagens, booleans e enums seguros.
- Eventos de auditoria de auth devem passar por contrato provider-free que
  converte apenas metadata segura para `AuditSafeMetadata`; nao deve persistir
  evento, acionar banco real ou aceitar payload bruto de provider.
- Acesso protegido deve passar por regra anti-stale: sessao revogada, expirada,
  timestamp malformado, claim obsoleta, tenant nao server-side, membership
  removida/suspensa/convidada/ausente, RBAC nao recomputado ou perfil clinico
  nao recomputado bloqueiam antes de dashboard, billing, admin, WhatsApp,
  arquivos, RAG ou IA clinica.
- Clerk, Supabase Auth e Auth.js sao candidatos de provider real, mas ainda
  ficam atras de contratos provider-free ate decisao final, credenciais,
  aprovacao de custo, LGPD e testes de integracao.

## Fora de escopo

- Provider definitivo de auth.
- MFA obrigatorio.
- Implementacao real nesta etapa.
- Autenticacao real por SDK externo, middleware publico ou dados reais.
- Aceitar email, telefone, nome, provider role ou metadata editavel como
  autoridade de usuario, tenant, permissao, billing ou perfil clinico.

## Riscos

- Acesso cross-tenant.
- Perfil clinico assumido sem validacao.
- Sessao expirada mantendo acesso indevido.
- Subject externo, token, cookie, email, telefone ou payload bruto vazando em
  logs/auditoria.
- Falha de provider real caindo para fixture local.
- Role de provider sendo confundida com CRMV, RA ou vinculo institucional.
- Repository de identidade retornando usuario, tenant, membership ou perfil
  clinico sem link interno unico e verificacao server-side.
- Auditoria de auth persistindo subject cru, token, cookie, email, telefone,
  payload bruto, dados clinicos ou identificadores externos duraveis.
- Sessao antiga com membership cacheada continuando a liberar acesso depois de
  revogacao, remocao de membership, alteracao de RBAC ou alteracao de perfil
  clinico.
