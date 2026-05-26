# SECURITY_AUDIT - QuickVet Pro

Data da auditoria: 2026-05-21  
Escopo: reconhecimento, inventario de rotas, hardening minimo de endpoints demonstrativos e documentacao de riscos.

## 1. Resumo da stack

- Frontend: Next.js App Router, React 19, TypeScript, Tailwind CSS.
- Backend atual: route handlers do Next.js em `src/app/api/**/route.ts`.
- Backend alvo documentado: Node.js/TypeScript com Fastify ou NestJS, ainda nao implementado como app separado.
- Banco: Prisma schema preliminar para PostgreSQL em `prisma/schema.prisma`; sem migrations reais aprovadas.
- Auth atual: politicas e fixtures locais em `src/modules/auth`, sem provider real conectado nas paginas.
- Autorizacao atual: regras provider-free por modulo; sem middleware global de rota autenticada.
- Integracoes atuais: OpenAI via `/api/ai/whatsapp-preview`; WhatsApp Cloud API via `/api/whatsapp/official/*`.
- Pagamentos/storage/filas: contratos e telas scaffold; Mercado Pago, storage, Redis/BullMQ ainda sem runtime real.
- Dados clinicos: o MVP atual usa fixtures e simuladores; as rotas evitam persistir texto clinico bruto.

## 2. Lista de arquivos importantes analisados

- Configuracao: `package.json`, `next.config.mjs`, `tsconfig.json`, `tsconfig.unit.json`, `.env.example`.
- Rotas Next: `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/onboarding/page.tsx`, `src/app/billing/page.tsx`, `src/app/whatsapp/page.tsx`, `src/app/whatsapp/simulator/page.tsx`, `src/app/admin/page.tsx`.
- APIs: `src/app/api/ai/whatsapp-preview/route.ts`, `src/app/api/whatsapp/official/status/route.ts`, `src/app/api/whatsapp/official/send-test/route.ts`, `src/app/api/whatsapp/official/webhook/route.ts`, `src/app/api/whatsapp/official/_runtime.ts`.
- Hardening criado: `src/app/api/_security.ts`.
- UI/components: `src/app/components/AppShell.tsx`, `AuthReadinessPanel.tsx`, `ClinicalAccessMatrix.tsx`, `Phase2OnboardingFlow.tsx`, `TrialStatusPanel.tsx`, `DataTable.tsx`.
- Auth/autorizacao: `src/modules/auth/auth-policy.ts`, `src/modules/auth/local-auth-guard.ts`, `src/modules/auth/local-auth-adapter.ts`, `src/modules/auth/dev-session-fixtures.ts`, `src/modules/organizations/organization-policy.ts`.
- Seguranca clinica e LGPD: `src/modules/core/clinical-safety.ts`, `src/modules/clinical-access/clinical-access-policy.ts`, `src/modules/audit/audit-policy.ts`, `src/modules/audit/audit-read-policy.ts`, `src/modules/core/safe-metadata.ts`, `src/modules/core/safe-surface-contract.ts`.
- WhatsApp/IA: `src/modules/whatsapp/*`, `src/modules/ai-coordinator/*`, `src/modules/agents/compliance/*`, `src/modules/agents/triage/*`, `src/modules/agents/rag-clinical/*`, `src/modules/agents/pharmacovet/*`.
- Persistencia: `prisma/schema.prisma`, `scripts/seed.ts`.
- Testes relevantes: `tests/unit/**`, `tests/security/**`, `tests/clinical-safety/**`, `tests/integration/**`, `tests/e2e/**`.

## 3. Inventario completo de rotas

| Status | Metodo | Rota | Nome | Controller/Action | Middleware | Tipo | Risco inicial | Observacoes |
|---|---|---|---|---|---|---|---|---|
| Sem risco relevante | GET | `/` | Landing | `src/app/page.tsx` | Nao ha | Pagina publica | Baixo | Conteudo estatico; sem dados reais; CTAs para onboarding/dashboard. |
| Sem risco relevante | GET | `/dashboard` | Dashboard | `src/app/dashboard/page.tsx` | Nao ha | Pagina scaffold | Medio | Pagina sem auth real, mas so exibe fixtures; producao deve exigir sessao. |
| Sem risco relevante | GET | `/onboarding` | Onboarding | `src/app/onboarding/page.tsx` | Nao ha | Pagina scaffold | Medio | Fluxo visual; sem submissao backend real. |
| Sem risco relevante | GET | `/billing` | Billing | `src/app/billing/page.tsx` | Nao ha | Pagina scaffold | Medio | Nao executa cobranca; producao deve exigir tenant e sessao. |
| Sem risco relevante | GET | `/whatsapp` | WhatsApp | `src/app/whatsapp/page.tsx` | Nao ha | Pagina scaffold | Medio | Explica canal; sem provider real direto. |
| Analisada | GET | `/whatsapp/simulator` | Simulador WhatsApp | `src/app/whatsapp/simulator/page.tsx` + client | Nao ha | Pagina/lab | Medio | Chama APIs locais; controles foram aplicados nas APIs. |
| Sem risco relevante | GET | `/admin` | Admin e auditoria | `src/app/admin/page.tsx` | Nao ha | Pagina scaffold | Medio | Publica fixtures sem dados reais; auth obrigatoria antes de dados reais. |
| Corrigida | GET | `/api/ai/whatsapp-preview` | Status OpenAI | `src/app/api/ai/whatsapp-preview/route.ts::GET` | `requireDemoEndpointAccess`, rate limit | API demonstrativa | Medio | Agora bloqueia runtime production-like sem token demo ou auth real; rate limit 60/min. |
| Corrigida | POST | `/api/ai/whatsapp-preview` | Gerar previa OpenAI | `src/app/api/ai/whatsapp-preview/route.ts::POST` | `requireDemoEndpointAccess`, rate limit, JSON, payload limit | API IA | Alto | Corrigidos: endpoint publico, sem rate limit, sem limite explicito de payload/content-type. |
| Corrigida | GET | `/api/whatsapp/official/status` | Status WhatsApp oficial | `src/app/api/whatsapp/official/status/route.ts::GET` | `requireDemoEndpointAccess`, rate limit | API configuracao segura | Medio | Retorna apenas flags booleanas e nomes de config ausente, nunca valores. |
| Corrigida | POST | `/api/whatsapp/official/send-test` | Envio teste WhatsApp | `src/app/api/whatsapp/official/send-test/route.ts::POST` | `requireDemoEndpointAccess`, rate limit, JSON, payload limit, cost gate | API provider externo | Alto | Risco maior se `WHATSAPP_SEND_ENABLED=true`; agora production-like exige token/auth real e limite 5/min. |
| Corrigida | GET | `/api/whatsapp/official/webhook` | Challenge Meta | `src/app/api/whatsapp/official/webhook/route.ts::GET` | Verify token + rate limit | Webhook publico | Medio | Ja usava token constante; rate limit adicionado. |
| Corrigida | POST | `/api/whatsapp/official/webhook` | Inbound Meta | `src/app/api/whatsapp/official/webhook/route.ts::POST` | HMAC signature, rate limit, payload limit | Webhook publico | Alto | Ja validava assinatura em producao; adicionado limite de payload e rate limit. |

## 4. Checklist global de seguranca

- Autenticacao real em paginas protegidas e APIs demonstrativas.
- Autorizacao backend por tenant, membership, role e perfil clinico.
- Protecao contra IDOR em qualquer rota com `organizationId`, `userId`, `fileId`, `subscriptionId` ou `auditId`.
- Validacao backend para todo payload de API.
- Bloqueio de mass assignment para `user_id`, `owner_id`, `organization_id`, `role`, `permission`, `status`, `price`, `plan_id`, `paid`, `approved`.
- Rate limit por categoria de rota.
- Limite de tamanho de payload e uploads.
- Assinatura/token de webhooks.
- Sanitizacao/escaping contra XSS.
- Ausencia de SQL bruto inseguro.
- DTOs seguros sem texto clinico bruto, secrets, URLs assinadas ou payloads de provider.
- CORS e headers HTTP.
- Cookies/sessoes seguras quando auth real entrar.
- Logs minimizados e auditaveis sem dados clinicos brutos.
- Segregacao LGPD por organizacao.
- Dependencias e build sem vulnerabilidades conhecidas criticas.

## 5. Matriz de riscos aplicaveis

### Autenticacao

- Risco atual: paginas de app e APIs demo sem auth real.
- Mitigacao aplicada: APIs demo bloqueiam runtime production-like sem `QUICK_VET_DEMO_API_TOKEN` ou auth real futura.
- Pendente: provider real, cookies/sessoes, login/logout/reset, MFA opcional para admin.

### Autorizacao

- Risco atual: telas estaticas nao aplicam ownership porque ainda nao consultam banco.
- Mitigacao existente: politicas provider-free para auth, organizacao, audit, clinical access e safe surfaces.
- Pendente: middleware/backend real que aplique as politicas antes de query/mutacao.

### Entrada de dados

- Risco encontrado: APIs `POST` aceitavam JSON sem content-type obrigatorio e sem limite explicito de payload.
- Correcao aplicada: `readLimitedJsonBody` para APIs demo e `readLimitedTextBody` para webhook.
- Pendente: validadores formais por schema quando endpoints CRUD reais forem criados.

### Frontend

- Risco atual: botoes/telas de admin, billing e dashboard sao publicos.
- Avaliacao: sem dados reais; o proprio UI sinaliza scaffold/sem auth real.
- Pendente: esconder ou proteger por sessao real antes de ligar banco/provider.

### Banco e modelos

- Risco atual: schema Prisma e planejamento; sem queries runtime.
- Ponto positivo: modelos ja incluem tenant/organization, status, audit e metadados redigidos.
- Pendente: migrations, RLS/ownership em repositorios, projecoes seguras e testes IDOR com banco real.

### Rotas e APIs

- Risco encontrado: falta de rate limit e bloqueio production-like nas APIs demonstrativas.
- Correcao aplicada: rate limit por bucket e guard demo.
- Pendente: trocar token demo por auth real/middleware quando produto sair de scaffold.

### Seguranca HTTP

- Risco encontrado: ausencia de headers globais no `next.config.mjs`.
- Correcao aplicada: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.
- Pendente: CSP e HSTS calibrados para deploy HTTPS real.

### Infraestrutura e configuracao

- Risco observado: `.env.local` existe no workspace e nao foi aberto/exposto nesta auditoria.
- `.env.example` contem placeholders vazios e nao expoe segredo real.
- Pendente: secret scanning automatizado no CI e revisao de ambiente de deploy.

### Regras de negocio

- Risco atual: ainda nao ha CRUD real para plano, preco, status ou permissao.
- Ponto positivo: billing/trial/clinical access existem como politicas testadas.
- Pendente: garantir que valores financeiros, status de assinatura e ownership sejam calculados no backend.

## 6. Correcoes aplicadas por rota

| Rota | Metodo | Controller/Action | Risco encontrado | Tipo de vulnerabilidade | Correcao aplicada | Arquivos alterados | Impacto no usuario | Teste recomendado | Status |
|---|---|---|---|---|---|---|---|---|---|
| `/api/ai/whatsapp-preview` | GET | `route.ts::GET` | Status de provider acessivel publicamente em producao | Exposicao informativa/rate limit | Guard production-like e rate limit 60/min | `src/app/api/ai/whatsapp-preview/route.ts`, `src/app/api/_security.ts` | Nenhum em dev; bloqueia preview publicado sem auth | Chamar em dev e em `NODE_ENV=production` sem token | Corrigida |
| `/api/ai/whatsapp-preview` | POST | `route.ts::POST` | Endpoint publico poderia gerar custo OpenAI, receber payload grande e aceitar content-type indevido | Auth ausente, rate limit, payload limit | Guard production-like, rate limit 12/min, JSON obrigatorio, max 8 KB | `src/app/api/ai/whatsapp-preview/route.ts`, `src/app/api/_security.ts` | Baixo; botao local segue funcionando | Enviar JSON valido, content-type invalido, payload >8 KB, bursts controlados | Corrigida |
| `/api/whatsapp/official/status` | GET | `status/route.ts::GET` | Status publico de integracao sem auth em producao | Exposicao informativa/rate limit | Guard production-like e rate limit 60/min | `src/app/api/whatsapp/official/status/route.ts`, `src/app/api/_security.ts` | Nenhum em dev; producao exige token/auth | Verificar resposta local e bloqueio production-like | Corrigida |
| `/api/whatsapp/official/send-test` | POST | `send-test/route.ts::POST` | Envio real poderia ficar acessivel se cost gate fosse ligado sem auth | Provider abuse, custo, rate limit | Guard production-like, rate limit 5/min, JSON obrigatorio, max 8 KB; cost gate preservado | `src/app/api/whatsapp/official/send-test/route.ts`, `src/app/api/_security.ts` | Nenhum enquanto envio real esta desligado; mais seguro em deploy | Testar `WHATSAPP_SEND_ENABLED=false`, JSON invalido e production-like sem token | Corrigida |
| `/api/whatsapp/official/webhook` | GET | `webhook/route.ts::GET` | Challenge publico sem rate limit explicito | Rate limit | Rate limit 30/5 min; verify token preservado | `src/app/api/whatsapp/official/webhook/route.ts`, `src/app/api/_security.ts` | Nenhum para verificacao Meta normal | Challenge valido/invalido e repeticoes controladas | Corrigida |
| `/api/whatsapp/official/webhook` | POST | `webhook/route.ts::POST` | Sem limite explicito de payload; webhook publico | Payload grande/rate limit | Max 256 KB e rate limit 120/min; HMAC preservado | `src/app/api/whatsapp/official/webhook/route.ts`, `src/app/api/_security.ts` | Baixo; payloads oficiais normais seguem aceitos | Assinatura valida/invalida, payload grande, JSON invalido | Corrigida |

## 7. Arquivos alterados

- `SECURITY_AUDIT.md`
- `next.config.mjs`
- `src/app/api/_security.ts`
- `src/app/api/ai/whatsapp-preview/route.ts`
- `src/app/api/whatsapp/official/status/route.ts`
- `src/app/api/whatsapp/official/send-test/route.ts`
- `src/app/api/whatsapp/official/webhook/route.ts`

## 8. Testes e validacoes executadas

- `node_modules/typescript/bin/tsc --noEmit` com Node empacotado do Codex: passou.
- `node_modules/eslint/bin/eslint.js . --max-warnings=0` com Node empacotado do Codex: passou.
- `scripts/run-unit-tests.mjs` com Node empacotado do Codex: 337 testes passaram.
- `node_modules/next/dist/bin/next build` com Node empacotado do Codex: passou; 14 paginas/rotas geradas.
- `scripts/check-static-suite.mjs` com Node empacotado do Codex: passou; manteve avisos conhecidos de tooling porque `npm`, `pnpm`, `yarn` e `tsc` nao estao no PATH do Windows.
- Tentativa inicial com `npm run typecheck` e `npm run lint`: falhou porque `npm` nao esta no PATH deste Windows; foi usado o runtime empacotado conforme procedimento local.

## 9. Resumo final

- Total de rotas encontradas: 13.
- Total de rotas analisadas: 13.
- Total de rotas corrigidas: 6.
- Total de rotas sem risco relevante no estado scaffold atual: 6.
- Total de rotas que exigem revisao manual antes de producao: 7.

### Vulnerabilidades encontradas

Criticas:
- Nenhuma critica exploravel com dados reais, porque nao ha banco/usuarios reais conectados neste estado.

Altas:
- APIs demo de OpenAI e envio WhatsApp sem auth real poderiam gerar custo/abuso se publicadas diretamente.
- Webhook publico precisava limite explicito de payload.

Medias:
- Ausencia de rate limit por rota.
- Paginas app/admin sem middleware de sessao; aceito apenas por serem fixtures sem dados reais.
- Headers HTTP globais ausentes.

Baixas:
- Status de integracao expunha flags de configuracao, ainda que sem valores secretos.
- CSP/HSTS ainda pendentes para deploy HTTPS real.

Informativas:
- Prisma schema e modulos de politica estao bem orientados para tenant isolation, auditoria minimizada e limites clinicos.
- `.env.local` existe localmente; nao foi aberto nem exposto.

### Melhorias aplicadas

- Criado helper central `src/app/api/_security.ts` para guard demo, rate limit e leitura limitada de payload.
- APIs demo agora bloqueiam ambiente production-like sem token explicito ou futura auth real.
- Rotas POST passam por content-type JSON e limite de tamanho.
- Webhook oficial ganhou rate limit e limite de payload preservando assinatura HMAC.
- Headers HTTP globais basicos adicionados no Next.

### Pendencias

- Implementar auth real e middleware de protecao para dashboard, onboarding, billing, WhatsApp, admin e APIs internas.
- Substituir `QUICK_VET_DEMO_API_TOKEN` por sessao/tenant/RBAC quando houver provider real.
- Criar testes automatizados de rota Next quando o harness aceitar `next/server` no perfil de teste apropriado.
- Implementar validadores formais por rota quando CRUDs reais forem adicionados.
- Testar IDOR com dois usuarios/duas organizacoes assim que houver banco/repositories.
- Configurar CSP/HSTS no deploy HTTPS real.
- Adicionar secret scanning no CI.

### Recomendacoes futuras

- Usar Cloudflare/WAF com regras para APIs publicas e webhooks.
- Ativar backup e politica de retencao para dados sensiveis.
- Centralizar logs de seguranca sem conteudo clinico bruto.
- Fazer revisao periodica de permissoes por organizacao.
- Implementar politica de senha/MFA conforme provider escolhido.
- Validar assinatura de todos os webhooks externos, incluindo Mercado Pago.
- Rodar revisao de dependencias no CI.
- Criar suite E2E para login, logout, CRUD multi-tenant, IDOR, rate limit, payload grande, XSS e SQLi controlado.
