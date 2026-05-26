# QuickVet Pro

SaaS de assistencia veterinaria baseada em inteligencia artificial, com atendimento principal via WhatsApp, app web administrativo, assinatura mensal, trial controlado e arquitetura multiagente com RAG, tools e governanca clinica.

Esta primeira entrega cria apenas a fundacao do projeto: estrutura, documentacao, especificacoes, prompts, governanca tecnica e orientacoes para Codex/agentes. Nao ha integracoes reais, IA em producao, WhatsApp, Mercado Pago ou funcionalidades completas implementadas.

## Objetivo do produto

O sistema apoia medicos veterinarios, estudantes, atendentes de clinicas, hospitais veterinarios e pet shops em triagem, raciocinio clinico inicial, consulta de evidencias e organizacao de informacoes recebidas por texto, audio, imagem e PDF.

O produto nao substitui atendimento veterinario presencial, nao emite diagnostico definitivo e nao prescreve autonomamente. Casos graves devem ser encaminhados imediatamente para atendimento presencial.

## Estrutura principal

- `docs/`: visao de produto, arquitetura, seguranca clinica, RAG, pagamentos, WhatsApp e prompts.
- `specs/`: especificacoes de features e criterios de aceitacao.
- `src/`: espaco reservado para modulos futuros do app e backend.
- `tests/`: estrutura inicial para testes unitarios, integracao, e2e e seguranca clinica.
- `scripts/`: utilitarios operacionais futuros.
- `.codex/agents/`: configuracoes conceituais de subagentes Codex.

## Stack inicial proposta

- Frontend: Next.js, React, TypeScript, Tailwind CSS.
- Backend: Node.js, TypeScript, Fastify inicialmente, com separacao modular inspirada em NestJS.
- Banco: PostgreSQL com Prisma ORM.
- Filas: Redis com BullMQ.
- Storage: S3 compativel ou Supabase Storage.
- Auth: Clerk ou Supabase Auth a validar por custo, compliance e experiencia B2B.
- Pagamentos: Mercado Pago para assinaturas recorrentes.
- IA: coordenador central multiagente, RAG, embeddings, tools e guardrails clinicos.
- Vector database: pgvector/Supabase Vector como primeira opcao para MVP.

## Ordem sugerida

1. Fundacao tecnica, autenticacao, organizacoes e perfis.
2. Landing page, onboarding e trial.
3. WhatsApp inbound/outbound em modo controlado.
4. Coordenador AI, triagem e compliance.
5. RAG cientifico e medicamentos.
6. Billing Mercado Pago e bloqueios.
7. Admin, auditoria e hardening.

Consulte `docs/product/development-phases.md` para o plano por fases.
