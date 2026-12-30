"""Package the shared Athena Estudo sources for Chromium and Gecko (Python 3.10+)."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def manifest_for(base: Path, firefox: bool) -> dict:
    manifest = read_json(base / "manifest.json")
    if firefox:
        if base.name == "nocturne-study-theme":
            return read_json(ROOT / "manifests/nocturne-firefox.json")
        manifest.pop("incognito", None)
        manifest.pop("version_name", None)
        if isinstance(manifest.get("permissions"), list):
            manifest["permissions"] = [p for p in manifest["permissions"] if p != "favicon"]
        manifest.update(read_json(ROOT / "manifests/firefox.json"))
    return manifest


def build(folder: str, name: str, includes: list[str]) -> None:
    base = ROOT / folder
    assets = {"LICENSE": ROOT / "LICENSE"}
    for part in ["icons", *includes]:
        path = base / part
        if not path.exists():
            raise FileNotFoundError(path)
        for entry in (sorted(path.rglob("*")) if path.is_dir() else [path]):
            relative = entry.relative_to(base)
            if entry.is_symlink() or not entry.resolve().is_relative_to(base):
                raise ValueError(relative)
            if entry.is_file() and not any(p.startswith(".") for p in relative.parts):
                assets[relative.as_posix()] = entry

    for firefox, suffix in [(False, "Chromium.zip"), (True, "Firefox.xpi")]:
        manifest = manifest_for(base, firefox)
        target = DIST / f"{name}-{suffix}"
        background = manifest.get("background", {})
        if name == "Athena":
            required = "scripts" if firefox else "service_worker"
            if set(background) != {required}:
                raise ValueError(f"Invalid background in {target}")
            for rel_path in [
                *background.get("scripts", []),
                background.get("service_worker"),
                manifest["action"]["default_popup"],
                manifest["chrome_url_overrides"]["newtab"],
            ]:
                if rel_path and rel_path not in assets:
                    raise FileNotFoundError(rel_path)
        for icon in manifest["icons"].values():
            if icon not in assets:
                raise FileNotFoundError(icon)

        with ZipFile(target, "w") as archive:
            data = json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8")
            archive.writestr(ZipInfo("manifest.json"), data, compress_type=ZIP_DEFLATED)
            for key, path in sorted(assets.items()):
                archive.writestr(ZipInfo(key), path.read_bytes(), compress_type=ZIP_DEFLATED)

        with ZipFile(target) as archive:
            if archive.testzip() or json.loads(archive.read("manifest.json")) != manifest:
                raise RuntimeError(target)
        print(target.name, manifest["version"], target.stat().st_size, "bytes", flush=True)


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    build("athena-newtab", "Athena", ["newtab.html", "popup.html", "data", "scripts", "styles", "vendor"])
    build("nocturne-study-theme", "Nocturne", [])
