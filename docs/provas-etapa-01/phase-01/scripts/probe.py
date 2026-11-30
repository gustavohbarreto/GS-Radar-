"""Bounded, read-only HTTP probes for GS Radar technical diagnostics."""
import argparse
import datetime
import hashlib
import json
import pathlib
import subprocess
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).parent / "evidence"
SOURCES = {
    "copart": "https://www.copart.com.br/lotSearchResults/?free=true&query=",
    "superbid": "https://www.superbid.net/categorias/carros-motos/carros?searchType=opened&pageNumber=1&pageSize=30&orderBy=score:desc",
    "freitas": "https://www.freitasleiloeiro.com.br/Leiloes/Pesquisar?query=&categoria=1",
    "loop": "https://loopleiloes.com.br/estoque?tipo=Leve&",
    "palacio": "https://www.palaciodosleiloes.com.br/site/index.php?",
    "sodre": "https://www.sodresantoro.com.br/veiculos/lotes?sort=auction_date_init_asc",
}
DOCS = {
    "actor": "https://apify.com/allanmxr/brazil-vehicle-auctions-scraper",
    "apify_pricing": "https://apify.com/pricing",
    "cf_limits": "https://developers.cloudflare.com/workers/platform/limits/",
    "cf_pricing": "https://developers.cloudflare.com/workers/platform/pricing/",
    "cf_cron": "https://developers.cloudflare.com/workers/configuration/cron-triggers/",
}
def probe(name, url, extra=()):
    ROOT.mkdir(exist_ok=True)
    body, headers = (ROOT / f"{name}.{suffix}" for suffix in ("body", "headers"))
    start = datetime.datetime.now(datetime.timezone.utc).isoformat()
    result = subprocess.run([
        "curl", "--globoff", "--silent", "--show-error", "--compressed", "--max-time", "22",
        "--connect-timeout", "9", "--max-filesize", "15000000",
        "--user-agent", "GS-Radar-Technical-PoC/1.0",
        "--proto", "=https", "--proto-redir", "=https",
        "--max-redirs", "3", "--location", "--dump-header", str(headers),
        "--output", str(body), "--write-out", "%{json}", *extra, url,
    ], capture_output=True, text=True)
    raw = json.loads(result.stdout or "{}")
    meta = {"name":name, "time":start, "url":url, "final":raw.get("url_effective"),
            "status":raw.get("http_code"), "content_type":raw.get("content_type"),
            "seconds":raw.get("time_total"), "redirects":raw.get("num_redirects"),
            "curl_exit":result.returncode, "error":result.stderr.strip()}
    if body.exists():
        data = body.read_bytes()
        meta.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    (ROOT / f"{name}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2))
    print(json.dumps(meta, ensure_ascii=False), flush=True)
    return meta

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("batch", choices=["robots", "docs", "one"])
    parser.add_argument("name", nargs="?")
    parser.add_argument("url", nargs="?")
    args = parser.parse_args()
    if args.batch == "robots":
        work = [(name + "_robots", "/".join(url.split("/")[:3]) + "/robots.txt") for name, url in SOURCES.items()]
    elif args.batch == "docs":
        work = list(DOCS.items())
    else:
        work = [(args.name, args.url)]
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(lambda pair: probe(*pair), work))
