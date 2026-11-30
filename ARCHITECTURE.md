# Arquitetura

React com Vite e um Worker ESM partilham um único repositório. O Worker serve os arquivos estáticos e expõe a API. D1 separa catálogo, agrupamentos, usuários, sessões, favoritos, observações, pendências, integrações e auditoria. Migrações versionadas mantêm a primeira estrutura e acrescentam triagem compartilhada, base de descobertas e política financeira.

O modo de desenvolvimento visual usa fixtures isoladas. A distribuição operacional autentica o usuário antes de retornar dados. Integrações seguem configuração por fonte e escrevem observações idempotentes por fonte, ID e execução. Segredos e IDs de recursos são locais ao ambiente do titular.

A comunicação é HTTP. CPU de parsing, limite de subrequisições e volume de imagens seguem medição posterior na infraestrutura do titular.
