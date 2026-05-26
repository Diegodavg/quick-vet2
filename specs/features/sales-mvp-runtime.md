# Feature Spec - Sales MVP Runtime

SALES_MVP_RUNTIME_SPEC_V1

## Objetivo

Definir o minimo vendavel do QuickVet Pro sem provider pago e sem depender de
novas credenciais do usuario. Esta fatia permite vender um beta fechado com
controle manual, regras claras de acesso por organizacao, trial documentado,
bloqueio clinico seguro e estados provider-free para Mercado Pago.

Esta spec nao ativa produto publico self-service. Ela cria o contrato para uma
operacao comercial assistida, honesta e limitada, enquanto auth real, banco
real, Mercado Pago recorrente, WhatsApp definitivo e IA/RAG de producao ainda
nao estao completos.

## Fora de escopo

- Conectar Mercado Pago real, sandbox ou producao.
- Criar checkout, Pix, boleto, cartao, preference ou preapproval real.
- Conectar banco real, auth real, storage real ou fila real.
- Ativar WhatsApp real novo enquanto a Meta nao verifica o numero.
- Liberar IA clinica paga sem gate comercial, safety e perfil profissional.
- Prometer diagnostico, prescricao autonoma ou atendimento ao tutor final.

## Posicionamento vendavel permitido

O produto pode ser vendido somente como beta fechado manual quando todos estes
itens forem verdadeiros:

- cliente entende que o acesso e para veterinario ou equipe designada da
  clinica, hospital, pet shop ou organizacao;
- o WhatsApp e apoio ao primeiro atendimento feito por profissional/equipe, nao
  canal direto irrestrito para tutores;
- pagamento pode ser tratado fora do app ou registrado manualmente ate Mercado
  Pago recorrente ficar pronto;
- o app mostra status claro de trial, assinatura, bloqueio e proximo passo;
- nova interacao clinica fica bloqueada quando trial/assinatura nao permitem;
- billing e historico autorizado seguem acessiveis em modo regularizacao ou
  leitura;
- avisos clinicos e limites profissionais permanecem visiveis.

Venda publica automatica, checkout self-service e trafego clinico amplo ficam
bloqueados ate provider real, persistencia, auditoria e revisoes obrigatorias.

## Atores

- `organization_owner`: responsavel pela clinica/organizacao e pagamento.
- `admin`: usuario autorizado a ver billing, usuarios e configuracoes.
- `veterinarian`: profissional com acesso clinico completo quando validado.
- `student`: acesso educacional limitado, com alertas e sem autonomia clinica.
- `attendant`: triagem, operacao e encaminhamento, sem recomendacao clinica
  avancada sem validacao profissional.
- `support_admin`: suporte interno com metadados seguros, sem dados clinicos
  brutos por padrao.

## Estados comerciais provider-free

| Estado | Significado | Interacao clinica | Billing | Historico |
| --- | --- | --- | --- | --- |
| `lead` | Interessado ainda sem organizacao habilitada | Bloqueada | CTA comercial | Indisponivel |
| `beta_invited` | Organizacao aceita para beta fechado | Bloqueada ate onboarding/trial | Permitido | Indisponivel |
| `profile_pending` | Perfil profissional/vinculo ainda pendente | Bloqueada | Permitido | Read-only se existir |
| `trial_active` | Trial valido por dias e mensagens | Permitida conforme perfil e safety | Permitido | Permitido |
| `trial_expired` | Trial venceu por 7 dias ou 30 mensagens | Bloqueada | Billing-only | Read-only autorizado |
| `pending_subscription` | Regularizacao/checkout futuro aguardando confirmacao | Bloqueada | Billing-only | Read-only autorizado |
| `active_manual` | Acesso beta liberado manualmente sem provider pago | Permitida conforme perfil e safety | Permitido | Permitido |
| `past_due` | Pagamento/regularizacao pendente | Bloqueada | Billing-only | Read-only autorizado |
| `blocked` | Bloqueio comercial, compliance ou suporte | Bloqueada | Billing-only quando autorizado | Read-only autorizado |
| `canceled` | Contrato encerrado | Bloqueada | Recuperacao quando elegivel | Read-only autorizado |

## Regras de gate clinico

Toda tentativa de texto, audio, imagem, PDF, exame, laudo, upload clinico ou
mensagem WhatsApp que acione IA deve passar por gate server-side antes de custo
externo ou raciocinio clinico.

O gate so libera quando:

- organizacao existe e esta segregada;
- usuario pertence a organizacao;
- perfil do usuario permite a acao;
- trial esta ativo ou acesso manual/assinatura esta ativa;
- nao ha bloqueio comercial, compliance ou seguranca;
- sinais graves continuam encaminhados para atendimento presencial imediato;
- Compliance/Safety consegue aplicar limites clinicos.

O gate deve bloquear quando:

- trial expirou por dias ou mensagens;
- status esta `pending_subscription`, `past_due`, `blocked` ou `canceled`;
- perfil ainda nao foi validado;
- usuario nao pertence a organizacao;
- a acao pede prescricao autonoma, diagnostico definitivo ou conduta proibida;
- falta consentimento ou contexto minimo obrigatorio.

## Trial

O trial termina no primeiro limite:

- 7 dias corridos apos ativacao; ou
- 30 mensagens relevantes consumidas.

Conta como consumo:

- mensagem inbound do usuario com pedido clinico ou operacional relevante;
- audio, foto, PDF, exame, laudo ou documento que exige processamento;
- cada reenvio nao duplicado que gere novo trabalho clinico.

Nao conta:

- resposta do assistente;
- aviso de billing, trial, bloqueio ou onboarding;
- erro operacional;
- duplicidade idempotente;
- aviso estatico de emergencia em estado bloqueado.

## Billing provider-free

Nesta fatia, Mercado Pago fica como estado fake/provider-free:

- `mercado_pago_status = not_connected`;
- `checkout_url = null`;
- `provider_subscription_id = null`;
- `payment_collection = manual_or_pending`;
- `pending_subscription` nao libera clinica;
- `active_manual` pode liberar beta fechado quando suporte comercial marcar a
  organizacao como ativa fora do app.

### Cobranca manual de beta

O app pode orientar venda beta paga manual com `MANUAL_BETA_BILLING_UI_V1`,
desde que nao crie provider real:

- custo sempre exige aprovacao explicita do usuario antes da cobranca;
- pagamento manual fica fora do app e fora de provider automatizado;
- comprovante pendente ou nao reconciliado mantem `pending_subscription` e
  `billing-only`;
- sem checkout real, link de pagamento, QR Code, Pix copia-e-cola, boleto no
  app, captura de cartao ou dados completos do pagador;
- pagamento manual aprovado so ativa o gate comercial e nao substitui perfil,
  termos, privacidade, aviso clinico, Compliance/Safety ou regras clinicas.

Qualquer provider real futuro deve adicionar idempotencia, assinatura de
webhook, reconciliacao, logs seguros, persistencia e testes antes de trafego
real.

## Tela de prontidao comercial

A rota `/sales` deve transformar este contrato em uma resposta executiva para
operacao comercial:

- mostrar `canSellClosedBeta` como permissao de beta fechado manual quando
  landing, WhatsApp piloto e seguranca clinica estiverem prontos;
- mostrar venda publica automatica bloqueada enquanto houver bloqueios de auth,
  organizacao, trial, billing, persistencia, auditoria ou aprovacao
  juridica/clinica;
- deixar claro que o tutor nao recebe acesso direto ao WhatsApp da IA na oferta
  inicial;
- mostrar Mercado Pago como `not_connected`, sem checkout real e sem promessa
  de assinatura recorrente ativa;
- listar proximas acoes sem custo e gates obrigatorios antes de venda publica;
- nao chamar API, provider, banco, storage, fila, IA, RAG ou pagamento real.

## Checklist visual de ativacao piloto

A tela `/sales` tambem deve incluir `PILOT_ACTIVATION_UI_V1`, um checklist
manual para converter interesse em cliente piloto acompanhado:

- Cliente qualificado;
- responsavel identificado;
- perfis validados ou marcados como pendentes manualmente;
- Termos aceitos, Privacidade aceita e Aviso clinico aceito;
- plano beta aprovado sem checkout automatico;
- WhatsApp ou simulador definido;
- Primeiro teste assistido;
- data de revisao marcada.

O checklist deve mostrar sinais de pausa para Pausar cliente piloto quando
houver prescricao indevida, emergencia minimizada, dado de outra organizacao,
arquivo sensivel publico, cobranca sem autorizacao, mensagem fora do escopo ou
uso direto pelo tutor.

## Preservacao de historico

Bloqueio comercial nunca apaga historico. O usuario autorizado pode consultar
historico em modo read-only quando:

- pertence a organizacao;
- tem papel permitido;
- o registro nao expoe dados de outra organizacao;
- a leitura nao dispara nova IA, RAG, FarmacoVet, transcricao, visao ou custo.

## Auditoria minima

Logs devem registrar somente metadados seguros:

- id interno da organizacao;
- papel/perfil;
- estado anterior e novo;
- reason code;
- contador de trial;
- correlation id;
- timestamp;
- decisao do gate.

Logs nao podem conter token, segredo, chave, texto clinico bruto, CPF, dados de
cartao, telefone completo, email completo, documento, audio, imagem, PDF ou
payload bruto de provider.

## Criterio de pronto desta fatia

- Spec, aceite e thread operacional publicados.
- Check estatico sem dependencia paga validando marcadores e cenarios.
- Beta fechado manual permitido como venda assistida.
- Venda publica self-service bloqueada.
- Billing-only e historico read-only preservados em bloqueios.
- Interacao clinica bloqueada sem trial ativo ou acesso manual/assinatura ativa.
- Mercado Pago documentado como fake/provider-free.
- Nenhum provider real, credencial, banco real, auth real ou WhatsApp real novo
  conectado por esta trilha.
