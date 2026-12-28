/* Athena Estudo — 73-Book Polyglot Bible Engine (Clementine Vulgate, Ave Maria, LXX Rahlfs + Nestle 1904, WLC Hebrew) */
window.AthenaBibleEngine = (function () {
  let metaCache = null;
  let vulgCache = null;
  let avmCache = null;
  let grcCache = null;
  let hebCache = null;

  function dataUrl(path) {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }

  function fold(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f\u0591-\u05c7]/g, "")
      .replace(/æ/g, "ae")
      .replace(/œ/g, "oe");
  }

  async function ensureLoaded() {
    if (!metaCache) {
      metaCache = await (await fetch(dataUrl("data/bible/bible_meta.json"))).json();
    }
    if (!vulgCache || !avmCache || !grcCache || !hebCache) {
      const [v, a, g, h] = await Promise.all([
        fetch(dataUrl("data/bible/bible_vulg.json")).then((r) => r.json()),
        fetch(dataUrl("data/bible/bible_avm.json")).then((r) => r.json()),
        fetch(dataUrl("data/bible/bible_grc.json")).then((r) => r.json()),
        fetch(dataUrl("data/bible/bible_heb.json")).then((r) => r.json())
      ]);
      vulgCache = v;
      avmCache = a;
      grcCache = g;
      hebCache = h;
    }
    return { meta: metaCache, vulg: vulgCache, avm: avmCache, grc: grcCache, heb: hebCache };
  }

  async function getChapter(bookIdx, chapterOneBased) {
    const { meta, vulg, avm, grc, heb } = await ensureLoaded();
    const b = meta[bookIdx] || meta[0];
    const cIdx = Math.max(0, chapterOneBased - 1);
    const vList = vulg[b.idx]?.[cIdx] || [];
    const aList = avm[b.idx]?.[cIdx] || [];
    const gList = grc[b.idx]?.[cIdx] || [];
    const hList = heb[b.idx]?.[cIdx] || [];
    const total = Math.max(vList.length, aList.length, gList.length, hList.length);
    const verses = [];
    for (let i = 0; i < total; i++) {
      verses.push({
        num: i + 1,
        la: vList[i] || "",
        pt: aList[i] || "",
        grc: gList[i] || "",
        heb: hList[i] || ""
      });
    }
    return {
      book: b,
      chapter: cIdx + 1,
      hasHebrew: Boolean(heb[b.idx] && heb[b.idx].length),
      verses
    };
  }

  const ABBREV_TO_USFX = {
    gn: "GEN", ex: "EXO", lv: "LEV", nm: "NUM", dt: "DEU", js: "JOS", jz: "JDG", rt: "RUT",
    "1sm": "1SA", "2sm": "2SA", "1rs": "1KI", "2rs": "2KI", "1cr": "1CH", "2cr": "2CH",
    esd: "EZR", ne: "NEH", tb: "TOB", jdt: "JDT", est: "EST", jo: "JHN", jb: "JOB",
    sl: "PSA", ps: "PSA", "1mc": "1MA", "2mc": "2MA", pr: "PRO", pv: "PRO", ec: "ECC", ecl: "ECC",
    ct: "SNG", sb: "WIS", eclo: "SIR", is: "ISA", jr: "JER", lm: "LAM", br: "BAR",
    ez: "EZK", dn: "DAN", os: "HOS", jl: "JOL", am: "AMO", ab: "OBA", jn: "JON",
    mq: "MIC", na: "NAM", hab: "HAB", sf: "ZEP", ag: "HAG", zc: "ZEC", ml: "MAL",
    mt: "MAT", mc: "MRK", lc: "LUK", at: "ACT", rm: "ROM", "1cor": "1CO", "2cor": "2CO",
    gl: "GAL", ef: "EPH", fl: "PHP", fp: "PHP", cl: "COL", "1ts": "1TH", "2ts": "2TH",
    "1tm": "1TI", "2tm": "2TI", tt: "TIT", fm: "PHM", hb: "HEB", tg: "JAS",
    "1pd": "1PE", "2pd": "2PE", "1pe": "1PE", "2pe": "2PE",
    "1jo": "1JN", "2jo": "2JN", "3jo": "3JN", jd: "JUD", ap: "REV"
  };

  function parseReference(raw, meta) {
    const m = raw.trim().match(/^(\d?\s*[A-Za-zÀ-ÿ\.]+)\s+(\d+)(?:[,:\.](\d+))?$/);
    if (!m) return null;
    const bookQ = fold(m[1].replace(/\./g, "").replace(/\s+/g, ""));
    const chap = Number.parseInt(m[2], 10);
    const verse = m[3] ? Number.parseInt(m[3], 10) : null;
    const mappedId = ABBREV_TO_USFX[bookQ];
    const found = mappedId
      ? meta.find((b) => b.id === mappedId)
      : meta.find((b) => {
          const pt = fold(b.pt).replace(/\s+/g, "");
          const la = fold(b.la).replace(/\s+/g, "");
          const id = fold(b.id);
          return id === bookQ || pt.startsWith(bookQ) || la.startsWith(bookQ);
        });
    if (!found) return null;
    const safeChap = Math.min(Math.max(1, chap), found.ch || 1);
    return { bookIdx: found.idx, chapter: safeChap, verse };
  }

  async function search(rawQuery, activeCols = ["la", "pt", "grc", "heb"]) {
    const q = (rawQuery || "").trim();
    const { meta, vulg, avm, grc, heb } = await ensureLoaded();
    if (!q) return { ref: null, hits: [] };

    const ref = parseReference(q, meta);
    if (ref) return { ref, hits: [] };

    const fq = fold(q);
    const checkLa = activeCols.includes("la");
    const checkPt = activeCols.includes("pt");
    const checkGrc = activeCols.includes("grc");
    const checkHeb = activeCols.includes("heb");

    const hits = [];
    for (const b of meta) {
      const chCount = Math.max(
        (vulg[b.idx] || []).length,
        (avm[b.idx] || []).length,
        (grc[b.idx] || []).length,
        (heb[b.idx] || []).length
      );
      for (let c = 0; c < chCount; c++) {
        const vArr = vulg[b.idx]?.[c] || [];
        const aArr = avm[b.idx]?.[c] || [];
        const gArr = grc[b.idx]?.[c] || [];
        const hArr = heb[b.idx]?.[c] || [];
        const vMax = Math.max(vArr.length, aArr.length, gArr.length, hArr.length);
        for (let v = 0; v < vMax; v++) {
          const la = vArr[v] || "";
          const pt = aArr[v] || "";
          const g = gArr[v] || "";
          const h = hArr[v] || "";
          const matched =
            (checkLa && fold(la).includes(fq)) ||
            (checkPt && fold(pt).includes(fq)) ||
            (checkGrc && fold(g).includes(fq)) ||
            (checkHeb && fold(h).includes(fq));
          if (matched) {
            hits.push({
              bookIdx: b.idx,
              ptName: b.pt,
              laName: b.la,
              chapter: c + 1,
              verse: v + 1,
              la,
              pt,
              grc: g,
              heb: h
            });
            if (hits.length >= 60) return { ref: null, hits };
          }
        }
      }
    }
    return { ref: null, hits };
  }

  function transliterateGreekPt(text) {
    if (!text) return "";
    const C_MAP = {
      "β": "b", "γ": "g", "δ": "d", "ζ": "dz", "θ": "th", "κ": "k", "λ": "l",
      "μ": "m", "ν": "n", "ξ": "ks", "π": "p", "ρ": "r", "σ": "s", "ς": "s",
      "τ": "t", "φ": "f", "χ": "kh", "ψ": "ps"
    };
    const V_BASE = { "α": "a", "ε": "e", "η": "ê", "ι": "i", "ο": "o", "υ": "y", "ω": "ô" };
    const V_ACC = { "α": "á", "ε": "é", "η": "ê", "ι": "í", "ο": "ó", "υ": "ý", "ω": "ô" };

    return text
      .split(/\s+/)
      .map((word) => {
        const firstAlpha = word.match(/[A-Za-z\u0370-\u03ff\u1f00-\u1fff]/)?.[0] || "";
        const isCap = Boolean(firstAlpha && firstAlpha === firstAlpha.toUpperCase() && firstAlpha !== firstAlpha.toLowerCase());
        const nfd = word.toLowerCase().normalize("NFD");
        let out = "";
        let roughAtStart = false;

        // Parse into base chars + combining marks
        const chars = [];
        for (const ch of nfd) {
          if (/\p{Mn}/u.test(ch)) {
            if (chars.length) chars[chars.length - 1].marks.push(ch);
          } else {
            chars.push({ base: ch, marks: [] });
          }
        }

        for (let i = 0; i < chars.length; i++) {
          const cur = chars[i];
          const nxt = chars[i + 1];
          const hasRough = cur.marks.includes("\u0314");
          const hasStress =
            cur.marks.includes("\u0301") || cur.marks.includes("\u0300") || cur.marks.includes("\u0342");

          if (i === 0 && hasRough) roughAtStart = true;

          // Nasal gamma clusters
          if (cur.base === "γ" && nxt && ["γ", "κ", "χ", "ξ"].includes(nxt.base)) {
            out += "n";
            continue;
          }
          // Greek diphthongs
          if (cur.base in V_BASE && nxt && (nxt.base === "ι" || nxt.base === "υ") && !nxt.marks.includes("\u0308")) {
            const nxtStress =
              nxt.marks.includes("\u0301") || nxt.marks.includes("\u0300") || nxt.marks.includes("\u0342");
            if (nxt.marks.includes("\u0314") && i === 0) roughAtStart = true;
            const pair = cur.base + nxt.base;
            if (pair === "ου") out += nxtStress || hasStress ? "ú" : "u";
            else if (pair === "αυ") out += nxtStress || hasStress ? "áu" : "au";
            else if (pair === "ευ" || pair === "ηυ") out += nxtStress || hasStress ? "éu" : "eu";
            else if (pair === "αι") out += nxtStress || hasStress ? "ái" : "ai";
            else if (pair === "ει") out += nxtStress || hasStress ? "êi" : "ei";
            else if (pair === "οι") out += nxtStress || hasStress ? "ói" : "oi";
            else if (pair === "υι") out += nxtStress || hasStress ? "úi" : "ui";
            i++;
            continue;
          }

          if (cur.base in V_BASE) {
            out += hasStress ? V_ACC[cur.base] : V_BASE[cur.base];
          } else if (cur.base === "ρ" && hasRough) {
            out += "rh";
          } else if (cur.base in C_MAP) {
            out += C_MAP[cur.base];
          } else {
            out += cur.base;
          }
        }
        if (roughAtStart && !out.startsWith("rh")) out = "h" + out;
        if (isCap && out) out = out[0].toUpperCase() + out.slice(1);
        return out;
      })
      .join(" ");
  }

  function transliterateHebrewPt(text) {
    if (!text) return "";
    // Strip cantillation marks, meteg (\u05bd), rafe, paseq and convert sof-pasuq/maqaf
    const cleaned = text.replace(/[\u0591-\u05af\u05bd\u05bf\u05c0\u05c4\u05c5]/g, "").replace(/\u05c3/g, ".").replace(/\u05be/g, "-");

    return cleaned
      .split(/\s+/)
      .map((word) => {
        const bare = word.replace(/[\u05b0-\u05c7.,:;!?-]/g, "");
        if (bare === "יהוה") return "Adonai";

        // Group each consonant with its marks
        const units = [];
        for (const ch of word) {
          if (/[\u05b0-\u05bc\u05c1\u05c2\u05c7]/.test(ch)) {
            if (units.length) units[units.length - 1].marks.push(ch);
          } else {
            units.push({ c: ch, marks: [] });
          }
        }

        let out = "";
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          const nxt = units[i + 1];
          const m = u.marks;
          const hasDagesh = m.includes("\u05bc");

          // Mater lectionis vav: holam male (וֹ) or shureq (וּ)
          if (u.c === "ו" && m.includes("\u05b9") && i > 0) {
            out += "ô";
            continue;
          }
          if (u.c === "ו" && hasDagesh && m.length === 1 && i > 0) {
            out += "u";
            continue;
          }
          // Silent final he unless mappiq
          if (u.c === "ה" && i === units.length - 1 && m.length === 0) {
            continue;
          }
          // Silent mater lectionis yod after hiriq/tsere/segol
          if (u.c === "י" && m.length === 0 && i > 0 && (units[i - 1].marks.includes("\u05b4") || units[i - 1].marks.includes("\u05b5") || units[i - 1].marks.includes("\u05b6"))) {
            continue;
          }

          // Consonant mapping
          let cons = "";
          if (u.c === "א" || u.c === "ע") cons = "";
          else if (u.c === "ב") cons = hasDagesh ? "b" : "v";
          else if (u.c === "ג") cons = "g";
          else if (u.c === "ד") cons = "d";
          else if (u.c === "ה") cons = "h";
          else if (u.c === "ו") cons = "v";
          else if (u.c === "ז") cons = "z";
          else if (u.c === "ח") cons = "kh";
          else if (u.c === "ט") cons = "t";
          else if (u.c === "י") cons = "y";
          else if (u.c === "כ" || u.c === "ך") cons = hasDagesh ? "k" : "kh";
          else if (u.c === "ל") cons = "l";
          else if (u.c === "מ" || u.c === "ם") cons = "m";
          else if (u.c === "נ" || u.c === "ן") cons = "n";
          else if (u.c === "ס") cons = "s";
          else if (u.c === "פ" || u.c === "ף") cons = hasDagesh ? "p" : "f";
          else if (u.c === "צ" || u.c === "ץ") cons = "ts";
          else if (u.c === "ק") cons = "k";
          else if (u.c === "ר") cons = "r";
          else if (u.c === "ש") cons = m.includes("\u05c2") ? "s" : "sh";
          else if (u.c === "ת") cons = "t";
          else cons = u.c;

          // Vowel mapping
          let vow = "";
          if (m.includes("\u05b8")) vow = "á";
          else if (m.includes("\u05b7") || m.includes("\u05b2")) vow = "a";
          else if (m.includes("\u05b6")) vow = "é";
          else if (m.includes("\u05b1")) vow = "e";
          else if (m.includes("\u05b5")) vow = "ê";
          else if (m.includes("\u05b4")) vow = "i";
          else if (m.includes("\u05b9") || m.includes("\u05b3") || m.includes("\u05c7")) vow = "ô";
          else if (m.includes("\u05bb")) vow = "u";
          else if (m.includes("\u05b0")) {
            // Vocal sheva at word start or after another sheva
            const prevHasSheva = i > 0 && units[i - 1].marks.includes("\u05b0");
            vow = i === 0 || prevHasSheva ? "e" : "";
          }

          // Furtive patach on final ח / ע / ה
          if ((u.c === "ח" || u.c === "ע") && i === units.length - 1 && m.includes("\u05b7")) {
            out += "a" + cons;
            continue;
          }

          // Suppress doubled y if it looks like ii
          if (cons === "y" && vow === "" && nxt && nxt.c === "י") cons = "i";
          out += cons + vow;
        }
        return out;
      })
      .join(" ");
  }

  return { ensureLoaded, getChapter, search, transliterateGreekPt, transliterateHebrewPt };
})();
