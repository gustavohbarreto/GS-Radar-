# Especificação do produto · Round 03

O GS Radar centraliza oportunidades de leilão no Brasil, inicialmente Honda Fit 2004–2012 e 2013 em diante. Ano-modelo determina a categoria. Uma configuração futura pode definir um teto fixo ou incluir o próximo ano-modelo. Valores sem comprovação permanecem ausentes. Preços observados e valores finais confirmados são registros distintos.

## Operação e experiência

O proprietário administra usuários, modelos, critérios, fontes, automações, orçamento, auditoria, favoritos, comparação, descarte e pendências pelo desktop. A consulta mobile contém Início, Carros, Leilões e Favoritos, com ficha, histórico e evento. O banner da Home abre Todos os veículos, e o indicador Leilões de hoje abre eventos. Gustavo e Salomão compartilham a triagem e preservam favoritos individuais. A lixeira existe na ficha e exige confirmação. O servidor controla permissões e autoria independentemente da interface.

Agenda e favoritos agrupam por data em America/Sao_Paulo. A visão de leilões mobile tem Hoje, Amanhã, dias 2 a 6 e dias 7 ou mais. Venda futura sem data fica fora das oportunidades e volta quando houver data. Origem financeira tem campo próprio. Aceitar financeira, pequena monta e média monta. Grande monta e sucata ficam fora. Classificação não conclusiva vai para conferência. Lote encerrado mantém histórico e desaparecimento da fonte não comprova venda.

A virada de dia reclassifica o catálogo carregado, inclusive favoritos, sem iniciar uma coleta. A ficha tem uma única ação de anúncio original, acima da fotografia. Ela usa endereço individual validado e abre em outra aba. O diálogo da lixeira cancela pelo botão, pelo fundo ou por Escape e restaura o foco.

A ficha preserva texto original, campos de origem, procedência por execução, valores e timestamps. Use apenas fotos fornecidas pela fonte para lotes reais, com a quantidade efetiva. Preserve detalhes encerrados durante dez dias antes de aplicar retenção compacta aprovada. Rankings comerciais usam vendas confirmadas.

## Integrações e orçamento

Copart é indispensável. A integração preferida usa o Actor Apify com detalhes autorizados. Sodré Santoro tem prioridade de investigação e pode entrar via Actor mediante autorização específica. Freitas, Palácio e Superbid só podem usar HTTPS com acesso automatizado autorizado. Loop permanece pendente. A [matriz das 16 fontes](docs/FONTES-ROUND-02.md) documenta as evidências.

Coleta geral a cada 24 h às 07h de Brasília, sem monitoramento frequente de lances. O custo adicional autorizado é R$ 0,00, exclusivamente na franquia gratuita de US$ 5 mensais da Apify. O limite preventivo inicial é US$ 4 e a reserva é US$ 1. Em 50% há alerta de projeção, em 70% a Copart fica prioritária e em 80% novas consultas pagas são suspensas. A execução manual segue as mesmas regras. Ativação e retomada dependem de autorização e saldo efetivo. Valores maiores são possibilidades futuras e exigem autorização expressa.

## Independência

GitHub é a fonte oficial. O sistema opera no Cloudflare do titular, sem IA em runtime. Autorização externa futura será limitada, auditada e revogável. A matriz em docs/ACCEPTANCE.md mede a maturidade da primeira versão operacional.

A [preparação operacional do Round 03](docs/ROUND-03-OPERACAO.md) acompanha o ambiente Cloudflare de homologação, os dois usuários reais e a primeira importação controlada da Copart. O agendamento depende da homologação de autorização, consumo, persistência e recuperação do webhook.
