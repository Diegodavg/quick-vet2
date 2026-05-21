# Pricing e Trial

## Trial

Regra: encerrar no primeiro evento entre 7 dias corridos ou 30 mensagens consumidas.

## O que conta como mensagem

Recomendacao inicial: contar interacoes iniciadas pela equipe da clinica e arquivos recebidos, nao cada resposta do assistente.

Conta:

- texto enviado pela equipe;
- audio enviado;
- foto enviada;
- PDF ou documento enviado;
- nova solicitacao relevante em uma mesma conversa;
- reprocessamento solicitado pela equipe.

Nao conta inicialmente:

- mensagem automatica de onboarding;
- aviso de trial;
- resposta do assistente;
- aviso de bloqueio;
- mensagem de erro operacional.

Justificativa: cobrar resposta do assistente pode punir casos em que o proprio sistema precisa fazer perguntas de seguranca. Para controle de custo, medir tokens e uso de tools separadamente.

## Bloqueio

Apos fim do trial:

- bloquear novas consultas clinicas da equipe ao WhatsApp da IA;
- permitir tela de assinatura;
- preservar historico;
- avisar a equipe no WhatsApp da IA e no app;
- liberar apos pagamento aprovado.
