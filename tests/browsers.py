"""Exercise built packages in disposable profiles. Run from the project root."""
import json
import os
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
DIST = HERE.parent / "dist"
CHECK = (HERE / "study.js").read_text(encoding="utf-8")


def validate(result: dict, gecko: bool) -> None:
    print(result, flush=True)
    assert "error" not in result
    assert result["entries"] > 0 and result["latin"] > 0 and result["ocr"] > 100
    assert result["genesis"] == 31 and "Tautologia" in result["logic"]
    assert result["math"] and result["notes"] and result["groups"] > 0
    assert result["history"] is False and result["gecko"] is gecko


def chromium(root: Path) -> None:
    from playwright.sync_api import sync_playwright

    folder = root / "extension"
    with ZipFile(DIST / "Athena-Chromium.zip") as archive:
        archive.extractall(folder)
    theme = root / "theme"
    with ZipFile(DIST / "Nocturne-Chromium.zip") as archive:
        archive.extractall(theme)
    with sync_playwright() as pw:
        with pw.chromium.launch_persistent_context(
            root / "profile",
            channel="chromium",
            headless=True,
            args=[
                f"--disable-extensions-except={folder},{theme}",
                f"--load-extension={folder},{theme}",
            ],
        ) as context:
            worker = (context.service_workers or [context.wait_for_event("serviceworker")])[0]
            print(context.browser.version, worker.url, flush=True)
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.goto("chrome://newtab/")
            page.wait_for_selector(".shortcut-tile", state="attached")
            page.goto(worker.url.split("/scripts/")[0] + "/newtab.html?lex=actus")
            validate(page.evaluate(CHECK), False)
            assert not errors, errors
        prefs = json.loads((root / "profile/Default/Preferences").read_text(encoding="utf-8"))
        assert Path(prefs["extensions"]["theme"]["pack"]).resolve() == theme.resolve()
        print("Nocturne ativo no Chromium", flush=True)


class Report(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        self.server.report = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.send_response(204)
        self.end_headers()


def gecko(root: Path, binary: str) -> None:
    from selenium.webdriver import Firefox, FirefoxOptions

    options = FirefoxOptions()
    options.binary_location = str(Path(binary).resolve())
    options.add_argument("-headless")
    options.accept_insecure_certs = False
    with Firefox(options=options) as driver, HTTPServer(("127.0.0.1", 0), Report) as server:
        print(binary, driver.capabilities["browserVersion"], flush=True)
        for name in ("Nocturne", "Athena"):
            package = DIST / f"{name}-Firefox.xpi"
            installed = driver.execute("INSTALL_ADDON", {"path": str(package), "temporary": True})["value"]
            print(installed, flush=True)
        driver.execute("UNINSTALL_ADDON", {"id": installed})
        with ZipFile(package) as archive:
            archive.extractall(root)
        with (root / "scripts/background.js").open("a", encoding="utf-8") as script:
            script.write(
                '\nbrowser.runtime.onInstalled.addListener(() => browser.tabs.create({url:"newtab.html?lex=actus"}));'
            )
        page = root / "newtab.html"
        page.write_text(
            page.read_text(encoding="utf-8").replace("</body>", '<script src="check.js"></script></body>'),
            encoding="utf-8",
        )
        (root / "check.js").write_text(
            f"""
window.addEventListener("load", async () => {{
  const result = await ({CHECK})().catch(e => ({{error:String(e), stack:e.stack}}));
  await fetch("http://127.0.0.1:{server.server_port}/", {{
    method:"POST", mode:"no-cors", body:JSON.stringify(result)
  }});
}});
""",
            encoding="utf-8",
        )
        driver.execute("INSTALL_ADDON", {"path": str(root), "temporary": True})
        server.timeout = 35
        server.handle_request()
        validate(server.report, True)


if __name__ == "__main__":
    os.environ["SE_AVOID_STATS"] = "true"
    for target in sys.argv[1:] or ["chromium"]:
        with TemporaryDirectory() as tmp:
            if target == "chromium":
                chromium(Path(tmp))
            else:
                gecko(Path(tmp), target)
