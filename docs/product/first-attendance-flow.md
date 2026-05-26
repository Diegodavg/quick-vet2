# Fluxo de Primeiro Atendimento

## Objetivo

Definir o fluxo correto do QuickVet Pro como apoio interno ao primeiro
atendimento de clinicas, hospitais veterinarios e pet shops. A IA especializada
responde para a equipe da organizacao pelo WhatsApp contratado, nao diretamente
para o tutor.

## Posicionamento do produto

QuickVet Pro nao e um bot autonomo para tutor final. O produto apoia a equipe
quando o tutor chega presencialmente, liga para a recepcao ou envia mensagem
para a clinica. A equipe consulta a IA durante o atendimento, interpreta a
resposta dentro do proprio papel profissional e decide a proxima acao segura.

O valor central do MVP e reduzir atrito no primeiro atendimento:

- organizar sintomas, historico e contexto inicial;
- apontar sinais de alerta e necessidade de atendimento presencial imediato;
- orientar coleta de dados essenciais;
- apoiar triagem e escalonamento interno;
- consultar evidencias e limites clinicos quando permitido pelo perfil;
- manter trial, assinatura e auditoria como gates antes de novas consultas.

## Atores

| Ator | Papel no fluxo |
| --- | --- |
| Tutor | Chega na unidade, liga ou manda mensagem para a clinica. Nao conversa diretamente com a IA do QuickVet Pro. |
| Atendente | Coleta dados, consulta a IA para triagem operacional e encaminha para veterinario quando houver risco ou pedido clinico avancado. |
| Medico veterinario | Consulta a IA para apoio ao raciocinio, evidencias e organizacao clinica, sem receber diagnostico definitivo automatico. |
| Estudante | Usa modo educacional, com limites mais estritos e sem prescricao autonoma. |
| Administrador/owner | Contrata plano, acompanha consumo, gerencia membros, perfis e WhatsApp da organizacao. |
| QuickVet Pro IA | Responde internamente para a equipe, com guardrails clinicos, RAG quando disponivel e limites por perfil. |

## Canais de entrada do tutor

O tutor pode iniciar o atendimento por tres caminhos:

1. Presencialmente, no balcao da clinica, hospital ou pet shop.
2. Por ligacao telefonica recebida pela equipe.
3. Por mensagem enviada para o canal de atendimento da organizacao.

Em todos os casos, a interface com o QuickVet Pro continua sendo da equipe. O
tutor nao recebe uma resposta direta gerada pela IA, salvo se a equipe decidir
usar trechos revisados manualmente na propria comunicacao.

## Jornada operacional

| Etapa | Quem atua | Resultado esperado |
| --- | --- | --- |
| 1. Entrada do atendimento | Tutor e equipe | Tutor relata demanda inicial por balcao, telefone ou mensagem. |
| 2. Registro minimo | Atendente ou veterinario | Equipe registra especie, idade aproximada, sinais, duracao, contexto e urgencia percebida. |
| 3. Consulta ao QuickVet Pro | Atendente, estudante ou veterinario | Profissional autorizado envia pergunta pelo WhatsApp contratado do plano/trial. |
| 4. Gates de acesso | Sistema | Organizacao, perfil, validacao, trial/assinatura e seguranca clinica sao checados antes da IA. |
| 5. Resposta segura da IA | AI Coordinator e Compliance | IA devolve triagem, perguntas adicionais, sinais de alerta, fontes ou limites, conforme perfil. |
| 6. Acao da equipe | Equipe da organizacao | Equipe orienta tutor, coleta mais dados, encaminha presencialmente ou escala para veterinario. |
| 7. Registro e auditoria | Sistema | Evento audit-safe registra decisao, contagem de trial quando aplicavel e flags de seguranca. |
| 8. Continuidade | Equipe | Caso segue para atendimento presencial, acompanhamento interno, assinatura ou bloqueio por trial. |

## Gates antes da resposta

Antes de qualquer resposta clinica nao emergencial, o sistema deve validar:

- organizacao ativa e tenant correto;
- membro vinculado a organizacao;
- perfil informado e, quando aplicavel, validado;
- permissao por perfil: veterinario, estudante ou atendente;
- trial ativo ou assinatura paga ativa;
- ausencia de bloqueio operacional, billing ou compliance;
- classificacao de risco clinico pelo Coordenador AI e Compliance/Safety;
- politica de fontes quando RAG, base medicamentosa ou documento do usuario for usado.

Quando houver sinal grave, o sistema deve priorizar orientacao de atendimento
veterinario presencial imediato. Essa orientacao nao deve depender de pagamento
e nao deve liberar raciocinio clinico avancado para perfil nao habilitado.

## Trial e plano pago

O trial inicial libera a equipe para consultar a IA por ate 7 dias corridos ou
30 mensagens/interacoes relevantes, o que vencer primeiro. Depois do fim do
trial, novas consultas clinicas ficam bloqueadas ate a assinatura paga estar
ativa.

Conta para trial:

- pergunta clinica enviada pela equipe;
- audio, imagem, PDF ou documento usado como nova solicitacao relevante;
- reprocessamento solicitado pela equipe.

Nao deve contar para trial:

- resposta da IA;
- aviso de trial;
- mensagem de bloqueio;
- erro operacional;
- orientacao estatica de emergencia sem processamento clinico completo.

## Limites clinicos por perfil

| Perfil | Pode receber | Nao pode receber |
| --- | --- | --- |
| Atendente | Triagem operacional, coleta de dados, sinais de alerta, encaminhamento e escalonamento. | Diagnostico definitivo, prescricao, dose, protocolo terapeutico autonomo ou conduta avancada. |
| Estudante | Conteudo educacional, raciocinio guiado, perguntas de estudo e limites claros. | Prescricao autonoma, recomendacao definitiva ou conduta sem validacao profissional. |
| Veterinario validado | Apoio tecnico cauteloso, diferenciais, evidencias, perguntas de anamnese e consulta a fontes. | Diagnostico definitivo automatico ou substituicao da responsabilidade profissional. |

## Dados minimos para a consulta

A equipe deve tentar coletar o minimo necessario antes de consultar a IA:

- especie;
- idade aproximada ou fase de vida;
- peso aproximado quando relevante;
- sexo e status reprodutivo quando conhecido;
- sinal principal e duracao;
- severidade percebida;
- historico recente, trauma, ingestao de toxicos ou medicacoes quando houver;
- se o animal esta presente, em deslocamento ou remoto;
- perfil de quem esta consultando a IA.

Quando faltar informacao essencial, a IA deve pedir contexto adicional ou
responder com limites, sem inventar dados.

## Estados do fluxo

| Estado | Descricao | Proxima acao |
| --- | --- | --- |
| `intake_started` | Atendimento iniciado pela equipe. | Coletar dados minimos. |
| `ai_query_requested` | Equipe pediu apoio ao QuickVet Pro. | Rodar gates de acesso e safety. |
| `blocked_by_trial_or_billing` | Trial acabou ou assinatura nao esta ativa. | Mostrar aviso de regularizacao e preservar historico. |
| `emergency_referral_only` | Sinal grave detectado. | Orientar atendimento veterinario presencial imediato e escalar. |
| `triage_response_ready` | Resposta segura para atendente/estudante. | Equipe decide coleta adicional, encaminhamento ou veterinario. |
| `professional_support_ready` | Resposta tecnica para veterinario validado. | Veterinario avalia, valida e decide conduta. |
| `needs_more_context` | Dados insuficientes. | Equipe coleta informacoes adicionais. |
| `closed_or_handed_off` | Primeiro atendimento concluido ou escalado. | Registrar auditoria minima. |

## Criterios de aceite do fluxo

- O produto fica descrito como apoio interno da equipe, nao atendimento direto
  ao tutor.
- WhatsApp e tratado como canal contratado/plano pago usado pela equipe.
- Trial de 7 dias ou 30 mensagens aparece como gate de novas consultas.
- Respostas clinicas passam por AI Coordinator e Compliance/Safety.
- Perfis de atendente, estudante e veterinario mantem limites diferentes.
- Emergencias geram encaminhamento presencial imediato.
- Logs e auditoria nao expoem texto clinico bruto, tutor, animal, documentos,
  audio, imagem ou dados de pagamento sem finalidade e mascaramento.
