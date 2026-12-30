"""Native Messaging Host for Athena Estudo (YouTube MP4/MP3 + Local MiKTeX LaTeX)."""
import base64
import hashlib
import io
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

if os.name == "nt":
    import msvcrt
    import winreg
    msvcrt.setmode(sys.stdin.fileno(), os.O_BINARY)
    msvcrt.setmode(sys.stdout.fileno(), os.O_BINARY)

OUT_LOCK = threading.Lock()


def send_msg(payload: dict) -> None:
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    with OUT_LOCK:
        sys.stdout.buffer.write(struct.pack("<I", len(raw)))
        sys.stdout.buffer.write(raw)
        sys.stdout.buffer.flush()


def read_msg():
    hdr = sys.stdin.buffer.read(4)
    if not hdr or len(hdr) < 4:
        return None
    length = struct.unpack("<I", hdr)[0]
    if length <= 0 or length > 16 * 1024 * 1024:
        return None
    body = sys.stdin.buffer.read(length)
    if len(body) < length:
        return None
    return json.loads(body.decode("utf-8"))


class SilentLogger:
    def debug(self, msg):
        pass

    def warning(self, msg):
        pass

    def error(self, msg):
        pass


def get_downloads_dir() -> Path:
    if os.name == "nt":
        try:
            key = winreg.OpenKey(
                winreg.HKEY_CURRENT_USER,
                r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders",
            )
            val, _ = winreg.QueryValueEx(key, "{374DE290-123F-4565-9164-39C4925E467B}")
            winreg.CloseKey(key)
            expanded = Path(os.path.expandvars(val))
            if expanded.exists():
                return expanded
        except OSError:
            pass
    dl = Path.home() / "Downloads"
    dl.mkdir(parents=True, exist_ok=True)
    return dl


def get_ffmpeg_exe():
    try:
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and os.path.exists(exe):
            return exe
    except Exception:
        pass
    return None


def get_js_runtimes() -> dict:
    node_exe = shutil.which("node")
    if node_exe and os.path.exists(node_exe):
        return {"node": {"path": node_exe}}
    return {"node": {}}


def fmt_bytes(num) -> str:
    if not num or num <= 0:
        return ""
    for unit in ("B", "KB", "MB", "GB"):
        if num < 1024.0:
            return f"{num:.0f} {unit}" if unit in ("B", "KB") else f"{num:.1f} {unit}"
        num /= 1024.0
    return f"{num:.2f} TB"


def handle_probe(url: str) -> None:
    import yt_dlp

    opts = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "skip_download": True,
        "logger": SilentLogger(),
        "js_runtimes": get_js_runtimes(),
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)

    duration = float(info.get("duration") or 0)
    formats = info.get("formats") or []

    # Best audio stream approximate byte size
    best_audio_bytes = 0
    for f in formats:
        if f.get("vcodec") == "none" and f.get("acodec") not in (None, "none"):
            sz = f.get("filesize") or f.get("filesize_approx") or (
                (f.get("abr") or f.get("tbr") or 0) * 1000 / 8 * duration if duration else 0
            )
            if sz > best_audio_bytes:
                best_audio_bytes = sz

    height_map = {}
    for f in formats:
        h = f.get("height")
        vcodec = f.get("vcodec") or "none"
        if not h or vcodec == "none" or h < 144:
            continue
        std_h = int(h)
        sz = f.get("filesize") or f.get("filesize_approx") or (
            (f.get("tbr") or 0) * 1000 / 8 * duration if duration else 0
        )
        total_est = (sz or 0) + (best_audio_bytes if f.get("acodec") in (None, "none") else 0)
        is_avc = str(vcodec).startswith("avc")
        prev = height_map.get(std_h)
        if not prev or (is_avc and not prev["isAvc"]) or (total_est > prev["approxBytes"] and is_avc == prev["isAvc"]):
            height_map[std_h] = {
                "height": std_h,
                "label": f"{std_h}p" + (" (4K)" if std_h >= 2160 else " (2K)" if std_h >= 1440 else " (Full HD)" if std_h == 1080 else " (HD)" if std_h == 720 else ""),
                "approxBytes": int(total_est),
                "approxText": fmt_bytes(total_est),
                "isAvc": is_avc,
            }

    heights = sorted(height_map.values(), key=lambda x: x["height"], reverse=True)
    send_msg({
        "type": "probe_result",
        "ok": True,
        "videoId": info.get("id") or "",
        "title": info.get("title") or "",
        "duration": int(duration),
        "heights": heights,
        "audioBytes": {
            "320": fmt_bytes(320 * 1000 / 8 * duration) if duration else "",
            "192": fmt_bytes(192 * 1000 / 8 * duration) if duration else "",
            "128": fmt_bytes(128 * 1000 / 8 * duration) if duration else "",
        },
    })


def handle_download(req: dict) -> None:
    import yt_dlp

    url = req.get("url", "")
    fmt = (req.get("format") or "mp4").lower()
    quality = str(req.get("quality") or ("1080" if fmt == "mp4" else "320")).strip()
    compat_h264 = bool(req.get("compatH264", True))
    job_id = req.get("jobId", "")

    ffmpeg_exe = get_ffmpeg_exe()
    if not ffmpeg_exe:
        send_msg({"type": "error", "jobId": job_id, "error": "FFmpeg não encontrado no host local."})
        return

    dl_dir = get_downloads_dir()
    quality_tag = f"{quality}k" if fmt == "mp3" else ("max" if quality == "best" else f"{quality}p")
    outtmpl = str(dl_dir / f"%(title).110B [%(id)s - {quality_tag}].%(ext)s")

    last_emit = [0.0]
    final_files = []

    def progress_hook(d):
        status = d.get("status")
        now = time.monotonic()
        if status == "downloading":
            if now - last_emit[0] < 0.25:
                return
            last_emit[0] = now
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            done = d.get("downloaded_bytes") or 0
            pct = min(99, int(round(done * 100 / total))) if total > 0 else 0
            spd = d.get("speed") or 0
            eta = d.get("eta") or 0
            spd_txt = f"{fmt_bytes(spd)}/s" if spd else ""
            eta_txt = f"{int(eta // 60):02d}:{int(eta % 60):02d}" if eta else ""
            send_msg({
                "type": "progress",
                "jobId": job_id,
                "stage": "downloading",
                "percent": pct,
                "speed": spd_txt,
                "eta": eta_txt,
            })
        elif status == "finished":
            last_emit[0] = now
            fn = d.get("filename")
            if fn:
                final_files.append(fn)
            send_msg({
                "type": "progress",
                "jobId": job_id,
                "stage": "converting",
                "percent": 98,
                "speed": "",
                "eta": "",
            })

    def postprocessor_hook(d):
        if d.get("status") == "finished":
            fp = d.get("info_dict", {}).get("filepath")
            if fp:
                final_files.append(fp)

    ydl_opts = {
        "outtmpl": outtmpl,
        "windowsfilenames": True,
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
        "overwrites": True,
        "ffmpeg_location": ffmpeg_exe,
        "js_runtimes": get_js_runtimes(),
        "concurrent_fragment_downloads": 4,
        "retries": 3,
        "fragment_retries": 3,
        "logger": SilentLogger(),
        "progress_hooks": [progress_hook],
        "postprocessor_hooks": [postprocessor_hook],
    }

    if fmt == "mp3":
        q_num = re.sub(r"\D", "", quality) or "320"
        ydl_opts["format"] = "bestaudio/best"
        ydl_opts["postprocessors"] = [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": q_num,
            },
            {
                "key": "FFmpegMetadata",
                "add_metadata": True,
            },
        ]
    else:
        if quality == "best" or not quality.isdigit():
            h_flt = ""
        else:
            h_flt = f"[height<={int(quality)}]"
        if compat_h264:
            ydl_opts["format"] = (
                f"bestvideo{h_flt}[vcodec^=avc1]+bestaudio[acodec^=mp4a]/"
                f"bestvideo{h_flt}[ext=mp4]+bestaudio[ext=m4a]/"
                f"bestvideo{h_flt}+bestaudio/best{h_flt}/best"
            )
        else:
            ydl_opts["format"] = f"bestvideo{h_flt}+bestaudio/best{h_flt}/best"
        ydl_opts["merge_output_format"] = "mp4"

    send_msg({"type": "progress", "jobId": job_id, "stage": "preparing", "percent": 2, "speed": "", "eta": ""})

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        expected_base = Path(ydl.prepare_filename(info)).with_suffix(f".{fmt}")

    resolved_path = None
    candidates = [expected_base] + [Path(p).with_suffix(f".{fmt}") for p in reversed(final_files)] + [Path(p) for p in reversed(final_files)]
    for cand in candidates:
        if cand.exists() and cand.is_file():
            resolved_path = cand
            break

    size_bytes = resolved_path.stat().st_size if resolved_path else 0
    send_msg({
        "type": "done",
        "ok": True,
        "jobId": job_id,
        "filePath": str(resolved_path or expected_base),
        "filename": (resolved_path or expected_base).name,
        "sizeBytes": size_bytes,
        "sizeText": fmt_bytes(size_bytes),
    })


def find_miktex_bin(name: str = "pdflatex"):
    exe = shutil.which(name)
    if exe and os.path.exists(exe):
        return exe
    if os.name == "nt":
        local_app = os.environ.get("LOCALAPPDATA", "")
        cand = Path(local_app) / "Programs" / "MiKTeX" / "miktex" / "bin" / "x64" / f"{name}.exe"
        if cand.exists():
            return str(cand)
    return None


UNICODE_LATEX_MAP = {
    0x2200: r"\forall", 0x2203: r"\exists", 0x2204: r"\nexists",
    0x22A2: r"\vdash", 0x22A8: r"\models", 0x22AC: r"\nvdash", 0x22AD: r"\nvDash",
    0x22A9: r"\Vdash", 0x22AE: r"\nVdash",
    0x00AC: r"\neg", 0x2227: r"\land", 0x2228: r"\lor",
    0x2192: r"\rightarrow", 0x2194: r"\leftrightarrow", 0x21D2: r"\Rightarrow", 0x21D4: r"\Leftrightarrow",
    0x25A1: r"\Box", 0x25C7: r"\Diamond",
    0x2208: r"\in", 0x2209: r"\notin", 0x2282: r"\subset", 0x2286: r"\subseteq",
    0x222A: r"\cup", 0x2229: r"\cap", 0x2205: r"\emptyset",
    0x211D: r"\mathbb{R}", 0x2115: r"\mathbb{N}", 0x2124: r"\mathbb{Z}", 0x211A: r"\mathbb{Q}", 0x2102: r"\mathbb{C}",
    0x2211: r"\sum", 0x220F: r"\prod", 0x222B: r"\int", 0x2202: r"\partial", 0x2207: r"\nabla", 0x221E: r"\infty",
    0x2248: r"\approx", 0x2261: r"\equiv", 0x2260: r"\neq", 0x2264: r"\leq", 0x2265: r"\geq",
    0x00B7: r"\cdot", 0x00D7: r"\times", 0x00B1: r"\pm", 0x22A4: r"\top", 0x22A5: r"\bot",
    0x2234: r"\therefore", 0x2235: r"\because",
    0x27E6: r"\llbracket", 0x27E7: r"\rrbracket", 0x231C: r"\ulcorner", 0x231D: r"\urcorner",
    0x21A6: r"\mapsto", 0x21AA: r"\hookrightarrow", 0x21A0: r"\twoheadrightarrow",
    0x2295: r"\oplus", 0x2297: r"\otimes", 0x2AAF: r"\preceq", 0x2AB0: r"\succeq",
    0x2245: r"\cong", 0x225C: r"\triangleq",
    0x03B1: r"\alpha", 0x03B2: r"\beta", 0x03B3: r"\gamma", 0x03B4: r"\delta", 0x03B5: r"\varepsilon",
    0x03B6: r"\zeta", 0x03B7: r"\eta", 0x03B8: r"\theta", 0x03B9: r"\iota", 0x03BA: r"\kappa",
    0x03BB: r"\lambda", 0x03BC: r"\mu", 0x03BD: r"\nu", 0x03BE: r"\xi", 0x03C0: r"\pi",
    0x03C1: r"\rho", 0x03C3: r"\sigma", 0x03C4: r"\tau", 0x03C5: r"\upsilon", 0x03C6: r"\varphi",
    0x03C7: r"\chi", 0x03C8: r"\psi", 0x03C9: r"\omega",
    0x0393: r"\Gamma", 0x0394: r"\Delta", 0x0398: r"\Theta", 0x039B: r"\Lambda",
    0x039E: r"\Xi", 0x03A0: r"\Pi", 0x03A3: r"\Sigma", 0x03A6: r"\Phi", 0x03A8: r"\Psi", 0x03A9: r"\Omega",
}

UNICODE_LATEX_DECLS = "\n".join(
    rf"\DeclareUnicodeCharacter{{{cp:04X}}}{{\ensuremath{{{cmd}}}}}"
    for cp, cmd in UNICODE_LATEX_MAP.items()
)

TOP_LEVEL_ENVS_RE = re.compile(
    r"\\begin\{(?:prooftree|ebproof|tikzpicture|tikzcd|forest|align\*?|gather\*?|equation\*?|eqnarray\*?|tabular|enumerate|itemize)\}"
)
GRAPHIC_ENVS_RE = re.compile(r"\\begin\{(?:tikzpicture|tikzcd|forest)\}")


def build_latex_document(code: str, custom_preamble: str, color_hex: str) -> str:
    src = (code or "").strip()
    if "\\documentclass" in src:
        return src

    combined = f"{custom_preamble or ''}\n{src}"
    opt_pkgs = []
    if re.search(r"\\begin\{ebproof\}|\\hypo\b|\\infer\d", combined):
        opt_pkgs.append(r"\usepackage{ebproof}")
    if re.search(r"\\begin\{tikzpicture\}|\\tikz\b", combined):
        opt_pkgs.append(r"\usepackage{tikz}")
    if re.search(r"\\begin\{tikzcd\}", combined):
        opt_pkgs.append(r"\usepackage{tikz-cd}")
    if re.search(r"\\begin\{forest\}", combined):
        opt_pkgs.append(r"\usepackage{forest}")
    if re.search(r"\\textipa\b", combined):
        opt_pkgs.append(r"\usepackage{tipa}")
    if re.search(r"bbding", combined):
        opt_pkgs.append(r"\usepackage{bbding}")

    use_varwidth = bool(TOP_LEVEL_ENVS_RE.search(src)) and not GRAPHIC_ENVS_RE.search(src)
    doc_cls = r"\documentclass[varwidth=60cm,border=8pt]{standalone}" if use_varwidth else r"\documentclass[border=8pt]{standalone}"

    is_raw_body = bool(
        TOP_LEVEL_ENVS_RE.search(src)
        or src.startswith("$")
        or src.startswith(r"\[")
        or src.startswith(r"\(")
    )
    body = src if is_raw_body else f"$\\displaystyle {src}$"

    return "\n".join([
        doc_cls,
        r"\usepackage[utf8]{inputenc}",
        r"\usepackage[T1]{fontenc}",
        r"\usepackage{amsmath,amssymb,amsfonts,mathtools,amsthm}",
        r"\usepackage{stmaryrd,mathrsfs,dsfont,bm,wasysym,latexsym,cancel,xcolor,bussproofs}",
        *opt_pkgs,
        UNICODE_LATEX_DECLS,
        r"\providecommand{\strictif}{\mathrel{\strictfi}}",
        r"\providecommand{\boxright}{\mathrel{\Box\!\!\rightarrow}}",
        r"\providecommand{\diamondright}{\mathrel{\Diamond\!\!\rightarrow}}",
        r"\providecommand{\gnum}[1]{\ulcorner #1 \urcorner}",
        r"\providecommand{\corner}[1]{\ulcorner #1 \urcorner}",
        r"\providecommand{\den}[1]{\llbracket #1 \rrbracket}",
        r"\providecommand{\proves}{\vdash}",
        r"\providecommand{\nproves}{\nvdash}",
        r"\providecommand{\entails}{\models}",
        r"\providecommand{\nentails}{\nvDash}",
        r"\providecommand{\forces}{\Vdash}",
        r"\providecommand{\nforces}{\nVdash}",
        r"\providecommand{\nec}{\Box}",
        r"\providecommand{\poss}{\Diamond}",
        r"\providecommand{\imp}{\rightarrow}",
        r"\providecommand{\biimp}{\leftrightarrow}",
        r"\providecommand{\defeq}{\triangleq}",
        r"\providecommand{\contradiction}{\lightning}",
        f"\\definecolor{{athenaink}}{{HTML}}{{{color_hex}}}",
        custom_preamble or "",
        r"\begin{document}",
        rf"{{\color{{athenaink}} {body}}}",
        r"\end{document}",
        "",
    ])


def extract_latex_error(log_text: str, stdout_text: str) -> str:
    combined = f"{log_text or ''}\n{stdout_text or ''}"
    lines = combined.splitlines()
    errs = []
    for i, ln in enumerate(lines):
        if ln.startswith("! "):
            errs.append(ln.strip())
            for j in range(i + 1, min(len(lines), i + 4)):
                nxt = lines[j].strip()
                if nxt.startswith("l."):
                    errs.append(nxt)
                    break
            if len(errs) >= 4:
                break
    if errs:
        return " | ".join(errs)[:280]
    return "Erro de compilação LaTeX (verifique a sintaxe ou os pacotes)."


def render_pdf_to_png_bytes(pdf_path: Path, dpi: int):
    import fitz
    from PIL import Image

    doc = fitz.open(str(pdf_path))
    try:
        page = doc[0]
        pix = page.get_pixmap(dpi=dpi, alpha=True)
        img = Image.frombytes("RGBA", [pix.width, pix.height], pix.samples)
    finally:
        doc.close()

    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    pad = max(14, int(dpi * 0.06))
    out_img = Image.new("RGBA", (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    out_img.paste(img, (pad, pad), img)

    buf = io.BytesIO()
    out_img.save(buf, format="PNG", optimize=True)
    return buf.getvalue(), out_img.width, out_img.height


def handle_render_latex(req: dict) -> None:
    t0 = time.monotonic()
    code = (req.get("code") or "").strip()
    if not code:
        send_msg({"type": "latex_result", "ok": False, "error": "Digite uma fórmula LaTeX."})
        return

    pdflatex_exe = find_miktex_bin("pdflatex")
    if not pdflatex_exe:
        send_msg({"type": "latex_result", "ok": False, "error": "MiKTeX (pdflatex.exe) não encontrado no sistema."})
        return

    color_raw = str(req.get("color") or "white").strip().lower()
    color_map = {"white": "FFFFFF", "black": "111318", "gold": "D4A853"}
    if color_raw in color_map:
        color_hex = color_map[color_raw]
    elif re.fullmatch(r"#?[0-9a-f]{6}", color_raw):
        color_hex = color_raw.lstrip("#").upper()
    else:
        color_hex = "FFFFFF"

    scale = max(1, min(4, int(req.get("scale") or 3)))
    dpi = {1: 144, 2: 240, 3: 360, 4: 480}[scale]
    preamble = (req.get("preamble") or "").strip()
    force = bool(req.get("force", False))

    cache_dir = Path(tempfile.gettempdir()) / "athena_latex_cache"
    cache_dir.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha256(f"{code}\0{preamble}\0{color_hex}\0{dpi}".encode("utf-8")).hexdigest()[:24]
    cache_png = cache_dir / f"{key}.png"

    if not force and cache_png.exists():
        png_bytes = cache_png.read_bytes()
        if len(png_bytes) > 0:
            from PIL import Image
            with Image.open(io.BytesIO(png_bytes)) as im:
                w, h = im.size
            b64 = base64.b64encode(png_bytes).decode("ascii")
            send_msg({
                "type": "latex_result",
                "ok": True,
                "pngDataUrl": f"data:image/png;base64,{b64}",
                "width": w,
                "height": h,
                "cached": True,
                "elapsedMs": int((time.monotonic() - t0) * 1000),
            })
            return

    tex_src = build_latex_document(code, preamble, color_hex)
    with tempfile.TemporaryDirectory(prefix="athena_tex_") as tmp_dir:
        tmp_path = Path(tmp_dir)
        tex_file = tmp_path / "formula.tex"
        tex_file.write_text(tex_src, encoding="utf-8")

        creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if os.name == "nt" else 0
        proc = subprocess.run(
            [
                pdflatex_exe,
                "-interaction=nonstopmode",
                "-halt-on-error",
                "-no-shell-escape",
                "-output-directory",
                str(tmp_path),
                str(tex_file),
            ],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=25,
            creationflags=creation_flags,
        )

        pdf_file = tmp_path / "formula.pdf"
        if proc.returncode != 0 or not pdf_file.exists():
            log_file = tmp_path / "formula.log"
            log_txt = log_file.read_text(encoding="utf-8", errors="replace") if log_file.exists() else ""
            err_msg = extract_latex_error(log_txt, proc.stdout)
            send_msg({"type": "latex_result", "ok": False, "error": err_msg})
            return

        png_bytes, w, h = render_pdf_to_png_bytes(pdf_file, dpi)
        b64 = base64.b64encode(png_bytes).decode("ascii")
        # Guard Native Messaging 1 MB message limit
        for fallback_dpi in (200, 150):
            if len(b64) <= 700_000:
                break
            png_bytes, w, h = render_pdf_to_png_bytes(pdf_file, fallback_dpi)
            b64 = base64.b64encode(png_bytes).decode("ascii")

    cache_png.write_bytes(png_bytes)
    try:
        cached_files = sorted(cache_dir.glob("*.png"), key=lambda p: p.stat().st_mtime)
        for old_file in cached_files[:-60]:
            old_file.unlink(missing_ok=True)
    except OSError:
        pass

    send_msg({
        "type": "latex_result",
        "ok": True,
        "pngDataUrl": f"data:image/png;base64,{b64}",
        "width": w,
        "height": h,
        "cached": False,
        "elapsedMs": int((time.monotonic() - t0) * 1000),
    })


def main():
    # NOTE: sys is needed above for msvcrt.setmode, ensure imported cleanly at top in actual runtime
    while True:
        req = read_msg()
        if req is None:
            break
        action = req.get("action")
        job_id = req.get("jobId", "")
        try:
            if action == "ping":
                import yt_dlp
                send_msg({
                    "type": "pong",
                    "ok": True,
                    "ytdlpVersion": getattr(yt_dlp.version, "__version__", ""),
                    "ffmpegOk": bool(get_ffmpeg_exe()),
                    "downloadsDir": str(get_downloads_dir()),
                })
            elif action == "probe":
                handle_probe(req.get("url", ""))
            elif action == "download":
                handle_download(req)
            elif action == "open_folder":
                fp = Path(req.get("filePath") or "").resolve()
                if os.name == "nt":
                    if fp.is_file():
                        subprocess.Popen(["explorer", "/select,", str(fp)])
                    else:
                        subprocess.Popen(["explorer", str(get_downloads_dir())])
                else:
                    directory = fp.parent if fp.is_file() else get_downloads_dir()
                    opener = "open" if sys.platform == "darwin" else "xdg-open"
                    subprocess.Popen(
                        [opener, str(directory)],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        stdin=subprocess.DEVNULL,
                    )
                send_msg({"type": "open_folder_result", "ok": True})
            elif action == "latex_status":
                fitz_ok = False
                try:
                    import fitz  # noqa: F401
                    fitz_ok = True
                except Exception:
                    pass
                send_msg({
                    "type": "latex_status",
                    "ok": True,
                    "pdflatex": bool(find_miktex_bin("pdflatex")),
                    "xelatex": bool(find_miktex_bin("xelatex")),
                    "fitz": fitz_ok,
                })
            elif action == "render_latex":
                handle_render_latex(req)
            else:
                send_msg({"type": "error", "jobId": job_id, "error": f"Ação desconhecida: {action}"})
        except Exception as exc:
            send_msg({"type": "error", "jobId": job_id, "error": str(exc)[:300]})


if __name__ == "__main__":
    main()
