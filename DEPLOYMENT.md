# Ambientes e implantação

O frontend Vite roda localmente. Para homologar o Worker, o titular precisa de um banco D1, OAuth do Google e uma origem HTTPS própria. Use `wrangler.example.jsonc` como modelo local, com o ID do D1 inserido fora do código versionado. Registre o callback `/auth/google/callback` para a origem HTTPS e cadastre os segredos do Worker pelo ambiente do titular. Aplique primeiro a migração em ambiente de teste e confira as permissões.

A publicação, criação de recursos e ativação de coletas dependerão da autorização e das contas aplicáveis. A configuração de exemplo não dispara automações.
