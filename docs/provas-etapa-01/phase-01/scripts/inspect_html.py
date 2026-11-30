import re
import sys
from pathlib import Path
from lxml import html

for name in sys.argv[1:]:
    b = (Path("evidence") / (name + ".body")).read_bytes()
    tree = html.fromstring(b, parser=html.HTMLParser(encoding="ISO-8859-1" if name.startswith("palacio") else "utf-8"))
    print("\n", name, len(b), tree.xpath("string(//title)"), str(tree.xpath("//base/@href")))
    print("scripts", tree.xpath("//script/@src")[:45])
    print("inline", [(s.get('id'), s.get('type'), len(s.text or ""), (s.text or "").strip()[:75]) for s in tree.xpath("//script[not(@src)]")][:18])
    print("forms", [(f.get("action"),f.get("method"),f.xpath(".//input/@name"),f.xpath(".//select/@name")) for f in tree.xpath("//form")])
    print("links", [(a.get("href"), " ".join(a.text_content().split())[:85]) for a in tree.xpath("//a[@href]") if re.search(r"fit|lote|leil[oã]|pagin|rico|\?page|estoque|pesquis", (a.get("href") or "") + a.text_content(), re.I)][:40])
    print("text", " ".join(" ".join(tree.xpath("//body//text()[not(ancestor::script or ancestor::style)]")).split())[:850])
