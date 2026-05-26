# AGENTS.md - QuickVet Pro

## Contexto do produto

QuickVet Pro sera um SaaS de assistencia veterinaria baseada em IA. O atendimento principal sera via WhatsApp, com app web para cadastro, organizacoes, assinatura, billing, historico, uploads, auditoria e administracao.

O sistema apoia raciocinio clinico, triagem e consulta de evidencias. Ele nao substitui consulta veterinaria presencial, nao emite diagnostico definitivo e nao prescreve de forma autonoma.

## Stack alvo

- Frontend: Next.js, React, TypeScript, Tailwind CSS.
- Backend: Node.js, TypeScript, Fastify ou NestJS; preferir modularidade clara.
- Banco: PostgreSQL com Prisma ORM.
- Filas: Redis e BullMQ.
- Storage: S3 compativel ou Supabase Storage.
- Auth: Clerk, Supabase Auth ou Auth.js, a decidir por ADR.
- Pagamentos: Mercado Pago com assinaturas recorrentes e webhooks.
- IA: multiagente, RAG, embeddings, tools, avaliacao e guardrails.
- Vector DB inicial recomendado: pgvector/Supabase Vector para reduzir complexidade no MVP.

## Regras gerais

1. Respeitar o escopo da tarefa. Nao implementar funcionalidades completas sem spec aprovada.
2. Manter separacao por modulos: auth, organizations, users, whatsapp, ai-coordinator, agents, billing, files, audit, admin.
3. Toda decisao tecnica relevante deve ser registrada em `docs/architecture/decisions.md`.
4. Toda feature deve ter spec em `specs/features/` e criterios em `specs/acceptance/`.
5. Preferir tipos explicitos, contratos claros, logs estruturados e testes proporcionais ao risco.
6. Nunca versionar segredos, tokens, chaves privadas, dumps clinicos reais ou arquivos de pacientes.

## Regras de seguranca clinica

O sistema sempre deve encaminhar para atendimento presencial imediato quando houver sinais como:

- dificuldade respiratoria;
- convulsoes;
- sangramento intenso;
- trauma;
- intoxicacao;
- perda de consciencia;
- dor intensa;
- suspeita de torcao gastrica;
- obstrucao urinaria;
- parto complicado;
- choque;
- temperatura extrema;
- animal prostrado com sinais graves.

Respostas clinicas devem:

- declarar limites quando necessario;
- solicitar contexto adicional quando faltar informacao essencial;
- diferenciar informacao educativa, triagem, hipotese e evidencia;
- evitar tom de certeza diagnostica;
- exigir validacao profissional para condutas clinicas avancadas e medicamentos;
- aplicar regras diferentes por perfil: veterinario, estudante e atendente.

## Dados sensiveis e LGPD

- Tratar dados de tutores, animais, exames, imagens, audios e historico como sensiveis.
- Registrar somente o minimo necessario em logs.
- Nao logar texto clinico bruto, documentos, imagens ou audios sem mascaramento e finalidade clara.
- Garantir segregacao por organizacao.
- Prever consentimento, retencao, exclusao, exportacao e trilha de auditoria.
- Criptografar dados sensiveis em transito e, quando aplicavel, em repouso.

## Padrao de implementacao

- Criar contratos antes de integracoes externas.
- Isolar providers: WhatsApp, Mercado Pago, storage, auth, LLM, embeddings e vector DB.
- Toda tool de IA deve ter nome, entrada, saida, permissoes, limites e teste.
- Nao misturar regra de negocio clinica com camada de transporte.
- Falhas de providers externos devem gerar estados recuperaveis e auditoria.

## Padrao de testes

- Unitarios para regras puras, trial, billing, classificacao de risco e permissoes.
- Integracao para webhooks, filas, banco, storage e boundaries entre modulos.
- E2E para onboarding, assinatura, bloqueio de trial e fluxo WhatsApp essencial.
- Testes de seguranca clinica em `tests/clinical-safety/` para sinais de alerta, prescricao indevida, limites por perfil e disclaimers.

## Criterio de pronto global

Uma tarefa so esta pronta quando:

1. o escopo foi respeitado;
2. o codigo compila;
3. os testes relevantes passam;
4. nao ha quebra de contrato publico;
5. regras clinicas foram respeitadas;
6. dados sensiveis foram protegidos;
7. logs nao expoem dados clinicos sensiveis;
8. documentacao foi atualizada quando necessario;
9. relatorio final informa arquivos alterados, comandos executados, riscos e proximos passos.

## Como lidar com respostas clinicas

Respostas clinicas devem passar pelo Coordenador AI e pelo Agente de Compliance e Seguranca. Quando houver RAG, a resposta deve informar se veio de base cientifica, base medicamentosa, caso pratico, documento do usuario ou inferencia do modelo.

Nunca responder com prescricao autonoma para usuario nao habilitado. Para atendentes e estudantes, limitar a triagem, educacao e orientacao de encaminhamento.
