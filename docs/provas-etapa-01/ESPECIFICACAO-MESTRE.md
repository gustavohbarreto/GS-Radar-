# GS Radar — especificação mestre de validação

Atualizada em 29/11/2026, horário de Brasília. O [briefing inicial](docs/BRIEFING-ETAPA-01.md) e as [decisões do Checkpoint 01.3](docs/BRIEFING-CHECKPOINT-01.3.md) foram preservados.

## Copart Brasil

A Copart Brasil é indispensável. O proprietário comprovou a descoberta via Apify em duas execuções individuais de um Honda Fit. Cobertura de inventário, conformidade do acesso, consumo em regime normal e ficha detalhada permanecem pendentes. A decisão de iniciar o desenvolvimento definitivo depende de acesso autorizado, cobertura suficiente e custo operacional adicional de R$ 0.

A arquitetura a validar é Apify para descoberta, datas e valores disponíveis na pesquisa, com uma fonte HTTP autorizada para descrição original, observações, monta, documentação, evento e galeria. A autorização deve especificar a frequência e o direito de uso e exibição de dados e imagens. Se a Copart oferecer um meio oficial e gratuito, validar um lote antes de ampliar. Se o fornecimento for pelo Actor, confirmar permissões, créditos e teto de gasto.

A ficha simplificada com link original fica reservada ao último recurso e depende de decisão do titular. Campos ausentes ficam visíveis como indisponíveis. Classificação ausente segue para conferência. Alertas oficiais ou a consulta manual à Copart continuam opções enquanto os detalhes estiverem pendentes.

## Elegibilidade e conteúdo

- Preservar ano de fabricação e ano-modelo. Classificar pelo ano-modelo nas faixas 2004–2012 e a partir de 2013. Ano ausente permanece desconhecido.
- Manter origem, condição genérica, monta original e tipo de documento em campos independentes. Aceitar recuperados de financeira, pequena monta e média monta. Excluir grande monta e sucata quando confirmadas pela fonte ou por conferência manual. Encaminhar casos sem classificação suficiente para conferência. `isSalvage: true` e `condition: colisao` são indicações genéricas.
- Excluir **Venda futura** quando o leilão estiver sem data definida. Priorizar esse filtro antes da gravação do resultado tarifável da Apify. Reavaliar na descoberta normal quando aparecer uma data válida, sem janela máxima permanente de 30 dias. O filtro com essa janela foi exclusivo do teste manual.
- Preservar literalmente a descrição original e as observações da fonte, incluindo problemas de motor, câmbio e estrutura. Campos vazios permanecem indisponíveis. Distinguir lance inicial, lance atual e valor de arrematação, registrando este último apenas quando a fonte confirmar a venda e divulgar o valor.
- Exibir somente os valores devolvidos pelas pesquisas programadas no modo inicial. Indicar o horário real da observação do preço. A rotina inicial dispensa consultas adicionais de preços pela Apify.

## Estratégia incremental da ficha

Usar fonte e ID individual como chave. Consultar a ficha detalhada prioritariamente para lotes novos. Um lote conhecido pode ser revisitado quando mudar a data, o estado do leilão ou quando a fonte sinalizar uma alteração de conteúdo. Usar validação condicional, como ETag ou Last-Modified, quando a rota autorizada oferecer esses recursos. Reaproveitar fotos já verificadas e baixar somente imagens novas ou alteradas, com evidência compatível com a fonte. Anotar o horário individual da última coleta de preço e do detalhe. Esta estratégia depende da validação da rota autorizada.

## Frequência e proteção financeira da Apify

A primeira coleta deverá ser imediata após autorização e verificação dos créditos. Em modo normal, a pesquisa ocorrerá a cada 24 horas, às **07h em Brasília** (`America/Sao_Paulo`). Antes de cada execução, confirmar saldo e estimar o pior custo previsto, incluindo o início, os resultados e o teto configurado. Usar a franquia gratuita real da conta e contabilizar os usos que a consomem.

| Limite mensal | Ação prevista | Exemplo para US$ 5 |
|---|---|---:|
| 50% atingidos | Reduzir para uma pesquisa a cada 48 horas às 07h. Notificar no Telegram e mostrar aviso na Central de Automações. | US$ 2,50 |
| 70% atingidos | Emitir alerta de consumo elevado e restringir as consultas exclusivamente à Copart. | US$ 3,50 |
| Antes de ultrapassar 80% | Suspender se a estimativa da próxima execução ultrapassar o limite disponível de 80%. Mostrar aviso no GS Radar e manter links diretos para os leiloeiros. | US$ 4,00 |

Após a renovação, confirmar saldo suficiente e retornar automaticamente ao modo normal. A prioridade da Copart vale também quando houver disputa pela franquia. O custo operacional adicional autorizado permanece **R$ 0**. Estes são requisitos de produto documentados, sem rotinas agendadas, notificações ou integrações implementadas no Checkpoint 01.3.

## Outras fontes e continuidade

Freitas, Palácio e Superbid permanecem complementares, com coleta HTTP demonstrada na Etapa 01. Sodré e Loop continuam secundários e podem sair do escopo. Se mantido, o Sodré será usado somente para descoberta diária, sem acompanhamento de preços. O Loop tem consulta manual disponível.

O repositório oficial deve pertencer à conta GitHub `gustavohbarreto`, independentemente da conta ChatGPT ou Codex. A fase atual é de validação e documentação. Credenciais e dados brutos ficam fora do pacote destinado ao repositório.
