# Frontend Readiness E2E Roadmap

## Objetivo

Definir a ordem de validacao E2E do shell Next.js antes de ligar auth, banco, WhatsApp, IA, storage ou billing. Este documento e um roadmap de testes, nao uma suite executavel.

## Pre-condicoes para executar

- Dependencias instaladas.
- `npm run typecheck` ou equivalente passando.
- `npm run build` passando.
- App rodando localmente em ambiente sem providers reais.
- Nenhuma variavel de segredo real necessaria para abrir as rotas estaticas.
- Dados usados nos testes devem ser placeholders, nunca casos clinicos reais.

## Rotas de smoke test

1. `/`
   - Deve mostrar landing comercial basica.
   - Deve exibir CTA para `/onboarding` e link para `/dashboard`.
   - Deve mencionar WhatsApp, IA com governanca, LGPD, trial e limite clinico.

2. `/dashboard`
   - Deve mostrar cards de Trial, Validacao, Organizacao e Auditoria.
   - Deve mostrar `AuthReadinessPanel`.
   - Deve deixar claro que contadores e auth sao estaticos.

3. `/onboarding`
   - Deve mostrar etapas de conta, organizacao, perfil, validacao documental, consentimento e trial.
   - Deve mostrar perfis Veterinario, Estudante e Atendente.
   - Campos disabled devem ser compreensiveis como placeholder.

4. `/billing`
   - Deve mostrar trial, mensagens e pagamento nao conectado.
   - Deve mostrar estados `trialing`, `active`, `past_due`, `blocked` e `canceled`.
   - Deve explicar que historico e assinatura continuam acessiveis apos bloqueio.

5. `/whatsapp`
   - Deve mostrar API oficial como provider alvo.
   - Deve mostrar Evolution como alternativa controlada.
   - Deve listar Texto, Audio, Imagem, PDF e Status de entrega.
   - Deve mostrar ordem segura de processamento.

6. `/admin`
   - Deve mostrar area administrativa, tabela placeholder e areas previstas.
   - Deve mostrar `AuthReadinessPanel`.
   - Deve diferenciar perfis e validacoes pendentes.

## Cenario E2E 1 - Navegacao estatica

Passos:

1. Abrir `/`.
2. Clicar em `Iniciar teste gratuito`.
3. Confirmar rota `/onboarding`.
4. Usar navegacao do shell para abrir Dashboard, Billing, WhatsApp e Admin.
5. Voltar para landing pelo logo QuickVet Pro.

Aceite:

- Todas as rotas carregam sem erro.
- Links internos preservam navegacao Next.
- Nenhuma tela exige login real.
- Nenhuma chamada real para auth, billing, WhatsApp, IA, storage ou banco e feita.

## Cenario E2E 2 - Responsividade minima

Viewports:

- 320x568.
- 375x667.
- 768x1024.
- 1024x600.
- 1366x768.

Aceite:

- Landing nao tem texto cortado ou sobreposto.
- Nav mobile permite chegar a todas as rotas internas.
- Sidebar aparece apenas em desktop e nao cobre conteudo.
- Tabela admin usa scroll horizontal sem criar overflow global.
- Cards mantem leitura confortavel.
- Header sticky nao oculta o inicio do conteudo.

## Cenario E2E 3 - Acessibilidade por teclado

Passos:

1. Abrir cada rota.
2. Navegar usando Tab e Shift+Tab.
3. Acionar links com Enter.
4. Conferir foco visivel em links, CTAs e navegacao.

Aceite:

- Ordem de foco segue o fluxo visual.
- Foco visivel aparece em elementos interativos.
- Elementos disabled nao capturam foco.
- Links possuem texto compreensivel.
- Navs podem ser identificadas por tecnologia assistiva.

## Cenario E2E 4 - Estados scaffold e seguranca

Passos:

1. Abrir Dashboard e Admin.
2. Verificar `AuthReadinessPanel`.
3. Abrir Billing e WhatsApp.
4. Procurar textos que possam sugerir integracao real.

Aceite:

- Auth local/mock aparece como dev only, mock, pendente ou contrato.
- Billing declara Mercado Pago nao conectado.
- WhatsApp declara nenhum webhook configurado.
- Nenhuma rota sugere que interacoes clinicas reais estao liberadas.
- Nenhuma rota mostra segredo, token, telefone real, documento real ou dado clinico bruto.

## Cenario E2E 5 - Limites clinicos e copy de seguranca

Passos:

1. Abrir landing.
2. Abrir onboarding.
3. Abrir billing.
4. Abrir whatsapp.
5. Abrir admin.

Aceite:

- A landing informa que casos graves exigem atendimento presencial imediato.
- Onboarding separa veterinario, estudante e atendente.
- Admin reforca que estudante e atendente possuem limites.
- Nenhuma tela promete diagnostico definitivo.
- Nenhuma tela promete prescricao autonoma.
- Nenhuma tela apresenta atendimento remoto como substituto de consulta presencial.

## Cenario E2E 6 - Ausencia de rede real

Quando a suite E2E existir, interceptar requisicoes de rede.

Aceite:

- Nenhuma chamada para Meta, Evolution, Mercado Pago, OpenAI, Clerk, Supabase, S3 ou banco remoto ocorre no shell estatico.
- Assets locais e rotas Next internas sao permitidos.
- Qualquer futura chamada externa deve estar atras de flag, mock ou adapter aprovado.

## Automacao recomendada

Primeira camada:

- Playwright para navegacao, snapshots simples e interceptacao de rede.
- Axe ou equivalente para acessibilidade basica.
- Checagem de textos proibidos relacionados a prescricao, diagnostico definitivo e emergencia remota.

Segunda camada:

- Testes por viewport com screenshots.
- Validacao de contraste automatizada quando a ferramenta estiver definida.
- Testes de smoke em build de producao.

## Ordem sugerida

1. Smoke test de rotas.
2. Navegacao estatica.
3. Ausencia de rede real.
4. Responsividade.
5. Acessibilidade por teclado.
6. Clinical safety copy.
7. Snapshot review antes de demo.

## Bloqueios conhecidos

- O ambiente atual ainda precisa de runtime Node e gerenciador de pacotes funcionando para executar build e E2E.
- A suite Playwright ainda nao foi criada.
- Nao ha baseline visual aprovado.
- O shell ainda usa dados estaticos, entao nao testa autorizacao real, trial real ou isolamento real.
