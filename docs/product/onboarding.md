# Onboarding

## Etapas

1. Criar conta.
2. Criar ou entrar em organizacao.
3. Informar perfil: veterinario, estudante, atendente ou administrador.
4. Enviar dados de validacao: CRMV, RA/matricula/comprovante ou vinculo institucional.
5. Aceitar termos, privacidade, aviso clinico e consentimento de tratamento de dados.
6. Ativar trial.
7. Configurar WhatsApp ou usar canal de teste.

## Estados de validacao

- `pending`: dados recebidos, aguardando analise.
- `approved`: acesso liberado conforme perfil.
- `rejected`: acesso clinico negado ou limitado.
- `needs_more_info`: documentos insuficientes.

## Regra de acesso durante validacao

Antes da aprovacao, permitir apenas onboarding, billing e informacoes gerais. Recursos clinicos completos devem aguardar validacao ou operar com modo limitado.
