# Ambientes e implantação

O [roteiro de homologação do Round 03](docs/ROUND-03-OPERACAO.md) registra as verificações locais, as configurações da conta do titular e a prova controlada de um lote.

O Vite roda o modo visual local. A build operacional exige Worker, D1 e OAuth do Google. O código usa os bindings `ASSETS` e `DB` e pode ser empacotado com Wrangler 4.169.1. O titular deve registrar o callback HTTPS `/auth/google/callback` na origem escolhida.

1. Copie `wrangler.example.jsonc` para `wrangler.local.jsonc` na raiz. Informe o ID do D1 do titular a partir de um ambiente separado de homologação.
2. Configure `APP_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `BOOTSTRAP_ADMIN_EMAIL`. Planeje distribuição de segredos pelo ambiente da Cloudflare. Use somente os nomes em `.dev.vars.example` no Git.
3. Prepare o banco local com `wrangler d1 migrations apply gs-radar --local --config wrangler.local.jsonc`. A migração 0002 é aditiva e preserva as ações anteriores. Exporte e verifique um backup antes de aplicar no D1 remoto autorizado. Para rollback, guarde também a versão pós-migração, restaure a cópia anterior em ambiente isolado e valide com o Worker anterior antes da troca. A versão anterior do Worker não lê as novas exclusões.
4. Rode `npm ci`, `npm test`, `npm run build` e `wrangler deploy --dry-run --config wrangler.local.jsonc`. Para publicação real, confirme o ambiente e a autorização do titular.
5. Homologue login e logout, autorização de um segundo usuário, favoritos, criação de categoria, rede das fontes, orçamento e PWA no iPhone.

## Ativação das coletas

O exemplo deixa coletas e agendamento desativados. Antes de habilitar a Copart, confirme autorização para dados e imagens, validade do token e franquia gratuita efetiva. Configure `COPART_AUTHORIZED`, `APIFY_API_TOKEN` e `APIFY_FREE_BUDGET_MICROS`. US$ 5 correspondem a 5.000.000 micros de dólar. O teto preventivo é US$ 4. Use `APIFY_MAX_RESULTS` apenas para um limite extraordinário de homologação. Na coleta normal, deixe em branco para usar a alocação pela franquia restante e dias no ciclo. `SODRE_AUTHORIZED` permanece desligado até autorização específica e confirmação do custo na mesma franquia.

O teste inicial pode partir do botão sincronizar. A API reserva uma execução e compara consumo, custo máximo, cadência e ciclo antes de iniciar. Use Verificar execução para importar páginas de até dez lotes. Resultado de início ambíguo deixa reserva ativa e requer conferência. A presença de uma reserva impede outra execução.

Após homologação, configure `APIFY_WEBHOOK_SECRET` com 32 ou mais caracteres aleatórios alfanuméricos ou `-_`, defina `APIFY_SCHEDULE_ENABLED=true` e use somente o Cron `0 10 * * *`. A agenda confere 07h em America/Sao_Paulo. O callback `/api/collect/apify` autentica por cabeçalho e importa páginas da execução terminal. Uma falha de importação retorna 503 para redelivery controlado, mantendo o offset persistido. Verifique timeout, payload e capacidade do Worker em homologação. O próximo Cron também pode conferir uma execução anterior. Alertas financeiros podem ser encaminhados com `TELEGRAM_ENABLED`, `TELEGRAM_BOT_TOKEN` e `TELEGRAM_ADMIN_CHAT_ID`. Ative `HTTP_AUTHORIZED_SOURCES` apenas para `freitas,palacio,superbid` explicitamente autorizadas. Os diagnósticos fazem uma consulta e não importam dados.

Configure `SHARED_MEMBER_EMAIL` com o segundo e-mail Google verificado e autorize a mesma conta no painel existente. Use contas reais do titular somente em ambiente autorizado. Os testes usam sessões e e-mails isolados.

Workers Free documenta 10 ms de CPU por execução, 128 MB, 50 subrequisições e 100.000 requisições diárias. D1 Free documenta 5 milhões de linhas lidas e 100.000 escritas por dia, com limite de 500 MB por banco. Valide os limites na conta e meça a aplicação antes de ampliá-la. [Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/) · [D1](https://developers.cloudflare.com/d1/platform/pricing/)
