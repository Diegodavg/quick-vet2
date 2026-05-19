# Analise Inicial de Stack

## Frontend

Next.js, React, TypeScript e Tailwind CSS. Boa escolha para landing, dashboard, rotas autenticadas e experiencia B2B.

## Backend

Recomendacao inicial: Fastify com TypeScript e organizacao modular. Motivo: menor complexidade inicial, bom desempenho e flexibilidade. NestJS permanece alternativa se a equipe preferir DI, decorators e padrao mais opinativo.

## Banco

PostgreSQL com Prisma ORM. Adequado para multi-tenant, billing, auditoria, conversas e entidades de negocio.

## Filas

Redis com BullMQ para processamento de mensagens, midias, webhooks, RAG e tarefas demoradas.

## Storage

S3 compativel ou Supabase Storage. Supabase Storage pode acelerar MVP se Supabase tambem for usado para auth/vector. S3 compativel pode ser mais portavel.

## Auth

Avaliar Clerk, Supabase Auth e Auth.js:

- Clerk: experiencia B2B rapida, organizacoes e UI pronta, custo maior.
- Supabase Auth: boa integracao com Postgres/Supabase, mais controle.
- Auth.js: mais flexivel, exige mais implementacao.

Recomendacao MVP: Clerk se velocidade e organizacoes prontas forem prioridade; Supabase Auth se custo e controle de dados forem prioridade.

## Vector DB

Comecar com pgvector/Supabase Vector. Reavaliar Qdrant ou Pinecone conforme escala, filtros, isolamento e observabilidade.
