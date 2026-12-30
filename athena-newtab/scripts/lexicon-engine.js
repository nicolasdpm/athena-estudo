/* Athena Estudo — Structured Scholastic & Philosophical PDF Lexicons Engine */
window.AthenaLexiconEngine = (function () {
  const PDF_DIR_KEY = "athena_lex_pdf_dir";
  let pdfBaseUriCache = "";
  let metaCache = null;
  let entriesCache = null;
  const pageCache = new Map();

  function normalizePdfBaseUri(rawInput) {
    let raw = String(rawInput || "").trim().replace(/^["']|["']$/g, "");
    if (!raw) return "";
    if (/^file:\/\//i.test(raw)) {
      return raw.endsWith("/") ? raw : `${raw}/`;
    }
    const slashed = raw.replace(/\\/g, "/").replace(/\/+$/, "");
    const encoded = slashed
      .split("/")
      .map((seg, i) => (i === 0 && /^[a-zA-Z]:$/.test(seg) ? seg : encodeURIComponent(seg)))
      .join("/");
    const prefix = encoded.startsWith("/") ? "file://" : "file:///";
    return `${prefix}${encoded}/`;
  }

  async function getPdfBaseUri() {
    if (pdfBaseUriCache) return pdfBaseUriCache;
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      const stored = await chrome.storage.local.get([PDF_DIR_KEY]).catch(() => ({}));
      if (stored?.[PDF_DIR_KEY]) {
        pdfBaseUriCache = normalizePdfBaseUri(stored[PDF_DIR_KEY]);
      }
    }
    return pdfBaseUriCache;
  }

  async function savePdfBaseUri(rawInput) {
    const uri = normalizePdfBaseUri(rawInput);
    if (!uri) return "";
    pdfBaseUriCache = uri;
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set({ [PDF_DIR_KEY]: uri }).catch(() => {});
    }
    return uri;
  }

  function foldLatin(str) {
    return (str || "")
      .toLowerCase()
      .replace(/\u017f/g, "s")
      .replace(/æ/g, "ae")
      .replace(/œ/g, "oe")
      .replace(/j/g, "i")
      .replace(/v/g, "u")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function dataUrl(path) {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }

  async function ensureCoreLoaded() {
    if (!metaCache) {
      const r = await fetch(dataUrl("data/lex_meta.json"));
      metaCache = await r.json();
    }
    if (!entriesCache) {
      const r = await fetch(dataUrl("data/lex_entries.json"));
      entriesCache = await r.json();
      entriesCache.forEach((e, idx) => {
        e._idx = idx;
        e._ft = foldLatin(e.t);
        e._fs = foldLatin(e.s);
      });
    }
    return { meta: metaCache, entries: entriesCache };
  }

  async function loadBookPages(bookId) {
    if (pageCache.has(bookId)) return pageCache.get(bookId);
    const r = await fetch(dataUrl(`data/lex_pages_${bookId}.json`));
    const pages = await r.json();
    pages.forEach((pg) => {
      pg._fx = foldLatin(pg.x);
    });
    pageCache.set(bookId, pages);
    return pages;
  }

  function makeExcerpt(text, foldedQuery) {
    const f = foldLatin(text);
    const pos = f.indexOf(foldedQuery);
    if (pos === -1) return text.slice(0, 380);
    const start = Math.max(0, pos - 110);
    const end = Math.min(text.length, pos + 300);
    return (start > 0 ? "… " : "") + text.slice(start, end).trim() + (end < text.length ? " …" : "");
  }

  async function getIndex(bookFilter = "all", filterText = "") {
    const { meta, entries } = await ensureCoreLoaded();
    const metaById = Object.fromEntries(meta.map((m) => [m.id, m]));
    const fq = foldLatin(filterText.trim());
    const out = [];
    for (const e of entries) {
      if (bookFilter !== "all" && e.b !== bookFilter) continue;
      if (fq && !e._ft.includes(fq)) continue;
      out.push({
        idx: e._idx,
        term: e.t,
        bookId: e.b,
        bookShort: metaById[e.b]?.short || e.b,
        file: metaById[e.b]?.file || "",
        page: e.p,
        excerpt: e.s
      });
      if (out.length >= 250) break;
    }
    return out;
  }

  async function search(rawQuery, bookFilter = "all", includeFullText = true) {
    const q = (rawQuery || "").trim();
    const { meta, entries } = await ensureCoreLoaded();
    if (!q) return { headwords: [], mentions: [], meta };

    const fq = foldLatin(q);
    const wordBoundary = new RegExp(`\\b${fq.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    const metaById = Object.fromEntries(meta.map((m) => [m.id, m]));

    const headwords = [];
    const bodyEntryMentions = [];

    for (const e of entries) {
      if (bookFilter !== "all" && e.b !== bookFilter) continue;

      let titleScore = 0;
      if (e._ft === fq) titleScore = 100;
      else if (e._ft.startsWith(fq)) titleScore = 80;
      else if (wordBoundary.test(e._ft)) titleScore = 60;
      else if (e._ft.includes(fq)) titleScore = 40;

      if (titleScore > 0) {
        headwords.push({
          kind: "headword",
          score: titleScore,
          term: e.t,
          bookId: e.b,
          bookShort: metaById[e.b]?.short || e.b,
          file: metaById[e.b]?.file || "",
          page: e.p,
          excerpt: e.s
        });
      } else if (e._fs.includes(fq)) {
        bodyEntryMentions.push({
          kind: "mention",
          score: wordBoundary.test(e._fs) ? 20 : 10,
          term: e.t,
          bookId: e.b,
          bookShort: metaById[e.b]?.short || e.b,
          file: metaById[e.b]?.file || "",
          page: e.p,
          excerpt: makeExcerpt(e.s, fq)
        });
      }
    }

    headwords.sort((a, b) => b.score - a.score || a.term.length - b.term.length || a.term.localeCompare(b.term));
    bodyEntryMentions.sort((a, b) => b.score - a.score || a.term.localeCompare(b.term));

    const pageMentions = [];
    if (includeFullText && fq.length >= 2) {
      const targetBooks = bookFilter === "all" ? meta.map((m) => m.id) : [bookFilter];
      const allBookPages = await Promise.all(targetBooks.map((id) => loadBookPages(id).then((pgs) => ({ id, pgs }))));
      for (const { id, pgs } of allBookPages) {
        const info = metaById[id];
        let countForBook = 0;
        for (const pg of pgs) {
          if (pg._fx.includes(fq)) {
            pageMentions.push({
              kind: "page",
              term: `${info.short} · p. ${pg.p}`,
              bookId: id,
              bookShort: info.short,
              file: info.file,
              page: pg.p,
              excerpt: makeExcerpt(pg.x, fq)
            });
            countForBook++;
            if (countForBook >= 8) break;
          }
        }
      }
    }

    return {
      meta,
      headwords: headwords.slice(0, 40),
      mentions: [...bodyEntryMentions.slice(0, 20), ...pageMentions.slice(0, 24)]
    };
  }

  function buildPdfPageUrl(file, page, baseUri = pdfBaseUriCache) {
    if (!baseUri) return "";
    return `${baseUri}${encodeURIComponent(file)}#page=${page}`;
  }

  async function openPdfPage(file, page) {
    let baseUri = await getPdfBaseUri();
    if (!baseUri) {
      const input = window.prompt(
        "Opcional: informe o caminho local da pasta com os PDFs dos léxicos (ex.: C:\\Livros\\Lexicos). O texto completo já está indexado offline na extensão:",
        ""
      );
      if (!input || !input.trim()) return;
      baseUri = await savePdfBaseUri(input);
      if (!baseUri) return;
    }
    const url = buildPdfPageUrl(file, page, baseUri);
    if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url });
    } else {
      window.open(url, "_blank", "noopener");
    }
  }

  async function readPage(bookId, number) {
    const { meta } = await ensureCoreLoaded();
    if (!meta.some((b) => b.id === bookId)) return "";
    const pages = await loadBookPages(bookId);
    return pages.find((p) => Number(p.p) === Number(number))?.x || "";
  }

  return { ensureCoreLoaded, getIndex, search, readPage, buildPdfPageUrl, openPdfPage, savePdfBaseUri };
})();
