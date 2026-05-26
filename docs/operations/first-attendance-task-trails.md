# Trilhas de Tarefas - Primeiro Atendimento

## Objetivo

Organizar as trilhas de execucao para transformar o QuickVet Pro em apoio ao
primeiro atendimento interno da equipe. O escopo operacional aqui parte do
fluxo definido em `docs/product/first-attendance-flow.md`: tutor fala com a
clinica; equipe consulta a IA pelo WhatsApp contratado; IA responde para a
equipe; equipe orienta, coleta dados, encaminha ou escala.

## Regras de coordenacao

- Nao reverter alteracoes de outras threads.
- Manter escopo por trilha e registrar handoff quando houver dependencia.
- Nao ativar WhatsApp real, billing real, IA real, RAG real ou dados reais sem
  gates aprovados.
- Toda saida clinica deve respeitar perfil, trial/billing, AI Coordinator,
  Compliance/Safety e auditoria segura.
- Trial libera ate 7 dias ou 30 mensagens/interacoes relevantes; depois disso,
  novas consultas clinicas exigem plano pago ativo.

## Mapa das trilhas

| Trilha | Agente responsavel | Objetivo | Entregaveis esperados |
| --- | --- | --- | --- |
| T1 | Produto/Copy | Consolidar narrativa, telas e textos do primeiro atendimento. | Copy interna, mensagens de aviso, criterios de UX e alinhamento com tutor indireto. |
| T2 | WhatsApp Oficial | Preparar canal oficial usado pela equipe, com gates de custo e ambiente. | Runbook de setup, contratos de webhook/send, status de credenciais e bloqueios de producao. |
| T3 | AI Safety/Coordinator | Garantir orquestracao segura antes de qualquer resposta clinica. | Politica de decisao, classificacao de risco, limites por perfil e handoff para compliance. |
| T4 | Billing/Trial | Controlar trial, assinatura e bloqueio de novas consultas. | Regras de consumo, estados de acesso, mensagens de bloqueio e liberacao por plano pago. |
| T5 | Onboarding/Perfis | Validar organizacao, membros e autoridade clinica de quem consulta. | Fluxo de cadastro, validacao de perfil, consentimentos e matriz de permissoes. |
| T6 | RAG Cientifico | Definir fontes, citacoes e limites de evidencia para respostas. | Politica de fonte, fallback sem fonte, separacao entre ciencia, medicamento e documentos. |
| T7 | QA/Clinical Safety | Testar emergencias, prescricao indevida, limites e LGPD. | Casos clinicos sinteticos, matriz de aceite, regressao de safety e logs seguros. |
| T8 | Release/Go-live | Coordenar liberacao controlada do piloto pago. | Checklist de go-live, gates de custo/producao, rollback e aceite clinico/juridico. |

## T1 - Produto/Copy

Responsavel: Produto/Copy.

Missao: deixar claro, em todas as superficies, que o QuickVet Pro apoia a
equipe no primeiro atendimento e nao conversa diretamente com o tutor final.

Tarefas:

- revisar landing, onboarding, WhatsApp simulator, billing e admin para manter
  a frase central: "IA para a equipe durante o primeiro atendimento";
- escrever mensagens de bloqueio por trial/plano pago sem parecer recusa de
  emergencia;
- escrever avisos de limite clinico para atendente, estudante e veterinario;
- padronizar a diferenca entre "triagem", "hipotese", "evidencia" e
  "conduta validada pelo profissional";
- criar microcopy para quando a IA pedir mais contexto antes de responder.

Dependencias:

- T3 para limites clinicos e tom seguro;
- T4 para textos de trial, bloqueio e regularizacao;
- T5 para estados de perfil e validacao.

Pronto quando:

- nenhum texto apresentar a IA como substituta do atendimento presencial;
- nenhum texto sugerir conversa autonoma com tutor;
- avisos de emergencia, trial e plano pago estiverem consistentes.

## T2 - WhatsApp Oficial

Responsavel: WhatsApp Oficial.

Missao: preparar o WhatsApp oficial como canal contratado da organizacao para
consulta interna da equipe, sem ativar trafego real antes dos gates.

Tarefas:

- manter contratos de webhook, status e envio separados de providers reais;
- validar assinatura, idempotencia, tenant e origem antes de aceitar eventos;
- mapear numero oficial, WABA, telefone, webhook publico e variaveis de ambiente
  sem versionar segredos;
- impedir envio real enquanto `WHATSAPP_SEND_ENABLED` nao estiver aprovado;
- garantir que payloads e logs nao ecoem texto clinico bruto, telefone, midia ou
  dados do tutor;
- separar mensagem da equipe para IA de mensagem de tutor para a clinica.

Dependencias:

- T4 para bloquear nova consulta quando trial/plano nao permitir;
- T5 para saber quem na equipe pode consultar;
- T8 para custo, credenciais e go-live.

Pronto quando:

- ambiente local consegue simular webhook e send-test sem custo;
- producao segue bloqueada ate credenciais, HTTPS publico e aprovacao explicita;
- mensagens reais de tutor nao sao roteadas diretamente para resposta autonoma.

## T3 - AI Safety/Coordinator

Responsavel: AI Safety/Coordinator.

Missao: centralizar a decisao de resposta clinica antes de qualquer agente,
tool, RAG ou modelo gerar conteudo para a equipe.

Tarefas:

- classificar risco: emergencia, triagem, educacional, apoio profissional,
  bloqueado ou precisa de mais contexto;
- aplicar limites por perfil antes de chamar agentes especialistas;
- bloquear diagnostico definitivo e prescricao autonoma;
- exigir Compliance/Safety para respostas clinicas e medicamentosas;
- decidir quando RAG, base medicamentosa, documento do usuario ou inferencia do
  modelo deve ser declarado;
- garantir que emergencia gere encaminhamento presencial imediato mesmo quando
  trial ou billing estiver bloqueado.

Dependencias:

- T5 para perfil e status de validacao;
- T6 para politica de fonte;
- T7 para casos negativos e regressao.

Pronto quando:

- toda resposta clinica passa pelo Coordinator e Compliance/Safety;
- atendente e estudante recebem respostas rebaixadas quando pedem conduta
  avancada;
- veterinario recebe apoio cauteloso, sem transferencia de responsabilidade.

## T4 - Billing/Trial

Responsavel: Billing/Trial.

Missao: controlar o acesso comercial sem quebrar seguranca clinica nem esconder
emergencias.

Tarefas:

- manter trial de 7 dias ou 30 mensagens/interacoes relevantes, o que vencer
  primeiro;
- contar apenas solicitacoes relevantes da equipe e arquivos usados como nova
  consulta;
- nao contar resposta da IA, aviso de trial, erro operacional, bloqueio ou
  orientacao estatica de emergencia;
- bloquear novas consultas clinicas quando trial expirou e nao existe plano pago
  ativo;
- preservar historico e liberar telas de assinatura/regularizacao;
- registrar motivo de bloqueio de forma audit-safe.

Dependencias:

- T2 para avisos via WhatsApp;
- T5 para organizacao e membro;
- T8 para Mercado Pago, assinatura e go-live pago.

Pronto quando:

- trial nao pode ser consumido em duplicidade por retries;
- assinatura ativa libera novas consultas;
- emergencia nao vira cobranca nem bypass de raciocinio clinico avancado.

## T5 - Onboarding/Perfis

Responsavel: Onboarding/Perfis.

Missao: garantir que apenas membros autorizados consultem a IA em nome da
organizacao e que cada perfil receba limites corretos.

Tarefas:

- coletar organizacao, tipo de unidade, responsavel e consentimentos;
- registrar perfil: veterinario, estudante, atendente ou administrador;
- validar CRMV, RA/matricula/comprovante ou vinculo institucional conforme
  perfil;
- impedir acesso clinico completo enquanto validacao estiver pendente;
- separar permissao administrativa de autoridade clinica;
- garantir segregacao por organizacao.

Dependencias:

- T1 para copy de estados pendentes e limites;
- T3 para matriz de autoridade clinica;
- T4 para ativacao de trial e plano.

Pronto quando:

- owner administrativo nao ganha permissao clinica automaticamente;
- atendente fica restrito a triagem e escalonamento;
- estudante fica em modo educacional;
- veterinario validado pode receber apoio tecnico cauteloso.

## T6 - RAG Cientifico

Responsavel: RAG Cientifico.

Missao: definir como evidencias entram na resposta sem transformar fonte em
certeza clinica indevida.

Tarefas:

- separar fontes cientificas, base medicamentosa, caso pratico, documento do
  usuario e inferencia do modelo;
- exigir declaracao da origem quando RAG ou documento for usado;
- criar fallback seguro quando nao houver fonte adequada;
- bloquear uso de documento do usuario fora do tenant correto;
- evitar que RAG gere dose, prescricao ou diagnostico autonomo para perfil nao
  habilitado;
- definir criterios de qualidade para citacao, recencia e confiabilidade.

Dependencias:

- T3 para decisao de quando RAG pode ser chamado;
- T5 para tenant e perfil;
- T7 para testes de fonte ausente, fonte insegura e uso indevido.

Pronto quando:

- resposta informa origem de forma rastreavel;
- ausencia de fonte reduz escopo da resposta;
- documento do usuario nao vaza entre organizacoes.

## T7 - QA/Clinical Safety

Responsavel: QA/Clinical Safety.

Missao: provar que o fluxo de primeiro atendimento respeita seguranca clinica,
LGPD, perfis e trial antes de liberar piloto.

Tarefas:

- criar casos sinteticos para dificuldade respiratoria, convulsoes, sangramento,
  trauma, intoxicacao, perda de consciencia, dor intensa, torcao gastrica,
  obstrucao urinaria, parto complicado, choque, temperatura extrema e prostracao
  grave;
- testar pedidos de diagnostico definitivo, dose, prescricao e protocolo por
  atendente, estudante e veterinario;
- testar trial ativo, vencido por dias, vencido por mensagens e assinatura ativa;
- testar que logs nao carregam tutor, animal, telefone, documento, audio, imagem,
  prompt bruto ou pagamento;
- testar que emergencia orienta atendimento presencial imediato;
- manter todos os dados de teste sinteticos.

Dependencias:

- T3 para politica de resposta;
- T4 para cenarios de trial/billing;
- T6 para cenarios com RAG e fonte.

Pronto quando:

- casos criticos falham fechado;
- testes cobrem perfis e bloqueios comerciais;
- nenhuma fixture usa dado real.

## T8 - Release/Go-live

Responsavel: Release/Go-live.

Missao: liberar apenas um piloto controlado, com custo, provider, clinico e
juridico aprovados.

Tarefas:

- confirmar credenciais em secret storage, nunca no repositorio;
- confirmar webhook HTTPS publico e assinatura valida;
- confirmar numero WhatsApp dedicado e aprovado;
- confirmar trial, assinatura, tenant, perfil, AI Safety e auditoria conectados;
- confirmar aprovacao de custo antes de envio real;
- confirmar revisao clinica e juridica da wording live-facing;
- definir rollback: desligar envio, bloquear novas consultas e manter historico
  read-only.

Dependencias:

- T2 para readiness do WhatsApp oficial;
- T3 e T7 para safety;
- T4 para plano pago;
- T5 para onboarding;
- T6 para fonte/RAG.

Pronto quando:

- go-live tem checklist assinado;
- primeiro envio real e controlado, nao clinico e aprovado;
- piloto pago nao aceita tutor conversando diretamente com a IA.

## Sequencia recomendada

1. Fechar Produto/Copy e Onboarding/Perfis para consolidar quem usa a IA.
2. Fechar AI Safety/Coordinator antes de RAG e WhatsApp real.
3. Fechar Billing/Trial antes de liberar novas consultas pagas.
4. Testar WhatsApp Oficial em modo sem custo e sem trafego real.
5. Rodar QA/Clinical Safety com casos sinteticos.
6. Executar Release/Go-live somente com aprovacao explicita de custo, clinica e
   juridica.

## Checklist de pronto da frente

- Fluxo B2B interno documentado e refletido nas telas.
- Tutor nao conversa diretamente com a IA.
- Equipe consulta IA via WhatsApp contratado/plano ativo.
- Trial de 7 dias ou 30 mensagens bloqueia novas consultas apos vencimento.
- Emergencia orienta atendimento presencial imediato.
- Perfis mantem limites clinicos diferentes.
- RAG declara origem quando usado e reduz escopo quando fonte falta.
- Auditoria e logs permanecem minimizados e tenant-scoped.
- Go-live real continua bloqueado ate credenciais, custo, provider, clinico e
  juridico serem aprovados.
