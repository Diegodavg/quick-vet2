# Feature Spec - Contratos de Modulo Core

## Objetivo

Definir contratos TypeScript e helpers puros para perfis, organizacoes, trial, contagem de mensagens, seguranca clinica, tipos de fontes e decisoes de acesso.

Esta fundacao deve ser framework-agnostic e nao integrada. Nao inclui banco, API, Mercado Pago, WhatsApp, storage, filas ou providers de IA.

## Escopo

- Tipos de perfis: veterinario, estudante e atendente.
- Status de validacao profissional: nao enviado, pendente, verificado, rejeitado e expirado.
- Tipos e status de organizacao.
- Status de assinatura.
- Avaliacao de trial com regra "7 dias ou 30 mensagens, o que vencer primeiro".
- Recomendacao de contagem de mensagens.
- Flags clinicas de encaminhamento imediato.
- Tipos de fonte e proveniencia de respostas.
- Decisao de acesso por perfil, organizacao, assinatura e trial.

## Fora de escopo

- Persistencia em banco.
- Rotas HTTP.
- Autenticacao real.
- Integracao WhatsApp.
- Integracao Mercado Pago.
- Chamadas de LLM, embeddings ou vector DB.
- Upload, OCR, transcricao ou leitura real de PDFs/imagens.

## Regras de acesso

- Veterinario verificado pode acessar recursos clinicos profissionais, mantendo cautela diagnostica.
- Veterinario nao verificado pode ser limitado ate concluir CRMV.
- Estudante pode acessar conteudo educacional, triagem, evidencias e revisoes com alerta de validacao profissional.
- Atendente pode acessar triagem, orientacao operacional e encaminhamento.
- Atendente nao pode acessar diagnostico diferencial avancado, prescricao ou dosagem medicamentosa.
- Acesso clinico requer assinatura ativa ou trial ativo.
- Billing e onboarding devem continuar acessiveis mesmo sem assinatura ativa.

## Trial

O trial termina no primeiro evento entre:

- 7 dias corridos desde a ativacao;
- 30 mensagens consumidas.

Recomendacao inicial de contagem:

- Contar mensagens inbound iniciadas pelo usuario.
- Contar audio, foto, PDF, documento, exame, laudo ou nova solicitacao relevante.
- Nao contar resposta do assistente inicialmente.
- Nao contar mensagens automaticas de onboarding, aviso de trial, bloqueio ou erro operacional.
- Medir custo de tokens, tools e providers em metricas separadas da franquia do trial.

## Seguranca clinica

As flags canonicas de encaminhamento imediato incluem:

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

Quando qualquer flag imediata for detectada, o contrato deve indicar encaminhamento presencial imediato e bloquear tipos de resposta como diagnostico definitivo, prescricao autonoma e instrucao invasiva remota.

## Proveniencia

Respostas futuras devem registrar se usam:

- literatura cientifica;
- guideline veterinario;
- base medicamentosa;
- base diagnostica;
- caso pratico;
- documento do usuario;
- historico autorizado;
- inferencia do modelo.

Fontes cientificas, guidelines, bases medicamentosas, bases diagnosticas, casos e documentos do usuario devem ter citacao ou referencia sempre que possivel.

## Criterios de aceite

- Contratos compilam como TypeScript sem depender de framework.
- Helpers sao funcoes puras.
- Nao ha provider externo nem acesso a rede.
- Nao ha dependencia de banco ou schema Prisma.
- As regras de trial refletem 7 dias ou 30 mensagens.
- A recomendacao nao cobra respostas do assistente inicialmente.
- As regras de risco clinico incluem os sinais obrigatorios.
- Decisoes de acesso distinguem veterinario, estudante e atendente.
- O modulo documenta seus limites e responsabilidades.
