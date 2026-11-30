# Testes

## Round 03

Execute `npm test` e `npm run build`. A suíte tem 22 testes Node, incluindo rejeição de endereços genéricos ou inseguros na ficha e preservação de registros após a migração de um banco em disco. Para o teste visual, gere `npm run build:demo:web`, execute `npm run preview:demo -- --port 4173` e, em paralelo, `npm exec -- vite preview --port 4177`. Com Playwright Python e os navegadores instalados, execute `python tests/browser_round03.py --webkit` e `python tests/browser_calendar.py`. A opção `--chromium` aceita o caminho de uma instalação Chromium compatível. Os scripts usam catálogo controlado e preservam a separação entre as duas builds.

O [encerramento visual](docs/ROUND-03-VISUAL.md) inclui três capturas reais de navegador e os limites da prova em WebKit. O [checkpoint operacional](docs/ROUND-03-OPERACAO.md) registra o teste em workerd, as migrações no D1 local e uma leitura autenticada de sessão persistida. Conta Google real, D1 remoto, Safari físico, leiloeiro, webhook e Cron reais aguardam configuração e homologação.

## Round 02

No Round 02, 20 testes locais passaram. Cobrem duas contas, exclusão e restauração compartilhadas, preservação dos favoritos, novidades por conta, reconciliação de páginas e falhas, cadência de 24 h e proteção de US$ 4 na franquia gratuita de US$ 5. Navegação e layout foram exercitados em Chromium. Veja o [relatório Round 02](docs/ROUND-02.md) para a evidência e as dependências externas.

## Base anterior

Execute `npm test` e `npm run build`. Os quatorze testes cobrem agrupamento em Brasília, ano-modelo, lote histórico, condições de interesse, isolamento dos favoritos, pausa e revogação, início OAuth, diagnóstico HTTP, normalização e persistência idempotente. A Apify e a fonte HTTP foram simuladas. O orçamento foi testado para cadência, limite projetado de 80%, alerta único, reserva mantida após resposta ambígua e intervalo preservado após falha confirmada.

Também foi verificado que a fixture de demonstração não integra a build de produção. Wrangler compilou o Worker e os bindings com `--dry-run`. As provas remotas com Google, D1, dados Apify, Telegram e Safari/iPhone seguem pendentes em docs/ACCEPTANCE.md.

O preview alternativo está documentado em [PREVIEW.md](docs/PREVIEW.md). Em Chromium desktop e com toque emulado, foram exercitados o dashboard, calendário semanal, busca, comparação, descarte, restauração, categorias, filtros, ficha, galeria, favorito persistente e as oito datas da agenda. A lista mobile e os controles couberam na largura de 320, 390 e 430 px. A versão em arquivo único também foi exercitada após leitura do artefato público.

O workerd local iniciou após ajuste do teste, mas o proxy local do binding D1 não concluiu a leitura. A validação da migração desta sessão é em SQLite, com o empacotamento Wrangler verificado separadamente.
