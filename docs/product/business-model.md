# Modelo de Negocio

O cliente paga mensalidade para usar o assistente. O comprador pode ser clinica, hospital veterinario, pet shop ou profissional individual.

## Trial

O teste gratuito termina quando ocorrer primeiro:

- 7 dias apos ativacao;
- 30 mensagens consumidas.

## Conversao

Apos o fim do trial, novas interacoes clinicas devem ser bloqueadas. O usuario ainda pode acessar historico, tela de assinatura e mensagens comerciais/onboarding.

## Pagamento

Mercado Pago sera usado para assinatura recorrente. Webhooks devem controlar aprovacao, atraso, cancelamento e reativacao.

## Metricas iniciais

- Ativacoes de trial.
- Mensagens consumidas por organizacao.
- Conversao trial para pago.
- Bloqueios por limite.
- Casos de risco clinico identificados.
