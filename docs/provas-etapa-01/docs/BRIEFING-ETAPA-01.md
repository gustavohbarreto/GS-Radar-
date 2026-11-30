# GS RADAR — ETAPA 01
## PROVA DE CONCEITO E VALIDAÇÃO TÉCNICA DAS FONTES

Estamos planejando desenvolver um sistema independente chamado GS Radar, destinado ao monitoramento automatizado de veículos em leilões brasileiros, com custo operacional adicional de R$ 0 por mês.

O planejamento funcional e visual já foi concluído.

Nesta etapa, NÃO quero desenvolver o sistema.

Quero exclusivamente realizar testes técnicos reais para descobrir se conseguimos obter as informações necessárias diretamente dos leiloeiros por meio de requisições HTTP, sem depender de navegador automatizado ou serviços pagos.

## 1. FONTES A TESTAR

Copart Brasil:
https://www.copart.com.br/lotSearchResults/?free=true&query=

Superbid:
https://www.superbid.net/categorias/carros-motos/carros?searchType=opened&pageNumber=1&pageSize=30&orderBy=score:desc

Freitas Leiloeiro:
https://www.freitasleiloeiro.com.br/Leiloes/Pesquisar?query=&categoria=1

Loop Leilões:
https://loopleiloes.com.br/estoque?tipo=Leve&

Palácio dos Leilões:
https://www.palaciodosleiloes.com.br/site/index.php?

Sodré Santoro:
https://www.sodresantoro.com.br/veiculos/lotes?sort=auction_date_init_asc

## 2. DESCOBERTA TÉCNICA ANTERIOR

Identificamos o seguinte coletor na plataforma Apify:

https://apify.com/allanmxr/brazil-vehicle-auctions-scraper

Segundo sua documentação, cinco dos seis leiloeiros utilizam métodos de coleta baseados em HTTP, enquanto o Sodré Santoro utiliza uma abordagem envolvendo navegador automatizado e proxy.

Essa informação ainda não foi validada por nossos próprios testes.

Nossa estratégia pretendida é utilizar coletores HTTP próprios nos cinco primeiros leiloeiros e, se necessário, utilizar a Apify exclusivamente para o Sodré Santoro.

## 3. TESTE PRÁTICO OBRIGATÓRIO

Crie scripts temporários e independentes de diagnóstico.

Utilize ferramentas gratuitas disponíveis no ambiente, como Python, Node.js, curl ou outras bibliotecas apropriadas.

Investigue e teste efetivamente:

- APIs oficiais, quando existentes.
- Endpoints públicos com acesso autorizado.
- Requisições HTTP.
- Dados JSON.
- Dados disponíveis no HTML.
- Estruturas de paginação.
- Informações disponibilizadas pelas páginas individuais dos veículos.

Não se limite a analisar documentação.

Execute consultas reais.

Caso o ambiente não possua acesso à internet, informe essa limitação e solicite somente a permissão de rede necessária.

Respeite as políticas e permissões de acesso dos respectivos sites. Não contorne CAPTCHA, autenticação, bloqueios ou outras restrições indevidamente.

## 4. VEÍCULO UTILIZADO NOS TESTES

Honda Fit.

Pesquisar todos os Honda Fit atualmente disponíveis.

Separar os resultados em:

- Honda Fit 2004–2012.
- Honda Fit 2013 em diante.

Verificar a possibilidade de excluir grande monta e sucata.

Identificar recuperados de financeira, pequena monta e média monta.

O objetivo neste momento é validar a capacidade de obter os dados, e não desenvolver o sistema definitivo de filtros.

## 5. INFORMAÇÕES A VALIDAR

Para cada leiloeiro, verificar se conseguimos obter:

- Marca.
- Modelo.
- Versão.
- Ano.
- Motor.
- Câmbio.
- Cor.
- Quilometragem.
- Classificação de monta.
- Origem do veículo.
- Condição.
- Localização.
- Descrição original.
- Informações de documentação.
- Data do leilão.
- Horário do leilão.
- Número do lote.
- Identificador interno do anúncio.
- Identificador do evento.
- Quantidade total de lotes do evento.
- Link direto para o anúncio.
- Lance inicial.
- Lance atual.
- Valor final de arrematação, exclusivamente quando disponibilizado pela fonte.

Não desenvolver mecanismos complexos para descobrir valores finais que não são divulgados.

Informações indisponíveis deverão ser identificadas como indisponíveis.

## 6. TESTE DAS FOTOGRAFIAS

Este teste possui importância especial.

Verifique se é possível obter:

- Fotografia principal.
- Endereços das fotografias adicionais.
- Galeria completa.
- Download direto dos arquivos por HTTP.
- Resolução e formato das fotografias.
- Acessibilidade das imagens.

Selecione pelo menos um veículo real por fonte, quando disponível, e tente obter sua galeria completa.

Não considere a coleta de fotografias validada simplesmente porque encontrou uma URL.

Confirme que os arquivos retornados são imagens válidas e correspondem ao anúncio original.

Informe quantas fotografias estavam disponíveis no anúncio e quantas foram efetivamente obtidas.

## 7. TESTE DE COLETA INCREMENTAL

Realize uma consulta inicial e uma segunda consulta controlada.

Investigue se conseguimos:

- Identificar veículos já conhecidos.
- Identificar novos veículos.
- Identificar alterações de preço.
- Identificar alterações na data do evento.
- Reutilizar informações anteriormente coletadas.
- Evitar baixar novamente todas as fotografias.
- Consultar individualmente um veículo conhecido.

Não é necessário desenvolver banco de dados definitivo.

Utilize armazenamento temporário apenas para comprovar a viabilidade.

Não afirmar que encontrou mudanças reais se nenhuma alteração ocorreu entre as consultas.

## 8. REGRA ESPECIAL DO SODRÉ SANTORO

Para o Sodré Santoro, o GS Radar realizará exclusivamente uma pesquisa de descoberta de veículos a cada 24 horas.

Não haverá:

- Atualização de preços.
- Registro de valor na abertura.
- Monitoramento de lances.
- Consultas adicionais de valores.
- Exibição de preços no painel.

Priorize validar a obtenção dos veículos, fotografias, informações, eventos e links.

Investigue primeiro a possibilidade de coleta HTTP direta autorizada.

Caso não seja viável, avalie a documentação e os recursos gratuitos da Apify.

Não execute operações tarifadas da Apify sem confirmar previamente a disponibilidade de créditos gratuitos e obter autorização.

## 9. COMPATIBILIDADE COM CLOUDFLARE

Nossa infraestrutura planejada utiliza Cloudflare Workers no plano gratuito.

Avalie se os métodos de coleta encontrados podem funcionar nesse ambiente.

Considere:

- Tempo de processamento de CPU.
- Memória.
- Quantidade de requisições externas.
- Compatibilidade das bibliotecas.
- Necessidade de navegador automatizado.
- Volume de dados retornados.
- Possibilidade de dividir as consultas em pequenas tarefas.

Separe claramente os resultados validados localmente dos resultados efetivamente validados na Cloudflare.

Não considere uma consulta local bem-sucedida como prova definitiva de compatibilidade com Cloudflare Workers.

Não publique recursos na Cloudflare sem autorização nesta etapa.

## 10. RESTRIÇÕES ABSOLUTAS

- Não desenvolver frontend.
- Não criar o GS Radar completo.
- Não criar banco de dados definitivo.
- Não configurar Firebase.
- Não configurar Telegram.
- Não desenvolver rankings.
- Não implementar hash perceptual.
- Não contratar serviços.
- Não utilizar recursos pagos.
- Não modificar projetos existentes.
- Não inventar resultados de testes.
- Não realizar consultas excessivas.

O objetivo é uma prova de conceito técnica, pequena, isolada e objetiva.

## 11. RELATÓRIO FINAL OBRIGATÓRIO

Ao concluir os testes, apresente uma tabela comparativa dos seis leiloeiros contendo:

- Nome da fonte.
- Acesso HTTP validado.
- Quantidade de Honda Fit encontrados.
- Paginação validada.
- Informações disponíveis.
- Galeria completa disponível.
- Link individual disponível.
- Data e horário disponíveis.
- Número do lote disponível.
- Identificador do evento disponível.
- Total de lotes disponível.
- Lance atual disponível, quando aplicável.
- Valor final disponível, quando aplicável.
- Necessidade de navegador.
- Necessidade de Apify.
- Compatibilidade estimada ou validada com Cloudflare.
- Limitações encontradas.
- Evidências dos testes realizados.

Classifique cada fonte como:

VALIDADA — coleta real funcionando.

PARCIALMENTE VALIDADA — coleta funcionando, mas com informações ou testes pendentes.

NÃO VALIDADA — integração ainda não comprovada.

BLOQUEADA — acesso indisponível ou não autorizado.

Apresente também exemplos reais dos dados obtidos, códigos de resposta HTTP e evidências da obtenção das fotografias.

Finalize respondendo objetivamente:

1. Conseguimos integrar os cinco leiloeiros por HTTP próprio?
2. Conseguimos obter as galerias completas?
3. Quais informações não estão disponíveis?
4. Precisaremos da Apify?
5. Existe alguma limitação relevante para manter a operação gratuita?
6. Quais testes ainda precisam ser executados na Cloudflare?
7. Podemos avançar para o desenvolvimento definitivo do GS Radar?

Não avance para a implementação completa.

Execute somente a investigação técnica e entregue o relatório com os resultados reais.