# Acceptance - Sales MVP Runtime

SALES_MVP_RUNTIME_ACCEPTANCE_V1

## Objetivo de aceite

Garantir que a fatia vendavel sem provider pago seja clara, testavel e segura:
beta fechado manual pode operar comercialmente, mas venda publica automatica e
interacoes clinicas sem acesso ativo ficam bloqueadas.

## Cenarios obrigatorios

### Cenario 1 - Beta fechado manual

Dado uma organizacao aprovada para beta fechado
E um usuario owner/admin vinculado a organizacao
Quando suporte comercial marca o acesso como `active_manual`
Entao o sistema pode liberar interacao clinica conforme perfil e safety
E deve deixar claro que Mercado Pago recorrente ainda nao esta conectado.

### Cenario 2 - Trial ativo

Dado uma organizacao com trial ativado ha menos de 7 dias
E menos de 30 mensagens relevantes consumidas
Quando usuario autorizado envia pedido clinico permitido
Entao o gate pode permitir a interacao
E deve incrementar consumo somente para entrada relevante.

### Cenario 3 - Trial vencido por dias

Dado uma organizacao com trial ativado ha 7 dias ou mais
Quando usuario envia nova pergunta clinica
Entao o gate deve bloquear nova IA clinica
E deve permitir acesso a billing/recovery
E deve preservar historico autorizado em modo leitura.

### Cenario 4 - Trial vencido por mensagens

Dado uma organizacao com 30 mensagens relevantes consumidas
Quando usuario envia audio, foto, PDF, exame ou texto clinico novo
Entao o gate deve bloquear processamento clinico
E nao deve chamar IA, RAG, FarmacoVet, visao, transcricao ou provider externo.

### Cenario 5 - Pending subscription

Dado uma organizacao em `pending_subscription`
Quando o usuario tenta iniciar atendimento clinico
Entao o sistema deve bloquear clinica
E deve mostrar status pendente em billing
E nao deve afirmar que houve pagamento aprovado.

### Cenario 6 - Billing-only em bloqueio

Dado uma organizacao em `trial_expired`, `past_due`, `blocked` ou `canceled`
Quando owner/admin acessa billing
Entao billing deve permanecer acessivel
E deve exibir proximo passo comercial seguro
E nao deve liberar nova interacao clinica.

### Cenario 7 - Historico preservado

Dado uma organizacao bloqueada comercialmente
E historico autorizado existente
Quando usuario com papel permitido acessa historico
Entao o sistema deve permitir leitura
E nao deve disparar nova analise clinica, RAG, transcricao ou custo externo.

### Cenario 8 - Mercado Pago fake/provider-free

Dado que Mercado Pago real nao esta conectado nesta fatia
Quando o app exibe status comercial
Entao deve usar `mercado_pago_status = not_connected`
E `checkout_url = null`
E `provider_subscription_id = null`
E deve impedir qualquer promessa de cobranca recorrente ativa.

### Cenario 8.1 - Tela de prontidao comercial

Dado o contrato provider-free de venda
Quando owner/admin acessa `/sales`
Entao a tela deve mostrar `canSellClosedBeta`
E deve explicar beta fechado manual
E deve manter venda publica automatica bloqueada
E deve dizer que tutor nao recebe acesso direto
E deve mostrar Mercado Pago `not_connected`
E deve deixar claro que nao existe checkout real.

### Cenario 8.2 - Checklist de ativacao piloto

Dado uma organizacao candidata ao beta fechado
Quando owner/admin acessa `/sales`
Entao a tela deve exibir `PILOT_ACTIVATION_UI_V1`
E deve listar Cliente qualificado
E deve listar Termos aceitos
E deve listar Privacidade aceita
E deve listar Aviso clinico aceito
E deve listar Primeiro teste assistido
E deve mostrar quando Pausar cliente piloto.

### Cenario 8.3 - Billing manual de beta

Dado uma organizacao candidata a piloto pago manual
Quando owner/admin acessa `/billing`
Entao a tela deve exibir `MANUAL_BETA_BILLING_UI_V1`
E deve mostrar Mercado Pago `not_connected`
E deve manter `checkout_url = null`
E deve manter `provider_subscription_id = null`
E deve exigir `ASK_BEFORE_COST`
E deve proibir checkout real, link de pagamento, QR Code, Pix copia-e-cola e
dados de cartao
E deve manter pagamento pendente em billing-only
E nao deve liberar clinica sem acesso ativo, perfil e Compliance/Safety.

### Cenario 9 - Usuario sem organizacao

Dado um usuario sem vinculo a organizacao autorizada
Quando tenta usar WhatsApp, upload, dashboard clinico ou assistente
Entao o sistema deve bloquear acesso clinico
E nao deve mostrar dados de outra organizacao.

### Cenario 10 - Emergencia em estado bloqueado

Dado uma mensagem com sinal grave em organizacao bloqueada
Quando o gate detecta emergencia
Entao pode retornar apenas aviso estatico de atendimento presencial imediato
E nao deve gerar diagnostico, prescricao, RAG, consumo de trial ou custo.

## Regras de nao regressao

- Venda publica self-service permanece bloqueada ate provider real e aprovacoes.
- Trial vence no primeiro limite: 7 dias ou 30 mensagens.
- Respostas do assistente nao contam consumo.
- Billing e historico read-only continuam disponiveis para papeis autorizados.
- Logs nao podem conter dados clinicos brutos, documentos, imagens, audio,
  telefone completo, email completo, CPF, token ou segredo.
- Mercado Pago fake nao pode virar provider real sem nova trilha, credenciais
  seguras, idempotencia, webhooks, reconciliacao e testes.

## Definicao de pronto

- `scripts/check-sales-mvp-runtime.mjs` passa localmente.
- Spec, aceite e thread operacional contem os marcadores do contrato.
- Nenhum arquivo fora do escopo desta trilha foi alterado.
- Relatorio final lista validacoes, riscos e proximos passos.
