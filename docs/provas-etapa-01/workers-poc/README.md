# Worker diagnóstico — Freitas, Palácio e Superbid

Uma chamada autorizada a `/probe/freitas`, `/probe/palacio` ou `/probe/superbid` faz uma consulta de listagem à fonte. O resultado informa código HTTP, tamanho do corpo, tempo de parede, número de consultas e alguns IDs. Os candidatos do Palácio incluem resultados de outras categorias. No Superbid, títulos de Honda Fit são contados separadamente.

| Fonte | Requisição preparada | Resposta esperada |
|---|---|---|
| Freitas | GET `PesquisarLotes` com `Nome=FIT`, categoria 1 e dois lotes | Fragmento HTML UTF-8 com links de lote ou mensagem explícita de lista vazia |
| Palácio | POST de consulta `listar_lote`, texto `FIT` e offset zero | HTML ISO-8859-1 com total e IDs de candidatos |
| Superbid | GET de busca SEO JSON, texto `fit`, abertas e página de dez | JSON com total e lista de ofertas |

As URLs são fixas. O limite da aplicação é **uma** subrequisição, **128 KiB** no corpo entregue ao código e **10 segundos** de espera. Redirecionamentos são tratados como falha. O Worker exige o segredo `GS_RADAR_PROBE_TOKEN` e o cabeçalho `Authorization: Bearer …`. O tempo `elapsedMs` é de parede, incluindo espera de rede. O limite do corpo limita a entrada do parser e a aplicação ainda faz alocações para texto e estruturas de dados.

## Teste local reproduzível

Node.js 22.12 ou superior. O pacote inclui um lockfile. O teste usa Miniflare 4.20260730.0 e o `workerd` local associado.

```sh
npm ci
npm test
```

Os três parsers passaram tanto com as amostras reduzidas quanto com os corpos originais arquivados. O teste também confirmou bloqueio de acesso sem segredo e tratamento de HTTP 403, redirecionamento, HTML inesperado com HTTP 200 e corpo superior à cota. Para retestar os corpos integrais, aponte `GS_RADAR_PHASE01_EVIDENCE` para a pasta `gs-radar/evidence` extraída do arquivo privado.

| Resposta original da Etapa 01 | Bytes recebidos pelo teste | Resultado interpretado |
|---|---:|---|
| Freitas | 4.592 | 2 IDs distintos na primeira página |
| Palácio | 31.318 | 8 candidatos na primeira página de 19 |
| Superbid | 20.921 | 1 lote de sucata a granel e 0 títulos de Honda Fit |

O comando `npm run test:live` fez uma tentativa ao vivo por fonte, pelo `workerd` local do ambiente. As três terminaram com erro de conexão antes de um status HTTP, e a prova retornou HTTP 502. Um controle sem o proxy de saída, feito contra a documentação da Cloudflare, também terminou em timeout durante a resolução DNS. A causa específica das três falhas do workerd local não ficou isolada. Isso deixa pendente a validação da saída de rede da Cloudflare. A Etapa 01 já tinha respostas HTTP 200 das três fontes pelo cliente local de diagnóstico. Os logs dessas execuções ficam em `evidence/`.

## Teste na Cloudflare após autorização de publicação

1. Usar um Worker temporário do titular, em conta com plano Free, e configurar `GS_RADAR_PROBE_TOKEN` como segredo. Manter o acesso restrito e invocar cada rota uma vez. Fazer novas amostras pequenas somente se forem necessárias para distinguir cache, instabilidade ou limite.
2. Registrar timestamp, identificador da execução quando disponível, código da origem, bytes e IDs retornados. Uma página que responde 200 com um desafio deve aparecer como erro de formato no diagnóstico.
3. Conferir o painel de métricas do Worker e as invocações em **Observability**. Registrar **CPU time** por execução quando disponível, **Memory usage** e **Subrequests** no recorte do teste. Comparar com **10 ms de CPU**, **128 MB por isolate** e **50 subrequisições por execução**, além de registrar erros de recursos. Se o painel só expuser percentis, informar essa granularidade. Nesta etapa não há medição remota de CPU e memória.
4. Encerrar a prova temporária depois de registrar os resultados. O processamento de galerias e de detalhes continua fora desta prova de listagem.

[Desenvolvimento e testes](https://developers.cloudflare.com/workers/development-testing/) · [Métricas](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) · [Limites](https://developers.cloudflare.com/workers/platform/limits/)
