# Checkpoint 4.0.6 · Preview web e revisão visual

**30/11/2026 · America/Sao_Paulo · branch `main` · commit anterior `7c0176f`.**

1. **Concluído.** Fundação, interface desktop, quatro abas mobile, ficha de veículo, categorias por ano, agenda, favoritos, pendências, descarte, páginas iniciais de histórico e automações e shell PWA. A [demonstração pública](docs/PREVIEW.md) tem build própria e foi validada em desktop e três larguras mobile. O [reaproveitamento da loja](docs/REAPROVEITAMENTO.md) foi auditado em leitura.
2. **Parcial.** Worker/D1, autenticação Google, administração de usuários, Copart via Apify, ciclo e limite financeiro, reserva, importação e alertas financeiros. Homologação com credenciais e recursos do titular pendente.
3. **A iniciar.** Ingestão completa de outras fontes, alerta Telegram de oportunidades, análises de venda completas, retenção, backup operacional, recuperação e verificação iPhone.
4. **Decisões.** React/Vite, Cloudflare Workers, D1 e Google OIDC. Copart em build 0.2.23 com detalhes e preferências originais. Só Honda Fit é descoberto pelo adaptador implementado.
5. **Problemas.** A ativação do GitHub Pages retornou 403 e o túnel temporário não conectou. O preview web usa HTML autocontido no GitHub e o visualizador HTMLPreview. A comparação foi exercitada em Chromium. Homologação física no iPhone continua pendente.
6. **Testes.** Quatorze testes locais aprovados. Build operacional sem imagens da ficha fictícia, build de demonstração e HTML autocontido verificados. No navegador foram testados calendário, busca, comparação, descarte, restauração, galeria e favoritos.
7. **Integrações validadas.** Relatórios, scripts e resumos históricos das etapas 01 a 01.3 em [docs/provas-etapa-01](docs/provas-etapa-01/README.md). Contratos Copart e diagnóstico Superbid exercitados com respostas simuladas.
8. **Integrações pendentes.** Copart real autorizada; Freitas, Palácio e Superbid no Worker; Sodré somente descoberta; Loop desativada; Telegram real.
9. **Banco.** Migração `migrations/0001_core.sql` disponível e exercitada em SQLite local. O proxy local D1 não completou o teste em workerd. Nenhum banco D1 remoto foi criado.
10. **Deploy.** Demonstração estática no commit `8dba9d5` de `preview-demo`. Worker, D1 e Crons aguardam homologação autorizada.
11. **Configuração.** `APP_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BOOTSTRAP_ADMIN_EMAIL`, binding `DB`, parâmetros `COPART_AUTHORIZED`, `APIFY_*`, `HTTP_AUTHORIZED_SOURCES` e `TELEGRAM_*`. Lista e exemplos em `.dev.vars.example`.
12. **Próxima tarefa.** Incorporar o feedback dos primeiros testes do preview e homologar Safari/PWA em iPhone. A validação operacional de login, D1 e primeira execução Copart depende de um ambiente autorizado e da franquia real confirmada.
13. **Continuidade.** Leia AGENTS.md, PROJECT_SPEC.md, DECISIONS.md e a matriz em docs/ACCEPTANCE.md. Confira o SHA de `origin/main`, rode testes e build e use DEPLOYMENT.md para a homologação.
