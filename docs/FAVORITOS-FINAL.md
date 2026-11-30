# Finalização visual de Favoritos

O ZIP do titular trouxe a referência de 941 × 1.672 px e dois PNGs em RGBA. A Bierbaum Chopp com gelo tem 511 × 438 px e a Therezópolis Jade IPA com lúpulo tem 515 × 414 px. A inspeção sobre fundo sólido confirmou que os trechos da interface estão transparentes. Os SHA-256 dos recortes coincidem no ZIP, no código, na build operacional e nas imagens incorporadas ao preview. O canal alfa, a geometria, as cores e a iluminação dos produtos foram preservados.

Na referência, o recorte Bierbaum começa em `(356, 446)` e o Jade em `(352, 927)`. Essa medição orientou a largura, alinhamento inferior e sobreposição no contorno. Cabeçalho, barra inferior, títulos, subtítulos, ícones, contagens, bordas e brilhos têm implementação independente em React e CSS. O escopo visual é a tela inicial de Favoritos.

## Comparação e verificação

A evidência está alinhada em 390 × 673 px, com a moldura e as áreas do aparelho removidas da referência. A imagem à esquerda é a referência. A imagem à direita é uma captura do preview no Chromium. A posição e a escala dos dois cards e dos recortes variaram cerca de um pixel nessa comparação. A revisão ajustou espaçamento de títulos, brilhos, bordas e a intensidade de fundo. A renderização do texto e dos brilhos varia com o navegador, e os números refletem o catálogo de teste. [Comparação lado a lado](evidencias-round02/favoritos-comparacao.webp)

Os 20 testes automatizados passaram. O fluxo de Favoritos foi exercitado em 320 × 568, 390 × 673, 390 × 844 e 430 × 932 px, com os dois recortes carregados, barra inferior fixa e cada card abrindo a lista correspondente à sua contagem. A regressão do Round 02 em navegador cobriu Home, catálogo, filtros, eventos, exclusão, restauração e administração. A build operacional e o HTML autocontido foram compilados. Os testes visuais usaram Chromium com tamanhos mobile e emulação de toque.

O commit `e3670a2` em `main` gerou o HTML do commit `10b66fb` em `preview-demo`. [Abrir Favoritos](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/10b66fbeaa19d44d442ee8745d8f21234a0986af/gs-radar.html#favorites) · [Abrir em largura mobile no computador](https://htmlpreview.github.io/?https://raw.githubusercontent.com/gustavohbarreto/GS-Radar-/10b66fbeaa19d44d442ee8745d8f21234a0986af/gs-radar.html?modo=preview&tela=mobile#favorites)
