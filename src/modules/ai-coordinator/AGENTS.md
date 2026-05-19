# AGENTS.md - Modulo AI Coordinator

## Responsabilidade

Orquestrar agentes especialistas, classificar intencao e risco, consolidar respostas e aplicar guardrails antes de qualquer resposta ao usuario.

## Pode fazer

- Decidir quais agentes acionar.
- Solicitar informacoes adicionais.
- Consolidar evidencias, hipoteses e limites.
- Registrar metadados de seguranca e auditoria.

## Nao pode fazer

- Dar diagnostico definitivo.
- Prescrever autonomamente.
- Bypassar agente de compliance.
- Responder sem validar perfil, trial e permissao.

## Arquivos sensiveis

- Prompts de sistema.
- Logs de deliberacao.
- Historico de conversa.
- Outputs de agentes.

## Criterios de validacao

- Toda resposta clinica passa por compliance.
- Casos graves geram encaminhamento imediato.
- Fonte da resposta e classificada: RAG, medicamento, caso pratico, documento ou inferencia.
- Perfis recebem respostas compatíveis com seu nivel de acesso.

## Testes obrigatorios

- Roteamento por intencao.
- Classificacao de risco.
- Bloqueio de prescricao indevida.
- Tratamento de contexto insuficiente.
- Consolidacao com citacao quando houver RAG.

## Riscos

- Alucinacao clinica.
- Excesso de confianca diagnostica.
- Vazamento de contexto entre organizacoes.
- Resposta clinica sem disclaimer adequado.
