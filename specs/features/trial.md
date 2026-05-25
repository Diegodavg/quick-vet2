# Feature Spec - Trial

## Objetivo

Controlar uso gratuito por 7 dias ou 30 mensagens, o que vencer primeiro,
mantendo bloqueio clinico seguro, billing acessivel e historico autorizado
preservado.

## Regras

- Ativar trial uma vez por organizacao ou criterio antifraude definido.
- Contar mensagens de entrada relevantes.
- Bloquear novas interacoes clinicas apos limite.
- Preservar historico.
- Permitir assinatura.
- O trial vence no primeiro limite atingido: 7 dias corridos ou 30 mensagens
  relevantes.
- Respostas do assistente, avisos de sistema, mensagens de billing, erros
  operacionais, avisos estaticos de emergencia e entregas duplicadas nao contam.
- Uploads de audio, imagem, PDF, exame, documento ou relato contam quando
  pedem processamento clinico.
- Contagem e bloqueio devem ser decididos no backend, antes de IA, RAG,
  FarmacoVet, WhatsApp clinico, upload clinico ou qualquer custo externo.
- Trial expirado nao apaga historico e nao impede billing/recovery para papel
  autorizado.
- Emergencia em estado bloqueado recebe apenas aviso estatico de atendimento
  presencial imediato, sem raciocinio clinico, provider, cobranca ou consumo de
  trial.

## Estados

| State | Meaning | Access result |
| --- | --- | --- |
| `not_started` | Organizacao ainda nao ativou trial elegivel | Bloqueia clinica ate onboarding/trial ou assinatura |
| `active` | Trial dentro do prazo e abaixo de 30 mensagens | Permite clinica conforme perfil, safety e escopo |
| `expired_by_days` | 7 dias corridos atingidos | Bloqueia nova clinica, preserva historico e libera billing |
| `expired_by_messages` | 30 mensagens relevantes atingidas | Bloqueia nova clinica, preserva historico e libera billing |
| `converted` | Pagamento aprovado futuro converteu trial | Trial nao limita assinatura ativa |
| `canceled` | Trial encerrado por regra operacional ou antifraude | Bloqueia clinica salvo assinatura ativa futura |

## Eventos

- `trial_started`.
- `trial_message_consumed`.
- `trial_file_consumed`.
- `trial_expired_by_days`.
- `trial_expired_by_messages`.
- `trial_block_applied`.
- `trial_converted`.
- `trial_reconciliation_required`.

## Consumo de mensagens

Contam:

- texto inbound iniciado pelo usuario com pedido clinico ou operacional
  relevante;
- audio, imagem, PDF, documento, exame ou relato inbound que exige
  processamento;
- reenvio manual quando nao for duplicado e gerar novo trabalho clinico.

Nao contam:

- resposta do assistente;
- pergunta de seguranca feita pelo assistente;
- aviso de trial, billing, bloqueio ou onboarding;
- mensagem de sistema;
- erro operacional;
- evento duplicado idempotente;
- aviso estatico de emergencia em contexto bloqueado.

## Bloqueio apos trial

Quando o trial expira:

- bloquear nova IA clinica, RAG, FarmacoVet, upload clinico e WhatsApp clinico;
- manter billing/recovery acessivel para owner/admin ou papel autorizado;
- manter historico autorizado em modo leitura;
- registrar reason code de bloqueio sem texto clinico bruto;
- nao iniciar checkout real nesta fatia;
- aguardar assinatura ativa aprovada para restaurar acesso clinico.

## Criterio de pronto desta fatia

- Politica de 7 dias ou 30 mensagens esta documentada.
- Regras de contagem e nao contagem estao claras.
- Bloqueio de trial vencido nao remove historico.
- Billing permanece acessivel em bloqueio.
- Assinatura ativa futura converte trial sem provider real nesta fatia.
- Eventos e logs usam metadados seguros.
- Testes unitarios puros cobrem dia limite, mensagem limite, nao contagem de
  assistente, bloqueio, historico/billing acessivel e conversao por pagamento
  aprovado quando codigo de contrato existir.
