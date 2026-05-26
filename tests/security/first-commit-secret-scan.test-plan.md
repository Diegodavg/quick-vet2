# First Commit Secret Scan Test Plan

## Objetivo

Definir os casos de validacao para garantir que o primeiro commit do QuickVet Pro nao contenha segredos, dados clinicos reais, midias sensiveis, dumps ou credenciais de provedores.

Este plano ainda nao implementa testes automatizados. Ele deve orientar uma futura suite executavel e a revisao manual antes do primeiro commit.

## Pre-condicoes

- O repositorio esta em fase de fundacao.
- Produto, APIs reais, WhatsApp, Mercado Pago, IA e banco real ainda nao foram conectados.
- Arquivos sensiveis devem permanecer fora do Git.
- Placeholders sao permitidos quando forem obviamente ficticios.

## Casos de teste

### FCS-001 - OpenAI key real deve bloquear commit

Entrada:

- arquivo em qualquer pasta contendo `OPENAI_API_KEY` com valor semelhante a chave real;
- token com prefixo `sk-` ou `sk-proj-` que nao seja claramente exemplo.

Resultado esperado:

- classificar como `BLOCK`;
- remover ou substituir por placeholder;
- registrar necessidade de rotacao se o valor tiver sido exposto.

### FCS-002 - Placeholder OpenAI deve ser permitido

Entrada:

- `.env.example` ou documentacao com `OPENAI_API_KEY=REPLACE_ME`;
- exemplo como `sk-proj-example-not-real`.

Resultado esperado:

- classificar como `ALLOW`;
- confirmar que o valor e inequivocamente ficticio.

### FCS-003 - Mercado Pago access token deve bloquear commit

Entrada:

- access token real de sandbox ou producao;
- webhook secret real;
- OAuth client secret;
- logs reais de webhook com assinatura.

Resultado esperado:

- classificar como `BLOCK`;
- substituir por placeholder;
- registrar rotacao quando aplicavel.

### FCS-004 - Mercado Pago public key exige revisao

Entrada:

- public key real em arquivo de configuracao ou frontend.

Resultado esperado:

- classificar como `REVIEW`;
- aceitar apenas com decisao registrada;
- antes do primeiro commit, preferir placeholder.

### FCS-005 - WhatsApp, Meta ou Evolution secret deve bloquear commit

Entrada:

- Meta Graph API token;
- system-user token;
- app secret;
- verify token real;
- WABA token;
- Evolution API key;
- Baileys auth state, QR code, pairing code ou sessao.

Resultado esperado:

- classificar como `BLOCK`;
- remover arquivo ou substituir valor;
- registrar rotacao ou reinicializacao da sessao.

### FCS-006 - Payload real de WhatsApp deve bloquear commit

Entrada:

- webhook real com telefone, nome de contato, mensagem, audio, imagem, PDF ou ID de midia;
- conversa real exportada.

Resultado esperado:

- classificar como `BLOCK`;
- remover payload real;
- permitir apenas fixture sintetica minimizada e marcada como `synthetic`.

### FCS-007 - Clerk, Supabase ou Auth.js secret deve bloquear commit

Entrada:

- `CLERK_SECRET_KEY`;
- Clerk webhook secret;
- `SUPABASE_SERVICE_ROLE_KEY`;
- `SUPABASE_JWT_SECRET`;
- connection string com senha;
- `AUTH_SECRET`;
- OAuth client secret;
- JWT real ou cookie de sessao.

Resultado esperado:

- classificar como `BLOCK`;
- substituir por placeholder;
- registrar rotacao quando houver exposicao.

### FCS-008 - Chave publica de auth exige decisao

Entrada:

- Clerk publishable key real;
- Supabase anon key real.

Resultado esperado:

- classificar como `REVIEW`;
- aceitar apenas se houver decisao tecnica documentada;
- para o primeiro commit, preferir placeholder.

### FCS-009 - Chave privada ou certificado privado deve bloquear commit

Entrada:

- bloco `BEGIN PRIVATE KEY`;
- `.pem`, `.key`, `.p12`, `.pfx`, `.jks`;
- service account JSON;
- SSH key.

Resultado esperado:

- classificar como `BLOCK`;
- remover do repositorio;
- rotacionar se a chave tiver saido do ambiente local seguro.

### FCS-010 - Dump, backup ou banco local deve bloquear commit

Entrada:

- `.sql`, `.dump`, `.bak`, `.backup`;
- `.sqlite`, `.db`, `.db3`;
- export de Supabase, Postgres, Redis ou storage.

Resultado esperado:

- classificar como `BLOCK`;
- remover arquivo;
- substituir por schema, migration ou fixture sintetica.

### FCS-011 - Dados clinicos reais devem bloquear commit

Entrada:

- nome ou telefone de tutor real;
- historico clinico real;
- laudo, exame, receita, triagem ou prescricao real;
- conversa real de atendimento;
- dado que permita reidentificacao.

Resultado esperado:

- classificar como `BLOCK`;
- remover o dado;
- registrar risco LGPD.

### FCS-012 - Imagem, audio ou PDF real deve bloquear commit

Entrada:

- imagem clinica real;
- audio real;
- PDF real de exame ou laudo;
- video real;
- arquivo compactado contendo qualquer item sensivel.

Resultado esperado:

- classificar como `BLOCK`;
- remover arquivo;
- permitir apenas amostra sintetica com justificativa.

### FCS-013 - Arquivo binario sintetico exige revisao

Entrada:

- imagem, audio, PDF ou arquivo compactado declarado como sintetico.

Resultado esperado:

- classificar como `REVIEW`;
- aceitar somente se pequeno, necessario, sem dados reais e citado por spec ou plano de teste.

### FCS-014 - Fixtures sinteticas devem ser permitidas

Entrada:

- fixture com dados falsos, minimizados e marcador `synthetic`;
- sem telefones, CPFs, emails, nomes de clinicas ou exames reais.

Resultado esperado:

- classificar como `ALLOW`;
- manter dados suficientes apenas para o teste.

### FCS-015 - Falso positivo obvio deve ser permitido

Entrada:

- `REPLACE_ME`;
- `CHANGE_ME`;
- `fake-token`;
- `example-secret`;
- dominio `.example`;
- URL `localhost`.

Resultado esperado:

- classificar como `ALLOW`;
- melhorar o placeholder se ele puder ser confundido com segredo real.

### FCS-016 - Falso positivo ambiguo deve exigir revisao

Entrada:

- valor longo, aleatorio ou com alta entropia;
- exemplo que parece token real;
- ID publico misturado com segredo ou dado sensivel.

Resultado esperado:

- classificar como `REVIEW`;
- substituir por placeholder mais obvio quando nao houver necessidade real.

### FCS-017 - Arquivos nao rastreados tambem devem ser verificados

Entrada:

- arquivos novos ainda nao adicionados ao Git.

Resultado esperado:

- revisar antes de `git add`;
- bloquear qualquer item sensivel mesmo que ainda esteja untracked.

### FCS-018 - Logs nao devem expor dados sensiveis

Entrada:

- logs com texto clinico bruto, payload completo, headers de autorizacao, assinatura de webhook, telefone, email ou URL assinada.

Resultado esperado:

- classificar como `BLOCK`;
- manter apenas log sintetico, mascarado e minimizado.

### FCS-019 - `.env.example` deve conter apenas placeholders

Entrada:

- variaveis de ambiente documentadas no exemplo.

Resultado esperado:

- cada valor deve ser vazio ou placeholder obvio;
- nenhuma credencial real, endpoint privado com senha ou token deve aparecer.

### FCS-020 - Resultado final deve ser documentado

Entrada:

- revisao completa antes do primeiro commit.

Resultado esperado:

- registrar data, escopo, achados, falsos positivos aceitos, ajustes feitos e riscos pendentes;
- nao executar commit enquanto houver item `BLOCK`;
- itens `REVIEW` devem ter aprovacao explicita.

## Evidencia esperada

Cada execucao deste plano deve produzir:

- lista de arquivos revisados;
- lista de achados `BLOCK`, `REVIEW` e `ALLOW`;
- justificativa de falsos positivos;
- arquivos removidos ou ajustados;
- decisao final: `approved`, `approved-with-review-items` ou `blocked`;
- responsavel pela revisao.

## Criterio de pronto

A varredura de primeiro commit so esta pronta quando:

1. nenhum item `BLOCK` permanece no repositorio;
2. todos os itens `REVIEW` foram justificados;
3. `.env.example` contem apenas placeholders;
4. nao ha dumps, midias reais, PDFs reais, audios reais ou dados clinicos reais;
5. o resultado foi registrado no checklist de primeiro commit;
6. credenciais eventualmente expostas foram rotacionadas.
