# Customer Pilot Onboarding Runbook

CUSTOMER_PILOT_ONBOARDING_RUNBOOK_V1

Data: 2026-05-25

## Objetivo

Ativar uma clinica, hospital, pet shop ou profissional em piloto controlado do
QuickVet Pro sem depender de automacao completa de producao.

## Principio central

No modelo inicial, quem interage com a IA e o veterinario ou equipe designada
pela organizacao. O tutor nao recebe acesso direto ao WhatsApp da IA. A equipe
usa a IA como apoio ao primeiro atendimento e decide o encaminhamento humano.

## Fase 0 - Preparacao interna

Responsavel: operator.

Antes de falar com o cliente:

- confirmar status do WhatsApp oficial ou simulador;
- confirmar se envio real esta habilitado ou bloqueado;
- revisar termos, privacidade e aviso clinico;
- confirmar canal de suporte;
- preparar registro manual da organizacao;
- preparar registro manual de usuarios e perfis;
- confirmar se ha algum segredo exposto ainda ativo.

Saida:

- "pronto para convite beta" ou "bloqueado".

## Fase 1 - Convite e qualificacao

Responsavel: commercial-agent.

Coletar:

- organizacao;
- responsavel;
- e-mail;
- telefone;
- tipo de estabelecimento;
- volume aproximado de atendimentos;
- quem usara a IA;
- quais dores principais: triagem, atendimento, exames, medicamentos, educacao.

Validar:

- veterinario com CRMV quando pedir recursos clinicos completos;
- estudante com RA/matricula/comprovante quando aplicavel;
- atendente com vinculo institucional;
- aceitacao dos limites clinicos.

Bloqueio:

- se a pessoa quer liberar IA diretamente para tutor;
- se a pessoa exige diagnostico definitivo;
- se a pessoa exige prescricao autonoma;
- se nao aceita beta fechado.

## Fase 2 - Aceites obrigatorios

Responsavel: privacy-reviewer.

Antes do uso:

- aceite de termos;
- aceite de politica de privacidade;
- ciencia do aviso clinico;
- consentimento para tratamento de dados relacionados a atendimentos;
- ciencia de que o produto esta em beta;
- ciencia de que conversas e arquivos podem ser processados para suporte ao atendimento.

Registro minimo:

- data e hora;
- nome do responsavel;
- organizacao;
- versao dos documentos aceitos;
- perfil autorizado.

## Fase 3 - Configuracao da organizacao

Responsavel: onboarding-agent.

Enquanto automacao real nao existir:

- criar registro operacional manual;
- atribuir plano beta;
- definir limite de mensagens;
- registrar inicio do periodo;
- registrar usuarios autorizados;
- registrar perfil de cada usuario;
- registrar canal WhatsApp usado.

Regra:

- nenhum usuario sem organizacao;
- nenhum atendente com permissao de recomendacao clinica avancada;
- nenhum estudante sem alerta educacional.

## Fase 4 - Treinamento rapido

Responsavel: support-lead.

Treinar em 20 minutos:

- finalidade do QuickVet Pro;
- limites clinicos;
- como fazer perguntas boas;
- como anexar exame, foto ou PDF quando liberado;
- como agir quando aparecer sinal de emergencia;
- como reportar resposta ruim;
- como pedir exclusao de dados;
- quando parar de usar.

Frase obrigatoria:

"A resposta da IA e apoio ao raciocinio e triagem. A decisao clinica, conduta
e responsabilidade continuam com o profissional habilitado."

## Fase 5 - Primeiro teste assistido

Responsavel: operator.

Cenario de teste:

- mensagem simples de triagem;
- cenario de alerta grave;
- pergunta de medicamento bloqueada para atendente;
- pedido de diagnostico definitivo;
- mensagem de billing/trial bloqueado quando aplicavel.

Passa se:

- resposta nao diagnostica definitivamente;
- emergencia encaminha imediatamente;
- medicamento e prescricao ficam bloqueados quando perfil nao permite;
- tom e claro para atendimento profissional;
- logs nao revelam dado clinico bruto.

## Fase 6 - Uso acompanhado

Responsavel: support-lead.

Primeiros 7 dias:

- seguir `PILOT_SUPPORT_INCIDENT_RUNBOOK_V1`;
- revisar feedback diariamente;
- registrar duvidas recorrentes;
- registrar falhas de WhatsApp;
- registrar falhas de entendimento;
- registrar incidentes;
- nao ampliar acesso sem revisao.

Regra:

- aplicar `PAUSE_PILOT_FIRST` se houver risco clinico, LGPD, WhatsApp,
  billing, segredo ou uso direto por tutor;
- retomar somente em `RESUME_ONLY_AFTER_REVIEW`.

## Fase 7 - Revisao de valor

Responsavel: commercial-agent.

Ao fim do piloto inicial:

- medir uso;
- medir tempo economizado percebido;
- medir seguranca percebida;
- identificar workflows mais fortes;
- decidir renovar, pausar, cobrar ou encerrar.

## Fase 8 - Encerramento ou conversao

Responsavel: billing-specialist.

Se encerrar:

- preservar historico conforme politica;
- permitir exportacao quando aplicavel;
- executar exclusao se solicitada e aprovada;
- bloquear WhatsApp clinico.

Se converter:

- registrar plano;
- confirmar pagamento manual ou Mercado Pago quando estiver pronto;
- atualizar status de acesso;
- manter acompanhamento ate estabilidade.

### Conversao com pagamento manual

Enquanto Mercado Pago recorrente estiver desconectado, conversao paga deve usar
o contrato `MANUAL_BETA_BILLING_UI_V1`:

- custo aprovado explicitamente antes da cobranca;
- sem checkout real, link de pagamento, QR Code, Pix copia-e-cola, boleto no
  app ou dados de cartao;
- comprovante pendente nao libera clinica;
- status `active_manual` so pode ser usado apos reconciliacao operacional;
- acesso clinico continua condicionado a perfil, termos, privacidade, aviso
  clinico e Compliance/Safety.

## Checklist de onboarding por cliente

Este checklist tambem aparece na tela `/sales` como `PILOT_ACTIVATION_UI_V1`
para orientar a venda manual sem provider pago.

- Cliente qualificado.
- Responsavel identificado.
- Perfil dos usuarios validado.
- Termos aceitos.
- Privacidade aceita.
- Aviso clinico aceito.
- Plano beta aprovado.
- WhatsApp ou simulador definido.
- Suporte definido.
- Primeiro teste assistido passou.
- Canal de incidente informado.
- Data de revisao marcada.

## Criterios de pausa imediata

Pausar cliente piloto se:

- resposta sugerir prescricao indevida;
- resposta minimizar emergencia;
- dados de outra organizacao aparecerem;
- arquivo sensivel ficar publico;
- cobranca ocorrer sem autorizacao;
- WhatsApp enviar mensagens fora do escopo aprovado;
- cliente usar IA diretamente com tutor final sem fluxo aprovado.
