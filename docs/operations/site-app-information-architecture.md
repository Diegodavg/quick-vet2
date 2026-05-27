# SITE_APP_INFORMATION_ARCHITECTURE_V1

## Objetivo

Separar a experiencia do QuickVet Pro em quatro superficies claras:

1. site publico comercial;
2. app do cliente;
3. area interna de operacao;
4. laboratorio tecnico.

Essa divisao evita que a landing page pareca dashboard, que o dashboard pareca pagina institucional e que telas tecnicas fiquem expostas como se fossem o produto final.

## Superficies

| Superficie | Rotas | Publico | Papel |
| --- | --- | --- | --- |
| Site publico | `/`, `/como-funciona`, `/precos`, `/seguranca-clinica` | visitantes, clinicas interessadas | vender a promessa, explicar limites e gerar pedido de piloto |
| Entrada | `/entrar` | cliente em piloto | separar site publico do app e preparar login real |
| App do cliente | `/app/dashboard`, `/app/whatsapp`, `/app/billing`, `/app/onboarding` | veterinario, atendente e equipe autorizada | operar o piloto e acompanhar plano, WhatsApp, cadastro e consumo |
| Area interna | `/interno/comercial`, `/interno/admin`, `/interno/seguranca` | fundador, suporte, operacao | acompanhar venda assistida, fontes RAG, prontidao e auditoria |
| Laboratorio tecnico | `/laboratorio/whatsapp` | implementacao e QA | testar simulador, provider e fluxo sem confundir cliente |

## Direcao visual

- Site publico: visual comercial, com azul profundo, cinza claro e vermelho de acao inspirado na bandeira dos EUA.
- App do cliente: interface utilitaria, clara, mais operacional e com menos elementos de marketing.
- Area interna: manter conteudo tecnico visivel apenas para operacao.
- Laboratorio: pode continuar com linguagem tecnica, mas fora da navegacao principal do cliente.

## Regras de conteudo

- O tutor nao e o usuario direto do WhatsApp da IA nesta fase.
- Quem consulta a IA e o veterinario, atendente ou equipe designada pela organizacao pagante.
- O site deve explicar que o QuickVet Pro e apoio de primeiro atendimento, nao diagnostico definitivo.
- Planos publicos nao devem prometer checkout real enquanto Mercado Pago, auth e aprovacao juridica/clinica nao estiverem prontos.
- Telas internas podem mostrar readiness, gates, testes e marcadores tecnicos.

## Criterio de pronto desta trilha

- A home parece produto comercial vendavel, nao painel tecnico.
- Menus publicos nao levam o visitante para simulador ou admin.
- Menus do app nao misturam venda, seguranca interna e administracao tecnica.
- O export estatico do Netlify remove rotas antigas antes de publicar.
- `check:netlify-public` valida as novas rotas e impede deploy com segredos.
