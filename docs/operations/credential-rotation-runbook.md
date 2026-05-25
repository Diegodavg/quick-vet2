# Credential Rotation Runbook

CREDENTIAL_ROTATION_RUNBOOK_V1

Data: 2026-05-25

Status: provider-free, sem valores reais e sem chamada externa.

## Objetivo

Definir o procedimento quando qualquer credencial aparecer em chat, print,
documento, suporte, gravacao ou arquivo local fora de secret manager. O estado
operacional e `EXPOSED_SECRET_ROTATION_REQUIRED`.

Este runbook registra apenas categorias e acoes. Valores reais nunca devem ser
copiados para documentos, logs, tickets, commits ou respostas da IA.

## Gatilhos de rotacao

Tratar como exposto quando aparecer:

- Meta app secret;
- Meta Graph API access token;
- WABA/system-user token;
- WhatsApp verify token;
- OpenAI API key;
- Mercado Pago access token ou webhook secret;
- Supabase service role ou database URL com senha;
- Clerk/Auth secret;
- chave privada, certificado privado ou arquivo de sessao;
- qualquer token colado em chat, print ou documento compartilhado.

## Trilha e agentes

| Trilha | Agente | Responsabilidade |
| --- | --- | --- |
| S1 - Triagem de segredo | security-reviewer | Classificar categoria, impacto e urgencia sem copiar valor. |
| S2 - Rotacao no provider | operator | Rotacionar no painel do provider com usuario autenticado. |
| S3 - Atualizacao segura | builder | Atualizar somente secret manager/env seguro, nunca arquivo versionado. |
| S4 - Validacao | tester | Validar status, webhook e smoke test sem imprimir segredo. |
| S5 - Go/no-go | reviewer | Liberar somente se `ROTATE_BEFORE_PRODUCTION` estiver resolvido. |

## Procedimento

1. Marcar incidente como `EXPOSED_SECRET_ROTATION_REQUIRED`.
2. Identificar somente categoria, provider e superficie de exposicao.
3. Revogar ou regenerar a credencial no provider.
4. Atualizar a nova credencial apenas em secret manager, Netlify env, ambiente
   local ignorado ou cofre aprovado.
5. Remover qualquer valor bruto de prints, docs ou tickets quando possivel.
6. Rodar varredura de segredo no repo.
7. Rodar smoke test de status sem imprimir token, secret ou payload.
8. Registrar resultado como `ROTATED_SAFE_TO_TEST` ou
   `ROTATE_BEFORE_PRODUCTION`.

## Regras de evidencia segura

Permitido registrar:

- categoria da credencial;
- provider;
- estado da rotacao;
- data/hora;
- owner;
- comandos de validacao sem saida sensivel;
- hashes internos somente se aprovados pela politica.

Proibido registrar:

- valor de token, key, secret, PIN, password ou cookie;
- headers de autorizacao;
- payload bruto de webhook;
- telefone bruto, texto clinico, arquivo, audio, imagem ou documento real;
- print com segredo visivel;
- link de checkout, session URL ou banco com senha.

## Estados

- `NO_SECRET_VALUES_IN_REPO`: nenhum valor real versionado.
- `EXPOSED_SECRET_ROTATION_REQUIRED`: segredo pode ter sido visto fora do cofre.
- `ROTATE_BEFORE_PRODUCTION`: nao liberar trafego real ate rotacionar.
- `ROTATED_SAFE_TO_TEST`: credencial nova foi salva em ambiente seguro e smoke
  test passou sem vazamento.

## Bloqueio de venda publica

Venda beta manual pode continuar apenas como conversa comercial e demo segura.
Piloto real, WhatsApp real, checkout, RAG live, storage clinico e trafego de
cliente permanecem bloqueados enquanto qualquer credencial exposta estiver em
`ROTATE_BEFORE_PRODUCTION`.
