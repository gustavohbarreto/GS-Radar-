# Checkpoint — Etapa 01.2

**Data** · 29/11/2026, horário de Brasília\
**Estado** · Desenvolvimento definitivo condicionado à integração da Copart Brasil\
**Destino futuro** · Repositório sob `gustavohbarreto`, com nome sugerido `gs-radar`

| Frente | Estado | Condição de continuidade |
|---|---|---|
| Copart Brasil | Bloqueio HTTP da Etapa 01 preservado. Alerta, Favoritos e Pesquisas Salvas oficiais identificados. API ou feed autorizado para o Brasil não confirmado. | Obter resposta do canal comercial ou técnico sobre acesso, cadência, licença de dados e imagens e eventual autorização do Actor. Depois, testar um Honda Fit e a galeria permitida. |
| Apify | Build e cobrança consultados por GET público. Parâmetros de piloto Copart e Sodré preparados em `docs/apify/`. | Confirmar autorização da fonte, permissão do titular e saldo gratuito. Aplicar teto financeiro por execução. Reservar a franquia à Copart em caso de disputa. |
| Freitas, Palácio e Superbid | Coleta HTTP comprovada na Etapa 01. Worker testado localmente com três respostas originais preservadas. As tentativas de conexão ao vivo pelo workerd local terminaram antes do status HTTP. | Validar acesso pela saída da Cloudflare e métricas do plano Free quando houver autorização para publicar. |
| Sodré Santoro | Secundário. Rota direta respondeu 403 na Etapa 01. Biblioteca de campos do Actor documentada. | Se houver autorização e franquia remanescente, validar descoberta diária sem preços, dados dos eventos e suficiência da galeria. Pode sair do escopo. |
| Loop | Secundário. Termos proíbem coleta automatizada e não foi localizado feed autorizado. | Consulta manual, ou retomar com autorização formal e um canal aceito pelo Loop. Pode sair do escopo. |

## Preservação e retomada

A Etapa 01 permanece em `/workspace/work/gs-radar`. A Etapa 01.2 está em `/workspace/work/gs-radar-stage-012`. O arquivo `gs-radar-evidencias-locais.tar.gz` preserva as respostas, cabeçalhos, imagens, manifestos e scripts das duas etapas. Mantenha o arquivo em armazenamento controlado pelo titular. O pacote `gs-radar-checkpoint.zip` contém o código, a documentação, as amostras reduzidas e os resumos para importar no futuro GitHub.

A importação deve ser feita na conta `gustavohbarreto`. O responsável pode levar o conteúdo da pasta `checkpoint/` para um repositório novo sob essa conta. Dados brutos pertencem ao arquivo de evidências. A implementação, as credenciais, o remoto, o envio de mensagens e a publicação não foram configurados.

## Próxima decisão

Se a Copart confirmar um canal gratuito e autorizado, execute apenas o teste de aceite de um lote descrito na [especificação mestre](ESPECIFICACAO-MESTRE-01.2.md). Se a única alternativa permitida for a Apify, use o piloto Copart antes de qualquer execução do Sodré. Até obter dados reais, o alerta oficial serve para descoberta manual e o requisito comercial permanece pendente.

### Consulta comercial pendente

Ao falar com a Copart Brasil, pedir à equipe responsável a documentação de um canal oficial com inventário do Brasil, filtros por marca/modelo, IDs de lote e evento, horários, links e fotos. Solicitar confirmação do direito de coleta e uso comercial, da forma permitida de exibição das imagens, dos limites de frequência e da disponibilidade de um piloto gratuito de um Honda Fit. Se sugerirem um terceiro, solicitar confirmação do método e da cobertura da autorização. [Fale Conosco da Copart Brasil](https://www.copart.com.br/content/br/pt-br/contact-us)
