# Decisions

## ADR-0001 - Estrutura inicial de repositorio

Status: Aceita.

Decisao: criar fundacao documental e modular antes de implementar produto.

Justificativa: o dominio envolve dados sensiveis, seguranca clinica, billing e integracoes externas. A base precisa orientar Codex, agentes e futuras implementacoes.

## ADR-0002 - WhatsApp oficial como recomendacao inicial de producao

Status: Proposta.

Decisao: usar WhatsApp Business Platform API oficial como caminho de producao. Evolution API pode ser avaliada como middleware sobre Cloud API ou prototipo Baileys.

Justificativa: menor risco de bloqueio, melhor compliance e maior adequacao para SaaS comercial.

## ADR-0003 - pgvector/Supabase Vector para MVP

Status: Proposta.

Decisao: iniciar com pgvector/Supabase Vector para RAG.

Justificativa: reduz complexidade operacional, fica proximo do PostgreSQL e atende o MVP. Qdrant/Pinecone podem ser avaliados em escala.

## ADR-0004 - Boundary provider-free para ingestao WhatsApp na Fase 3

Status: Proposta.

Decisao: modelar a ingestao WhatsApp por um boundary provider-free antes de credenciais reais. O lifecycle deve verificar assinatura, aplicar idempotencia, normalizar texto/audio/imagem/PDF, checar gates de organizacao/perfil/trial antes de IA, entregar midias ao modulo `files` e registrar somente auditoria segura.

Justificativa: reduz risco de LGPD, evita acoplamento com provider, impede consumo duplicado de trial e preserva os limites clinicos antes da entrada de APIs reais.

## ADR-0005 - Coordenador AI skeleton provider-free na Fase 4

Status: Proposta.

Decisao: definir o Coordenador AI e os agentes basicos de triagem, diagnostico-suporte e compliance como contratos puros antes de LLM real, OpenAI, RAG, banco, filas, WhatsApp real ou Mercado Pago. A Fase 4 deve produzir um plano interno de resposta, nao uma mensagem final enviada ao usuario.

Justificativa: a orquestracao precisa fixar emergencia antes de billing, limites por perfil, bloqueio de diagnostico definitivo, bloqueio de prescricao autonoma, source types permitidos e auditoria minimizada antes de qualquer integracao com modelos, evidencia, medicamentos ou canais reais.

## ADR-0006 - RAG cientifico e FarmacoVet provider-free na Fase 5

Status: Proposta.

Decisao: planejar RAG cientifico e FarmacoVet como contratos provider-free antes de qualquer embeddings/vector DB, ingestion real, base medicamentosa real ou resposta clinica final. Todo uso futuro de RAG deve exigir fonte/proveniencia, citacao, classificacao de evidencia, tenant scope e revisao de Compliance/Safety.

Justificativa: citacao obrigatoria, segregacao por tenant, classificacao de evidencia e bloqueio de prescricao autonoma reduzem risco clinico, LGPD e falsa autoridade antes de conectar fontes cientificas ou medicamentos reais.

## ADR-0007 - Citation gate, tenant gate e medication gate para RAG/FarmacoVet

Status: Proposta.

Decisao: a Fase 5 deve tratar RAG, documentos do usuario, casos praticos e base medicamentosa futura como fontes de alto risco. Toda recuperacao privada exige tenant scope derivado no servidor antes de busca vetorial ou leitura de fonte. Toda citacao exibida precisa mapear para fonte recuperada e autorizada. Toda informacao medicamentosa passa por bloqueio de prescricao autonoma, limites por perfil e compliance antes de qualquer resposta.

Justificativa: RAG pode vazar dados entre organizacoes, alucinar citacoes, promover evidencia fraca como consenso ou transformar documento do usuario em instrucao de sistema. FarmacoVet adiciona risco clinico elevado por dose, protocolo, intoxicacao e prescricao indevida. A arquitetura precisa falhar fechada antes de embeddings, base medicamentosa, documentos reais ou respostas clinicas em runtime.

## ADR-0008 - Billing/trial provider-free antes de Mercado Pago real na Fase 6

Status: Proposta.

Decisao: preparar billing, trial, assinatura recorrente e Mercado Pago futuro por contratos provider-free antes de qualquer credencial, checkout real, webhook real, SDK ou cobranca. O trial inicial termina no primeiro limite entre 7 dias corridos ou 30 mensagens/interacoes relevantes. O backend futuro deve aplicar um gate de acesso clinico antes de WhatsApp, app web, IA, RAG e FarmacoVet. Trial vencido ou billing bloqueado impede novas interacoes clinicas, mas preserva historico autorizado e mantem a tela de billing acessivel para owner/admin. Webhooks futuros devem ser idempotentes, tolerar eventos fora de ordem, prever assinatura/replay antes de qualquer webhook real e registrar somente auditoria segura sem dados de pagamento. Status financeiro deve permanecer separado de autoridade clinica, e emergencia nao consome trial nem vira cobranca.

Justificativa: billing controla acesso a capacidades clinicas e pode afetar seguranca, LGPD, disponibilidade clinica e experiencia do usuario. Definir estados, gates, idempotencia, eventos fora de ordem, bloqueio apos trial, preservacao de historico, assinatura/replay futura e logs seguros antes do provider reduz risco de cobranca indevida, liberacao clinica incorreta, vazamento de dados de pagamento, confusao entre pagamento e permissao clinica, e acoplamento prematuro ao Mercado Pago. A fase deve falhar fechada e sem Mercado Pago real ate que contratos, testes, DPO/legal e dono financeiro aprovem a integracao.
