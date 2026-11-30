# Ambientes e implantação

O Vite roda o modo visual local. A build operacional exige Worker, D1 e OAuth do Google. O código usa os bindings `ASSETS` e `DB` e pode ser empacotado com Wrangler 4.169.1. O titular deve registrar o callback HTTPS `/auth/google/callback` na origem escolhida.

1. Copie `wrangler.example.jsonc` para `wrangler.local.jsonc` na raiz. Informe o ID do D1 do titular a partir de um ambiente separado de homologação.
2. Configure `APP_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `BOOTSTRAP_ADMIN_EMAIL`. Planeje distribuição de segredos pelo ambiente da Cloudflare. Use somente os nomes em `.dev.vars.example` no Git.
3. Prepare o banco local com `wrangler d1 migrations apply gs-radar --local --config wrangler.local.jsonc`. Verifique a versão e aplique a migração ao D1 remoto somente no ambiente autorizado.
4. Rode `npm ci`, `npm test`, `npm run build` e `wrangler deploy --dry-run --config wrangler.local.jsonc`. Para publicação real, confirme o ambiente e a autorização do titular.
5. Homologue login e logout, autorização de um segundo usuário, favoritos, criação de categoria, rede das fontes, orçamento e PWA no iPhone.

## Ativação das coletas

O exemplo deixa coletas e agendamento desativados. Antes de habilitar a Copart, confirme autorização para dados e imagens, validade do token e franquia gratuita efetiva. Configure `COPART_AUTHORIZED`, `APIFY_API_TOKEN`, `APIFY_FREE_BUDGET_MICROS` e `APIFY_MAX_RESULTS`. Valor de cinco dólares corresponde a 5.000.000 micros de dólar. O limite de gastos da API da conta é verificado, e a franquia incluída precisa ser confirmada pelo titular. Consumo de outros projetos pode competir com esse saldo.

O teste inicial pode partir do botão sincronizar. A API reserva uma execução e compara consumo, custo máximo, cadência e ciclo antes de iniciar. Use Verificar execução para importar páginas de até dez lotes. Resultado de início ambíguo deixa reserva ativa e requer conferência. A presença de uma reserva impede outra execução.

Após homologação, defina `APIFY_SCHEDULE_ENABLED=true` e configure Crons `0 10 * * *` para descoberta e `*/15 * * * *` para reconciliação. A agenda confere 07h em America/Sao_Paulo. Alertas financeiros podem ser encaminhados com `TELEGRAM_ENABLED`, `TELEGRAM_BOT_TOKEN` e `TELEGRAM_ADMIN_CHAT_ID`. Ative `HTTP_AUTHORIZED_SOURCES` apenas para fontes explicitamente autorizadas dentre `freitas,palacio,superbid`. Os diagnósticos fazem uma consulta e não importam dados.

Workers Free documenta 10 ms de CPU por execução, 128 MB, 50 subrequisições e 100.000 requisições diárias. D1 Free documenta 5 milhões de linhas lidas e 100.000 escritas por dia, com limite de 500 MB por banco. Valide os limites na conta e meça a aplicação antes de ampliá-la. [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/)
