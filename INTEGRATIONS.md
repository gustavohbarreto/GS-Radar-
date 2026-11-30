# Integrações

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
