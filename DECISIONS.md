# Decisões

- React/Vite com CSS compartilhado, Cloudflare Worker ESM e D1. Tecnologias comuns, SPA compacta e API separada do frontend.
- Google OIDC no servidor, lista de contas autorizadas e sessões opacas armazenadas com hash em D1. A permissão é verificada em cada requisição.
- Produção depende de dados autorizados e credenciais do titular. Demonstração local isola métricas, fotografias ilustrativas e favoritos.
- Coleta autorizada e orçamento validado são pré-condições do motor. A fonte sempre mantém o último estado real.
- Cada bloco concluído é publicado em commit recuperável ao remoto do titular.
- A referência de implementação da JS Íntima foi consultada em leitura. Reaproveitamos conceitualmente a chave por usuário nos favoritos, operações idempotentes e proteção contra respostas de sessões antigas. O GS Radar tem autenticação, banco e ambiente próprios.
