# AGENTS.md - Modulo Files

## Responsabilidade

Receber, validar, armazenar e controlar acesso a audios, imagens, PDFs, exames, laudos e documentos internos.

## Pode fazer

- Validar tipo, tamanho e organizacao proprietaria.
- Armazenar em provider seguro.
- Gerar metadados para processamento.
- Aplicar retencao e exclusao.

## Nao pode fazer

- Expor URL publica permanente sem controle.
- Processar conteudo clinico sem consentimento e permissao.
- Misturar arquivos entre organizacoes.
- Logar conteudo bruto.

## Arquivos sensiveis

- Audios.
- Imagens clinicas.
- PDFs e laudos.
- URLs assinadas e metadados.

## Criterios de validacao

- Segregacao por organizacao.
- URLs temporarias.
- Scan ou validacao basica antes de processamento.
- Politica de retencao aplicada.

## Testes obrigatorios

- Upload valido.
- Tipo proibido.
- Acesso cross-tenant.
- Exclusao.
- URL expirada.

## Riscos

- Vazamento de exame ou imagem clinica.
- Malware em upload.
- Retencao indevida de dados pessoais.
