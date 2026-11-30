# Decisões

- Round 02 mantém 24 h para descoberta e preços observados. A correção do titular fixa US$ 5 gratuitos, US$ 4 de teto preventivo, US$ 1 de reserva e custo adicional zero. O status do Actor chega por notificação terminal e páginas de uma execução existente são recuperadas pelo offset. Não há polling de 15 minutos.
- A seleção compartilhada `primary` abrange o titular e o segundo e-mail Google expressamente configurado e autorizado. O ID de sessão estável identifica a autoria. Descarte só muda o contexto, favoritos continuam individuais e a restauração mantém as estrelas anteriores. Uma oportunidade encerrada volta apenas ao histórico.
- Cada fonte tem uma carga inicial sem novidades. Após a base, a primeira descoberta persistente e a leitura por usuário determinam novidades. Os eventos usam a fonte e o ID oficial. Lotes sem evento verificável continuam em Carros, sem inventar uma sessão a partir de hora e cidade.
- O Round 02 preserva os diagnósticos HTTPS existentes e usa a matriz de autorização para determinar quando adicionar um adaptador. O Actor recebe uma seleção explícita de fontes, sem usar seus padrões.
- React/Vite com CSS compartilhado, Cloudflare Worker ESM e D1. Tecnologias comuns, SPA compacta e API separada do frontend.
- Google OIDC no servidor, lista de contas autorizadas e sessões opacas armazenadas com hash em D1. A permissão é verificada em cada requisição.
- Produção depende de dados autorizados e credenciais do titular. Demonstração local isola métricas, fotografias ilustrativas e favoritos.
- Coleta autorizada e orçamento validado são pré-condições do motor. A fonte sempre mantém o último estado real.
- Cada bloco concluído é publicado em commit recuperável ao remoto do titular.
- A implementação da JS Íntima foi consultada em leitura. A [auditoria de reaproveitamento](docs/REAPROVEITAMENTO.md) registra os padrões aplicados em favoritos, idempotência e escopo de sessão, com evidências e candidatos adicionais.
- A compilação da demonstração fica em `dist-demo`. A build operacional continua em `dist` e sem os dados fictícios. O parâmetro `tela=mobile` funciona apenas na demonstração.
