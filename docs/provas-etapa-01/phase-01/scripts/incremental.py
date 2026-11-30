"""Compare two observations from the diagnostic HTTP responses."""
import copy
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urljoin, urlsplit
from lxml import html

ROOT = Path("evidence")

def page(name):
    encoding = "ISO-8859-1" if name.startswith("pal_") else "utf-8"
    return html.fromstring((ROOT / f"{name}.body").read_bytes(), parser=html.HTMLParser(encoding=encoding))

def superbid(name, tree):
    data = json.loads(page(name).xpath("string(//script[@id='__NEXT_DATA__'])"))
    return data["props"]["pageProps"][tree]["offers"]

def freitas(name):
    records = {}
    cards = page(name).xpath("//a[contains(@href,'LoteDetalhes') and contains(.,'LANCES')]/ancestor::div[contains(@class, 'col-')][last()]")
    for card in cards:
        link = card.xpath(".//a[contains(@href,'LoteDetalhes')]/@href")[0]
        ids = parse_qs(urlsplit(link).query)
        event, lot = ids["leilaoId"][0], ids["loteNumero"][0]
        values = " ".join(card.text_content().split())
        date = re.search(r"\d{2}/\d{2}/\d{4} \d{2}:\d{2}", values).group()
        price, price_type = re.search(r"R\$ ([\d.,]+) (Maior lance|Lance Inicial)", values).groups()
        detail = (ROOT / f"freitas_lot_{lot}.body").read_text()
        lot_id = re.search(r"var loteId = parseInt\('([0-9]+)'\)", detail).group(1)
        records[lot_id] = {"event": event, "date": date, "price": price, "price_type": price_type}
    return records

def palacio(suffix):
    records = {}
    for number in range(1, 4):
        for card in page(f"pal_fit_short_{number}{suffix}").xpath("//*[contains(@class,'resultado-lote-coluna')]"):
            text = " ".join(card.text_content().split())
            if not re.search(r"Honda\s*/?\s*Fit\b", text, re.I):
                continue
            click = card.xpath(".//*[@onclick and starts-with(@onclick, 'exibir_lote')]/@onclick")[0]
            lot_id, event = re.search(r"exibir_lote\((\d+),(\d+)\)", click).groups()
            date = re.search(r"\d{2}/\d{2}/\d{2}", text).group()
            price = re.search(r"R\$\s*([\d.,]+)", text).group(1)
            price_type = re.search(r"(Lance inicial|Último lance)", text, re.I).group()
            records[lot_id] = {"event": event, "date": date, "price": price, "price_type": price_type}
    return records

def sb_active(name):
    payload = json.loads((ROOT / f"{name}.body").read_text())
    return {str(lot["id"]): {"event": lot["auction"]["id"], "date": lot["endDate"],
            "price": lot["price"], "price_type": "lance" if lot["hasBids"] else "sem lance"}
            for lot in payload["offers"]}

def diff(before, after):
    known = before.keys() & after.keys()
    return {"known": sorted(known), "new": sorted(after.keys() - before.keys()),
            "missing": sorted(before.keys() - after.keys()),
            "price_changes": sorted(k for k in known if (before[k]["price"], before[k]["price_type"]) != (after[k]["price"], after[k]["price_type"])),
            "date_changes": sorted(k for k in known if before[k]["date"] != after[k]["date"])}

if __name__ == "__main__":
    records = {
        "Freitas": (freitas("freitas_fit_short"), freitas("freitas_fit_repeat")),
        "Palacio": (palacio(""), palacio("_repeat")),
        "Superbid": (sb_active("sb_api_car_fit_1"), sb_active("sb_api_car_fit_repeat")),
    }
    output = {source: diff(*pair) for source, pair in records.items()}
    print(json.dumps(output, indent=2))
    (ROOT / "snapshot_comparison.json").write_text(json.dumps({"snapshots":records, "comparison":output}, indent=2))
    initial = records["Freitas"][0]
    altered = copy.deepcopy(initial)
    known = next(iter(altered))
    altered[known].update(date="02/12/2026 10:00", price="22.500,00")
    altered["TESTE"] = altered[known].copy()
    check = diff(initial, altered)
    assert check["new"] == ["TESTE"] and check["price_changes"] == [known] and check["date_changes"] == [known]
    print("Controle sintético detectou ID novo, alteração do preço e alteração da data.")
    f1 = page("freitas_gallery_56").xpath("//img[contains(@class,'imgLoteItem')]/@src")
    f2 = page("freitas_gallery_56_repeat").xpath("//img[contains(@class,'imgLoteItem')]/@src")
    assert f1 == f2 == json.loads(Path('freitas_urls.json').read_text())
    p1, p2 = (page("pal_detail_1601874" + suffix).xpath("//img[contains(@class,'d-block') and contains(@src,'imagens_lote')]/@src") for suffix in ("","_repeat"))
    assert p1 == p2
    assert [urljoin("https://www.palaciodosleiloes.com.br/site/", u) for u in p2] == json.loads(Path('palacio_urls.json').read_text())
    lot1, lot2 = (superbid("sb_lot_5116500" + suffix,"offerDetails")[0] for suffix in ("","_repeat"))
    assert all(lot1[k] == lot2[k] for k in ("id","lotNumber","price","endDate","hasBids"))
    assert lot1["auction"]["endDate"] == lot2["auction"]["endDate"]
    assert lot1["product"]["galleryJson"] == lot2["product"]["galleryJson"]
    print("As três galerias permaneceram iguais e a consulta individual foi confirmada.")
