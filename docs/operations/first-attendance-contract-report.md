# Relatorio operacional - contrato de apoio ao primeiro atendimento

Data: 2026-05-21

## Objetivo

Registrar o marco tecnico "contrato de apoio ao primeiro atendimento" como
acordo operacional minimo para acelerar o QuickVet Pro sem depender de
credenciais, custos ou integracoes reais.

O contrato define que o produto apoia a equipe da clinica, hospital veterinario
ou pet shop durante o primeiro atendimento. Ele nao atende o tutor de forma
autonoma, nao substitui consulta presencial, nao emite diagnostico definitivo e
nao prescreve sem validacao profissional.

## Fluxo correto

1. O tutor aciona a clinica presencialmente, por telefone ou pelo canal de
   atendimento da organizacao.
2. A equipe registra o minimo necessario: especie, idade aproximada, sinais,
   duracao, contexto, gravidade percebida e perfil de quem esta consultando.
3. Um membro autorizado da organizacao consulta a IA pelo WhatsApp contratado do
   plano ou trial, sempre em nome da equipe.
4. O sistema valida tenant, organizacao, membro, perfil, trial ou plano ativo,
   permissoes e regras de seguranca clinica antes de liberar resposta clinica.
5. O Coordenador AI e o Agente de Compliance e Seguranca classificam o pedido e
   aplicam limites por perfil.
6. A IA responde para a equipe, nao diretamente para o tutor.
7. A equipe interpreta a resposta dentro do proprio papel profissional, coleta
   mais dados, orienta o tutor, escala para veterinario ou encaminha para
   atendimento presencial imediato.
8. O sistema registra auditoria minima e segura, sem expor texto clinico bruto,
   documentos, imagens, audios, telefone, dados de pagamento ou dados pessoais
   sem finalidade clara.

## Limites clinicos

- Sinais graves devem gerar orientacao de atendimento veterinario presencial
  imediato, mesmo quando trial, billing ou plano estiverem bloqueados.
- Atendentes recebem apenas apoio de triagem operacional, coleta de dados,
  sinais de alerta e escalonamento.
- Estudantes recebem apoio educacional, com limites claros e sem conduta
  autonoma.
- Veterinarios validados podem receber apoio tecnico cauteloso, evidencias e
  organizacao de raciocinio, mas continuam responsaveis pela decisao clinica.
- A IA nao deve apresentar diagnostico definitivo, prescricao autonoma, dose ou
  protocolo terapeutico como decisao final do sistema.
- Quando houver RAG, documento do usuario, base medicamentosa ou inferencia do
  modelo, a origem deve ser declarada conforme a politica de evidencias.

## Limites comerciais e operacionais

- O WhatsApp tratado neste marco e um canal contratado da organizacao, usado
  pela equipe autorizada; nao e um bot aberto para o tutor final.
- O trial pode liberar consultas por 7 dias ou 30 interacoes relevantes, o que
  vencer primeiro, conforme politica vigente.
- Apos o fim do trial, novas consultas clinicas exigem assinatura ativa, sem
  bloquear avisos estaticos de emergencia.
- Nenhuma integracao real e prometida por este marco: WhatsApp real, Mercado
  Pago, IA paga, RAG real, storage real e producao continuam dependentes de
  credenciais, aprovacao de custo, aprovacao de producao e revisao
  clinico-juridica.
- O trabalho local pode seguir com contratos, simuladores, fakes, fixtures
  sinteticas, specs e testes sem custo.

## Validacoes esperadas

- Validar que o tutor nunca e tratado como usuario direto da IA.
- Validar que apenas membros vinculados ao tenant correto consultam a IA.
- Validar perfil e permissao antes de resposta: atendente, estudante,
  veterinario ou administrador.
- Validar que administrador financeiro nao ganha autoridade clinica
  automaticamente.
- Validar trial ativo, trial vencido por dias, trial vencido por interacoes e
  plano ativo.
- Validar que emergencia nao consome trial e nao libera raciocinio clinico
  avancado para perfil nao habilitado.
- Validar que logs e auditoria usam metadados seguros, mascarados e
  tenant-scoped.
- Validar que dados de teste sao sinteticos e nao incluem tutor, animal,
  exame, audio, imagem, documento ou pagamento real.

## Riscos

- Confundir o produto com atendimento direto ao tutor e abrir risco clinico,
  juridico e comercial.
- Liberar WhatsApp real antes de assinatura de webhook, idempotencia, tenant,
  logs seguros e aprovacao de custo.
- Tratar bloqueio comercial como bloqueio de emergencia, atrasando
  encaminhamento presencial imediato.
- Permitir que perfil nao habilitado receba prescricao, dose, diagnostico ou
  conduta avancada.
- Registrar texto clinico bruto ou dados pessoais em logs, fixtures ou eventos
  de auditoria.
- Prometer integracoes pagas ou producao antes de credenciais, revisoes e gates
  aprovados.

## Proximos passos

1. Alinhar specs e criterios de aceite do primeiro atendimento com este
   contrato operacional.
2. Criar ou revisar contratos locais para intake, gate de acesso, classificacao
   de risco, resposta segura e auditoria minima.
3. Manter providers reais isolados atras de fakes/adapters sem custo ate haver
   aprovacao explicita.
4. Cobrir os cenarios principais com testes unitarios e fixtures sinteticas:
   perfis, trial, plano, emergencia, prescricao indevida e logs seguros.
5. Revisar copy de telas e mensagens para reforcar que a IA apoia a equipe, nao
   conversa diretamente com o tutor.
6. Registrar qualquer decisao tecnica nova em `docs/architecture/decisions.md`
   quando ela sair do nivel operacional e virar arquitetura aprovada.

## Arquivos alterados

- `docs/operations/first-attendance-contract-report.md`
