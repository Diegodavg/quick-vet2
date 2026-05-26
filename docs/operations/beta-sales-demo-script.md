# Beta Sales Demo Script

BETA_SALES_DEMO_SCRIPT_V1

Data: 2026-05-25

Status: roteiro comercial provider-free para beta fechado assistido.

## Objetivo

Dar ao vendedor, fundador ou suporte um roteiro simples para demonstrar o
QuickVet Pro sem prometer funcionalidades ainda bloqueadas.

Marcadores de limite: nao substitui consulta presencial; nao fecha diagnostico
definitivo; nao prescreve sozinho; tutor nao conversa direto no modelo inicial.

## Abertura de 30 segundos

"O QuickVet Pro e um assistente de apoio ao primeiro atendimento para
veterinarios e equipes designadas. Ele ajuda a equipe a organizar triagem,
perguntas iniciais, sinais de alerta e consulta baseada em evidencia, mas nao
substitui consulta presencial, nao fecha diagnostico definitivo e nao prescreve
sozinho."

## Demo de 5 minutos

1. Abrir a tela de venda/beta e mostrar `CLOSED_BETA_RELEASE_PACKET_V1`.
2. Mostrar que o tutor nao conversa direto com a IA no modelo inicial.
3. Abrir o simulador WhatsApp com cenario de triagem simples.
4. Mostrar cenario de emergencia e encaminhamento presencial imediato.
5. Mostrar limite de medicamento: sem prescricao autonoma.
6. Mostrar fonte cientifica planejada: RAG com revistas, guidelines e citacao.
7. Mostrar billing/trial: 7 dias ou 30 mensagens.
8. Encerrar com piloto assistido, suporte e `PAUSE_PILOT_FIRST`.

## Perguntas e respostas seguras

### O tutor fala direto com a IA?

Nao no modelo inicial. Quem consulta a IA e o veterinario, atendente autorizado
ou equipe designada da organizacao.

### Ja substitui atendimento veterinario?

Nao. O produto e apoio ao raciocinio, triagem e organizacao do primeiro
atendimento. Casos graves devem ir para atendimento presencial imediato.

### Ja pode prescrever?

Nao. O produto nao prescreve de forma autonoma. Informacoes de medicamento
exigem perfil habilitado, contexto clinico e validacao profissional.

### Ja tem RAG cientifico funcionando em producao?

Ainda nao como producao clinica live. A arquitetura e os gates de fontes estao
preparados para PubMed/MEDLINE, PubMed Central, guidelines e revistas
veterinarias revisadas, mas indexacao, licencas, embeddings e revisao clinica
seguem como gate antes de uso real.

### Ja tem Mercado Pago recorrente?

Nao. Para beta fechado, pagamento e manual e aprovado fora do app. Mercado Pago
recorrente e venda publica self-service seguem bloqueados.

### O WhatsApp oficial ja esta aberto para qualquer cliente?

Nao. O WhatsApp oficial deve ficar em piloto fechado, com numero ativo,
allow-list, suporte e aprovacao de custo/producao.

## Fechamento comercial seguro

"Hoje podemos fazer um piloto fechado assistido. A gente qualifica a clinica,
valida quem vai usar, confirma termos e limites, faz um primeiro teste
acompanhado e revisa valor e seguranca antes de ampliar."

## Stop conditions

Parar a venda ou pausar o piloto se o cliente exigir:

- diagnostico definitivo;
- prescricao autonoma;
- uso direto pelo tutor;
- WhatsApp amplo sem piloto fechado;
- checkout automatico agora;
- uso com dados reais antes de aceite, suporte e governanca;
- promessa de RAG cientifico live sem revisao.
