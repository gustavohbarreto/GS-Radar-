# Dados

A migração em `migrations/` define a estrutura do D1. IDs externos são únicos por fonte. Identidade e flags administrativas permanecem estáveis durante atualizações. Datas são ISO 8601 e dinheiro é armazenado em centavos. As observações de preço mantêm o horário de coleta. Valores FIPE externo e da fonte são independentes. Os objetos de detalhe preservam valores originais e nulos.

`users`, `allowed_users`, `oauth_flows` e `sessions` isolam autenticação. `favorites` tem chave primária composta. `monitored_groups` começa com duas faixas Honda Fit. `vehicles` guarda o estado mais recente e preserva descarte administrativo. `vehicle_observations` e `price_observations` guardam uma observação por lote e execução. `sync_runs` registra reservas e impõe uma execução ativa de cada vez. `account_usage` guarda o último saldo consultado. `budget_alerts` deduplica por ciclo e nível. `audit_log` registra ações de administração.

O desaparecimento de um lote não vira venda. A estratégia de compactação após dez dias e o processamento de vendas confirmadas ainda precisam de migração e testes.
