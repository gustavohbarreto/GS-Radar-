# Checkpoint 4.2.0 · Encerramento visual

Em 30/11/2026, o proprietário homologou o visual e a navegação do Round 02 no iPhone. O ponto de partida foi [4.1.1](https://github.com/gustavohbarreto/GS-Radar-/blob/cd0e1596bb6f6e2d34b22fd4efcdcb50f2b8b47d/CHECKPOINT.md), com 20 testes passando. Este checkpoint registra exclusivamente os três ajustes posteriores na ficha.

| Ajuste | Evidência |
| --- | --- |
| Foco ao cancelar a exclusão | No código anterior, o WebKit restaurou o foco ao `main` e manteve seu contorno nativo ativo quando a abertura ocorreu sem que o toque focasse a lixeira. O diálogo também iniciava com foco no botão vermelho. Agora começa em Cancelar e devolve o foco à lixeira sem mover a rolagem. O teste mantém o contorno roxo para teclado. |
| Cancelamento pelo fundo | Toque no fundo, Cancelar e Escape fecharam o diálogo sem descarte. Toque no conteúdo ou na margem interna e arraste iniciado dentro mantiveram o diálogo aberto. A rolagem voltou à posição anterior. |
| Link do veículo | Uma única ação acima da foto usa a URL guardada, com HTTPS, domínio e rota do lote validados. O anúncio abre em outra aba e a ficha mantém a rota e a aba de conteúdo. Ausência de URL válida mostra “Indisponível” como texto. O preview público usa lotes fictícios. |

O comportamento de foco foi exercitado em WebKit 26.5 no Linux e em Chromium, a 320, 390 e 430 px. O acionamento sem foco prévio foi induzido para reproduzir a restauração ao contêiner observada antes da correção. A renderização específica das barras nos prints e a instalação PWA seguem para teste no iPhone físico. O link foi testado em 390 e 1.440 px usando uma resposta de catálogo controlada e interceptação do destino. São verificações de navegação, validação e interface. A disponibilidade do anúncio e da galeria reais será medida na primeira importação autorizada.

[Captura do link com dados de teste](evidencias-round03/link-do-veiculo.webp) · [Confirmação de exclusão](evidencias-round03/confirmacao.webp) · [Ficha após cancelar](evidencias-round03/apos-cancelar.webp)

A regressão do Round 02 passou em desktop e em três larguras mobile, incluindo Favoritos, listagens, eventos, filtros, confirmação de descarte e restauração administrativa. Os testes específicos estão em [browser_round03.py](../tests/browser_round03.py). O [preview navegável](PREVIEW.md) é publicado separadamente da operação.

Uma comparação de capturas com a mesma data e a mesma resolução confirmou igualdade pixel a pixel com o checkpoint 4.1.1 em Início, Carros, Leilões de hoje e Favoritos a 390 px e em Início a 1.440 px.
