# Decisões

- React/Vite com CSS compartilhado, Cloudflare Worker ESM e D1. Tecnologias comuns, SPA compacta e API separada do frontend.
- Google OIDC no servidor, lista de contas autorizadas e sessões opacas armazenadas com hash em D1. A permissão é verificada em cada requisição.
- Produção depende de dados autorizados e credenciais do titular. Demonstração local isola métricas, fotografias ilustrativas e favoritos.
- Coleta autorizada e orçamento validado são pré-condições do motor. A fonte sempre mantém o último estado real.
- Cada bloco concluído é publicado em commit recuperável ao remoto do titular.
- A implementação da JS Íntima foi consultada em leitura. A [auditoria de reaproveitamento](docs/REAPROVEITAMENTO.md) registra os padrões aplicados em favoritos, idempotência e escopo de sessão, com evidências e candidatos adicionais.
- A compilação da demonstração fica em `dist-demo`. A build operacional continua em `dist` e sem os dados fictícios. O parâmetro `tela=mobile` funciona apenas na demonstração.
