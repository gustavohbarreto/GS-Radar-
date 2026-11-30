# Matriz de aceite

## Round 03

| Entrega | Situação |
|---|---|
| Link acima da galeria e diálogo de exclusão | Verificados em Chromium e WebKit, com retorno de foco à lixeira e rolagem preservada. Safari no iPhone físico aguarda o teste dos três ajustes. [Capturas](ROUND-03-VISUAL.md) |
| Reclassificação temporal | Agenda e favoritos mudaram de dia em navegador usando o catálogo carregado. |
| Worker e D1 | Build operacional e bindings exercitados em workerd local. Conta, D1 e origem HTTPS remotos aguardam acesso autorizado. |
| Google e PWA | Proteções e sessão testadas com configuração local. Service worker e shell offline verificados em Chromium. Duas contas reais e instalação física pendentes. |
| Copart, fontes e automação | Prova de um lote preparada. Aguardam autorização, confirmação de franquia, primeira importação, webhook e Cron remotos. [Preparação operacional](ROUND-03-OPERACAO.md) |

## Round 02

| Entrega | Situação |
|---|---|
| Banner, catálogo, filtros, eventos, favoritos e diálogo | Fluxos testados em Chromium desktop e três larguras mobile. |
| Triagem de Gustavo e Salomão, auditoria, restauração, novidades | Testados com duas contas isoladas em SQLite e API local. |
| Coleta de 24 h, reconciliação, cobertura e US$ 5 gratuitos | Testados com Actor simulado. Ativação operacional depende de acordo e conta autorizados. |
| Investigação das 16 fontes | Evidência individual documentada. Nenhuma nova fonte HTTPS homologada. |
| Fidelidade da tela de Favoritos | Testada com os dois PNGs originais, comparação normalizada e navegação. [Evidência](FAVORITOS-FINAL.md) |
| Fidelidade de Leilões de hoje | Layout validado localmente. Os logos aguardam autorização. |
| Google, Workers/D1, PWA e leiloeiros reais | Aguardam homologação externa. |

## Primeira etapa

| Critério | Estado | Evidência ou limite |
|---|---|---|
| Repositório, titularidade e checkpoints em `main` | Validado | Histórico do titular preservado, push confirmado com SHA remoto. |
| Design system, instrumentos do desktop e quatro abas mobile | Implementado | Componentes React, foto aprovada adaptada e demonstração segregada. |
| Compilação e shell PWA | Testado | Build Vite, manifesto, ícones e cache offline do shell. |
| Navegação da demonstração e comparação visual inicial | Testado | Chromium em 1.440, 320, 390 e 430 px, com correspondência e lacunas por referência em [PREVIEW.md](PREVIEW.md). |
| Safari em iPhone e instalação PWA | Bloqueado por dependência externa | A homologação física aguarda iPhone e o build operacional em ambiente autorizado. |
| Worker e migração D1 inicial | Testado | SQL e rotas exercitados com SQLite local. Empacotamento Wrangler sem deploy. |
| OAuth Google e autorização | Em desenvolvimento | State, nonce, PKCE e cookies testados localmente. Callback completo com conta real e D1 remoto pendentes. |
| Favoritos por usuário e ações administrativas | Testado | Isolamento, operação idempotente, revogação, motivação de descarte e restauração em banco local. |
| Categorias, agenda, ficha, histórico de preços e motivo de pendência | Implementado | UI e API integráveis. Catálogo operacional depende de carga autorizada. |
| Copart descoberta, normalização e persistência incremental | Testado | Actor 0.2.23 simulado. Deduplicação e lote histórico 1192440 cobertos. |
| Copart operacional com autorização e franquia reais | Bloqueado por dependência externa | Titular deve confirmar permissões, saldo e credencial. Provas anteriores foram manuais. |
| Proteção financeira, pausa e alertas | Testado | Teto por execução, bloqueio projetado, concorrência e deduplicação exercitados com respostas simuladas. |
| Agendamento e Telegram financeiro | Implementado | Gatilhos e segredos desativados no exemplo. Notificação real pendente. |
| Notificações Telegram para oportunidades | Não iniciado | Falta incorporar os três tipos de oportunidade ao fluxo. |
| Freitas, Palácio e Superbid | Em desenvolvimento | Diagnóstico HTTP autorizado reaproveitado. Produção, ingestão e Worker remoto pendentes. |
| Sodré e Loop | Bloqueado por dependência externa | Cobertura Sodré e autorização Loop pendentes. |
| Ranking inicial e histórico comercial | Em desenvolvimento | Distinção entre lance observado e venda confirmada. Faltam ingestão de resultados, estatísticas completas e retenção. |
| Administração avançada, backup e recuperação | Não iniciado | A primeira migração já preserva auditoria e observações. |
| Segurança e validação operacional completas | Em desenvolvimento | Testes locais básicos executados. Homologação e política de produção pendentes. |

A meta de 90% será medida após homologação. Os requisitos críticos condicionam a aprovação operacional.
