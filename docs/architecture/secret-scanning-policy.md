# Secret Scanning Policy

## Objetivo

Esta politica define a varredura obrigatoria de segredos e dados sensiveis antes do primeiro commit do QuickVet Pro. Ela tambem deve ser reutilizada antes de pull requests, releases e importacoes grandes de arquivos.

O objetivo e impedir que credenciais, dumps, dados clinicos reais, midias de pacientes ou documentos sensiveis entrem no historico Git.

## Escopo

A varredura cobre todo arquivo rastreado ou prestes a ser rastreado, incluindo:

- documentos em `docs/`;
- specs em `specs/`;
- scripts em `scripts/`;
- codigo em `src/`;
- testes, fixtures e planos em `tests/`;
- configuracoes como `.env.example`, `package.json`, `tsconfig.json` e arquivos de infraestrutura;
- arquivos binarios, imagens, audios, PDFs, dumps e arquivos compactados.

Nenhuma excecao deve ser criada sem registro explicito em revisao de seguranca.

## Categorias bloqueantes

### OpenAI

Bloquear qualquer chave, token ou segredo real relacionado a OpenAI, incluindo:

- `OPENAI_API_KEY`;
- chaves com prefixos como `sk-` ou `sk-proj-`;
- chaves de projeto, organizacao ou service account quando combinadas com segredo;
- dumps de `.env`, logs ou exemplos contendo chave real;
- screenshots, PDFs ou documentos que exibam chaves.

Permitido somente placeholder inequivoco, por exemplo:

- `OPENAI_API_KEY=REPLACE_ME`;
- `OPENAI_API_KEY=your_openai_api_key_here`;
- `sk-proj-example-not-real`.

### Mercado Pago

Bloquear qualquer credencial real de Mercado Pago:

- access token de producao ou sandbox;
- client secret;
- webhook secret;
- refresh token;
- credenciais OAuth;
- logs de webhook com assinatura real;
- arquivos exportados de painel contendo credenciais.

Chave publica so pode aparecer quando for claramente de exemplo ou quando uma decisao tecnica aprovada definir que ela e segura para cliente. Antes do primeiro commit, preferir placeholder em todos os casos.

### WhatsApp, Meta e Evolution API

Bloquear:

- Meta Graph API access token;
- system-user token;
- app secret;
- verify token de webhook;
- WABA token;
- phone number credential quando combinado com segredo;
- Evolution API key;
- Baileys auth state, session files, QR code, pairing code ou qualquer arquivo de sessao;
- payloads reais de webhook com dados de contato, telefone, mensagem, midia ou perfil.

IDs publicos, como app id, business id ou phone number id, podem ser documentados apenas se nao estiverem combinados com segredo e se houver justificativa. Antes do primeiro commit, preferir placeholders.

### Auth providers

Bloquear credenciais reais de Clerk, Supabase, Auth.js ou OAuth:

- `CLERK_SECRET_KEY`;
- Clerk webhook signing secret;
- OAuth client secret;
- `SUPABASE_SERVICE_ROLE_KEY`;
- `SUPABASE_JWT_SECRET`;
- URL de banco com usuario e senha;
- connection string com senha;
- `AUTH_SECRET`;
- signing/encryption secrets;
- cookies ou tokens de sessao;
- JWT real.

Chaves publicaveis, como Clerk publishable key ou Supabase anon key, devem ser tratadas com cautela. No primeiro commit, usar placeholder salvo se houver decisao registrada autorizando valor real.

### Salt material e signing secrets

Bloquear salt material real usado para hashes tenant-scoped, assinatura de
cursor, assinatura de webhook interno, cookies, sessions ou qualquer segredo de
integridade:

- `TENANT_HASH_SALT`;
- `AUDIT_CURSOR_SALT`;
- `WHATSAPP_REFERENCE_SALT`;
- `FILE_REFERENCE_SALT`;
- `RAG_REFERENCE_SALT`;
- `BILLING_REFERENCE_SALT`;
- `SUPPORT_TICKET_SALT`;
- valores longos de alta entropia associados a `saltMaterial`;
- dumps de secret manager;
- exemplos que parecam segredo real sem marcador inequivoco.

Permitido somente placeholder provider-free ou fixture sintetica marcada para
testes, como `quick-vet-provider-free-*-contract`. Esses placeholders nunca
devem ser tratados como segredo de producao.

### Chaves privadas e certificados

Bloquear:

- blocos `BEGIN PRIVATE KEY`;
- `BEGIN RSA PRIVATE KEY`;
- `BEGIN EC PRIVATE KEY`;
- certificados privados;
- arquivos `.pem`, `.key`, `.p12`, `.pfx`, `.jks`;
- credenciais SSH;
- service account JSON;
- signing keys.

Certificados publicos podem ser aceitos apenas quando forem claramente publicos e necessarios para teste ou documentacao.

### Dumps, backups e bancos locais

Bloquear:

- `.sql`, `.dump`, `.bak`, `.backup`;
- `.sqlite`, `.db`, `.db3`;
- exports de Supabase, Postgres, Redis ou storage;
- snapshots de fila;
- logs extensos de producao;
- arquivos `.rdb`;
- planilhas com pacientes, tutores, atendimentos ou billing real.

Fixtures precisam ser sinteticas, minimizadas e marcadas como `synthetic`.

### Dados clinicos reais

Bloquear dados reais de:

- tutores;
- animais;
- historico clinico;
- exames;
- laudos;
- imagens clinicas;
- audios de atendimento;
- PDFs enviados por usuarios;
- conversas de WhatsApp;
- prescricoes, hipoteses, triagens ou condutas associadas a caso real.

Tambem bloquear qualquer combinacao que possa reidentificar um tutor, animal, clinica ou profissional.

### Midias e documentos

Antes do primeiro commit, arquivos binarios devem ser evitados por padrao. Bloquear especialmente:

- imagens clinicas reais;
- audios reais;
- videos reais;
- PDFs reais;
- documentos escaneados;
- laudos;
- receitas;
- comprovantes;
- arquivos compactados que possam conter os itens acima.

Arquivos binarios so podem entrar quando forem sinteticos, pequenos, rastreados na spec correspondente e revisados manualmente.

## Falsos positivos permitidos

Sao permitidos quando claramente ficticios:

- placeholders com `REPLACE_ME`, `CHANGE_ME`, `example`, `dummy`, `fake`, `not-real` ou `test-only`;
- valores em `.env.example` sem formato de segredo real;
- trechos de documentacao que citam nomes de variaveis sem valores reais;
- exemplos de prefixos, como `sk-proj-example-not-real`;
- URLs `localhost`, `127.0.0.1` e dominios `.example`;
- fixtures sinteticas com marcador explicito `synthetic`;
- hashes curtos usados como IDs ficticios, quando nao tiverem entropia ou formato de token.

Se um falso positivo parecer token real, ele deve ser trocado por placeholder mais obvio.

## Procedimento obrigatorio antes do primeiro commit

1. Revisar todos os arquivos novos e alterados.
2. Confirmar que `.env`, dumps, midias reais e arquivos de sessao nao estao no Git.
3. Conferir `.gitignore` para segredos, bancos locais, logs, storage local, downloads e arquivos temporarios.
4. Procurar padroes de segredo por provedor: OpenAI, Mercado Pago, WhatsApp/Meta/Evolution, Clerk, Supabase e Auth.js.
5. Procurar chaves privadas, certificados e connection strings.
6. Procurar arquivos binarios, compactados, PDFs, audios, imagens e planilhas.
7. Confirmar que fixtures e exemplos sao sinteticos.
8. Registrar resultado no checklist de primeiro commit.
9. Se qualquer segredo real tiver sido salvo em arquivo, remover o arquivo ou substituir por placeholder e rotacionar a credencial quando houver risco de exposicao.

## Regras de decisao

- `BLOCK`: segredo real, dado clinico real, midia real, dump, chave privada, sessao WhatsApp/Baileys ou payload real de webhook.
- `REVIEW`: chave publicavel real, ID publico combinado com contexto sensivel, arquivo binario sintetico, fixture incompleta ou falso positivo ambigui.
- `ALLOW`: placeholder obvio, documentacao sem valor real, fixture sintetica marcada, exemplo sem segredo.

Nenhum item `BLOCK` pode entrar no primeiro commit. Itens `REVIEW` precisam de justificativa registrada.

## Evidencia minima

A revisao deve registrar:

- data da varredura;
- escopo revisado;
- comandos ou ferramentas usados, quando existirem;
- achados bloqueantes;
- falsos positivos aceitos;
- arquivos removidos ou ajustados;
- riscos pendentes;
- aprovador tecnico ou security-reviewer responsavel.

## Responsabilidade

O security-reviewer e responsavel por aplicar esta politica antes do primeiro commit. Builder, reviewer e tester devem tratar achados de segredo como bloqueio de pronto.
