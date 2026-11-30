# Integrações

O estado atual de cada fonte e o novo contrato de coleta estão na [matriz Round 02](docs/FONTES-ROUND-02.md). A tabela abaixo registra o estado do primeiro checkpoint.

Os relatórios, scripts e resumos de evidências das etapas 01 a 01.3 estão no [arquivo das provas técnicas](docs/provas-etapa-01/README.md).

| Fonte | Evidência | Estado inicial |
|---|---|---|
| Copart | Actor validado manualmente em pequena escala pelo titular. Campos ampliados relatados na v4. HTTP direto bloqueado. | Desenvolvimento de adaptador. Ativação exige autorização, saldo e teste real. |
| Freitas | Listagem, detalhe e galeria retornados por HTTP no diagnóstico. | A validar no Worker e com autorização. |
| Palácio | Listagem paginada e detalhe retornados em ISO-8859-1. Horário do evento incompleto. | A validar no Worker e com autorização. |
| Superbid | HTML e JSON de catálogo. Sem Fit aberto confirmado na amostra. | A validar no Worker e com autorização. |
| Sodré | HTTP local 403. Actor secundário para descoberta. | Pausada até validação. |
| Loop | Termos restringem automação. | Sem autorização de coleta. |

O Actor Copart usa `includeLotDetails` para detalhes. Preserve `damageSeverity`, texto, tipo documental, chassi, condição de funcionamento, comitente, evento, vaga e descrição. Galeria, FIPE exata da fonte, versão integral, combustível e chave dependem da resposta. Nunca use `isSalvage` sozinho para definir monta.

[Actor](https://apify.com/allanmxr/brazil-vehicle-auctions-scraper)

O build público 0.2.23 confirmou os campos expandidos. O adaptador fixa esse build, envia `includeLotDetails: true` e um limite financeiro explícito, sem consulta suplementar de preços. A seleção de Honda Fit e montagem usa as classificações originais. O orçamento usa a franquia confirmada, consulta limites e consumo da conta, e bloqueia quando ciclo, concorrência ou resposta forem inconclusivos. Resultado externo já conhecido ainda pode ser tarifado pelo Actor.

Freitas, Palácio e Superbid têm diagnósticos por fonte reaproveitados da prova local. Estão desabilitados sem autorização explícita. O diagnóstico não altera o estado operacional nem abastece o catálogo. Nenhuma fonte foi ativada ou executada durante a implementação.
