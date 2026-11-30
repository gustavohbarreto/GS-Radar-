# GS RADAR — CHECKPOINT 01.3
## VALIDAÇÃO COMPLEMENTAR DA FICHA INDIVIDUAL DA COPART

Dando continuidade aos testes técnicos anteriores do GS Radar, realizamos manualmente dois testes reais na Apify utilizando o seguinte Actor:

https://apify.com/allanmxr/brazil-vehicle-auctions-scraper

Ambos os testes foram executados com sucesso, retornando um Honda Fit por execução, em aproximadamente 20 segundos, com consumo exibido de US$ 0,003 por execução.

## 1. DESCOBERTAS CONFIRMADAS

A Apify conseguiu consultar a Copart Brasil e retornar:

- Marca.
- Modelo.
- Ano de fabricação.
- Ano-modelo.
- Motorização presente no título.
- Cidade.
- Estado.
- Origem genérica do veículo.
- Identificador individual.
- Link original do anúncio.
- Fotografia principal.
- Data e horário do leilão, quando disponíveis.
- Lance atual, quando disponível.

O primeiro teste retornou um veículo em Venda futura, sem data definida.

No segundo teste, adicionamos filtros de data e conseguimos retornar um veículo com leilão agendado.

Entretanto, o coletor não retornou:

- Galeria completa de fotografias.
- Descrição original completa.
- Observações mecânicas.
- Classificação exata de monta.
- Número público do lote dentro do evento.
- Quilometragem.
- Informações detalhadas de documentação.

## 2. OBJETIVO EXCLUSIVO DESTA ETAPA

Investigar se podemos utilizar o link individual retornado pela Apify para realizar uma coleta complementar por HTTP próprio, através de meios autorizados.

Não queremos substituir a Apify neste momento.

Queremos descobrir se é possível utilizar uma arquitetura híbrida:

Apify para descobrir os veículos, preços e datas.

Coletor HTTP próprio para complementar a ficha individual, descrição e fotografias.

O objetivo é evitar que o usuário precise sair do GS Radar para consultar todas as informações relevantes do veículo.

## 3. VEÍCULO REAL PARA O TESTE

Utilize exclusivamente este veículo como referência inicial:

Honda Fit 2018 — 1.5 16V I-VTEC.

Localização: Goiânia — GO.

Origem: colisão.

Identificador Copart: 1161097.

Lance observado: R$ 8.200,00.

Data do leilão: 30/11/2026 às 12h, horário de Brasília.

Link individual:

https://www.copart.com.br/lot/1161097

Segundo a conferência manual do proprietário, o veículo está classificado como grande monta/sucata.

Embora não seja um veículo de interesse comercial, ele será utilizado exclusivamente como amostra técnica.

## 4. TESTES OBRIGATÓRIOS

Investigue a possibilidade de obter, através da página individual e de recursos públicos autorizados:

### A. Informações completas

- Descrição original do veículo.
- Observações do leiloeiro.
- Problemas mecânicos declarados.
- Problemas de motor.
- Problemas de câmbio.
- Condição estrutural.
- Classificação exata de monta.
- Classificação como sucata.
- Origem financeira ou sinistro.
- Quilometragem.
- Câmbio.
- Combustível.
- Cor.
- Documentação.
- Restrições.
- Número público do lote.
- Identificação do evento.

A descrição original é especialmente importante.

Um veículo de pequena monta pode apresentar um problema grave de câmbio ou motor. O usuário precisa conseguir visualizar essas observações diretamente no GS Radar.

Não inventar, resumir incorretamente ou preencher informações que não estejam disponíveis na fonte.

### B. Galeria completa

Investigue se é possível:

- Identificar todas as fotografias associadas ao veículo.
- Obter os endereços individuais das fotografias.
- Obter imagens em resolução original, quando disponibilizada.
- Baixar as imagens diretamente por HTTP.
- Validar a quantidade de fotografias disponíveis.
- Confirmar que as imagens pertencem ao veículo consultado.

A Apify retornou somente uma fotografia principal nos testes realizados.

Não confundir a obtenção de uma fotografia com a validação da galeria completa.

### C. Classificação de monta

A Apify retornou informações genéricas como `condition: colisao` e `isSalvage: true`.

Essas informações não são suficientes para distinguir corretamente:

- Recuperados de financeira.
- Pequena monta.
- Média monta.
- Grande monta.
- Sucata.

Precisamos obter a classificação original e específica do anúncio.

Não presumir que `isSalvage: true` significa necessariamente grande monta ou sucata.

O GS Radar deverá aceitar financeira, pequena monta e média monta, excluindo grande monta e sucata.

Quando não for possível identificar a classificação, encaminhar o veículo para conferência, sem inventar uma classificação.

## 5. ESTRATÉGIA INCREMENTAL

Caso a coleta complementar seja tecnicamente viável, ela deverá ser realizada prioritariamente para veículos novos.

Exemplo:

A Apify retorna 15 Honda Fit.

Nosso banco já conhece 14.

Somente o novo veículo necessita inicialmente de uma coleta detalhada da descrição e galeria.

Não repetir downloads ou reconstruir fichas completas desnecessariamente.

Informações relevantes que possam mudar deverão possuir uma estratégia de atualização econômica.

## 6. RESTRIÇÕES ABSOLUTAS

- Não desenvolver o GS Radar completo.
- Não criar frontend.
- Não implementar banco de dados definitivo.
- Não desenvolver automações.
- Não executar novas consultas na Apify.
- Não consumir créditos adicionais.
- Não contratar serviços.
- Não utilizar proxies pagos.
- Não contornar CAPTCHA, autenticação, Incapsula ou mecanismos de proteção indevidamente.
- Respeitar as condições de acesso e utilização da Copart.
- Não modificar outros projetos.
- Não realizar uma coleta em massa.

Quero somente um teste técnico pequeno e objetivo, utilizando um único veículo.

Caso o acesso direto esteja bloqueado, registre a limitação e investigue alternativas oficiais ou autorizadas, sem implementar soluções complexas.

## 7. ALTERNATIVAS CASO A COLETA COMPLEMENTAR NÃO FUNCIONE

Avalie objetivamente:

- Possibilidade de solicitar ao desenvolvedor do Actor da Apify a inclusão da galeria completa.
- Possibilidade de incluir a descrição original e observações do veículo.
- Possibilidade de incluir a classificação exata de monta.
- Possibilidade de excluir grande monta e sucata antes da cobrança por resultado.
- Possibilidade de consultar individualmente um veículo pelo seu identificador.
- Existência de uma integração oficial que disponibilize essas informações.

Se nenhuma alternativa for viável, documentar a possibilidade de utilizar a Copart com ficha simplificada no GS Radar e link direto para consulta completa.

Essa solução simplificada será considerada somente como último recurso.

## 8. NOVAS DECISÕES OFICIAIS DO GS RADAR

Atualize também a especificação mestre e o checkpoint com as seguintes decisões:

### Copart

A Copart continua sendo indispensável ao projeto.

A descoberta pela Apify foi comprovada em dois testes individuais.

A cobertura completa do catálogo, as permissões de acesso e a coleta detalhada ainda precisam ser validadas.

### Venda futura

Excluir veículos em Venda futura sem data de leilão definida.

Priorizar a aplicação desse filtro antes da cobrança da Apify.

Quando o veículo receber uma data de leilão, deverá entrar normalmente nas oportunidades.

Não limitar permanentemente a pesquisa aos próximos 30 dias.

O filtro de 30 dias foi utilizado exclusivamente no teste manual.

### Frequência e proteção financeira da Apify

Primeira coleta: imediata, após autorização e verificação dos créditos.

Modo normal: pesquisa a cada 24 horas, às 07h, horário de Brasília.

Ao atingir 50% da franquia gratuita mensal:

- Reduzir automaticamente a frequência para 48 horas.
- Manter o horário das 07h.
- Notificar pelo Telegram.
- Exibir aviso na Central de Automações.

Ao atingir 70%:

- Emitir alerta de consumo elevado.
- Priorizar exclusivamente a Copart.

Antes de ultrapassar 80%:

- Suspender preventivamente as consultas.
- Exibir aviso no GS Radar.
- Disponibilizar acesso direto aos leiloeiros.

Após a renovação dos créditos, confirmar o saldo e retornar automaticamente ao modo normal.

Considerando a franquia atual de US$ 5:

- 50% = US$ 2,50.
- 70% = US$ 3,50.
- 80% = US$ 4,00.

Verificar o consumo estimado antes de cada execução.

Não realizar consultas adicionais de preços pela Apify na configuração inicial.

Aproveitar os valores retornados nas pesquisas programadas, indicando o horário real da última atualização.

O custo operacional adicional autorizado permanece R$ 0.

## 9. RELATÓRIO FINAL

Ao finalizar, apresente uma tabela contendo:

- Informação investigada.
- Disponível pela Apify.
- Disponível por HTTP complementar.
- Método utilizado.
- Evidência real.
- Limitação encontrada.

Responda objetivamente:

1. Conseguimos obter a descrição completa da Copart?
2. Conseguimos obter as observações mecânicas?
3. Conseguimos identificar a classificação exata de monta?
4. Conseguimos obter a galeria completa?
5. Conseguimos complementar a Apify por HTTP próprio autorizado?
6. Essa integração é potencialmente compatível com Cloudflare Workers gratuito?
7. Existe algum custo adicional?
8. Precisamos solicitar melhorias ao desenvolvedor da Apify?
9. Qual é a melhor solução técnica para o GS Radar?

Não apresente hipóteses como resultados comprovados.

## 10. CHECKPOINT E CONTINUIDADE

Preserve todos os resultados anteriores.

Atualize os arquivos de documentação, especificação mestre, relatório técnico e checkpoint.

A propriedade oficial do projeto continuará vinculada à conta GitHub `gustavohbarreto`, independentemente da conta ChatGPT ou Codex utilizada.

Não exponha credenciais.

Não crie ou publique recursos remotos sem autorização.

Não avance para o desenvolvimento definitivo.

Execute exclusivamente esta investigação técnica complementar e apresente os resultados reais.