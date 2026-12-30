/* Dual-Engine Offline LaTeX Studio (MathJax 3 Vector SVG + Local MiKTeX PNG) */
window.AthenaLatex = (() => {
  const INK_COLORS = {
    white: "#ffffff",
    black: "#111318",
    gold: "#d4a853"
  };

  const PRESETS = [
    {
      label: "Modal (Kripke)",
      engine: "mathjax",
      code: "\\mathcal{M}, w \\Vdash \\Box \\varphi \\iff \\forall v\\,(wRv \\to \\mathcal{M}, v \\Vdash \\varphi)"
    },
    {
      label: "Dedução (Prooftree)",
      engine: "mathjax",
      code: "\\begin{prooftree}\n\\AxiomC{$\\Gamma \\vdash A \\to B$}\n\\AxiomC{$\\Gamma \\vdash A$}\n\\BinaryInfC{$\\Gamma \\vdash B$}\n\\end{prooftree}"
    },
    {
      label: "Contrafactual (Lewis)",
      engine: "mathjax",
      code: "\\llbracket \\varphi \\boxright \\psi \\rrbracket^w = 1 \\iff \\forall v \\in \\min_{\\preceq_w}(\\llbracket \\varphi \\rrbracket),\\; v \\in \\llbracket \\psi \\rrbracket"
    },
    {
      label: "Letras & Fontes",
      engine: "mathjax",
      code: "\\mathbb{R},\\; \\mathfrak{A},\\; \\mathscr{L},\\; \\mathcal{P}(X),\\; \\mathsf{IPC},\\; \\bm{\\alpha\\beta\\Gamma\\Omega}"
    },
    {
      label: "Casos & Cálculo",
      engine: "mathjax",
      code: "f(x) = \\begin{cases} \\dfrac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}, & x \\in \\mathbb{R} \\\\[6pt] 0, & \\text{c.c.} \\end{cases}"
    },
    {
      label: "Diagrama (tikz-cd)",
      engine: "miktex",
      code: "\\begin{tikzcd}[row sep=large, column sep=large]\nA \\arrow[r, \"f\"] \\arrow[d, \"g\"'] & B \\arrow[d, \"h\"] \\\\\nC \\arrow[r, \"k\"'] & D\n\\end{tikzcd}"
    }
  ];

  const EXTENDED_SYMBOLS = [
    "∀", "∃", "∄", "⊢", "⊨", "⊬", "⊭", "⊩", "¬", "∧", "∨", "⊕",
    "→", "↔", "⇒", "⇔", "□", "◇", "□→", "◇→", "⥽", "⟦", "⟧", "⌜",
    "⌝", "⊤", "⊥", "∴", "∵", "∈", "∉", "⊂", "⊆", "∪", "∩", "∅",
    "ℝ", "ℕ", "ℤ", "ℚ", "ℂ", "∑", "∏", "∫", "∂", "∇", "∞", "≈",
    "≡", "≜", "≠", "≤", "≥", "⪯", "α", "β", "γ", "δ", "ε", "θ",
    "λ", "μ", "π", "σ", "φ", "ψ", "ω", "Γ", "Δ", "Σ", "Φ", "Ω"
  ];

  const miktexCache = new Map();
  const MIKTEX_ONLY_RE = /\\begin\{(?:tikzcd|tikzpicture|forest|ebproof)\}|\\tikz\b|\\textipa\b|\\documentclass\b/;

  function preprocessLatex(raw) {
    let s = (raw || "").trim();
    if (!s) return "";
    if (s.startsWith("$$") && s.endsWith("$$") && s.length > 4) {
      s = s.slice(2, -2).trim();
    } else if (s.startsWith("\\[") && s.endsWith("\\]") && s.length > 4) {
      s = s.slice(2, -2).trim();
    }
    return s;
  }

  function needsMiKTeX(raw) {
    return MIKTEX_ONLY_RE.test(raw || "");
  }

  function applySvgInk(svg, hex) {
    svg.style.color = hex;
    svg.querySelectorAll("[fill='currentColor']").forEach((el) => el.setAttribute("fill", hex));
    svg.querySelectorAll("[stroke='currentColor']").forEach((el) => el.setAttribute("stroke", hex));
  }

  function renderMathJax(rawLatex, inkColor = "white") {
    const expr = preprocessLatex(rawLatex);
    if (!expr) {
      return { ok: true, empty: true, container: null, svg: null, hasError: false, errorText: "" };
    }
    if (!window.MathJax || typeof window.MathJax.tex2svg !== "function") {
      return {
        ok: false,
        empty: false,
        container: null,
        svg: null,
        hasError: true,
        errorText: "Motor MathJax ainda carregando..."
      };
    }

    const hex = INK_COLORS[inkColor] || INK_COLORS.white;
    const container = window.MathJax.tex2svg(expr, { display: true });
    const svg = container.querySelector("svg");
    const merrors = Array.from(container.querySelectorAll('[data-mml-node="merror"]'));
    const errorText = merrors
      .map((el) => (el.getAttribute("title") || el.textContent || "").trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");

    if (svg) {
      svg.style.maxWidth = "100%";
      svg.style.height = "auto";
      applySvgInk(svg, hex);
    }

    return {
      ok: merrors.length === 0,
      empty: false,
      container,
      svg,
      hasError: merrors.length > 0,
      errorText
    };
  }

  function serializeColoredSvg(svgEl, inkColor = "white") {
    const hex = INK_COLORS[inkColor] || INK_COLORS.white;
    const clone = svgEl.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");

    const vbAttr = clone.getAttribute("viewBox");
    let minX = 0;
    let minY = -750;
    let vbW = 1000;
    let vbH = 1000;
    if (vbAttr) {
      const parts = vbAttr.trim().split(/[\s,]+/).map(Number);
      if (parts.length === 4 && parts.every(Number.isFinite)) {
        [minX, minY, vbW, vbH] = parts;
      }
    }

    const pad = 260;
    const newMinX = minX - pad;
    const newMinY = minY - pad;
    const newW = Math.max(200, vbW + pad * 2);
    const newH = Math.max(200, vbH + pad * 2);
    clone.setAttribute("viewBox", `${newMinX} ${newMinY} ${newW} ${newH}`);

    let svgText = new XMLSerializer().serializeToString(clone);
    svgText = svgText.replace(/currentColor/g, hex);
    return { svgText, newW, newH, hex };
  }

  async function svgToPngCanvas(svgEl, inkColor = "white", scale = 3) {
    const { svgText, newW, newH, hex } = serializeColoredSvg(svgEl, inkColor);
    const pxPerUnit = (32 / 1000) * Math.max(1, Math.min(4, Number(scale) || 3));
    let outW = Math.max(64, Math.ceil(newW * pxPerUnit));
    let outH = Math.max(64, Math.ceil(newH * pxPerUnit));
    const maxDim = 3600;
    if (outW > maxDim || outH > maxDim) {
      const ratio = maxDim / Math.max(outW, outH);
      outW = Math.round(outW * ratio);
      outH = Math.round(outH * ratio);
    }

    const exportSvg = svgText.replace(
      /<svg\b([^>]*)>/i,
      (m, attrs) => {
        const cleaned = attrs
          .replace(/\s+(?:width|height)="[^"]*"/gi, "")
          .replace(/\s+style="[^"]*"/gi, "");
        return `<svg${cleaned} width="${outW}" height="${outH}" style="color:${hex};">`;
      }
    );

    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(exportSvg)}`;
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Falha ao rasterizar SVG para PNG."));
      img.src = dataUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    return {
      canvas,
      blob,
      pngDataUrl: canvas.toDataURL("image/png"),
      svgText: exportSvg,
      width: outW,
      height: outH
    };
  }

  async function renderMiKTeX({ code, preamble = "", color = "white", scale = 3, force = false }) {
    const key = `${code}\0${preamble}\0${color}\0${scale}`;
    if (!force && miktexCache.has(key)) {
      return { ...miktexCache.get(key), cached: true };
    }
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      return { ok: false, hostMissing: true, error: "Abra via extensão instalada no navegador." };
    }
    const resp = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "ATHENA_LATEX_RENDER", code, preamble, color, scale, force },
        (r) => {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(r || { ok: false, error: "Sem resposta do host MiKTeX." });
        }
      );
    });
    if (resp?.ok) {
      if (miktexCache.size >= 30) {
        const oldestKey = miktexCache.keys().next().value;
        miktexCache.delete(oldestKey);
      }
      miktexCache.set(key, resp);
    }
    return resp;
  }

  async function checkMiKTeXStatus() {
    if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      return { ok: false, hostMissing: true };
    }
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: "ATHENA_LATEX_STATUS" }, (r) => {
        if (chrome.runtime.lastError) {
          resolve({ ok: false, hostMissing: true, error: chrome.runtime.lastError.message });
          return;
        }
        resolve(r || { ok: false });
      });
    });
  }

  return {
    INK_COLORS,
    PRESETS,
    EXTENDED_SYMBOLS,
    needsMiKTeX,
    renderMathJax,
    serializeColoredSvg,
    svgToPngCanvas,
    renderMiKTeX,
    checkMiKTeXStatus
  };
})();
