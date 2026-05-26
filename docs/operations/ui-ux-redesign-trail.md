# Trilha UI/UX - Reforma Visual do QuickVet Pro

Data: 2026-05-26
Owner operacional: UI/UX Builder
Reviewers: Product, Clinical Safety, Security/LGPD

## Objetivo

Reformular a experiência visual do QuickVet Pro para que o produto pareça moderno, confiável e compatível com uma plataforma SaaS de IA clínica veterinária.

O redesenho deve deixar claro que:

- o WhatsApp da IA é usado pela equipe profissional da clínica, hospital, pet shop ou profissional autorizado;
- o tutor final continua sendo atendido pela equipe humana;
- trial, assinatura e validação profissional controlam o acesso;
- segurança clínica, LGPD e limites de diagnóstico/prescrição aparecem no produto, não apenas em documentação.

## Trilhas de trabalho

| Trilha | Agente | Escopo | Critério de pronto |
| --- | --- | --- | --- |
| UI-01 Design system | UI/UX Builder | Tokens, cores, superfícies, cards, tabelas, navegação, tipografia e estados visuais | Telas internas compartilham a mesma linguagem visual e passam no build |
| UI-02 Landing comercial | Product Designer + Copywriter | Hero, promessa de valor, WhatsApp, evidências, segurança, planos, beta e CTA | Página inicial explica o produto em até 30 segundos |
| UI-03 App workspace | UI/UX Builder | Dashboard, WhatsApp, simulador, onboarding, billing, sales, admin e security | Usuário entende status, próximos passos e bloqueios sem leitura técnica |
| UI-04 Conteúdo PT-BR | Docs Writer | Acentuação, microcopy, termos clínicos e comerciais | Textos principais sem aparência improvisada ou sem acento |
| UI-05 Safety UX | Clinical Safety Reviewer | Avisos, bloqueios, emergência, prescrição, perfis e origem da resposta | Nenhuma tela vende autonomia clínica indevida |
| UI-06 Venda assistida | Commercial Agent | Beta fechado, trial, plano pago e CTA comercial | Tela diferencia beta manual de assinatura pública automática |
| UI-07 Verificação visual | Tester | Browser desktop/mobile, build, export Netlify, smoke test | Home e simulador carregam sem sobreposição, erro visual ou texto quebrado |

## Direção visual

- Aparência SaaS moderna, limpa e densa o suficiente para uso operacional.
- Paleta principal: night/ink, river, moss, mint, aqua, amber e rose.
- Evitar visual antigo de formulários crus, bordas pesadas e blocos sem hierarquia.
- Usar ícones funcionais em navegação, cards e CTAs.
- Manter cards com raio de até 8px.
- Evitar promessas clínicas absolutas e linguagem de diagnóstico definitivo.

## Entrega desta rodada

- Novo shell lateral com navegação por ícones.
- Hero comercial reposicionado para tecnologia e segurança clínica.
- Componente visual de central de primeiro atendimento.
- Cards, tabelas e listas com linguagem visual mais refinada.
- Correção inicial de acentuação nas telas principais.
- Trilha operacional registrada para próximas rodadas de UI.

## Próximos marcos

1. Revisar componentes comerciais secundários em `/sales` para eliminar textos sem acento restantes.
2. Criar página de pricing final quando preço e plano forem definidos.
3. Melhorar estados vazios, loading e erro nas telas internas.
4. Verificar responsividade mobile no onboarding e simulador.
5. Fazer uma revisão de copy clínica com médico veterinário responsável antes de tráfego real amplo.

