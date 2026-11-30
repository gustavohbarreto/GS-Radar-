# Segurança

Google OIDC exige PKCE, state e nonce com prazo curto, audiência e emissor validados. Sessões opacas usam cookie HttpOnly, Secure e SameSite. O banco guarda o hash da sessão e confere conta ativa e papel. Operações de gravação verificam origem. Endpoints administrativos exigem papel de administrador. Conteúdo autenticado usa `Cache-Control: no-store`; o service worker armazena apenas o shell offline.

Segredos de ambientes de teste e produção são independentes. Quaisquer coletas precisam de base autorizada, limites do provedor e origem fixa. Backups e políticas de retenção são responsabilidade da infraestrutura do titular.
