# Frontend Static Acceptance

## Escopo

Criterios de aceite para o shell estatico Next.js da Fase 1.3. Estes criterios validam prontidao visual e de UX antes de conectar produto real.

Nao cobre:

- Auth real.
- Banco real.
- Prisma client ou migrations.
- WhatsApp real.
- Mercado Pago real.
- Upload/storage real.
- IA, RAG ou agentes reais.
- Historico clinico real.

## Criterios gerais

- A aplicacao deve abrir as rotas `/`, `/dashboard`, `/onboarding`, `/billing`, `/whatsapp` e `/admin`.
- Todas as rotas devem renderizar sem erro em desenvolvimento e build de producao.
- O shell deve indicar claramente quando uma tela e scaffold, mock, placeholder, contrato ou dev only.
- Nenhuma rota deve depender de provider externo para renderizar.
- Nenhuma rota deve exigir segredo, token, cookie real ou sessao real.
- O frontend estatico nao deve fazer chamadas reais para auth, APIs, WhatsApp, Mercado Pago, storage, banco, LLM ou embeddings.

## Aceite de landing

- Deve comunicar QuickVet Pro como assistencia veterinaria com IA e WhatsApp.
- Deve conter CTA para iniciar teste gratuito.
- Deve conter acesso ao app basico.
- Deve citar trial de 7 dias ou 30 mensagens.
- Deve citar limites clinicos e encaminhamento presencial em casos graves.
- Nao deve prometer diagnostico definitivo, prescricao automatica ou substituicao de consulta.
- Para landing comercial final, ainda deve incluir FAQ, termos, privacidade e aviso de responsabilidade clinica.

## Aceite de dashboard

- Deve mostrar status de trial, validacao, organizacao e auditoria.
- Deve explicar que contagem e auth ainda sao estaticos.
- Deve mostrar readiness de auth local/mock.
- Deve evitar mostrar conteudo clinico bruto.
- Deve preservar linguagem de isolamento por organizacao.

## Aceite de onboarding

- Deve mostrar fluxo de conta, organizacao, perfil, validacao documental, consentimento e trial.
- Deve diferenciar veterinario, estudante e atendente.
- Deve indicar requisitos de CRMV, RA, matricula ou vinculo institucional.
- Deve explicar que upload, validacao e auth reais ainda nao estao conectados.
- Campos disabled devem ser visualmente compreensiveis e acompanhados de texto de contexto.

## Aceite de billing

- Deve mostrar limite de trial por 7 dias ou 30 mensagens.
- Deve indicar que respostas do assistente nao contam na recomendacao inicial.
- Deve indicar Mercado Pago como nao conectado nesta fase.
- Deve mostrar estados previstos de assinatura.
- Deve comunicar que novas interacoes clinicas ficam bloqueadas apos trial vencido, preservando historico e tela de assinatura.

## Aceite de WhatsApp

- Deve mostrar API oficial como provider alvo para SaaS comercial.
- Deve mostrar Evolution como alternativa controlada ou middleware, sem prometer producao por Baileys.
- Deve listar texto, audio, imagem, PDF e status de entrega como tipos previstos.
- Deve mostrar que origem, idempotencia, trial, perfil, storage e coordenador AI entram antes de processamento clinico.
- Deve deixar claro que nenhum webhook real esta configurado.

## Aceite de admin

- Deve mostrar acesso, organizacao e auditoria como areas previstas.
- Deve mostrar tabela placeholder de membros sem dados reais.
- Deve diferenciar veterinario, estudante e atendente.
- Deve mostrar status de validacao pendente.
- Deve incluir readiness de auth local/mock.
- Deve evitar dados pessoais, documentos reais ou historico clinico.

## Aceite visual e responsivo

- Nao deve haver sobreposicao incoerente de textos, cards, navs ou headers.
- Nao deve haver overflow horizontal global em 320px, 375px, 768px, 1024px e 1366px.
- Overflow horizontal local e permitido para tabelas e nav mobile quando intencional.
- CTA e navegacao principal devem permanecer acessiveis em mobile e desktop.
- Sidebar desktop nao deve cobrir conteudo.
- Header sticky nao deve esconder conteudo inicial.
- Texto dentro de cards e badges deve quebrar de forma legivel.

## Aceite de acessibilidade

- `html` deve manter `lang="pt-BR"`.
- Cada rota deve ter um titulo principal claro.
- Navegacao deve ter label acessivel quando houver mais de uma nav.
- Links devem ter texto descritivo.
- Foco por teclado deve ser visivel em links e CTAs.
- Tabelas devem preservar cabecalhos semanticos.
- Cores nao podem ser o unico meio de comunicar estado.
- Contraste deve atender WCAG AA antes de demo externa.

## Aceite de seguranca e LGPD

- Nenhum segredo deve aparecer em codigo, texto visivel, fixtures ou screenshots.
- Nenhum dado clinico real deve aparecer em cards, tabelas, exemplos ou logs.
- Nenhum telefone real, CRMV real, RA real ou documento real deve ser usado nos placeholders.
- Qualquer dado de exemplo deve ser claramente ficticio.
- O shell deve falhar fechado em producao se depender de provider real ausente.
- Logs de frontend nao devem conter payloads clinicos, documentos, imagens, audios ou identificadores sensiveis.

## Aceite clinico

- O frontend deve preservar a mensagem de que QuickVet Pro e apoio, nao substituto de consulta presencial.
- O frontend nao deve emitir diagnostico definitivo.
- O frontend nao deve sugerir prescricao autonoma.
- O frontend deve encaminhar casos graves para atendimento presencial imediato quando mencionar risco clinico.
- O frontend deve manter diferenca de acesso entre veterinario, estudante e atendente.

## Evidencias exigidas para aprovar

- Resultado de typecheck.
- Resultado de build.
- Resultado de smoke test nas seis rotas.
- Screenshots mobile e desktop revisados.
- Registro de interceptacao mostrando ausencia de chamadas reais externas no shell estatico.
- Checklist de acessibilidade manual ou automatizado.
- Revisao de copy clinica por clinical-safety-reviewer antes de demo externa.
