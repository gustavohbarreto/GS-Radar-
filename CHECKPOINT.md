# Checkpoint 4.1.0 · Round 02

**30/11/2026 · America/Sao_Paulo · branch `main` · commit anterior `494a772`.**

1. **Partida.** Checkpoint 4.0.6 e 14 testes de base verificados em `f8f1afe`.
2. **Concluído.** Home preservada com banner interativo, Todos os veículos, filtros combinados, eventos de hoje, favoritos por data, lixeira na ficha, auditoria e restauração. Excluir afeta a seleção compartilhada. As estrelas continuam pessoais.
3. **Dados.** Migração aditiva `0002_round02.sql` inclui triagem por contexto, autoria, leitura de novidades por usuário, categorias e cobertura. O banco remoto continua pendente. Veja [rollback](DEPLOYMENT.md).
4. **Operação.** Uma coleta a cada 24 horas às 07h em Brasília, recuperação por evento terminal e offset. US$ 5 de franquia gratuita, teto preventivo de US$ 4, reserva de US$ 1 e R$ 0,00 de custo adicional.
5. **Decisões.** O Worker conserva seleções, usuários, sessões, favoritos, preços e histórico. O limite do Actor vem da franquia efetiva e dos dias restantes. O resultado incompleto fica sinalizado. A primeira carga útil de cada fonte não gera novidades.
6. **Verificado.** 20 testes Node, SQLite isolado, compilação Vite e Wrangler dry-run. Navegação em Chromium desktop e 320/390/430 px, inclusive no artefato web. Capturas em [relatório](docs/ROUND-02.md).
7. **Fontes.** As 16 são classificadas em [FONTES-ROUND-02.md](docs/FONTES-ROUND-02.md). Copart e o fallback Sodré foram simulados. Autorizações e integração real permanecem pendentes. Nenhuma execução tarifada foi iniciada.
8. **Visual.** Layout de eventos e de favoritos entregue. Logos oficiais aguardam autorização. A lata Jade usa a imagem do fabricante. Garrafa Bierbaum com gelo e lata com lúpulo ainda exigem os recortes aprovados para a comparação final.
9. **Deploy.** [Preview](docs/PREVIEW.md) em `preview-demo` no commit `79695f2`. Worker/D1/Cron, Google real, Apify e Telegram ainda não ativados em produção.
10. **Configuração.** `.dev.vars.example` inventaria chaves sem valores. `SHARED_MEMBER_EMAIL` exige a autorização Google correspondente. `APIFY_WEBHOOK_SECRET` autentica o terminal do Actor.
11. **Próxima tarefa.** Inserir os recortes exatos e logos aprovados, repetir a comparação e validar a implantação em ambiente autorizado, com as duas contas, Safari/PWA e o primeiro teste de fonte dentro da franquia.
12. **Continuidade.** Leia AGENTS.md, PROJECT_SPEC.md, DECISIONS.md e [ROUND-02.md](docs/ROUND-02.md). Confira o remoto e rode `npm test`, `npm run build` e `npm run build:demo:web`.
