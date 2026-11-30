# Etapa 01 — coleta local preservada

`scripts/` reúne os scripts Python e listas de URLs que foram usados no diagnóstico. Os scripts usam Python, curl, lxml e Pillow. `evidence-summaries/` inclui os códigos HTTP, URLs, horários, SHA-256, a comparação incremental e todos os resultados de validação das galerias.

O arquivo local de evidências contém a pasta original `gs-radar/`, incluindo os dados necessários para rodar os scripts e repetir a análise sobre o que foi coletado. Os scripts de galeria, com a opção `--reuse`, reutilizam arquivos existentes se URL e hash coincidirem. `incremental.py` compara os dados gravados e pode ser rodado a partir da pasta original. Uma execução padrão de `probe.py` ou de `gallery.py` sem reutilização pode consultar a fonte novamente.
