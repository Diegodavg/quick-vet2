# F1.3-E Frontend Static Review

## Escopo

Review estatico do shell Next.js atual, sem executar navegador, build ou testes automatizados. Esta thread nao altera UI, componentes, rotas, estilos, auth, APIs, banco, WhatsApp, IA ou billing.

Arquivos observados:

- `src/app/page.tsx`
- `src/app/dashboard/page.tsx`
- `src/app/onboarding/page.tsx`
- `src/app/billing/page.tsx`
- `src/app/whatsapp/page.tsx`
- `src/app/admin/page.tsx`
- `src/app/components/AppShell.tsx`
- `src/app/components/AuthReadinessPanel.tsx`
- `src/app/components/DataTable.tsx`
- `src/app/components/ProgressList.tsx`
- `src/app/components/StatusCard.tsx`
- `src/app/globals.css`

## Conclusao resumida

O shell esta adequado como scaffold estatico de produto: comunica trial, limites clinicos, ausencia de integracoes reais, separacao por organizacao, perfis de acesso e readiness de auth local/mock. A estrutura visual esta consistente e evita prometer diagnostico, prescricao ou atendimento emergencial remoto.

Antes de considerar o frontend pronto para uma fase funcional, ainda e obrigatorio validar renderizacao real em navegador, responsividade, foco por teclado, contraste, estados de campos desabilitados, tabelas largas e ausencia de regressao quando dados dinamicos substituirem os placeholders.

## Pontos positivos

- As rotas principais existem para landing, dashboard, onboarding, billing, WhatsApp e admin.
- O `AppShell` separa navegacao desktop e mobile e deixa claro o modo scaffold.
- `AuthReadinessPanel` declara explicitamente que nao ha auth real, cookies, tokens, banco ou provider externo.
- Onboarding diferencia veterinario, estudante e atendente, preservando limites de acesso clinico.
- Billing mostra a regra de trial de 7 dias ou 30 mensagens e preserva acesso a assinatura apos bloqueio.
- WhatsApp comunica API oficial como alvo e Evolution como alternativa controlada.
- Admin usa tabela placeholder para membros e evidencia validacao pendente.
- O texto visivel evita diagnostico definitivo e prescricao autonoma.

## Riscos visuais e UX

1. Navegacao mobile horizontal
   - `AppShell` usa `overflow-x-auto` para abas mobile.
   - Risco: usuarios podem nao perceber itens fora da tela em telas estreitas.
   - Validar: indicador visual de scroll, largura de labels, foco por teclado e ausencia de corte.

2. Sidebar fixa em desktop
   - A sidebar e fixa em `lg` e o conteudo usa `lg:pl-72`.
   - Risco: em alturas pequenas, o box "Modo scaffold" pode competir com a navegacao.
   - Validar: 1024x600, 1366x768 e zoom 200%.

3. Tabelas largas no admin
   - `DataTable` tem `overflow-x-auto`.
   - Risco: colunas com texto longo podem ficar dificilmente legiveis em mobile.
   - Validar: scroll horizontal, cabecalhos visiveis, foco e leitura por leitor de tela.

4. Campos desabilitados no onboarding
   - Campos `select` e `input` estao desabilitados.
   - Risco: baixo contraste nativo ou confusao sobre estado nao editavel.
   - Validar: contraste, comunicacao textual "Sem envio real" e foco esperado.

5. Cartoes e badges por cor
   - Status usam cor para indicar good, warn, info, danger e neutral.
   - Risco: dependencia excessiva de cor para usuarios com baixa visao ou daltonismo.
   - Validar: texto de status sempre acompanha cor; nao usar cor como unico sinal.

6. Texto longo em cards pequenos
   - Varios cards usam frases de governanca, LGPD e limites clinicos.
   - Risco: quebra ruim em telas estreitas ou zoom alto.
   - Validar: 320px, 375px, 768px, 1024px, 1440px, zoom 200%.

7. Landing hero sem imagem real
   - O shell usa painel operacional em vez de imagem.
   - Risco: para a landing final, pode faltar ativo visual forte do produto.
   - Decisao QA: aceitavel para scaffold estatico; nao aceitavel como landing comercial final sem revisao visual.

## Checks de acessibilidade

Validar manualmente e depois automatizar quando Playwright/axe estiverem disponiveis:

- `html` com `lang="pt-BR"` presente.
- Ordem de headings por rota: um `h1` principal e secoes com `h2`/`h3` coerentes.
- Links e controles acessiveis por teclado em ordem logica.
- Estado de foco visivel em links do header, sidebar, nav mobile e CTAs.
- Contraste minimo WCAG AA para texto normal, badges, cards coloridos e campos disabled.
- Elementos puramente decorativos com `aria-hidden="true"` quando apropriado.
- Tabelas com `th scope="col"` preservado.
- Navs com `aria-label="Principal"` preservado.
- Campos disabled acompanhados de texto explicando que sao placeholders.
- Nenhum texto clinico sensivel real aparece em cards, tabelas ou logs visuais.
- Nenhuma rota cria falsa promessa de diagnostico, prescricao autonoma ou atendimento emergencial remoto.

## Checks responsivos

Viewports minimos para validacao:

- Mobile pequeno: 320x568.
- Mobile comum: 375x667.
- Mobile grande: 430x932.
- Tablet: 768x1024.
- Desktop compacto: 1024x600.
- Desktop comum: 1366x768.
- Desktop amplo: 1440x900.

Em cada viewport:

- Nao deve haver overflow horizontal no documento, exceto containers intencionais como tabela e nav mobile.
- Header sticky nao deve cobrir conteudo navegavel.
- Cards devem manter padding legivel e nao colapsar texto.
- Nav mobile deve permitir acesso a Dashboard, Onboarding, Billing, WhatsApp e Admin.
- Sidebar desktop nao deve bloquear conteudo nem esconder itens.
- Tabela admin deve rolar horizontalmente sem quebrar layout externo.
- CTA da landing deve ficar visivel e clicavel.

## Rotas para validar quando dependencias estiverem instaladas

Validar as seguintes rotas com navegador real:

- `/`
- `/dashboard`
- `/onboarding`
- `/billing`
- `/whatsapp`
- `/admin`

Para cada rota:

- Carrega sem erro de renderizacao.
- Nao faz chamadas de rede a APIs reais.
- Nao exige auth real.
- Nao cria cookies, tokens ou sessoes reais.
- Exibe estado scaffold/mock quando aplicavel.
- Mantem disclaimers e limites clinicos visiveis onde o contexto for clinico.
- Mantem navegacao funcional entre rotas internas.

## Checks de seguranca de frontend

- Nao inserir segredos em props, textos, fixtures ou componentes.
- Nao renderizar conteudo clinico bruto em tabelas ou cards.
- Nao criar logs de navegador com dados sensiveis.
- Nao ativar upload, WhatsApp, billing, IA ou auth real sem spec e adapter aprovados.
- Qualquer mock deve ser rotulado como mock, scaffold, placeholder ou dev only.
- Em ambiente de producao, ausencia de provider real deve falhar fechado.

## Itens a revisar antes da primeira demo

1. Rodar build e typecheck quando `node`/gerenciador de pacotes estiverem operacionais.
2. Rodar screenshot review das seis rotas em desktop e mobile.
3. Validar contraste dos tokens `moss`, `river`, `amber`, `rose`, `mint` e fundos coloridos.
4. Validar que a landing possui FAQ, termos, privacidade e aviso clinico antes de uso comercial.
5. Decidir se a landing final tera visual de produto real, imagem gerada ou mockup controlado.
6. Adicionar testes E2E de navegacao e ausencia de chamadas reais.
7. Revisar copy final com clinical-safety-reviewer antes de qualquer trafego real.

## Estado F1.3-E

Status: pronto como review documental.

Nao aprovado ainda como frontend funcional, porque faltam execucao de dependencias, build, navegador real, snapshots responsivos, testes E2E e auditoria de acessibilidade automatizada.
