# Commercial UI Builder task thread

Data: 2026-05-25
Workspace: `C:\Users\jihan\OneDrive\Documents\QUICKVET PRO`
Agente: Commercial UI Builder

## Escopo recebido

- Melhorar a landing publica para venda beta fechada de QuickVet Pro.
- Incluir CTA claro, planos piloto, limites clinicos, WhatsApp oficial e aviso de que assinatura automatica Mercado Pago ainda esta em implantacao.
- Nao usar scripts externos.
- Nao tocar em `src/modules/billing` nem `tests/unit/billing/trial`.
- Escopo de escrita exclusivo: `netlify-public/index.html`, `netlify-public/terms.html` se preciso, e este documento.

## Decisoes tomadas

- `netlify-public/index.html` virou uma landing comercial estatica para beta fechado, com CTA principal para solicitacao de vaga, planos piloto e posicionamento clinico seguro.
- `netlify-public/terms.html` foi alinhado ao beta fechado para deixar explicito que Mercado Pago recorrente ainda esta em implantacao e que condicoes comerciais sao confirmadas manualmente.
- Nenhum script, CDN, fonte externa, formulario externo ou SDK foi adicionado.
- Como nao havia canal comercial publico aprovado no repositorio, o CTA foi mantido como fluxo interno da propria landing/termos, sem inventar e-mail, telefone ou link de WhatsApp.

## Conteudo comercial coberto

- Venda beta fechada por convite.
- Planos piloto: Essencial, Clinica e Hospital.
- WhatsApp Business Platform API oficial como caminho comercial priorizado.
- Mercado Pago recorrente em implantacao, com ativacao e cobranca manual no beta.
- Uso por veterinarios, estudantes supervisionados e equipes autorizadas.
- Limites clinicos: nao substitui atendimento presencial, nao diagnostica de forma definitiva e nao prescreve autonomamente.
- Encaminhamento imediato para sinais graves.

## Validacoes executadas

- `git diff --check -- netlify-public\index.html netlify-public\terms.html`: sem erro de whitespace nos HTMLs alterados; Git apenas avisou sobre conversao futura LF/CRLF.
- `rg -n "[ \t]+$" netlify-public\index.html netlify-public\terms.html docs\operations\commercial-ui-task-thread.md`: sem ocorrencias de whitespace final.
- `rg -n "<script|src=|https://|http://|cdn|unpkg|jsdelivr|mailto|wa\.me" netlify-public\index.html netlify-public\terms.html`: sem scripts, CDNs, URLs externas, mailto ou link de WhatsApp inventado.
- Checagem PowerShell de conteudo obrigatorio: CTA, planos piloto, Mercado Pago, WhatsApp oficial e limites clinicos presentes.
- Checagem com Node runtime confiavel do Codex: 11 links internos na landing e 3 links internos nos termos, sem scripts ou marcadores externos.
- Browser local em `127.0.0.1`: landing carregou com titulo correto, CTA visivel, secoes comerciais presentes e sem overflow horizontal em desktop.
- Browser local em viewport mobile 390x844: CTA visivel, largura do corpo dentro do viewport e sem overflow horizontal.

## Observacoes de concorrencia

- O workspace apresentou alteracoes paralelas fora deste escopo, inclusive em arquivos de billing e commercial backend.
- Este thread nao reverteu nem editou essas alteracoes de outros agentes.
