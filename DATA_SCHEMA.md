# Dados

A migração em `migrations/` define a estrutura do D1. IDs externos são únicos por fonte. Identidade e flags administrativas permanecem estáveis durante atualizações. Datas são ISO 8601 e dinheiro é armazenado em centavos. As observações de preço mantêm o horário de coleta. Valores FIPE externo e da fonte são independentes. Os objetos de detalhe preservam valores originais e nulos.
