# Post-phase 8 API demo security hardening report

Data: 2026-05-21

## Objetivo

Fechar um marco local de seguranca para as APIs demonstrativas do QuickVet Pro,
sem ativar producao, WhatsApp real, custo OpenAI, Mercado Pago, banco, storage
ou dados reais.

## Escopo entregue

- Inventario de rotas e riscos em `SECURITY_AUDIT.md`.
- Headers HTTP basicos no `next.config.mjs`.
- Helper de seguranca para APIs demo em `src/app/api/_security.ts`.
- Core puro e testavel em `src/app/api/_security-core.ts`.
- Protecao de runtime production-like para endpoints demonstrativos.
- Rate limit local por bucket e client key.
- Leitura limitada de JSON/texto para evitar payload grande.
- Content-type JSON obrigatorio nos endpoints demo POST.
- Webhook oficial com rate limit e limite de payload.
- Testes unitarios do core de seguranca em `tests/unit/api-security.test.ts`.

## Rotas cobertas

- `GET /api/ai/whatsapp-preview`
- `POST /api/ai/whatsapp-preview`
- `GET /api/whatsapp/official/status`
- `POST /api/whatsapp/official/send-test`
- `GET /api/whatsapp/official/webhook`
- `POST /api/whatsapp/official/webhook`

## Validacao executada

- `npm run typecheck`: passou.
- `npm run lint`: passou.
- `npm run test:unit`: passou com 344 testes.
- `npm run check`: passou.
- `npm run build`: passou.
- Scan ASCII dos arquivos alterados: passou.

## Riscos que continuam abertos

- Rate limit em memoria e adequado para demo/local, nao para escala real.
- `QUICK_VET_DEMO_API_TOKEN` e transicao temporaria; auth real, tenant e RBAC
  ainda precisam substituir esse gate antes de producao.
- CSP e HSTS ainda dependem do deploy HTTPS real.
- Paginas de dashboard, billing, admin e WhatsApp continuam scaffold sem auth
  real porque nao exibem dados reais.
- WhatsApp, OpenAI, Mercado Pago, banco, storage e observabilidade reais seguem
  bloqueados ate credenciais, custo, producao e revisoes externas.

## Proximo passo recomendado

Criar a tela "Seguranca e prontidao" no app para expor, de forma simples, quais
controles ja estao prontos, quais dependem do usuario e quais seguem bloqueados
por custo, credencial, producao, juridico/LGPD ou aprovacao clinica.
