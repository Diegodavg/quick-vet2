# Beta Go-To-Market Runbook

BETA_GTM_RUNBOOK_V1

Data: 2026-05-25

## Objetivo

Colocar o QuickVet Pro em condicao de vender beta fechado com seguranca, sem
confundir beta operacional com produto publico pronto. Este runbook orienta
venda, ativacao, suporte e comunicacao ate Mercado Pago recorrente, auth real,
persistencia completa, IA real e RAG cientifico estarem aprovados.

## Posicionamento aprovado para beta

Mensagem curta:

QuickVet Pro e um apoio via WhatsApp para veterinarios e equipe designada no
primeiro atendimento. A IA ajuda a organizar triagem, perguntas iniciais,
alertas de risco e consulta de evidencias, mas nao substitui consulta
veterinaria presencial, nao fecha diagnostico definitivo e nao prescreve de
forma autonoma.

Fluxo inicial:

- tutor fala com a clinica, hospital, pet shop ou equipe;
- atendente ou veterinario consulta a IA pelo WhatsApp da plataforma;
- profissional/equipe usa a resposta como apoio operacional;
- decisao clinica e encaminhamento continuam sob responsabilidade humana.

## Oferta permitida agora

Permitido:

- beta fechado para poucas clinicas selecionadas;
- ativacao manual por organizacao;
- contrato, aceite ou proposta manual;
- pagamento manual somente apos aprovacao comercial do usuario;
- uso de simulador ou WhatsApp oficial quando verificado;
- comunicacao honesta de que billing recorrente ainda esta em implantacao.

## CTA publico de beta

A landing pode exibir uma secao `BETA_REQUEST_UI_V1` com "Solicitar beta
fechado" quando a comunicacao mantiver estes limites:

- status `MUST_BE_MANUAL`;
- sem formulario real;
- sem checkout publico;
- pagamento manual aprovado antes de cobrar;
- uso por veterinario ou equipe designada;
- tutor final nao conversa direto com a IA no modelo inicial.

Nao permitido:

- checkout publico automatico;
- promessa de IA clinica validada em producao;
- promessa de RAG cientifico indexado se a base ainda nao estiver alimentada;
- liberar tutor final para conversar diretamente com a IA no modelo inicial;
- aceitar dados clinicos reais sem consentimento e aprovacao de producao.

## Trilha de venda beta

### Passo 1 - Qualificar cliente

Responsavel: commercial-agent.

Coletar:

- nome da organizacao;
- CNPJ ou identificacao comercial quando aplicavel;
- responsavel tecnico ou responsavel operacional;
- e-mail;
- telefone;
- perfil principal de uso: veterinario, atendente, estudante ou misto;
- volume esperado de atendimentos;
- aceite de beta fechado.

Resultado esperado:

- cliente aprovado para piloto, recusado ou pendente de documento.

### Passo 2 - Confirmar limites clinicos

Responsavel: clinical-safety-reviewer.

Antes de ativar:

- explicar que o sistema e apoio ao primeiro atendimento;
- confirmar que nao substitui consulta presencial;
- confirmar que nao prescreve autonomamente;
- confirmar que casos graves devem ir para atendimento presencial imediato;
- registrar aceite.

### Passo 3 - Definir plano beta

Responsavel: billing-specialist.

Opcoes seguras:

- beta gratuito controlado;
- beta pago manual com periodo combinado;
- beta pago manual com limite de mensagens.

Obrigatorio:

- perguntar antes de qualquer custo;
- nao ativar Mercado Pago recorrente sem checkout e webhook testados;
- registrar plano, periodo, responsavel e data de revisao.

## Cobranca manual de beta

A tela `/billing` pode exibir `MANUAL_BETA_BILLING_UI_V1` para orientar piloto
pago manual enquanto Mercado Pago real permanece `not_connected`.

Regras:

- perguntar antes de qualquer custo (`ASK_BEFORE_COST`);
- manter `checkout_url = null` e `provider_subscription_id = null`;
- nao criar checkout real, link de pagamento, QR Code, Pix copia-e-cola,
  boleto, captura de cartao ou dados completos do pagador;
- tratar comprovante pendente como `pending_subscription` e `billing-only`;
- liberar acesso clinico somente depois de acesso comercial ativo e das
  validacoes de perfil, termos, privacidade, aviso clinico e Compliance/Safety.

### Passo 4 - Criar organizacao e usuarios

Responsavel: onboarding-agent.

Enquanto auth e persistencia real nao estiverem completos:

- manter planilha ou registro operacional temporario;
- validar CRMV, RA/matricula ou vinculo institucional;
- limitar perfil de atendente;
- documentar quem pode usar o WhatsApp da IA.

### Passo 5 - Ativar canal

Responsavel: whatsapp-specialist.

Checklist:

- numero oficial verificado;
- webhook recebendo mensagens;
- envio controlado funcionando;
- opt-in/consentimento operacional registrado;
- mensagem inicial com aviso clinico;
- plano de fallback para simulador.

### Passo 6 - Treinar cliente piloto

Responsavel: support-lead.

Treinamento minimo:

- quem pode usar;
- como perguntar;
- o que nao pedir;
- como agir em emergencia;
- como relatar erro;
- como solicitar exclusao de dados;
- como encerrar piloto.

### Passo 7 - Acompanhar primeira semana

Responsavel: operator.

Rotina:

- revisar falhas diariamente;
- verificar consumo;
- verificar incidentes;
- coletar feedback;
- ajustar copy, suporte e limites;
- nao ampliar base sem go/no-go.

## Mensagens comerciais permitidas

Permitido:

- "Apoio ao primeiro atendimento veterinario via WhatsApp."
- "Organiza triagem, perguntas iniciais e sinais de alerta."
- "Feito para veterinarios e equipes designadas."
- "Beta fechado com acompanhamento operacional."
- "Nao substitui consulta presencial nem julgamento clinico."

Evitar:

- "Diagnostico automatico."
- "Receita ou dose automatica."
- "IA veterinaria 100% pronta para producao."
- "Tutor fala direto com a IA."
- "Base cientifica completa" antes da indexacao real.

## Criterios de preco no beta

Sem decisao automatica de valor. O agente pode preparar cenarios, mas deve
pedir aprovacao antes de cobrar ou publicar preco definitivo.

Recomendacao operacional:

- manter "planos piloto" como copy comercial;
- converter preco em proposta manual;
- usar nota fiscal/forma de pagamento definida pelo usuario;
- depois migrar para Mercado Pago recorrente.

## Suporte e SLA de beta

SLA publico nao aprovado.

Para beta fechado:

- canal de suporte manual;
- horario combinado por escrito;
- resposta critica para incidente clinico, privacidade ou pagamento;
- pausas de uso permitidas quando houver risco;
- cliente deve saber que e beta.

## Go/no-go antes do primeiro cliente pagante

Go se:

- cliente entende que e beta fechado;
- termo/aceite coletado;
- plano beta aprovado;
- WhatsApp ou simulador esta funcional;
- suporte humano esta pronto;
- fluxo de incidente e rollback existe;
- segredos expostos foram rotacionados antes de trafego real sensivel.

Relatorio provider-free:

- `LAUNCH_GO_NO_GO_REPORT_V1` pode retornar
  `go_closed_beta_manual_pre_activation` para preparar venda manual assistida;
- esse go nao libera venda publica self-service, checkout automatico, trafego
  clinico real, IA/RAG de producao ou tutor final falando direto com IA;
- `publicSelfServiceSaleAllowed` e `clinicalProductionTrafficAllowed` devem
  continuar falsos ate todos os gates externos, juridicos, clinicos e de
  provider estarem aprovados.

No-go se:

- cliente espera produto publico completo;
- quer tutor final falando direto com IA;
- exige prescricao/diagnostico automatico;
- nao aceita limites clinicos;
- nao ha consentimento;
- nao ha dono operacional acompanhando.
