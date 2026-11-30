# Especificação do produto · 4.0

O GS Radar centraliza oportunidades de leilão no Brasil, inicialmente Honda Fit 2004–2012 e 2013 em diante. Ano-modelo determina a categoria. Uma configuração futura pode definir um teto fixo ou incluir o próximo ano-modelo. Valores sem comprovação permanecem ausentes. Preços observados e valores finais confirmados são registros distintos.

## Operação e experiência

O proprietário administra usuários, modelos, critérios, fontes, automações, orçamento, auditoria, favoritos, comparação, descarte e pendências pelo desktop. A consulta mobile contém Início, Carros, Leilões e Favoritos, com ficha, histórico e evento. A conta do usuário simplificado pode ler oportunidades e editar seus próprios favoritos. O servidor controla permissões independentemente da interface. Ambas as experiências usam os mesmos dados.

Agenda e favoritos agrupam por data em America/Sao_Paulo. A visão de leilões mobile tem Hoje, Amanhã, dias 2 a 6 e dias 7 ou mais. Venda futura sem data fica fora das oportunidades e volta quando houver data. Origem financeira tem campo próprio. Aceitar financeira, pequena monta e média monta. Grande monta e sucata ficam fora. Classificação não conclusiva vai para conferência. Lote encerrado mantém histórico e desaparecimento da fonte não comprova venda.

A ficha preserva texto original, campos de origem, procedência por execução, valores e timestamps. Use apenas fotos fornecidas pela fonte para lotes reais, com a quantidade efetiva. Preserve detalhes encerrados durante dez dias antes de aplicar retenção compacta aprovada. Rankings comerciais usam vendas confirmadas.

## Integrações e orçamento

Copart é indispensável. A integração preferida usa o Actor Apify com detalhes autorizados. Freitas, Palácio e Superbid usam HTTP quando autorizado. Sodré é secundária e somente descoberta, sem rotina de preços. Loop permanece bloqueado para automação até autorização. Veja INTEGRATIONS.md para o estado por fonte.

O custo adicional autorizado é R$ 0. A primeira execução depende de autorização e saldo confirmado. Apify a cada 24 h às 07h de Brasília, 48 h a partir de 50%, prioridade Copart a partir de 70% e bloqueio antes de ultrapassar 80%. Uma execução manual passa pela mesma proteção. A retomada exige saldo real renovado. Mantenha registro de execução, deduplicação e idempotência. Sem consulta suplementar de preços pela Apify na configuração inicial.

## Independência

GitHub é a fonte oficial. O sistema opera no Cloudflare do titular, sem IA em runtime. Autorização externa futura será limitada, auditada e revogável. A matriz em docs/ACCEPTANCE.md mede a maturidade da primeira versão operacional.
