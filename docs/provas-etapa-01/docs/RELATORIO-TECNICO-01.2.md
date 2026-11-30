# GS Radar — relatório técnico das Etapas 01 e 01.2

29/11/2026, horário de Brasília. As consultas de inventário e galerias da Etapa 01 foram preservadas. A Etapa 01.2 acrescentou pesquisa documental e um diagnóstico em `workerd` local.

## Copart Brasil — requisito indispensável e pendente

A listagem da Etapa 01 respondeu HTTP 200 com 212 bytes de desafio Incapsula. Na Etapa 01.2, as URLs institucionais de alerta, favoritos, termos e contato retornaram o mesmo corpo na leitura HTTP local. A pesquisa documental consultou as descrições oficiais indexadas. Nenhuma API oficial, feed, integração comercial documentada ou endpoint autorizado para inventário brasileiro foi confirmado. O CSV de vendas e o acordo de licença que a Copart publica no portal dos EUA não comprovam cobertura nem direitos para o Brasil. A cláusula 11.1 dos termos da modalidade Compre Agora condiciona o uso comercial de conteúdo ao consentimento expresso por escrito. O canal oficial Fale Conosco pode encaminhar a consulta sobre licença e acesso à equipe responsável. Nenhum Honda Fit da Copart pôde ser testado por uma rota autorizada nesta etapa. [Fale Conosco](https://www.copart.com.br/content/br/pt-br/contact-us) · [Termos Compre Agora](https://www.copart.com.br/content/br/pt-br/member-terms-conditions-buy-it-now) · [CSV dos EUA](https://www.copart.com/content/us/en/buyer/sales/downloadsalesdata) · [Licença dos EUA](https://www.copart.com/Content/US/PL/buyer/Sales/Image-and-Data-License-Agreement)

| Alternativa oficial | O que foi identificado |
|---|---|
| Alerta de Veículos | A Copart descreve notificação por e-mail de novos veículos, com tipo, ano, marca e modelo selecionáveis. Honda Fit pode ser buscado manualmente pelo recurso. A entrega, a cadência e os campos de um e-mail efetivo ficaram sem teste. |
| Pesquisas Salvas | O menu brasileiro oferece o recurso de retomar uma pesquisa. A presença da opção foi confirmada na documentação indexada. A persistência dos filtros ficou sem teste de conta. |
| Favoritos | A documentação descreve acompanhamento de lotes escolhidos, com código, descrição, data do leilão e lance. A conta permite exportar a lista para Excel e receber lembretes dos lotes favoritados. |
| Calendário e lista de venda | Interfaces oficiais para conferir eventos e lotes manualmente. As páginas públicas mencionam código, data do leilão, pátio, lote e imagens. A disponibilidade de cada campo por meio de integração autorizada permanece pendente. |

[Alerta](https://www.copart.com.br/vehicleAlerts/) · [Guia de alerta](https://www.copart.com.br/content/br/pt-br/cincodicas) · [Lista de favoritos](https://www.copart.com.br/Content/br/pt-BR/search/publicwatchlist) · [Menu e calendário](https://www.copart.com.br/content/br/pt-br/contact-us)

## Apify — Copart antes do Sodré

Consultas GET públicas ao Actor e ao build padrão retornaram HTTP 200. O build examinado foi **0.2.20**. O Actor informa que a Copart é consultada por HTTP com perfil TLS de Chrome e sem proxy. Para o Sodré, informa Chromium e proxy residencial brasileiro. São declarações do fornecedor. O código-fonte está marcado como oculto nos metadados. A adequação de cada método às condições da fonte ainda depende de autorização. [Actor na Store](https://apify.com/allanmxr/brazil-vehicle-auctions-scraper) · [Metadados públicos](https://api.apify.com/v2/acts/allanmxr~brazil-vehicle-auctions-scraper) · [Build e esquemas](https://api.apify.com/v2/acts/allanmxr~brazil-vehicle-auctions-scraper/builds/default)

| Pergunta | O que o build documenta | O que falta verificar |
|---|---|---|
| Fonte exclusiva e Honda Fit | `sources: ["copart"]` ou `["sodre"]`, `brands: ["HONDA"]`, `searchTerms: ["honda fit"]`, `vehicleType: "car"`. Cada palavra de um termo deve aparecer para haver correspondência. A marca também é usada na consulta dessas fontes, segundo o README. | Precisão, cobertura, disponibilidade e custo em uma execução real. |
| Quantidade | `maxItems` no JSON de entrada limita lotes no dataset segundo o Actor. O piloto de um lote usa `maxItems: 1`. | O limite de itens limita a saída, enquanto o volume efetivo de consulta à origem continua dependente da implementação. |
| Limite financeiro | A API de início aceita `maxTotalChargeUsd` como parâmetro da execução. É separado do `maxItems` da entrada. O parâmetro genérico de API `maxItems` tem semântica de cobrança para Actors pay-per-result. | Validar o teto aceito pela conta autorizada, o saldo real e a reserva para a Copart. |
| Fotos | `imageUrl` é uma URL de foto principal e pode ser nula. | Galeria completa, quantidade de fotografias e downloads autorizados. O esquema consultado não inclui lista de imagens. |
| Informações | Marca, modelo, versão, ano, combustível, transmissão, km, vendedor, origem, cidade, estado e condição conforme disponibilidade. | Cobertura específica de cada fonte. Cor, cilindrada e descrição integral também não aparecem como campos dedicados no esquema consultado. |
| Lote e agenda | `lotId`, `url`, `auctionStart` e `auctionEnd` em ISO 8601 com fuso. Datas podem vir nulas. | IDs separados de evento, número público do lote, contagem de lotes e URL de evento não estão descritos como campos dedicados. |

Para a Copart e para o Sodré, o controle de descoberta usa FIPE desligada e evita filtros de preço no piloto. O Actor pode devolver campos de preço no dataset padrão. No Sodré somente os dados de descoberta interessam, sem captura recorrente de preços pelo GS Radar. Os arquivos de entrada em [Copart](apify/copart.input.example.json) e [Sodré](apify/sodre.input.example.json) são exemplos estáticos. [API Run Actor](https://docs.apify.com/api/v2/actors-runs-post)

### Estimativa de custo em 29/11

O preço público retornado pela API do Actor era **US$ 0,003 por lote** e **US$ 0,00005 por GB de memória no início**, com mínimo de um evento de início. A configuração ativa informada pela API era **4.096 MB**, enquanto a definição do build e o README indicavam **1.024 MB**. As projeções usam a opção mais alta de 4 GB da API. Se o custo seguir os preços publicados, cada execução custa **US$ 0,00020 + US$ 0,003 × lotes entregues**. Com 1 GB, o valor de início cai para US$ 0,00005. O README informa que computação e proxy estão incluídos nesse modelo. Duração, volume de tráfego e consumo observado permanecem sem medição.

| Cenário apenas para Copart | Custo estimado por execução, 4 GB | Custo estimado no mês |
|---|---:|---:|
| Piloto de 1 lote | US$ 0,00320 | US$ 0,00320 em uma execução |
| 10 lotes a cada 24 horas | US$ 0,03020 | US$ 0,93620 em 31 execuções |
| 10 lotes a cada 48 horas | US$ 0,03020 | Até US$ 0,48320 em 16 execuções |
| 50 lotes a cada 24 horas | US$ 0,15020 | US$ 4,65620 em 31 execuções |

O plano Free anuncia **US$ 5/mês** de crédito. Esses números são projeções antes de qualquer outro uso da mesma conta. Um piloto autorizado poderia usar um teto sugerido de **US$ 0,01**, fixar o build e validar o saldo e a cobrança efetiva. Para uma operação recorrente dentro da franquia, escolher cadência e limite após conhecer o volume e preservar margem para oscilações. Uma saída truncada pode perder lotes. Um resultado vazio precisa ser interpretado junto ao resumo da execução e ao estado do acesso à fonte. Nenhum Actor foi executado, nenhum crédito foi consumido e nenhum saldo de conta foi consultado. [Preços da Apify](https://apify.com/pricing) · [Preço do Actor](https://api.apify.com/v2/acts/allanmxr~brazil-vehicle-auctions-scraper) · [Parâmetros de execução](https://docs.apify.com/api/v2/actors-runs-post)

## Loop Leilões — fonte secundária

A página comercial descreve desmobilização de frota e canais de venda. A pesquisa no portal, no centro de ajuda e na documentação pública não confirmou um feed, API autorizada ou oferta comercial de acesso ao estoque para terceiros. Os termos proíbem aplicativos automatizados de extração e a Etapa 01 já registrou `Disallow: /` no host da API. A consulta manual do estoque e dos eventos no portal oficial permanece como alternativa. A fonte pode ficar fora do desenvolvimento. [Venda de frota](https://loopleiloes.com.br/venda-sua-frota) · [Termos](https://loopleiloes.com.br/conteudo/termos-de-uso-e-consentimento-de-condicoes-de-navegacao) · [Eventos](https://loopleiloes.com.br/eventos)

## Etapa 01 — evidência preservada

| Fonte | Observação original |
|---|---|
| Freitas | 6 Honda Fit em dois eventos. Lotes 56, 289, 292, 294, 296 e 298. Quatro no ano-modelo 2004–2012 e dois de 2013 em diante. Maior lance de R$ 22 mil no lote 56. Galeria 19/19 JPEG. |
| Palácio | 5 Fit entre 19 candidatos, em três páginas. IDs 1601874, 1602356, 1602895, 1602989 e 1603038. Dois marcados sucata/grande monta e dois sem ano. Lote 331 com R$ 11.500 de último lance. Galeria 12/12 WebP. |
| Superbid | HTML e JSON, com seis IDs distintos na paginação do evento de controle. Nenhum Fit ativo confirmado. Galeria de Ducato ativa 6/6 JPEG. Fit histórico de sucata 4/4 JPEG. |
| Copart | HTML de desafio Incapsula, HTTP 200, sem catálogo. |
| Loop | Página de estoque sem lotes no HTML. A coleta automatizada ficou bloqueada pelos termos. |
| Sodré | HTTP 403 da Azion, dados de descoberta indisponíveis. |

Foram decodificados 41 arquivos. As três galerias ativas conservaram suas URLs na segunda consulta e 37 arquivos foram reaproveitados do disco. Sem alteração observada de preço, data ou IDs nas duas consultas controladas. O teste sintético cobriu as três alterações. Nenhum valor final de arrematação foi confirmado.

No Freitas, o lote 056 forneceu evento e hora, condição, origem, descrição, documentação e foto do odômetro. Motor, câmbio e quilometragem textual não vieram nos seis Fit. Os eventos 8204 e 8208 informaram 85 e 306 lotes. No Palácio, o evento 8947 publicou 171 lotes e data. O horário do pregão ficou indisponível na amostra. Os detalhes variaram, com km, cor, motor e câmbio no lote 338. No Superbid, o veículo ativo de controle teve evento, datas, localização, características, condições e lance. A amostra histórica mascarava o lance e não confirmava a arrematação.

Os scripts e resumos estão em `phase-01/`. Os arquivos integrais, incluindo corpos, cabeçalhos, imagens, SHA-256 e a observação incremental, foram arquivados localmente. A [especificação mestre](../ESPECIFICACAO-MESTRE.md) substitui as prioridades de fonte da etapa original.

## Worker diagnóstico

O Worker usa uma consulta de listagem por invocação para cada fonte HTTP confirmada. A validação local e os próximos testes do plano Free estão no [guia do Worker](../workers-poc/README.md). Essa frente conserva capacidade técnica das fontes complementares. O desenvolvimento definitivo permanece condicionado à Copart.
