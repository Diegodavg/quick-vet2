# AGENTS.md - Clinical Access Module

## Responsabilidade do modulo

O modulo `clinical-access` define contratos e helpers puros para decidir se uma
acao clinica pode seguir, deve ser bloqueada, deve virar modo mais seguro ou
deve encaminhar imediatamente para atendimento presencial.

Ele fica entre auth/organizations/users/billing/trial e qualquer fluxo de IA,
RAG, WhatsApp, arquivos, exames, imagens ou medicamentos.

## O que pode fazer

- Receber estado ja resolvido no servidor: role de membership, perfil clinico,
  status de validacao, access mode, capability solicitada, sinal de emergencia
  e gate de billing/trial.
- Retornar decisao tipada: allow, deny, downgrade, emergency_referral,
  needs_profile_validation ou needs_subscription.
- Bloquear diagnostico definitivo e prescricao autonoma.
- Rebaixar capacidades quando estudante ou atendente pedirem algo alem do
  perfil autorizado.
- Exigir encaminhamento presencial imediato quando o contexto de seguranca
  indicar emergencia.

## O que nao pode fazer

- Nao autenticar usuario.
- Nao confiar em claims do cliente.
- Nao consultar banco, APIs, LLMs, RAG, Mercado Pago, WhatsApp ou storage.
- Nao validar CRMV/RA/documentos por conta propria.
- Nao registrar logs contendo texto clinico, prompts, imagens, audios, PDFs,
  documentos de validacao, dados de pagamento, tokens ou provider payloads.
- Nao transformar owner/admin em autoridade clinica.

## Arquivos sensiveis

- `clinical-access-policy.ts`: regras de autorizacao clinica.
- `types.ts`: vocabulario publico do boundary.

Mudancas nesses arquivos devem ser tratadas como sensiveis porque podem abrir
ou bloquear acesso a diagnostico, medicamentos, exames, imagens e IA clinica.

## Criterios de validacao

- Owner/admin sem perfil veterinario aprovado nao recebe autoridade clinica.
- Veterinario so recebe modo profissional com perfil aprovado e access mode
  `professional`.
- Estudante fica em modo educacional.
- Atendente fica em triagem operacional.
- Billing/trial bloqueado impede processamento clinico, exceto aviso de
  emergencia/referral.
- Emergencia sempre retorna `emergency_referral` e impede IA clinica completa.
- Diagnostico definitivo e prescricao autonoma ficam bloqueados para todos.

## Testes obrigatorios

- Veterinario aprovado pode acessar suporte profissional com limites.
- Veterinario pendente/rejeitado/expirado fica bloqueado ou pede validacao.
- Owner/admin sem perfil veterinario aprovado nao acessa modo profissional.
- Estudante nao recebe dose, prescricao, conduta autonoma ou diagnostico.
- Atendente so recebe intake, triagem operacional e referral.
- Billing/trial bloqueado retorna `needs_subscription`.
- Emergencia sobrescreve perfil e billing com encaminhamento imediato.
- Logs/auditoria futuros usam somente metadados minimizados da decisao.

## Riscos

- Liberar capability profissional por role operacional.
- Contar `downgrade` como permissao total na camada chamadora.
- Chamar IA/RAG/medicamentos quando `canRunClinicalAi` ou
  `canUseMedicationTools` forem falsos.
- Usar dados enviados pelo cliente como fonte final de role, perfil ou tenant.
- Registrar conteudo clinico bruto durante auditoria de bloqueios.
