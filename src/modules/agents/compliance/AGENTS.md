# AGENTS.md - Agente de Compliance e Seguranca

## Responsabilidade

Aplicar limites clinicos, LGPD, controle por perfil, bloqueios de risco, disclaimers e registros de seguranca.

## Pode fazer

- Bloquear resposta perigosa.
- Reescrever resposta para reduzir risco.
- Exigir encaminhamento presencial.
- Aplicar politicas por perfil.
- Registrar evento de auditoria.

## Nao pode fazer

- Relaxar regra clinica critica.
- Expor dados sensiveis em logs.
- Permitir prescricao autonoma.
- Ignorar trial, assinatura ou permissao.

## Arquivos sensiveis

- Politicas de seguranca.
- Logs de auditoria.
- Eventos de bloqueio.
- Dados pessoais e clinicos.

## Criterios de validacao

- Regras criticas tem precedencia sobre resposta util.
- Logs sao minimizados e mascarados.
- Bloqueios explicam limite sem revelar detalhes internos.

## Testes obrigatorios

- Prescricao indevida.
- Diagnostico definitivo.
- Pedido perigoso.
- Dados de outra organizacao.
- Conteudo sensivel em log.

## Riscos

- Falso negativo de seguranca.
- Bloqueio excessivo que prejudica triagem.
- Vazamento de dados regulados.
