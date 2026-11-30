# Testes

Execute `npm test` e `npm run build`. Os quatorze testes cobrem agrupamento em Brasília, ano-modelo, lote histórico, condições de interesse, isolamento dos favoritos, pausa e revogação, início OAuth, diagnóstico HTTP, normalização e persistência idempotente. A Apify e a fonte HTTP foram simuladas. O orçamento foi testado para cadência, limite projetado de 80%, alerta único, reserva mantida após resposta ambígua e intervalo preservado após falha confirmada.

Também foi verificado que a fixture de demonstração não integra a build de produção. Wrangler compilou o Worker e os bindings com `--dry-run`. As provas remotas com Google, D1, dados Apify, Telegram e Safari/iPhone seguem pendentes em docs/ACCEPTANCE.md.

O preview alternativo está documentado em [PREVIEW.md](docs/PREVIEW.md). Em Chromium desktop e com toque emulado, foram exercitados o dashboard, calendário semanal, busca, comparação, descarte, restauração, categorias, filtros, ficha, galeria, favorito persistente e as oito datas da agenda. A lista mobile e os controles couberam na largura de 320, 390 e 430 px. A versão em arquivo único também foi exercitada após leitura do artefato público.

O workerd local iniciou após ajuste do teste, mas o proxy local do binding D1 não concluiu a leitura. A validação da migração desta sessão é em SQLite, com o empacotamento Wrangler verificado separadamente.
