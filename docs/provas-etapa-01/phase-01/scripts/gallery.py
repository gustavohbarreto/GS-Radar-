"""Validate uniquely listed gallery files with HTTP and full image decoding."""
import hashlib
import json
import sys
import time
from pathlib import Path
from PIL import Image, ImageDraw
from probe import ROOT, probe

def inspect_photo(label, index, url, reuse):
    name = f"{label}_photo_{index:02}"
    record = ROOT / f"{name}.json"
    path = ROOT / f"{name}.body"
    expected = json.loads(record.read_text()) if record.exists() else {}
    disk_sha = hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else ""
    cached = (reuse and disk_sha and expected.get("sha256") == disk_sha
              and expected.get("url") == url and expected.get("status") == 200)
    result = expected if cached else probe(name, url)
    if not cached:
        time.sleep(0.22)
    result["reused"] = bool(cached)
    result["valid"] = False
    if result.get("status") == 200 and (result.get("content_type") or "").startswith("image/"):
        try:
            with Image.open(path) as image:
                image.verify()
            with Image.open(path) as image:
                image.load()
                result.update(valid=True, format=image.format, width=image.width, height=image.height)
        except (OSError, SyntaxError) as error:
            result["decode_error"] = str(error)
    return result

if __name__ == "__main__":
    label = sys.argv[1]
    urls = list(dict.fromkeys(json.loads(Path(sys.argv[2]).read_text())))
    reused = "--reuse" in sys.argv
    records = [inspect_photo(label, i, url, reused) for i, url in enumerate(urls, 1)]
    path = ROOT / f"{label}_gallery_verified{'_reuse' if reused else ''}.json"
    path.write_text(json.dumps(records, ensure_ascii=False, indent=2))
    valid = [record for record in records if record["valid"]]
    print({"available": len(urls), "decoded": len(valid),
           "reused": sum(r["reused"] for r in records),
           "bytes": sum(r["bytes"] for r in valid),
           "types_and_sizes": sorted({(r["format"],r["width"],r["height"]) for r in valid})})
    if valid and not reused:
        sheet = Image.new("RGB", (4 * 185, ((len(valid) + 3) // 4) * 135), "#f0f0f0")
        draw = ImageDraw.Draw(sheet)
        for n, record in enumerate(valid):
            with Image.open(ROOT / f'{record["name"]}.body') as image:
                image.thumbnail((175, 109))
                x, y = n % 4 * 185, n // 4 * 135
                sheet.paste(image.convert("RGB"), (x + 5, y + 4))
                draw.text((x + 6, y + 115), record["name"], fill="black")
        sheet.save(ROOT / f"{label}_contact.jpg")
