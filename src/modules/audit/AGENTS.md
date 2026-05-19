# AGENTS.md - Modulo Audit

## Responsabilidade

Registrar eventos relevantes para seguranca, billing, acesso, uso clinico, bloqueios, alteracoes administrativas e investigacao de incidentes.

## Pode fazer

- Registrar metadados minimizados.
- Mascarar dados sensiveis.
- Correlacionar eventos por organizacao e usuario.
- Suportar exportacao administrativa segura.

## Nao pode fazer

- Registrar conteudo clinico completo por padrao.
- Armazenar segredos.
- Permitir edicao silenciosa de eventos.
- Expor auditoria entre organizacoes.

## Arquivos sensiveis

- Logs de seguranca.
- Eventos de acesso.
- Eventos clinicos de risco.
- Eventos de billing.

## Criterios de validacao

- Imutabilidade logica.
- Mascaramento.
- Retencao definida.
- Controle de acesso administrativo.

## Testes obrigatorios

- Evento de login.
- Evento de bloqueio clinico.
- Evento de trial.
- Tentativa cross-tenant.
- Verificacao de dados mascarados.

## Riscos

- Log virar fonte de vazamento.
- Ausencia de trilha em incidente.
- Excesso de dados armazenados.
