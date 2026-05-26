# AGENTS.md - Modulo Quality

## Responsabilidade

Modelar contratos provider-free de qualidade, hardening e release readiness para o QuickVet Pro.

## Pode fazer

- Avaliar gates declarativos de release, seguranca clinica, red-team, LGPD, isolamento por tenant, readiness de providers e rollback/incidente.
- Bloquear producao quando houver dependencia externa sem aprovacao explicita para producao.
- Gerar findings, required actions e metadata segura para auditoria sem usar dados reais.

## Nao pode fazer

- Conectar banco, rede, IA, WhatsApp, Mercado Pago, storage, auth real ou qualquer API externa.
- Importar SDKs ou clients de providers.
- Ler, persistir ou logar dados clinicos reais, mensagens brutas, documentos, imagens, audios, tokens ou segredos.
- Executar validacao probabilistica ou dependente de horario atual.

## Fronteira provider-free

Este modulo recebe snapshots declarativos e retorna decisoes deterministicas. Qualquer integracao real deve ficar fora de `src/modules/quality/**` e passar por specs, ADRs, testes e aprovacao explicita.

## Criterios de validacao

- TypeScript compila em modo estrito.
- Nenhum import de provider externo e nenhuma chamada de rede/banco.
- Gates de producao falham fechado quando dependencias externas nao estao aprovadas para producao.
- Findings e metadata nao incluem conteudo clinico bruto nem identificadores sensiveis.

## Riscos

- Liberar producao com provider nao aprovado.
- Tratar red-team ou seguranca clinica como checklist superficial.
- Expor dados sensiveis em logs de qualidade.
- Permitir regressao cross-tenant por falta de gate especifico.
