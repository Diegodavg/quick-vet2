# QuickVet Pro Launch Readiness Blueprint

Atualizado em: 2026-05-26.

## Resumo executivo

QuickVet Pro ja tem fundacao tecnica forte, simulador de atendimento, webhook oficial do WhatsApp, auto-resposta controlada de piloto, gates de seguranca, trial local, documentacao, specs e testes.

Ainda nao esta pronto para venda publica ampla. Esta pronto para demonstracao e piloto controlado com contatos autorizados, desde que o ambiente publicado esteja com as variaveis corretas e o envio real esteja conscientemente habilitado.

## Status por trilha

| Trilha | Agente lider | Status | Pode seguir sem usuario? | Observacao |
| --- | --- | --- | --- | --- |
| Produto e posicionamento | product-architect | Pronto para piloto | Sim | Produto definido como apoio da equipe veterinaria, nao tutor direto. |
| WhatsApp oficial | whatsapp-builder | Parcial | Parcial | Webhook e resposta piloto existem; deploy/Netlify login e variaveis de producao ainda precisam estar ativos. |
| IA no WhatsApp | ai-coordinator | Preparado | Sim | Gate criado; OpenAI real fica bloqueado ate aprovacao de custo. |
| Trial 7 dias/30 mensagens | billing-specialist | Parcial | Sim | Contrato, schema e contador local existem; falta persistencia real. |
| Billing Mercado Pago | billing-specialist | Contrato pronto | Sim, sem ativar custo | Falta assinatura recorrente real e webhooks produtivos. |
| Persistencia | persistence-builder | Parcial | Sim | Schema Prisma e in-memory trial prontos; falta banco real, migrations e adapter Prisma. |
| Auth e organizacoes | auth-builder | Parcial | Sim | Scaffolds e guards existem; falta provider real e sessao produtiva. |
| RAG cientifico | rag-clinical-agent | Parcial | Sim | Politica e registro de fontes existem; falta ingestion real, embeddings e base vet indexada. |
| Seguranca/LGPD | security-reviewer | Forte para MVP | Sim | Muitos contratos/testes; precisa revisao juridica antes de venda publica. |
| Clinica/compliance | clinical-safety-reviewer | Forte para MVP | Sim | Regras de emergencia e prescricao bloqueada cobertas; precisa revisao veterinaria formal. |
| Deploy | release-manager | Bloqueado | Nao | Netlify CLI nao esta logado nesta maquina e nao ha Git remote configurado. |

## O que ja esta demonstravel

- Landing/app local.
- Simulador WhatsApp + IA.
- Contador de trial simulado com limite 30 mensagens.
- Gate de WhatsApp oficial.
- Webhook oficial com assinatura.
- Auto-resposta controlada para piloto autorizado.
- Gate de custo para envio real.
- Gate de custo para OpenAI no WhatsApp.
- Status seguro sem mostrar tokens, telefones completos ou chaves.

## O que bloqueia venda publica

1. Deploy publico atualizado: Netlify precisa estar logado ou Git remote precisa existir.
2. Persistencia real: PostgreSQL/Prisma com migrations, adapter e isolamento por organizacao.
3. Auth real: login, organizacao, membros e validacao de perfil profissional.
4. Billing real: Mercado Pago recorrente, webhooks, trial e bloqueio automatico.
5. WhatsApp producao: variaveis finais no Netlify, lista piloto, envio real e logs.
6. IA real no WhatsApp: habilitar OpenAI somente apos aprovacao de custo e monitoramento.
7. RAG cientifico: ingestion de fontes veterinarias, embeddings, citacao e avaliacao.
8. Revisao juridica/LGPD: termos, privacidade, retencao e consentimento.
9. Revisao clinica: aprovacao formal das mensagens, disclaimers e limites de conduta.
10. Rotacao de segredos: credenciais expostas em conversa/processo anterior devem ser substituidas antes da venda.

## Proxima ordem de execucao

1. Resolver deploy: login Netlify ou configurar remote Git.
2. Implementar adapter Prisma local para trial usage e audit append, ainda com dados fake.
3. Implementar auth real escolhido e proteger rotas.
4. Implementar organizacao/membros/perfil profissional no fluxo real.
5. Implementar Mercado Pago sandbox e webhooks.
6. Ligar trial real ao WhatsApp.
7. Ligar OpenAI no WhatsApp atras de `WHATSAPP_AI_COST_APPROVED=true`.
8. Implementar RAG cientifico com fontes veterinarias aprovadas.
9. Rodar beta com 1 clinica/1 numero/contatos autorizados.
10. Fazer go/no-go juridico, LGPD e clinico antes de venda ampla.

## Decisao operacional atual

O melhor caminho comercial agora e vender como piloto assistido/beta fechado, nao como SaaS publico self-service.

Mensagem segura para cliente piloto:

> QuickVet Pro esta em piloto fechado para equipes veterinarias. O assistente apoia triagem e primeiro atendimento pelo WhatsApp da equipe, com limites clinicos claros, sem substituir consulta presencial, sem diagnostico definitivo e sem prescricao autonoma.

## Bloqueios que exigem Diego

- Login/autorizacao Netlify ou token de deploy.
- Definicao final de preco/plano.
- Habilitar custo de OpenAI no WhatsApp.
- Habilitar custo/envio real ampliado no WhatsApp.
- Credenciais Mercado Pago.
- Escolha final de auth provider se houver custo.
- Aprovacao juridica/LGPD.
- Aprovacao clinica formal.
