# GS Radar

Aplicação brasileira para acompanhar veículos e eventos de leilão. O desktop oferece a operação administrativa. O mobile tem quatro abas de consulta e funciona como PWA.

O repositório oficial pertence a **Gustavo Henrique Barreto** (`gustavohbarreto`).

## Desenvolvimento

Requer Node.js 22.13 ou superior.

```sh
npm ci
npm run dev
npm test
npm run build
```

O servidor Vite local usa um catálogo demonstrativo claramente identificado, com datas relativas ao relógio local e favoritos salvos neste navegador. O build operacional usa a API do Worker e depende de autenticação e D1.

Retome a partir de [AGENTS.md](AGENTS.md), [PROJECT_SPEC.md](PROJECT_SPEC.md), [CHECKPOINT.md](CHECKPOINT.md) e [DECISIONS.md](DECISIONS.md). A [matriz de aceite](docs/ACCEPTANCE.md) registra o estado das funcionalidades.

## Demonstração local

O [preview navegável no navegador](docs/PREVIEW.md) inclui links para desktop, mobile e o HTML interativo.

Execute `npm run build:demo` e `npm run preview:demo` para testar uma compilação independente em `dist-demo`. Em uma janela ampla, `?tela=mobile` exibe a interface mobile. Os dados são fictícios e as ações externas ficam desativadas.

`npm run build:demo:web` gera `dist-demo/gs-radar.html`, uma cópia interativa que abre diretamente no navegador. Os recursos estão embutidos no HTML e ela funciona sem instalar o projeto.
