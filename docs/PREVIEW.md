# Preview do GS Radar

## Round 03 · Checkpoint visual 4.2.0

- [Abrir o GS Radar responsivo](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/12655a5658c943c62f317601da85b5e6f30b6789/gs-radar.html)
- [Abrir a ficha Honda Fit no celular](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/12655a5658c943c62f317601da85b5e6f30b6789/gs-radar.html#lot/demo-1)
- [Abrir a ficha em largura mobile no computador](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/12655a5658c943c62f317601da85b5e6f30b6789/gs-radar.html?modo=preview&tela=mobile#lot/demo-1)

O preview foi compilado a partir de `fb64c3f`. O lote é fictício, e o Link do veículo indica indisponibilidade. Para testar o modal, toque na lixeira e feche pelo fundo ou por Cancelar. O [registro visual](ROUND-03-VISUAL.md) contém uma captura da ação com endereço validado em um teste controlado. Consulte o [checkpoint operacional](ROUND-03-OPERACAO.md) para o estado da implantação.

## Round 02 · Favoritos finalizado

- [Abrir o GS Radar responsivo](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/10b66fbeaa19d44d442ee8745d8f21234a0986af/gs-radar.html)
- [Abrir diretamente em Favoritos no celular](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/10b66fbeaa19d44d442ee8745d8f21234a0986af/gs-radar.html#favorites)
- [Abrir Favoritos em largura mobile no computador](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/10b66fbeaa19d44d442ee8745d8f21234a0986af/gs-radar.html?modo=preview&tela=mobile#favorites)

O [registro visual de Favoritos](FAVORITOS-FINAL.md) contém as origens dos PNGs, as medições e a comparação. O catálogo é demonstrativo.

## Round 02 · Primeira publicação

- [Abrir o GS Radar responsivo](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/79695f2cb6a2dcf4bb848b10f4327c09b92a5a71/gs-radar.html)
- [Abrir com a largura mobile em janela ampla](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/79695f2cb6a2dcf4bb848b10f4327c09b92a5a71/gs-radar.html?modo=preview&tela=mobile)
- [Arquivo interativo no GitHub](https://github.com/gustavohbarreto/GS-Radar-/blob/79695f2cb6a2dcf4bb848b10f4327c09b92a5a71/gs-radar.html)

O código `494a772` gerou o HTML em `preview-demo`. No mobile, toque no banner para ver o catálogo inteiro, no indicador Leilões de hoje para ver os eventos e na lixeira da ficha para testar a confirmação. O descarte fica salvo no navegador da demonstração. A API autenticada foi testada separadamente com duas sessões locais. Consulte o [relatório e as capturas](ROUND-02.md) para as diferenças visuais em aberto.

## Checkpoint anterior 4.0.6

A demonstração de 30/11/2026 pode ser usada no navegador sem login. Os lotes, lances e fotografias da ficha demonstrativa são fictícios. Favoritos são armazenados no navegador. Ações que exigem Worker, credenciais ou leiloeiros ficam indisponíveis.

- [Abrir o GS Radar responsivo](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/8dba9d595852db2a218fffa40ebe53fdebf5b73c/gs-radar.html)
- [Abrir com a largura mobile em janela ampla](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/8dba9d595852db2a218fffa40ebe53fdebf5b73c/gs-radar.html?modo=preview&tela=mobile)
- [Arquivo HTML interativo no GitHub](https://github.com/gustavohbarreto/GS-Radar-/blob/8dba9d595852db2a218fffa40ebe53fdebf5b73c/gs-radar.html)

O HTML foi compilado a partir de `7c0176f` em `main` e publicado no commit `8dba9d5` de `preview-demo`. HTMLPreview lê apenas o arquivo público desse commit. O deploy operacional continua separado. O GitHub Pages recusou a ativação pela integração atual com HTTP 403. O túnel temporário não abriu a conexão. O navegador Cloud abriu a compilação em duas abas e o arquivo publicado foi validado com os recursos retornados por HTTPS.

Para reproduzir, rode `npm ci`, `npm run build:demo` e `npm run preview:demo`. Os favoritos e o descarte de demonstração podem ser exercitados sem backend. Rode `npm run build:demo:web` para gerar o HTML autocontido. Em uma atualização do link, aponte para o novo commit de `preview-demo` após confirmar que o HTML corresponde ao commit de código em `main`.

## Revisão visual

| Referência | Comparação em navegador |
|---|---|
| Mobile A e D | Banner, gravata, pose e três atalhos comparados. A foto é a derivação da original aprovada, com os enquadramentos preservados no banner. |
| Mobile B | Quatro abas, grade em duas colunas, destaque de Hoje e agrupamento de favoritos conferidos. A agenda passou a mostrar `DD/MM · Dia da semana`. A demonstração exibe as duas categorias Honda Fit configuradas. |
| Mobile C | Listagem foi comparada com a referência, filtros alinhados na mesma linha e ficha revisada com miniaturas, contador, ampliação, documentação e três abas. Somente a ficha fictícia testada usa as quatro imagens ilustrativas. |
| Desktop 01 e 02 | Tokens, estados, navegação, indicadores, calendário e tabela de oportunidades conferidos. O painel ainda tem menos indicadores e alertas do que o mockup. |
| Desktop 03 e 04 | Inventário, favoritos, comparação e ficha conferidos. O projeto mantém ações administrativas no desktop. A ficha precisa de validação com dados completos de fonte autorizada. |
| Desktop 05 e 06 | Histórico, ranking e central de automações conferidos. Gráficos comerciais, resultados confirmados e alertas operacionais ainda têm cobertura parcial. |

Chromium foi testado em 1.440 px no desktop e em 320, 390 e 430 px com toque emulado no mobile. A homologação final de fidelidade, Safari em iPhone físico e instalação PWA continuam pendentes. As referências e sua ordem de prioridade estão no [design system](../DESIGN_SYSTEM.md).
