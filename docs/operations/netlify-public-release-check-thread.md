# Netlify Public Release Check Thread

NETLIFY_PUBLIC_RELEASE_CHECK_THREAD_V1

Data: 2026-05-25
Trilha: L4.8 - Release estatico Netlify provider-free
Worker: Release Checker
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Validar localmente o diretorio `netlify-public` antes de qualquer deploy
externo. Em outras palavras: sem deploy externo nesta trilha. Ela aumenta a
confianca no pacote publicavel sem publicar, alterar conta Netlify, consumir
custo, inserir credencial ou depender do usuario.

## Agentes designados

| Subtrilha | Agente responsavel | Entrega |
| --- | --- | --- |
| L4.8-A | Release Checker | `scripts/check-netlify-public-release.mjs` |
| L4.8-B | Launch Reviewer | `tests/static/netlify-public-release-expected.json` |
| L4.8-C | Security Reviewer | Varredura de marcadores de segredo no publish dir |
| L4.8-D | Product Reviewer | Garantir landing, sales, billing, admin e documentos legais |
| L4.8-E | Coordinator | Integrar ao static suite e manifest |

## Contrato

O check valida:

- landing estatica com CTA para `/sales/`;
- `sales/index.html` exportado;
- `billing/index.html` com billing manual provider-free;
- `admin/index.html` com fontes cientificas provider-free;
- paginas legais `terms.html`, `privacy.html` e `clinical-disclaimer.html`;
- assets Next em `_next/static`;
- referencias `href`/`src` para assets existentes;
- ausencia de nomes de arquivos proibidos;
- ausencia de marcadores obvios de segredos ou claims proibidos.

O contrato `requiredStaticRoutes` cobre dashboard, billing, sales, onboarding,
admin, WhatsApp e simulador.

## Stop gate

ASK_BEFORE_EXTERNAL_DEPLOY: este check nao faz deploy externo. Publicar no
Netlify, alterar dominio, mudar variaveis de ambiente ou acionar conta externa
continua sendo um passo separado.

## Fora de escopo

- Deploy externo.
- Netlify CLI/API.
- Alteracao de dominio.
- Variaveis de ambiente em producao.
- Meta/WhatsApp.
- Mercado Pago.
- OpenAI/RAG real.
- Dado real de cliente, tutor, animal ou paciente.
