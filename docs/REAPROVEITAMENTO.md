# Reaproveitamento da JS Íntima Store

Auditoria em leitura no repositório privado autorizado, árvore `2de5ccf` de `main`, em 30/11/2026. A implementação e os testes abaixo ficam no GS Radar.

| Padrão conferido na loja | Aplicação no GS Radar |
|---|---|
| Favoritos escopados por identidade da conta em `favorites-store.js`, `favorite-actions.js` e `customer-sync.js` | Adaptado para a chave composta `(user_id, vehicle_id)` em D1. A API usa a identidade da sessão e tem teste de isolamento. |
| Favoritar com estado explícito e operações seguras para repetição | Adaptado para `favorite: true/false`, inserção com `ON CONFLICT DO NOTHING` e exclusão escopada. Os testes repetem a operação. |
| Conferência de identidade antes e depois de operações assíncronas em `favorite-actions.js` e `account-session.js` | O servidor consulta a validade da sessão e a revogação. O cliente já invalida carregamentos de ficha quando a rota muda. A troca de identidade em requisições simultâneas ainda deve ser exercitada em navegador. |

O reaproveitamento foi de padrões. React, componentes de interface, sistema visual, Worker, D1 e Google OIDC foram implementados no GS Radar. O login da loja depende do SDK Firebase e a configuração encontrada é Firebase/Vercel. O Radar tem banco, sessões, credenciais e implantação próprios. Nenhum arquivo, dado de clientes ou ativo comercial da loja foi transferido.

## Outros padrões verificados

- `tests/product_gallery_test.mjs` verifica a quantidade efetiva, deduplicação e ausência de imagens inventadas. O normalizador do Radar deduplica URLs. A verificação em navegador agora também cobre contagem, seleção de miniatura e ampliação com um lote fictício identificado.
- `catalog-filters.js` normaliza busca sem acentos e aplica filtros sobre a coleção já carregada. O Radar já oferece normalização em `src/domain.js`; pode estendê-la aos controles da listagem sem importar a taxonomia da loja.
- `admin-working-copy.js` usa rascunhos locais isolados por conta e item. É uma opção para um editor administrativo que tenha formulários longos ou publicação explícita. As ações atuais de favoritos e descarte já têm persistência e escopo definidos.
- `product-carousel.js` usa toque e alinhamento dos itens dentro de uma faixa horizontal. O Radar aplica o padrão com rolagem nativa e CSS `scroll-snap` nas miniaturas. A ampliação usa diálogo nativo com foco e fechamento pelo navegador.
