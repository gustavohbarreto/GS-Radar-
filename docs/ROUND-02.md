# Round 02 · Evolução do GS Radar

A pendência dos recortes de Favoritos desta primeira entrega foi encerrada no [checkpoint 4.1.1](FAVORITOS-FINAL.md).

## Auditoria de partida

Em 30/11/2026, `origin/main` estava em `f8f1afe` e `preview-demo` em `8dba9d5`. O checkpoint era 4.0.6. A árvore estava limpa. `npm test` passou com 14 testes e `npm run build` compilou o frontend operacional antes de qualquer alteração.

A base já continha React/Vite, Worker/D1, Google OIDC, papéis, favoritos por usuário, auditoria administrativa, catálogo e ficha, calendário, PWA, demonstração navegável, diagnósticos HTTP e Copart via Actor atrás de autorização. As provas de produção, autorização direta das fontes, saldo real e homologação no iPhone ainda estavam pendentes.

O Round 02 preserva a experiência existente, acrescenta triagem compartilhada e revisa o agendamento para descoberta diária, com maior cobertura e limite mensal configurável. Os anexos 01 e 02 governam as duas novas composições; 03 e 04 governam a lixeira e o diálogo; 05 e 06 preservam o design e a home.

## Entrega funcional

- Home preservada, com o banner abrindo Todos os veículos. A nova tela combina busca, ano, leiloeiro, localização, data, classificação, preços, favoritos e novidades. Os 40 primeiros cartões são renderizados de início e o restante continua acessível. Galeria, links, ficha, agenda e navegação original permanecem disponíveis.
- Leilões de hoje apresenta eventos por fonte e identidade oficial, com resumo, horário, local e favoritos da conta. A ficha do evento contém exclusivamente seus veículos. Incertezas de horário ou local permanecem explícitas. Ausência de ID verificável deixa o lote em Carros. O desaparecimento da listagem não prova retirada ou venda. O encerramento observado usa o horário publicado ou a data já encerrada.
- A confirmação de exclusão entra somente na ficha mobile, com estrela à esquerda e lixeira à direita. As exclusões de Gustavo e Salomão afetam a seleção de ambos. Auditoria e restauração ficam no desktop, sem apagar registros nem favoritos pessoais.
- A política de novidades parte da primeira importação útil por fonte. Reaparições e alterações ordinárias preservam a primeira descoberta. A leitura é por conta. O formulário administrativo permite editar categorias, faixas, nome, imagem, fontes, ordem e ativação, com contagem e estimativa ilustrativa por volume corrente.

## Operação e fontes

O orçamento autorizado é **US$ 5 da franquia gratuita**, com **US$ 4 de limite preventivo**, **US$ 1 de reserva** e **R$ 0,00 de custo adicional**. O Worker limita a execução pelo menor valor entre a franquia confirmada, o teto autorizado e a política do titular. A coleta é diária às 07h de Brasília. A reconciliação por evento terminal relê somente o dataset existente e retoma o offset. Importações limitadas ou falhas de fonte reconhecidas ficam identificadas como parciais. `RUN_SUMMARY`, quando acessível e compatível, distingue falhas por fonte. Um retorno incompleto não apaga lotes ausentes nem avança a data de sucesso de uma fonte com falha informada.

As 16 fontes estão na [matriz de evidências HTTPS](FONTES-ROUND-02.md). A Copart e o fallback da Sodré foram exercitados com respostas simuladas. O Worker preserva os diagnósticos HTTPS das fontes anteriores. Nenhuma fonte nova foi autorizada para coleta automática HTTPS ou homologada no ambiente do titular. A conta e seus termos precisam ser confirmados antes da primeira execução externa. Os cards reservam espaço para logos e usam nomes até que as versões oficiais estejam liberadas.

## Revisão visual e pendências

| Anexo | Evidência e diferença em aberto |
|---|---|
| 01 · Leilões de hoje | Resumo em duas colunas, cards verticais, área da marca, horário em roxo e contadores exercitados. Logos ainda em texto. |
| 02 · Favoritos | Dois cards, sem lista recente. A lata `jade-lata.webp` vem do [fabricante](https://cervejatherezopolis.com.br/cervejas/), com a [arte original publicada no site](https://cervejatherezopolis.com.br/wp-content/uploads/2023/05/jade-lata.webp) consultada e copiada em 30/11/2026. O recorte exato Bierbaum com gelo e a composição Jade com lúpulo do anexo ainda são necessários. O recorte automático alterou o rótulo Bierbaum e foi descartado. |
| 03 e 04 · Ficha e confirmação | Estrela e lixeira no mesmo nível na ficha, fundo desfocado, botão vermelho, cancelamento e toque verificados. |
| 05 e 06 · Identidade e Home | Logo, cabeçalho, rodapé, mascote e composição preservados. O banner tem ação sem novo botão. |

[Capturas mobile](evidencias-round02/mobile.webp) · [Captura da administração](evidencias-round02/administracao.webp)

## Verificação e continuidade

Passaram 20 testes Node com SQLite isolado, incluindo duas sessões, autorização, auditoria, restauração, novidades, reimportação sem reativar excluídos, falha de fonte, callback, recuperação de página, prevenção de coleta duplicada e teto de US$ 4. Vite compilou a versão operacional e a demonstração. Wrangler empacotou com `--dry-run`. Chromium executou o fluxo em 320, 390, 430 e 1.440 px, sem overflow nas telas analisadas. A demonstração usa dados fictícios. Safari físico, instalação PWA, conta Google real, D1 remoto, webhook real e integração autorizada ainda exigem homologação. Nenhum plano foi contratado e nenhuma execução tarifada foi iniciada.

A migração [0002](../migrations/0002_round02.sql) é aditiva e a [implantação](../DEPLOYMENT.md) descreve a recuperação por cópia prévia. O código foi publicado no repositório do titular em `main`, commits `bcb4c70`, `f78380e` e `494a772`. O HTML do último código está em `preview-demo`, commit `79695f2`. Retome pelo [checkpoint](../CHECKPOINT.md) e [preview](PREVIEW.md).
