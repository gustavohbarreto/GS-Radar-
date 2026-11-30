# Checkpoint — Etapa 01.3

**Data** · 29/11/2026, horário de Brasília\
**Estado** · Descoberta Copart comprovada em duas amostras pelo proprietário. Ficha detalhada por HTTP bloqueada no teste local.\
**Propriedade oficial** · GitHub `gustavohbarreto`. Nome sugerido `gs-radar`.

| Frente | Estado e evidência | Pendente |
|---|---|---|
| Copart via Apify | Duas execuções manuais relatadas pelo proprietário, um Honda Fit por execução, cerca de 20 s e US$ 0,003 exibidos em cada. Uma venda futura sem data e um lote agendado. | Cobertura de catálogo, permissões e preço efetivo em regime normal. |
| Ficha Copart `1161097` | GET direto HTTP 200 com 212 bytes de desafio Incapsula. Na listagem oficial indexada, documento `IRRECUPERÁVEL`, condição `COLISÃO`, lote/vaga `152/E10-02` e data `30/11/2026 12h BRT`. | Descrição, observações, monta original, detalhes documentais, ID do evento e galeria completa. |
| Alternativa autorizada | API ou feed da Copart Brasil ainda sem confirmação. A plataforma Apify oferece canal Issues para propor extensão do Actor. | Obter condições de acesso e uso comercial da Copart. Solicitar campos originais, filtros pré-cobrança e consulta por ID ao autor do Actor. |
| Freitas, Palácio e Superbid | Resultados locais e Worker diagnóstico das etapas anteriores preservados. | Validar rede e limites no ambiente publicado quando autorizado. |
| Sodré e Loop | Fontes secundárias. Resultados anteriores preservados. | Reavaliar somente se houver acesso autorizado, justificativa e condições de custo. |

## Decisões desta etapa

A [especificação mestre](ESPECIFICACAO-MESTRE.md) agora contém a exclusão de Venda futura sem data, a conferência de monta desconhecida, a política incremental, a agenda às 07h e os limites de franquia em 50%, 70% e 80%. Preserva a Copart como indispensável, com prioridade de créditos e custo adicional autorizado de R$ 0. Não foi criada nenhuma automação.

## Preservação e retomada

O [relatório 01.3](docs/RELATORIO-TECNICO-01.3.md), a [evidência HTTP](docs/evidencias-01.3/http-lote-1161097.json) e a [evidência do índice](docs/evidencias-01.3/listagem-indexada-lote-1161097.json) documentam a única amostra. O [checkpoint anterior](docs/CHECKPOINT-01.2.md), o [relatório 01.2](docs/RELATORIO-TECNICO-01.2.md), o Worker e as provas das outras fontes permanecem preservados.

A nova pasta é `/workspace/work/gs-radar-stage-013/`. `gs-radar-checkpoint-01.3.zip` reúne documentação, evidências resumidas e código diagnóstico anterior para futura importação. `gs-radar-evidencias-01.3.tar.gz` contém o registro HTTP bruto e inclui o arquivo de evidências já verificado da Etapa 01.2. As duas versões anteriores continuam no workspace. O arquivo de evidências destina-se a armazenamento controlado pelo titular.

A retomada depende de um canal autorizado da Copart, ou de uma extensão autorizada do Actor que prove os campos faltantes. A ficha simplificada com link fica como último recurso. Nenhum ticket foi enviado, nenhuma execução Apify foi iniciada e nenhum recurso remoto foi criado ou vinculado.
