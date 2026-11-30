# GS Radar — especificação mestre de validação

Atualizada em 29/11/2026, horário de Brasília. Esta especificação registra as decisões técnicas desta fase e preserva o briefing original em [Etapa 01](BRIEFING-ETAPA-01.md).

## Requisito comercial

A Copart Brasil é indispensável. O desenvolvimento definitivo depende de demonstrar acesso autorizado e sustentável, com custo operacional adicional de R$ 0 por mês. A decisão atual é aguardar a validação da Copart. O resultado das outras fontes permite testes técnicos complementares.

- Ordem para a Copart. Confirmar API, feed ou exportação oficial aplicável ao Brasil e as condições de uso. Avaliar a Apify somente se o método do Actor estiver autorizado pela fonte. Usar o alerta oficial e a busca manual enquanto a integração estiver pendente.
- A autorização comercial deve cobrir a coleta, a frequência, o uso dos dados e o uso ou exibição das imagens no produto. A autorização pode restringir quais operações e resultados são permitidos.
- Se houver disputa pela franquia gratuita da Apify, ela será reservada primeiro à Copart. A frequência da consulta da Copart pode diminuir para preservar R$ 0. Nenhuma frequência foi fixada nesta etapa.
- Freitas, Palácio dos Leilões e Superbid são fontes complementares com coleta HTTP demonstrada na Etapa 01.
- Sodré Santoro e Loop são secundários e podem ser retirados. Caso o acesso ao Sodré seja validado, a finalidade é descoberta a cada 24 horas, sem acompanhamento de preços. Para o Loop, fica disponível a consulta manual no portal.

## Validação mínima da Copart

1. Confirmar por escrito o canal de acesso, os limites e a licença aplicável. Se a resposta indicar uma API, feed ou exportação autorizada, registrar o endereço e a documentação. Se apontar para a Apify ou permitir aquele método, confirmar saldo gratuito e obter autorização do titular para um piloto com teto.
2. Consultar somente Honda Fit. Se houver resultado, validar um único lote com marca, modelo, ano-modelo, versão e informações publicadas, identificador, link individual, data e hora do leilão e identificação do evento quando fornecida. Registrar os campos ausentes.
3. Conferir a foto principal e a enumeração da galeria. Validar o download dos arquivos permitidos, o vínculo com o lote, o formato e quantas imagens estavam disponíveis e foram obtidas. A presença de `imageUrl` prova apenas que o esquema prevê uma imagem principal.
4. Registrar consumo real, quantidade de resultados, duração, motivo de ausência de dados e cobertura. Quando houver limite de saída, distinguir inventário vazio, falha da fonte e truncamento. Usar cadência menor se o volume ameaçar a franquia.

## Dados do GS Radar

Para os testes de descoberta, preservar fabricação e ano-modelo. A faixa 2004–2012 ou 2013 em diante é calculada pelo ano-modelo. Tratar ano ausente como desconhecido. Manter origem financeira e classificação de monta independentes. Excluir somente lotes identificados como sucata ou grande monta quando esse filtro for solicitado. Preço inicial, lance atual e arrematação são campos distintos. Registrar arrematação apenas quando a fonte confirmar que houve venda e divulgar o valor.

Nesta fase, o trabalho consiste em pesquisa documental, diagnóstico HTTP, provas de conceito e preservação das evidências. O destino futuro é um repositório sob a conta GitHub `gustavohbarreto`, administrado pelo titular.
