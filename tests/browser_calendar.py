"""Verify that a loaded catalog crosses midnight without collecting again."""
import argparse
from datetime import datetime, timezone

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--app", default="http://127.0.0.1:4177/")
parser.add_argument("--chromium")
args = parser.parse_args()

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=args.chromium, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 390, "height": 780}, is_mobile=True)
    page.clock.install(time=datetime(2026, 12, 1, 2, 59, 45, tzinfo=timezone.utc))
    document_requests = []

    def catalog(route):
        document_requests.append(route.request.method)
        route.fulfill(json={
            "vehicles": [{
                "id": "copart:tempo", "title": "Honda Fit EX", "status": "eligible",
                "source": "copart", "auctionAt": "2026-12-01T13:00:00Z",
                "eventId": "evento-copart", "yearModel": 2008, "isNew": False,
            }],
            "groups": [], "favoriteIds": ["copart:tempo"],
            "session": {"role": "viewer", "name": "Teste", "canExclude": True},
        })

    page.route("**/api/data", catalog)
    page.route("**/api/collect/**", lambda route: route.abort())
    page.goto(args.app + "#favorites")
    expect(page.locator(".favorite-feature.today")).to_contain_text("0 carros")
    expect(page.locator(".favorite-feature.future")).to_contain_text("1 carro")
    nav = page.get_by_role("navigation", name="Navegação principal")
    nav.get_by_role("link", name="Leilões").click()
    expect(page.locator('a[href="#day/0"]')).to_contain_text("30/11")
    expect(page.locator('a[href="#day/1"] .day-count b')).to_have_text("1")

    page.clock.fast_forward(45_000)

    expect(page.locator('a[href="#day/0"]')).to_contain_text("01/12")
    expect(page.locator('a[href="#day/0"] .day-count b')).to_have_text("1")
    expect(page.locator('a[href="#day/1"] .day-count b')).to_have_text("0")
    nav.get_by_role("link", name="Favoritos").click()
    expect(page.locator(".favorite-feature.future")).to_contain_text("0 carros")
    page.locator(".favorite-feature.today").click()
    expect(page.get_by_role("heading", name="Favoritos de hoje")).to_be_visible()
    expect(page.locator(".vehicle-list article")).to_have_count(1)
    expect(page.locator(".vehicle-list article")).to_contain_text("Honda Fit EX")
    assert document_requests == ["GET"]
    print("Agenda e favoritos passaram para hoje à meia-noite de Brasília sem outra leitura de catálogo.")
    browser.close()
