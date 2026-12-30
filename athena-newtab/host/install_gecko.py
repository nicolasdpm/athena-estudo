"""Register the optional Athena helper for the current user's Mozilla browsers."""
import argparse
import json
import os
from pathlib import Path
import shlex
import sys

NAME = "com.athena.yt_downloader"
CONFIG = Path(__file__).resolve().parents[2] / "manifests/firefox.json"
ADDON = json.loads(CONFIG.read_text(encoding="utf-8"))["browser_specific_settings"]["gecko"]["id"]


def default_directory() -> Path:
    if os.name == "nt":
        return Path(os.environ["LOCALAPPDATA"]) / "Athena" / "NativeMessagingHosts"
    if sys.platform == "darwin":
        return Path.home() / "Library/Application Support/Mozilla/NativeMessagingHosts"
    return Path.home() / ".mozilla/native-messaging-hosts"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--directory",
        type=Path,
        default=default_directory(),
        help="Alternate native messaging manifest directory",
    )
    folder = parser.parse_args().directory.expanduser().resolve()
    script = Path(__file__).resolve().with_name("yt_host.py")
    if not script.is_file():
        parser.error(f"Arquivo ausente {script}")
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    manifest = folder / (NAME + ".json")
    win = os.name == "nt"
    launcher = folder / ("athena-gecko.bat" if win else "athena-gecko.sh")
    if manifest.is_symlink() or launcher.is_symlink():
        parser.error("Destino vinculado a outro arquivo.")
    if manifest.exists():
        previous = json.loads(manifest.read_text(encoding="utf-8"))
        if previous.get("allowed_extensions") != [ADDON] or previous.get("path") != str(launcher):
            parser.error(f"Já há um registro diferente em {manifest}")
    elif launcher.exists():
        parser.error(f"Arquivo já existente em {launcher}")
    if win:
        import winreg

        key = r"Software\Mozilla\NativeMessagingHosts" + "\\" + NAME
        try:
            current = winreg.QueryValue(winreg.HKEY_CURRENT_USER, key)
        except FileNotFoundError:
            current = None
        if current and Path(current) != manifest:
            parser.error("Já há outro host registrado no Windows.")
        py = sys.executable.replace("%", "%%")
        target = str(script).replace("%", "%%")
        command = f'@echo off\n"{py}" -u "{target}"\n'
    else:
        command = "#!/bin/sh\nexec " + shlex.join([sys.executable, "-u", str(script)]) + "\n"

    launcher.write_text(command, encoding="mbcs" if win else "utf-8")
    launcher.chmod(0o700)
    manifest_text = json.dumps(
        {
            "name": NAME,
            "type": "stdio",
            "path": str(launcher),
            "description": "Athena Estudo",
            "allowed_extensions": [ADDON],
        },
        indent=2,
    ) + "\n"
    manifest.write_bytes(manifest_text.encode("utf-8"))
    if win:
        winreg.SetValue(winreg.HKEY_CURRENT_USER, key, winreg.REG_SZ, str(manifest))
    print(f"Registro criado em {manifest}\nInicializador em {launcher}")


if __name__ == "__main__":
    main()
