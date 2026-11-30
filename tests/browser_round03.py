"""Test the visual changes against the demo and the operational build."""
import argparse
from datetime import datetime, timedelta, timezone
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--demo", default="http://localhost:4173/gs-radar.html")
parser.add_argument("--app", default="http://127.0.0.1:4177/")
parser.add_argument("--chromium")
parser.add_argument("--webkit", action="store_true")
parser.add_argument("--captures", type=Path)
args = parser.parse_args()

lot_url = "https://www.copart.com.br/lot/1192440?origem=busca"


def capture(page, filename):
    if args.captures:
        args.captures.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=args.captures / filename, scale="css")


def check_dialog(browser, width, screenshots=False):
    page = browser.new_page(
        viewport={"width": width, "height": 780}, is_mobile=True, has_touch=True
    )
    page.goto(args.demo + "#lot/demo-1")
    gallery = page.locator(".gallery-main")
    expect(gallery).to_be_visible()
    expect(page.get_by_role("link", name="Link do veículo")).to_have_count(0)
    expect(page.locator(".vehicle-lot-link")).to_contain_text("Indisponível")
    discarded = page.evaluate("localStorage.getItem('gs-radar-demo-exclusions')")
    expect(page.locator(".vehicle-lot-link + .gallery-main")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    trash = page.get_by_role("button", name="Excluir veículo", exact=True)
    modal = page.get_by_role("dialog", name="Excluir veículo?")
    cancel = modal.get_by_role("button", name="Cancelar", exact=True)
    page.evaluate("window.scrollTo(0, 125)")
    scroll = page.evaluate("scrollY")
    trash.tap()
    expect(cancel).to_be_focused()
    if screenshots:
        capture(page, "confirmacao.png")
    modal.get_by_role("heading").tap()
    box = modal.bounding_box()
    page.touchscreen.tap(box["x"] + 6, box["y"] + 12)
    expect(modal).to_be_visible()
    page.mouse.move(box["x"] + 9, box["y"] + 12)
    page.mouse.down()
    page.mouse.move(5, 12)
    page.mouse.up()
    expect(modal).to_be_visible()
    page.touchscreen.tap(10, 32)
    expect(modal).not_to_be_visible()
    expect(trash).to_be_focused()
    assert page.evaluate("scrollY") == scroll
    assert page.evaluate("getComputedStyle(document.documentElement).overflow") != "hidden"

    # Models activation that does not focus the touched button before the handler.
    page.locator("main").evaluate("(element) => element.focus({preventScroll:true})")
    trash.evaluate("(element) => element.click()")
    expect(cancel).to_be_focused()
    cancel.tap()
    expect(trash).to_be_focused()
    assert page.evaluate("scrollY") == scroll
    assert page.evaluate("getComputedStyle(document.querySelector('main')).outlineStyle") == "none"
    if screenshots:
        capture(page, "apos-cancelar.png")
    trash.press("Enter")
    expect(cancel).to_be_focused()
    page.keyboard.press("Escape")
    expect(trash).to_be_focused()
    assert trash.evaluate("(element) => element.matches(':focus-visible')")
    assert trash.evaluate("(element) => getComputedStyle(element).outlineStyle") == "solid"
    assert page.evaluate("localStorage.getItem('gs-radar-demo-exclusions')") == discarded
    expect(page.get_by_role("heading", name="Honda Fit LX")).to_be_visible()
    page.close()


def check_stored_link(browser, width, screenshots=False):
    context = browser.new_context(
        viewport={"width": width, "height": 780}, is_mobile=width < 761,
        has_touch=width < 761,
    )
    now = datetime.now(timezone.utc)
    lot = {
        "id": "copart:1192440", "title": "Honda Fit LX", "status": "eligible",
        "yearManufacture": 2008, "yearModel": 2008, "source": "copart",
        "url": lot_url, "images": ["/assets/fit-older.webp"], "illustrative": True,
        "auctionAt": (now + timedelta(days=1)).isoformat(), "city": "São Paulo",
        "state": "SP", "priceCents": 950000, "observedAt": now.isoformat(),
    }
    context.route("**/api/data", lambda route: route.fulfill(json={
        "vehicles": [lot], "groups": [], "favoriteIds": [], "integrations": [],
        "session": {"role": "admin", "name": "Teste", "canExclude": True},
    }))
    context.route("**/api/vehicles/*", lambda route: route.fulfill(json={"priceHistory": []}))
    context.route(lot_url, lambda route: route.fulfill(body="Destino interceptado no teste"))
    page = context.new_page()
    page.goto(args.app + "#lot/copart%3A1192440")
    link = page.get_by_role("link", name="Link do veículo, abre em nova aba")
    expect(link).to_have_count(1)
    expect(link).to_have_attribute("href", lot_url)
    expect(link).to_have_attribute("rel", "noopener noreferrer")
    gallery = page.locator(".vehicle-lot-link + .gallery-main")
    expect(gallery).to_be_visible()
    assert gallery.bounding_box()["y"] >= link.bounding_box()["y"] + 44
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.wait_for_function("document.querySelector('.gallery-main img').naturalWidth > 0")
    if screenshots:
        capture(page, "link-do-veiculo.png")
    page.get_by_role("button", name="Evento", exact=True).click()
    with context.expect_page() as opened:
        link.click()
    external = opened.value
    external.wait_for_url(lot_url)
    assert external.evaluate("window.opener === null")
    expect(page.get_by_role("heading", name="Evento do leilão")).to_be_visible()
    assert page.url.endswith("#lot/copart%3A1192440")
    context.close()


with sync_playwright() as playwright:
    engines = [playwright.chromium.launch(executable_path=args.chromium, args=["--no-sandbox"])]
    if args.webkit:
        engines.append(playwright.webkit.launch())
    for browser in engines:
        for width in (320, 390, 430):
            check_dialog(browser, width, width == 390 and browser.browser_type.name == "chromium")
        check_stored_link(browser, 390, browser.browser_type.name == "chromium")
        check_stored_link(browser, 1440)
        print(f"{browser.browser_type.name}: cancelamento, foco, rolagem e links validados.")
        browser.close()
