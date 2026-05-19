# Feature Spec - Auth

## Objetivo

Permitir cadastro, login, sessao segura e associacao do usuario a uma organizacao.

## Escopo inicial

- Login e logout.
- Sessao protegida.
- Convite para organizacao.
- Separacao entre identidade e perfil clinico.

## Fora de escopo

- Provider definitivo de auth.
- MFA obrigatorio.
- Implementacao real nesta etapa.

## Riscos

- Acesso cross-tenant.
- Perfil clinico assumido sem validacao.
- Sessao expirada mantendo acesso indevido.
