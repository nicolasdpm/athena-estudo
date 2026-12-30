/* Athena Estudo — Scholarly & Dev Workbench UI Controller */
window.AthenaWorkbench = (function () {
  const Engines = window.AthenaEngines;
  const LexEngine = window.AthenaLexiconEngine;
  const DictEngine = window.AthenaDictEngine;
  const BibleEngine = window.AthenaBibleEngine;
  const ScholData = window.AthenaScholasticData;

  function createHighlightedNode(text, query) {
    const frag = document.createDocumentFragment();
    const q = (query || "").trim();
    if (!q) {
      frag.appendChild(document.createTextNode(text));
      return frag;
    }
    const lower = text.toLowerCase();
    const ql = q.toLowerCase();
    let idx = 0;
    while (idx < text.length) {
      const hit = lower.indexOf(ql, idx);
      if (hit === -1) {
        frag.appendChild(document.createTextNode(text.slice(idx)));
        break;
      }
      if (hit > idx) frag.appendChild(document.createTextNode(text.slice(idx, hit)));
      const mark = document.createElement("mark");
      mark.className = "lex-mark";
      mark.textContent = text.slice(hit, hit + q.length);
      frag.appendChild(mark);
      idx = hit + q.length;
    }
    return frag;
  }

  function init({ showToast, getState, saveState, appendToNotes }) {
    const modal = document.getElementById("workbenchModal");
    const openBtn = document.getElementById("workbenchToggleBtn");
    const closeBtn = document.getElementById("closeWorkbenchBtn");
    const tabBtns = document.querySelectorAll("[data-wb-tab]");
    const panels = document.querySelectorAll("[data-wb-panel]");

    function switchTab(target) {
      tabBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.wbTab === target));
      panels.forEach((p) => p.classList.toggle("is-hidden", p.dataset.wbPanel !== target));
    }

    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.wbTab));
    });

    openBtn.addEventListener("click", () => modal.classList.remove("is-hidden"));
    closeBtn.addEventListener("click", () => modal.classList.add("is-hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("is-hidden");
    });

    /* ---------------------------------------------------------
       TAB 1: LÉXICOS ESCOLÁSTICOS (6 LÉXICOS)
       --------------------------------------------------------- */
    const lexInput = document.getElementById("lexSearchInput");
    const lexBookSelect = document.getElementById("lexBookSelect");
    const lexStatus = document.getElementById("lexStatus");
    const lexResults = document.getElementById("lexResults");
    const lexIndexToggleBtn = document.getElementById("lexIndexToggleBtn");
    const lexIndexPanel = document.getElementById("lexIndexPanel");
    const lexIndexFilterInput = document.getElementById("lexIndexFilterInput");
    const lexIndexList = document.getElementById("lexIndexList");
    const lexIndexViewer = document.getElementById("lexIndexViewer");
    let indexOpen = false;

    function buildLexCard(item, highlightQ) {
      const card = document.createElement("div");
      card.className = "lex-card";

      const head = document.createElement("div");
      head.className = "lex-card-head";

      const titleWrap = document.createElement("div");
      const badge = document.createElement("span");
      badge.className = "lex-book-badge";
      badge.textContent = item.bookShort;
      const title = document.createElement("strong");
      title.className = "lex-term-title";
      title.textContent = item.term;
      titleWrap.appendChild(badge);
      titleWrap.appendChild(title);

      const actions = document.createElement("div");
      actions.className = "drawer-actions-row";

      const readTextBtn = document.createElement("button");
      readTextBtn.type = "button";
      readTextBtn.className = "mini-chip";
      readTextBtn.dataset.action = "read-ocr";
      readTextBtn.textContent = `Ler texto p. ${item.page}`;
      readTextBtn.addEventListener("click", async () => {
        const text = await LexEngine.readPage(item.bookId, item.page).catch(() => "");
        if (!text) return showToast("Página indisponível no índice.");
        const dialog = document.createElement("dialog");
        dialog.className = "lex-page";
        const heading = document.createElement("h3");
        heading.textContent = `${item.bookShort} · p. ${item.page} · OCR`;
        const close = document.createElement("button");
        close.type = "button";
        close.className = "mini-chip";
        close.textContent = "Fechar";
        close.onclick = () => dialog.close();
        const body = document.createElement("p");
        body.textContent = text;
        dialog.append(close, heading, body);
        dialog.addEventListener("click", (ev) => {
          if (ev.target === dialog) dialog.close();
        });
        dialog.addEventListener("close", () => dialog.remove(), { once: true });
        document.body.append(dialog);
        dialog.showModal();
      });

      const openPdfBtn = document.createElement("button");
      openPdfBtn.type = "button";
      openPdfBtn.className = "mini-chip";
      openPdfBtn.textContent = "PDF";
      openPdfBtn.title = `Abrir PDF local na p. ${item.page} (opcional)`;
      openPdfBtn.addEventListener("click", () => {
        LexEngine.openPdfPage(item.file, item.page);
      });

      const addNoteBtn = document.createElement("button");
      addNoteBtn.type = "button";
      addNoteBtn.className = "mini-chip";
      addNoteBtn.textContent = "+ Caderno";
      addNoteBtn.addEventListener("click", async () => {
        await appendToNotes(`> **${item.term}** (*${item.bookShort}*, p. ${item.page})\n> ${item.excerpt}`);
        showToast("Verbete enviado ao Caderno!");
      });

      actions.appendChild(readTextBtn);
      actions.appendChild(openPdfBtn);
      actions.appendChild(addNoteBtn);
      head.appendChild(titleWrap);
      head.appendChild(actions);

      const body = document.createElement("p");
      body.className = "lex-excerpt";
      body.appendChild(highlightQ ? createHighlightedNode(item.excerpt, highlightQ) : document.createTextNode(item.excerpt));

      card.appendChild(head);
      card.appendChild(body);
      return card;
    }

    async function renderLexIndex() {
      if (!LexEngine || !indexOpen) return;
      try {
        const items = await LexEngine.getIndex(lexBookSelect.value, lexIndexFilterInput.value);
        lexIndexList.innerHTML = "";
        if (!items.length) {
          const empty = document.createElement("div");
          empty.className = "field-label";
          empty.style.padding = "8px";
          empty.textContent = "Nenhuma entrada encontrada.";
          lexIndexList.appendChild(empty);
          return;
        }
        items.forEach((it) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "lex-index-item";
          const lbl = document.createElement("span");
          lbl.textContent = it.term;
          const bk = document.createElement("span");
          bk.className = "lex-index-book";
          bk.textContent = it.bookShort.slice(0, 8);
          btn.appendChild(lbl);
          btn.appendChild(bk);
          btn.addEventListener("click", () => {
            lexIndexList.querySelectorAll(".is-active").forEach((el) => el.classList.remove("is-active"));
            btn.classList.add("is-active");
            lexIndexViewer.innerHTML = "";
            lexIndexViewer.appendChild(buildLexCard(it, ""));
          });
          lexIndexList.appendChild(btn);
        });
      } catch {
        lexIndexList.textContent = "Abra via extensão instalada no navegador.";
      }
    }

    if (lexIndexToggleBtn) {
      lexIndexToggleBtn.addEventListener("click", () => {
        indexOpen = !indexOpen;
        lexIndexToggleBtn.classList.toggle("is-active", indexOpen);
        lexIndexPanel.classList.toggle("is-hidden", !indexOpen);
        lexResults.classList.toggle("is-hidden", indexOpen);
        if (indexOpen) renderLexIndex();
      });
      lexIndexFilterInput.addEventListener("input", renderLexIndex);
    }

    if (LexEngine) {
      LexEngine.ensureCoreLoaded()
        .then(({ meta, entries }) => {
          meta.forEach((m) => {
            const opt = document.createElement("option");
            opt.value = m.id;
            opt.textContent = `${m.short} (${m.entries || m.pages})`;
            lexBookSelect.appendChild(opt);
          });
          lexStatus.textContent = `${meta.length} léxicos · ${entries.length} entradas estruturadas + texto completo.`;
        })
        .catch(() => {
          lexStatus.textContent = "Abra via extensão instalada no navegador para consultar os léxicos locais.";
        });
    }

    async function runLexSearch(customQuery) {
      if (indexOpen) {
        indexOpen = false;
        lexIndexToggleBtn.classList.remove("is-active");
        lexIndexPanel.classList.add("is-hidden");
        lexResults.classList.remove("is-hidden");
      }
      const q = (typeof customQuery === "string" ? customQuery : lexInput.value).trim();
      if (typeof customQuery === "string") lexInput.value = q;
      if (!q) {
        lexResults.innerHTML = "";
        return;
      }
      lexStatus.textContent = `Buscando "${q}" nos léxicos...`;
      try {
        const res = await LexEngine.search(q, lexBookSelect.value, true);
        lexResults.innerHTML = "";

        const total = res.headwords.length + res.mentions.length;
        lexStatus.textContent = `${res.headwords.length} entradas principais e ${res.mentions.length} menções no texto para "${q}".`;

        if (total === 0) {
          const empty = document.createElement("div");
          empty.className = "ref-box";
          empty.textContent = `Nenhum resultado exato para "${q}". Tente o radical latino (ex.: habit, substant, essent, act).`;
          lexResults.appendChild(empty);
          return;
        }

        if (res.headwords.length) {
          const h1 = document.createElement("div");
          h1.className = "lex-section-header";
          h1.textContent = `Entradas do conceito "${q}" (${res.headwords.length})`;
          lexResults.appendChild(h1);
          res.headwords.forEach((item) => lexResults.appendChild(buildLexCard(item, q)));
        }

        if (res.mentions.length) {
          const h2 = document.createElement("div");
          h2.className = "lex-section-header";
          h2.textContent = `Outras ocorrências no texto (${res.mentions.length})`;
          lexResults.appendChild(h2);
          res.mentions.forEach((item) => lexResults.appendChild(buildLexCard(item, q)));
        }
      } catch {
        lexStatus.textContent = "Não foi possível carregar o índice dos léxicos neste modo.";
      }
    }

    document.getElementById("lexSearchBtn").addEventListener("click", () => runLexSearch());
    lexInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runLexSearch(); }
    });
    lexBookSelect.addEventListener("change", () => {
      if (indexOpen) renderLexIndex();
      else if (lexInput.value.trim()) runLexSearch();
    });
    document.querySelectorAll("[data-lex-preset]").forEach((btn) => {
      btn.addEventListener("click", () => runLexSearch(btn.dataset.lexPreset));
    });

    /* ---------------------------------------------------------
       TAB 1B: MULTI-LANGUAGE OFFLINE DICTIONARY (7 LANGUAGES)
       --------------------------------------------------------- */
    const dictLang = document.getElementById("dictLangSelect");
    const dictInput = document.getElementById("dictSearchInput");
    const dictStatus = document.getElementById("dictStatus");
    const dictResults = document.getElementById("dictResults");

    const LANG_NAMES = {
      lat: "Latim",
      grc: "Grego",
      heb: "Hebraico",
      ita: "Italiano",
      deu: "Alemão",
      fra: "Francês",
      por: "Português"
    };

    async function runDictSearch(customLang, customQuery) {
      if (customLang) dictLang.value = customLang;
      const q = (typeof customQuery === "string" ? customQuery : dictInput.value).trim();
      if (typeof customQuery === "string") dictInput.value = q;
      if (!q || !DictEngine) return;

      const lang = dictLang.value;
      dictStatus.textContent = `Consultando "${q}" em ${LANG_NAMES[lang] || lang}...`;
      try {
        const hits = await DictEngine.search(lang, q);
        dictResults.innerHTML = "";
        dictStatus.textContent = `${hits.length} resultado(s) para "${q}" (${LANG_NAMES[lang] || lang}).`;

        if (!hits.length) {
          const empty = document.createElement("div");
          empty.className = "ref-box";
          empty.textContent = `Nenhum verbete encontrado para "${q}" em ${LANG_NAMES[lang] || lang}. `;
          if (lang === "lat") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "mini-chip";
            btn.textContent = `Buscar "${q}" nos 6 Léxicos →`;
            btn.addEventListener("click", () => {
              switchTab("lexicons");
              runLexSearch(q);
            });
            empty.appendChild(btn);
          }
          dictResults.appendChild(empty);
          return;
        }

        hits.forEach((entry) => {
          const card = document.createElement("div");
          card.className = "lex-card";

          const head = document.createElement("div");
          head.className = "lex-card-head";

          const titleWrap = document.createElement("div");
          const badge = document.createElement("span");
          badge.className = "lex-book-badge";
          badge.textContent = LANG_NAMES[lang] || lang;
          const title = document.createElement("strong");
          title.className = "lex-term-title";
          title.textContent = entry.h;
          titleWrap.appendChild(badge);
          titleWrap.appendChild(title);
          if (entry.m) {
            const morph = document.createElement("span");
            morph.className = "lex-latin-sub";
            morph.textContent = ` · ${entry.m}`;
            titleWrap.appendChild(morph);
          }

          const actions = document.createElement("div");
          actions.className = "drawer-actions-row";

          const addAnkiBtn = document.createElement("button");
          addAnkiBtn.type = "button";
          addAnkiBtn.className = "mini-chip";
          addAnkiBtn.textContent = "+ Anki";
          addAnkiBtn.addEventListener("click", async () => {
            const cur = getState();
            cur.glossary = cur.glossary || [];
            cur.glossary.unshift({
              id: "gl_" + Date.now().toString(36),
              term: entry.h,
              translation: (entry.d || []).slice(0, 2).join(" | ").slice(0, 220),
              notes: entry.m || "",
              lang: LANG_NAMES[lang] || lang
            });
            await saveState(cur);
            renderGlossary();
            showToast(`"${entry.h}" salvo no Glossário/Anki!`);
          });

          const addNoteBtn = document.createElement("button");
          addNoteBtn.type = "button";
          addNoteBtn.className = "mini-chip";
          addNoteBtn.textContent = "+ Caderno";
          addNoteBtn.addEventListener("click", async () => {
            const defs = (entry.d || []).slice(0, 4).join("\n> ");
            await appendToNotes(`> **${entry.h}** (${LANG_NAMES[lang]}${entry.m ? " — " + entry.m : ""})\n> ${defs}`);
            showToast("Verbete salvo no Caderno!");
          });

          actions.appendChild(addAnkiBtn);
          actions.appendChild(addNoteBtn);
          head.appendChild(titleWrap);
          head.appendChild(actions);
          card.appendChild(head);

          const senses = (entry.d || []).filter(Boolean);
          senses.forEach((s, idx) => {
            const p = document.createElement("p");
            p.className = "lex-excerpt";
            p.textContent = senses.length > 1 ? `${idx + 1}. ${s}` : s;
            card.appendChild(p);
          });

          dictResults.appendChild(card);
        });
      } catch {
        dictStatus.textContent = "Abra via extensão instalada no navegador para consultar o dicionário offline.";
      }
    }

    document.getElementById("dictSearchBtn").addEventListener("click", () => runDictSearch());
    dictInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runDictSearch(); }
    });
    document.querySelectorAll("[data-dict-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [lng, term] = btn.dataset.dictPreset.split(":");
        runDictSearch(lng, term);
      });
    });

    /* ---------------------------------------------------------
       TAB 1C: BÍBLIA POLIGLOTA (VULGATA + AVE MARIA + LXX/NESTLE 1904 + WLC)
       --------------------------------------------------------- */
    const bibleBookSel = document.getElementById("bibleBookSelect");
    const bibleChapSel = document.getElementById("bibleChapSelect");
    const bibleColBtns = document.querySelectorAll("[data-bible-col]");
    const bibleSearchInput = document.getElementById("bibleSearchInput");
    const bibleStatus = document.getElementById("bibleStatus");
    const bibleList = document.getElementById("bibleContentList");
    let bibleMeta = [];
    let bibleInitialized = false;
    let activeBibleCols = ["la", "pt", "grc"];

    const BIBLE_COL_INFO = {
      la: { label: "Vulgata Clementina", cls: "bible-col-la" },
      pt: { label: "Ave Maria", cls: "bible-col-pt" },
      grc: { label: "Grego (LXX / Nestle 1904)", cls: "bible-col-grc" },
      heb: { label: "Hebraico (WLC)", cls: "bible-col-heb" }
    };

    function populateBibleChapters(bookIdx, selectedChap = 1) {
      const b = bibleMeta[bookIdx] || bibleMeta[0];
      if (!b) return;
      bibleChapSel.innerHTML = "";
      for (let c = 1; c <= b.ch; c++) {
        const opt = document.createElement("option");
        opt.value = String(c);
        opt.textContent = `Cap. ${c}`;
        if (c === selectedChap) opt.selected = true;
        bibleChapSel.appendChild(opt);
      }
    }

    function buildVerseCard(refLabel, texts) {
      const card = document.createElement("div");
      card.className = "bible-verse-card";

      const head = document.createElement("div");
      head.className = "lex-card-head";
      const num = document.createElement("span");
      num.className = "bible-verse-num";
      num.textContent = refLabel;

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "mini-chip";
      addBtn.textContent = "+ Caderno";
      addBtn.addEventListener("click", async () => {
        const lines = activeBibleCols
          .filter((c) => texts[c])
          .map((c) => `> **${BIBLE_COL_INFO[c].label}:** ${texts[c]}`);
        await appendToNotes(`> **${refLabel}**\n${lines.join("\n")}`);
        showToast("Versículo salvo no Caderno!");
      });
      head.appendChild(num);
      head.appendChild(addBtn);
      card.appendChild(head);

      const cols = document.createElement("div");
      cols.className = "bible-bilingual-cols";
      activeBibleCols.forEach((colKey) => {
        const wrap = document.createElement("div");
        wrap.className = BIBLE_COL_INFO[colKey].cls;
        if (activeBibleCols.length > 1) {
          const lbl = document.createElement("span");
          lbl.className = "bible-col-label";
          lbl.textContent = BIBLE_COL_INFO[colKey].label;
          wrap.appendChild(lbl);
        }
        const txtNode = document.createTextNode(texts[colKey] || "—");
        wrap.appendChild(txtNode);

        if ((colKey === "grc" || colKey === "heb") && texts[colKey]) {
          wrap.classList.add("bible-col-clickable");
          wrap.title = "Clique para ver/ocultar pronúncia fonética em português";
          let phonEl = null;
          wrap.addEventListener("click", () => {
            if (phonEl) {
              phonEl.remove();
              phonEl = null;
              return;
            }
            const pron =
              colKey === "grc"
                ? BibleEngine.transliterateGreekPt(texts[colKey])
                : BibleEngine.transliterateHebrewPt(texts[colKey]);
            phonEl = document.createElement("div");
            phonEl.className = "bible-phonetic";
            phonEl.textContent = `Pronúncia: ${pron}`;
            wrap.appendChild(phonEl);
          });
        }
        cols.appendChild(wrap);
      });
      card.appendChild(cols);
      return card;
    }

    async function renderBibleChapter(highlightVerse = null) {
      if (!BibleEngine || !bibleMeta.length) return;
      const bIdx = Number.parseInt(bibleBookSel.value || "0", 10);
      const chap = Number.parseInt(bibleChapSel.value || "1", 10);
      const res = await BibleEngine.getChapter(bIdx, chap);
      const hebNote = activeBibleCols.includes("heb") && !res.hasHebrew ? " · (Sem original hebraico: livro deuterocanônico/NT)" : "";
      bibleStatus.textContent = `${res.book.pt} (${res.book.la}) — Cap. ${res.chapter} · ${res.verses.length} versículos${hebNote}`;
      bibleList.innerHTML = "";
      let targetCard = null;
      res.verses.forEach((v) => {
        const card = buildVerseCard(`${res.book.pt} ${res.chapter},${v.num}`, v);
        if (highlightVerse === v.num) {
          card.style.borderColor = "var(--accent)";
          targetCard = card;
        }
        bibleList.appendChild(card);
      });
      if (targetCard) targetCard.scrollIntoView({ block: "center" });
    }

    bibleColBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.dataset.bibleCol;
        if (activeBibleCols.includes(col)) {
          if (activeBibleCols.length === 1) return; // keep at least 1 version visible
          activeBibleCols = activeBibleCols.filter((c) => c !== col);
          btn.classList.remove("is-active");
        } else {
          const order = ["la", "pt", "grc", "heb"];
          activeBibleCols = order.filter((c) => c === col || activeBibleCols.includes(c));
          btn.classList.add("is-active");
        }
        if (bibleSearchInput.value.trim()) runBibleSearch();
        else renderBibleChapter();
      });
    });

    async function ensureBibleReady() {
      if (bibleInitialized || !BibleEngine) return;
      try {
        const { meta } = await BibleEngine.ensureLoaded();
        bibleMeta = meta;
        bibleBookSel.innerHTML = "";
        meta.forEach((b) => {
          const opt = document.createElement("option");
          opt.value = String(b.idx);
          opt.textContent = `${b.pt} (${b.la})`;
          bibleBookSel.appendChild(opt);
        });
        const jhn = meta.find((b) => b.id === "JHN");
        const startIdx = jhn ? jhn.idx : 0;
        bibleBookSel.value = String(startIdx);
        populateBibleChapters(startIdx, 1);
        bibleInitialized = true;
        await renderBibleChapter();
      } catch {
        bibleStatus.textContent = "Abra via extensão instalada no navegador para ler a Bíblia offline.";
      }
    }

    const bibleTabBtn = document.querySelector('[data-wb-tab="bible"]');
    if (bibleTabBtn) {
      bibleTabBtn.addEventListener("click", ensureBibleReady);
    }

    bibleBookSel.addEventListener("change", () => {
      populateBibleChapters(Number.parseInt(bibleBookSel.value, 10), 1);
      renderBibleChapter();
    });
    bibleChapSel.addEventListener("change", () => renderBibleChapter());

    async function runBibleSearch() {
      await ensureBibleReady();
      const q = bibleSearchInput.value.trim();
      if (!q) {
        renderBibleChapter();
        return;
      }
      const res = await BibleEngine.search(q, activeBibleCols);
      if (res.ref) {
        bibleBookSel.value = String(res.ref.bookIdx);
        populateBibleChapters(res.ref.bookIdx, res.ref.chapter);
        await renderBibleChapter(res.ref.verse);
        return;
      }
      bibleStatus.textContent = `${res.hits.length} versículo(s) encontrados para "${q}".`;
      bibleList.innerHTML = "";
      if (!res.hits.length) {
        const empty = document.createElement("div");
        empty.className = "ref-box";
        empty.textContent = `Nenhuma ocorrência encontrada para "${q}".`;
        bibleList.appendChild(empty);
        return;
      }
      res.hits.forEach((h) => {
        bibleList.appendChild(buildVerseCard(`${h.ptName} ${h.chapter},${h.verse}`, h));
      });
    }

    document.getElementById("bibleSearchBtn").addEventListener("click", runBibleSearch);
    bibleSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runBibleSearch(); }
    });

    /* ---------------------------------------------------------
       TAB 2: GREGO POLITÔNICO, LATIM, MORFOLOGIA & GLOSSÁRIO ANKI
       --------------------------------------------------------- */
    const greekBetaInput = document.getElementById("greekBetaInput");
    const greekOutput = document.getElementById("greekOutput");
    const greekQuickRow = document.getElementById("greekQuickRow");
    const latinMacronRow = document.getElementById("latinMacronRow");

    greekBetaInput.addEventListener("input", () => {
      greekOutput.value = Engines.betaCodeToGreek(greekBetaInput.value);
    });

    Engines.GREEK_QUICK_KEYS.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "char-chip";
      btn.textContent = ch;
      btn.addEventListener("click", () => {
        greekOutput.value += ch;
        greekOutput.focus();
      });
      greekQuickRow.appendChild(btn);
    });

    Engines.LATIN_MACRONS.forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "char-chip";
      btn.textContent = ch;
      btn.addEventListener("click", async () => {
        greekOutput.value += ch;
        try {
          await navigator.clipboard.writeText(ch);
          showToast(`Copiado: ${ch}`);
        } catch { /* ignore */ }
      });
      latinMacronRow.appendChild(btn);
    });

    document.getElementById("copyGreekBtn").addEventListener("click", async () => {
      if (!greekOutput.value) return;
      try {
        await navigator.clipboard.writeText(greekOutput.value);
        showToast("Texto copiado!");
      } catch {
        showToast("Não foi possível copiar.");
      }
    });

    document.getElementById("lookupLogeionBtn").addEventListener("click", () => {
      const term = (greekOutput.value || greekBetaInput.value).trim();
      if (term) window.open(`https://logeion.uchicago.edu/${encodeURIComponent(term)}`, "_blank", "noopener");
    });

    document.getElementById("lookupPhilologBtn").addEventListener("click", () => {
      window.open("https://philolog.us/", "_blank", "noopener");
    });

    document.getElementById("clearGreekBtn").addEventListener("click", () => {
      greekBetaInput.value = "";
      greekOutput.value = "";
      greekBetaInput.focus();
    });

    // Roman <-> Arabic Converter
    const romanIn = document.getElementById("romanInput");
    const arabicIn = document.getElementById("arabicInput");
    if (romanIn && arabicIn) {
      romanIn.addEventListener("input", () => {
        const v = romanIn.value.trim();
        if (!v) { arabicIn.value = ""; return; }
        try { arabicIn.value = String(Engines.romanToArabic(v)); } catch { arabicIn.value = "—"; }
      });
      arabicIn.addEventListener("input", () => {
        const v = arabicIn.value.trim();
        if (!v) { romanIn.value = ""; return; }
        try { romanIn.value = Engines.arabicToRoman(v); } catch { romanIn.value = "—"; }
      });
    }

    // Morphology Reference
    const morphBox = document.getElementById("morphologyRefBox");
    if (ScholData && morphBox) {
      const groups = [
        { heading: "Latim — Declinações & Preposições", items: ScholData.latinDeclensions },
        { heading: "Grego Clássico — Artigo & Declinações", items: ScholData.greekReference }
      ];
      groups.forEach((grp) => {
        const h = document.createElement("div");
        h.className = "section-label";
        h.style.marginTop = "6px";
        h.textContent = grp.heading;
        morphBox.appendChild(h);

        const grid = document.createElement("div");
        grid.className = "morph-grid";
        grp.items.forEach((it) => {
          const card = document.createElement("div");
          card.className = "ref-box";
          const t = document.createElement("strong");
          t.textContent = it.title;
          card.appendChild(t);
          it.rows.forEach((r) => {
            const line = document.createElement("div");
            line.textContent = r;
            card.appendChild(line);
          });
          grid.appendChild(card);
        });
        morphBox.appendChild(grid);
      });
    }

    /* ---------------------------------------------------------
       GRAMÁTICA LATINA — NAPOLEÃO MENDES DE ALMEIDA (OFFLINE)
       --------------------------------------------------------- */
    const napSection = document.getElementById("napoleaoGrammarSection");
    const napStatus = document.getElementById("napStatus");
    const napPartSel = document.getElementById("napPartSelect");
    const napFilterSel = document.getElementById("napFilterSelect");
    const napSearchIn = document.getElementById("napSearchInput");
    const napSearchBtn = document.getElementById("napSearchBtn");
    const napClearBtn = document.getElementById("napClearSearchBtn");
    const napNavBar = document.getElementById("napLessonNavBar");
    const napCurHeading = document.getElementById("napCurrentHeading");
    const napPrevBtn = document.getElementById("napPrevBtn");
    const napNextBtn = document.getElementById("napNextBtn");
    const napJumpAnsBtn = document.getElementById("napJumpAnswersBtn");
    const napSaveLessonBtn = document.getElementById("napSaveLessonBtn");
    const napViewport = document.getElementById("napViewport");
    const napModeBtns = document.querySelectorAll("[data-nap-mode]");

    let napData = null;
    let napPartMap = new Map();
    let napParaMap = new Map();
    let napOrderedIds = [];
    let napCurrentId = "L1";
    let napCurrentMode = "lesson";
    let napIndexLetter = "A";

    const normFold = (s) =>
      String(s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/æ/gi, "ae")
        .replace(/œ/gi, "oe")
        .toLowerCase();

    const CASE_LABEL_RE = /^(Nom\.?|Voc\.?|Gen\.?|Dat\.?|Abl\.?|Ac\.?|Nominativo|Vocativo|Genitivo|Dativo|Ablativo|Acusativo)$/i;

    function setNapMode(mode) {
      napCurrentMode = mode;
      napModeBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.napMode === mode));
      if (napNavBar) {
        napNavBar.classList.toggle("is-hidden", mode === "toc" || mode === "index" || mode === "search");
      }
    }

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function formatNapTextWithRefs(rawText, highlightQuery = "") {
      let html = escapeHtml(rawText);
      // Split inline "1º - ... 2º - ... 3º - ..." onto clean lines
      html = html.replace(/\s+([2-9]º\s*-\s*)/g, "<br>$1");
      // Highlight search query if present
      if (highlightQuery && highlightQuery.length >= 2) {
        const escapedQ = highlightQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        try {
          const rx = new RegExp(`(${escapedQ})`, "gi");
          html = html.replace(rx, "<mark>$1</mark>");
        } catch { /* ignore regex error */ }
      }
      // Make § references clickable (e.g. § 189, § 32 e 39)
      html = html.replace(/§\s*(\d{1,3})(?:\s*e\s*(\d{1,3}))?/g, (m, p1, p2) => {
        if (p2) {
          return `<a class="nap-ref-link" data-nap-goto-para="${p1}">§ ${p1}</a> e <a class="nap-ref-link" data-nap-goto-para="${p2}">§ ${p2}</a>`;
        }
        return `<a class="nap-ref-link" data-nap-goto-para="${p1}">§ ${p1}</a>`;
      });
      // Make L. 14 / Lição 14 clickable
      html = html.replace(/\b(L\.|Lição|lição)\s*(\d{1,3})\b/g, (m, lbl, n) => {
        return `<a class="nap-ref-link" data-nap-goto-lesson="L${n}">${lbl} ${n}</a>`;
      });
      return html;
    }

    function buildNapTableElement(rows, highlightQuery = "") {
      const wrap = document.createElement("div");
      wrap.className = "nap-table-wrap";
      const tbl = document.createElement("table");
      tbl.className = "nap-table";

      if (!rows || !rows.length) return wrap;
      const colCount = Math.max(...rows.map((r) => r.length));

      // Check if first row is an explicit all-caps header row
      const r0Text = rows[0].join(" ").trim();
      const hasExplicitHeader =
        rows.length > 1 &&
        r0Text.length > 2 &&
        !CASE_LABEL_RE.test(rows[0][0] || "") &&
        !/[a-zà-ÿ]{3,}/.test(r0Text);

      // Or auto-synthesize header for 4-col declension tables (Nom. | x | Nom. | y)
      const isFourColDecl =
        !hasExplicitHeader &&
        colCount === 4 &&
        rows.length >= 4 &&
        CASE_LABEL_RE.test((rows[0][0] || "").trim()) &&
        CASE_LABEL_RE.test((rows[0][2] || "").trim());

      if (hasExplicitHeader || isFourColDecl) {
        const thead = document.createElement("thead");
        const tr = document.createElement("tr");
        const headers = isFourColDecl ? ["Caso", "Singular", "Caso", "Plural"] : rows[0];
        for (let c = 0; c < colCount; c++) {
          const th = document.createElement("th");
          th.textContent = headers[c] || "";
          tr.appendChild(th);
        }
        thead.appendChild(tr);
        tbl.appendChild(thead);
      }

      const tbody = document.createElement("tbody");
      const startRow = hasExplicitHeader ? 1 : 0;
      for (let r = startRow; r < rows.length; r++) {
        const row = rows[r];
        const tr = document.createElement("tr");
        for (let c = 0; c < colCount; c++) {
          const val = (row[c] || "").trim();
          const td = document.createElement("td");
          if (CASE_LABEL_RE.test(val)) {
            td.className = "nap-cell-case";
          } else if (c > 0 && CASE_LABEL_RE.test((row[c - 1] || "").trim())) {
            td.className = "nap-cell-latin";
          }
          td.innerHTML = formatNapTextWithRefs(val, highlightQuery);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      tbl.appendChild(tbody);
      wrap.appendChild(tbl);
      return wrap;
    }

    function renderNapBlock(b, part, highlightQuery = "") {
      if (b.k === "tbl") {
        return buildNapTableElement(b.rows, highlightQuery);
      }
      if (b.k === "h" || b.k === "vh" || b.k === "qh" || b.k === "eh") {
        const banner = document.createElement("div");
        banner.className =
          "nap-heading-banner" +
          (b.k === "qh" || b.k === "eh" ? " is-quiz" : b.k === "vh" ? " is-vocab" : "");
        const span = document.createElement("span");
        span.textContent =
          b.k === "vh"
            ? "Vocabulário da Lição"
            : b.k === "qh"
            ? "Questionário de Fixação"
            : b.k === "eh"
            ? "Exercícios de Tradução"
            : b.x;
        const pg = document.createElement("span");
        pg.className = "nap-pg-badge";
        pg.textContent = b.pg ? `p. ${b.pg}` : "";
        banner.appendChild(span);
        banner.appendChild(pg);
        return banner;
      }
      if (b.k === "s" || b.k === "ex") {
        const card = document.createElement("div");
        card.className = "nap-para-card";
        if (b.k === "s") card.dataset.napPara = String(b.n);

        const head = document.createElement("div");
        head.className = "nap-para-head";

        const badge = document.createElement("span");
        badge.className = "nap-sec-badge";
        badge.textContent = b.k === "s" ? `§ ${b.n}` : `Exercício ${b.n}`;

        const right = document.createElement("div");
        right.className = "nap-nav-right";
        const pg = document.createElement("span");
        pg.className = "nap-pg-badge";
        pg.textContent = `${part.n ? `Lição ${part.n} · ` : ""}p. ${b.pg}`;

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "mini-chip";
        saveBtn.textContent = "+ Caderno";
        saveBtn.addEventListener("click", async () => {
          const prefix = b.k === "s" ? `§ ${b.n}` : `Exercício ${b.n}`;
          await appendToNotes(`> **[Napoleão · ${part.title} · ${prefix} (p. ${b.pg})]**\n> ${b.x}`);
          showToast(`${prefix} salvo no Caderno!`);
        });

        right.appendChild(pg);
        right.appendChild(saveBtn);
        head.appendChild(badge);
        head.appendChild(right);

        const p = document.createElement("p");
        p.className = "nap-prose";
        p.innerHTML = formatNapTextWithRefs(b.x, highlightQuery);

        card.appendChild(head);
        card.appendChild(p);
        return card;
      }
      if (b.k === "note") {
        const note = document.createElement("div");
        note.className = "nap-note";
        note.innerHTML = formatNapTextWithRefs(b.x, highlightQuery);
        return note;
      }
      if (b.k === "li") {
        const li = document.createElement("div");
        li.className = "nap-list-item";
        li.innerHTML = formatNapTextWithRefs(b.x, highlightQuery);
        return li;
      }
      const p = document.createElement("p");
      p.className = "nap-prose";
      p.innerHTML = formatNapTextWithRefs(b.x, highlightQuery);
      return p;
    }

    function filterNapBlocks(blocks, filterVal) {
      if (filterVal === "all") return blocks;
      if (filterVal === "tables") return blocks.filter((b) => b.k === "tbl" || b.k === "h" || b.k === "s");
      if (filterVal === "doctrine") {
        const out = [];
        let inQuizOrEx = false;
        for (const b of blocks) {
          if (b.k === "qh" || b.k === "eh" || b.k === "ex") inQuizOrEx = true;
          if (b.k === "s" || b.k === "h") inQuizOrEx = false;
          if (!inQuizOrEx) out.push(b);
        }
        return out;
      }
      if (filterVal === "vocab") {
        const out = [];
        let inVocab = false;
        for (const b of blocks) {
          if (b.k === "vh") { inVocab = true; out.push(b); continue; }
          if (inVocab && b.k === "tbl") { out.push(b); continue; }
          if (b.k !== "tbl") inVocab = false;
        }
        return out;
      }
      if (filterVal === "exercises") {
        const out = [];
        let inEx = false;
        for (const b of blocks) {
          if (b.k === "qh" || b.k === "eh" || b.k === "ex") inEx = true;
          if (inEx) out.push(b);
        }
        return out;
      }
      return blocks;
    }

    function renderNapLesson(partId, highlightPara = null) {
      if (!napData || !napViewport) return;
      const part = napPartMap.get(partId) || napPartMap.get("L1");
      if (!part) return;
      napCurrentId = part.id;
      if (napPartSel.value !== part.id) napPartSel.value = part.id;

      const filterVal = napCurrentMode === "tables" ? "tables" : (napFilterSel?.value || "all");
      setNapMode(napCurrentMode === "tables" ? "tables" : "lesson");

      const paras = (part.blocks || []).filter((b) => b.k === "s").map((b) => b.n);
      const paraRange = paras.length ? ` · § ${paras[0]}${paras.length > 1 ? "–" + paras[paras.length - 1] : ""}` : "";
      napCurHeading.textContent = part.n
        ? `Lição ${part.n} • ${part.title}${paraRange} (p. ${part.page})`
        : part.title;

      const idx = napOrderedIds.indexOf(part.id);
      if (napPrevBtn) napPrevBtn.disabled = idx <= 0;
      if (napNextBtn) napNextBtn.disabled = idx < 0 || idx >= napOrderedIds.length - 1;

      napViewport.innerHTML = "";
      const blocks = filterNapBlocks(part.blocks || [], filterVal);
      const shown = napCurrentMode === "tables" ? blocks.filter((b) => b.k === "tbl" || b.k === "s") : blocks;

      if (!shown.length) {
        const empty = document.createElement("div");
        empty.className = "ref-box";
        empty.textContent = "Nenhum bloco para este filtro nesta lição. Mude o filtro para 'Tudo'.";
        napViewport.appendChild(empty);
        return;
      }

      let targetEl = null;
      shown.forEach((b) => {
        const el = renderNapBlock(b, part);
        if (highlightPara && b.k === "s" && b.n === highlightPara) {
          el.classList.add("is-highlighted");
          targetEl = el;
        }
        napViewport.appendChild(el);
      });

      if (targetEl) {
        setTimeout(() => targetEl.scrollIntoView({ behavior: "smooth", block: "center" }), 40);
      } else {
        napViewport.scrollTop = 0;
      }
    }

    function renderNapTOC() {
      if (!napData || !napViewport) return;
      setNapMode("toc");
      napViewport.innerHTML = "";

      // Intro & Answers card
      const specialWrap = document.createElement("div");
      specialWrap.className = "nap-toc-group";
      const spTitle = document.createElement("div");
      spTitle.className = "section-label";
      spTitle.textContent = "Abertura & Gabarito Oficial";
      const spGrid = document.createElement("div");
      spGrid.className = "nap-toc-grid";
      ["pref", "resp"].forEach((id) => {
        const p = napPartMap.get(id);
        if (!p) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nap-toc-item";
        btn.innerHTML = `<span>${escapeHtml(p.title)}</span><span class="nap-toc-num">${id === "pref" ? "p. 9" : "p. 483"}</span>`;
        btn.addEventListener("click", () => {
          setNapMode("lesson");
          renderNapLesson(id);
        });
        spGrid.appendChild(btn);
      });
      specialWrap.appendChild(spTitle);
      specialWrap.appendChild(spGrid);
      napViewport.appendChild(specialWrap);

      (napData.meta.groups || []).forEach((grp) => {
        const box = document.createElement("div");
        box.className = "nap-toc-group";
        const h = document.createElement("div");
        h.className = "section-label";
        h.textContent = `${grp.t} (Lições ${grp.a}–${grp.b})`;
        const grid = document.createElement("div");
        grid.className = "nap-toc-grid";

        for (let n = grp.a; n <= grp.b; n++) {
          const lp = napPartMap.get(`L${n}`);
          if (!lp) continue;
          const paras = (lp.blocks || []).filter((b) => b.k === "s").map((b) => b.n);
          const pBadge = paras.length ? `§ ${paras[0]}–${paras[paras.length - 1]}` : `p. ${lp.page}`;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "nap-toc-item";
          btn.innerHTML = `<span><strong class="nap-toc-num">L.${n}</strong> ${escapeHtml(lp.title)}</span><span class="nap-pg-badge">${pBadge}</span>`;
          btn.addEventListener("click", () => {
            setNapMode("lesson");
            renderNapLesson(lp.id);
          });
          grid.appendChild(btn);
        }
        box.appendChild(h);
        box.appendChild(grid);
        napViewport.appendChild(box);
      });
      napViewport.scrollTop = 0;
    }

    function renderNapAnalyticalIndex(filterQuery = "") {
      if (!napData || !napViewport) return;
      setNapMode("index");
      napViewport.innerHTML = "";
      const idxPart = napPartMap.get("idx");
      if (!idxPart || !idxPart.entries) return;

      // Letter bar
      const alphaRow = document.createElement("div");
      alphaRow.className = "lex-presets-row";
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((ch) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mini-chip" + (!filterQuery && napIndexLetter === ch ? " is-active" : "");
        b.textContent = ch;
        b.addEventListener("click", () => {
          napIndexLetter = ch;
          if (napSearchIn) napSearchIn.value = "";
          renderNapAnalyticalIndex("");
        });
        alphaRow.appendChild(b);
      });
      napViewport.appendChild(alphaRow);

      const q = normFold(filterQuery.trim());
      const matched = idxPart.entries
        .filter((e) => {
          if (q) return normFold(e.x).includes(q) || normFold(e.h).includes(q);
          const first = normFold(e.h || e.x).replace(/^[^a-z]+/, "")[0] || "";
          return first.toUpperCase() === napIndexLetter;
        })
        .slice(0, 140);

      const info = document.createElement("div");
      info.className = "field-label";
      info.textContent = q
        ? `${matched.length} remissões no Índice Alfabético e Analítico para "${filterQuery}" (clique num § ou L. para abrir):`
        : `Índice Alfabético e Analítico — Letra ${napIndexLetter} (${matched.length} entradas):`;
      napViewport.appendChild(info);

      matched.forEach((e) => {
        const row = document.createElement("div");
        row.className = "nap-list-item";
        // Turn bare numbers after '-' or ',' into clickable § links
        let html = escapeHtml(e.x);
        html = html.replace(/\bL\.\s*(\d{1,3})\b/g, `<a class="nap-ref-link" data-nap-goto-lesson="L$1">L. $1</a>`);
        html = html.replace(/(?<=[-–,;]\s*)(\d{1,3})(?=[\s,;.]|$)/g, (m, num) => {
          const n = Number(num);
          if (napParaMap.has(n)) {
            return `<a class="nap-ref-link" data-nap-goto-para="${n}">§ ${n}</a>`;
          }
          return m;
        });
        row.innerHTML = `${e.h && !e.x.startsWith(e.h) ? `<strong class="nap-toc-num">${escapeHtml(e.h)}:</strong> ` : ""}${html}`;
        napViewport.appendChild(row);
      });
    }

    function runNapSearch(customQuery) {
      if (!napData || !napViewport) return;
      const raw = (typeof customQuery === "string" ? customQuery : napSearchIn.value).trim();
      if (typeof customQuery === "string" && napSearchIn) napSearchIn.value = raw;
      if (!raw) {
        setNapMode("lesson");
        renderNapLesson(napCurrentId);
        return;
      }

      // Direct § jump: "§ 48", "48", "parágrafo 48"
      const mPara = raw.match(/^(?:§|par[áa]grafo\s*)?\s*(\d{1,3})$/i);
      if (mPara) {
        const pNum = Number(mPara[1]);
        if (napParaMap.has(pNum)) {
          const target = napParaMap.get(pNum);
          setNapMode("lesson");
          renderNapLesson(target.partId, pNum);
          napStatus.textContent = `Aberto § ${pNum} (${target.partTitle} · p. ${target.pg}).`;
          return;
        }
      }

      // Direct Lesson jump: "Lição 7", "L. 7", "L7"
      const mLes = raw.match(/^(?:li[cç][aã]o|l\.?)\s*(\d{1,3})$/i);
      if (mLes) {
        const lid = `L${Number(mLes[1])}`;
        if (napPartMap.has(lid)) {
          setNapMode("lesson");
          renderNapLesson(lid);
          return;
        }
      }

      if (napCurrentMode === "index") {
        renderNapAnalyticalIndex(raw);
        return;
      }

      setNapMode("search");
      napViewport.innerHTML = "";
      const qFold = normFold(raw);
      const qWords = qFold.split(/\s+/).filter((w) => w.length >= 2);

      // 1) Matching Lessons by Title
      const matchingLessons = napData.parts.filter(
        (p) => p.kind === "lesson" && normFold(p.title).includes(qFold)
      );

      // 2) Matching Analytical Index entries
      const idxPart = napPartMap.get("idx");
      const matchingIdx = (idxPart?.entries || [])
        .filter((e) => normFold(e.x).includes(qFold) || normFold(e.h).includes(qFold))
        .slice(0, 12);

      // 3) Matching blocks across all lessons (prioritizing § doctrinal paragraphs and tables)
      const blockHits = [];
      for (const p of napData.parts) {
        if (p.kind !== "lesson" && p.kind !== "intro") continue;
        for (const b of p.blocks || []) {
          const text = b.k === "tbl" ? b.rows.map((r) => r.join(" ")).join(" ") : (b.x || "");
          const tf = normFold(text);
          if (tf.includes(qFold) || (qWords.length > 1 && qWords.every((w) => tf.includes(w)))) {
            const score =
              (b.k === "s" ? 30 : b.k === "tbl" ? 25 : b.k === "h" ? 20 : 10) +
              (normFold(p.title).includes(qFold) ? 25 : 0) +
              (tf.includes(qFold) ? 15 : 0);
            blockHits.push({ part: p, block: b, score });
          }
        }
      }
      blockHits.sort((a, b) => b.score - a.score);

      napStatus.textContent = `Busca "${raw}": ${matchingLessons.length} lição(ões) principal(is), ${matchingIdx.length} remissões no Índice Analítico e ${blockHits.length} blocos encontrados.`;

      if (matchingLessons.length) {
        const h1 = document.createElement("div");
        h1.className = "nap-heading-banner";
        h1.innerHTML = `<span>Lições dedicadas a "${escapeHtml(raw)}" (${matchingLessons.length})</span>`;
        napViewport.appendChild(h1);

        matchingLessons.forEach((lp) => {
          const card = document.createElement("div");
          card.className = "nap-para-card";
          const head = document.createElement("div");
          head.className = "nap-para-head";
          head.innerHTML = `<span class="nap-sec-badge">Lição ${lp.n} • ${escapeHtml(lp.title)} (p. ${lp.page})</span>`;
          const openBtn = document.createElement("button");
          openBtn.type = "button";
          openBtn.className = "btn btn-primary";
          openBtn.style.width = "auto";
          openBtn.style.padding = "4px 12px";
          openBtn.textContent = "Abrir Lição Completa →";
          openBtn.addEventListener("click", () => {
            setNapMode("lesson");
            renderNapLesson(lp.id);
          });
          head.appendChild(openBtn);
          card.appendChild(head);

          // Show first 3 doctrinal blocks + first 2 tables of this lesson immediately
          const previewBlocks = (lp.blocks || [])
            .filter((b) => b.k === "s" || b.k === "tbl")
            .slice(0, 5);
          previewBlocks.forEach((b) => card.appendChild(renderNapBlock(b, lp, raw)));
          napViewport.appendChild(card);
        });
      }

      if (matchingIdx.length) {
        const hIdx = document.createElement("div");
        hIdx.className = "nap-heading-banner is-vocab";
        hIdx.innerHTML = `<span>Remissões no Índice Analítico da Obra (${matchingIdx.length})</span>`;
        napViewport.appendChild(hIdx);
        matchingIdx.forEach((e) => {
          const row = document.createElement("div");
          row.className = "nap-list-item";
          let html = escapeHtml(e.x);
          html = html.replace(/\bL\.\s*(\d{1,3})\b/g, `<a class="nap-ref-link" data-nap-goto-lesson="L$1">L. $1</a>`);
          html = html.replace(/(?<=[-–,;]\s*)(\d{1,3})(?=[\s,;.]|$)/g, (m, num) => {
            const n = Number(num);
            return napParaMap.has(n) ? `<a class="nap-ref-link" data-nap-goto-para="${n}">§ ${n}</a>` : m;
          });
          row.innerHTML = `${e.h && !e.x.startsWith(e.h) ? `<strong class="nap-toc-num">${escapeHtml(e.h)}:</strong> ` : ""}${html}`;
          napViewport.appendChild(row);
        });
      }

      if (blockHits.length) {
        const h2 = document.createElement("div");
        h2.className = "nap-heading-banner is-quiz";
        h2.innerHTML = `<span>Parágrafos (§), Tabelas e Notas na Obra (${blockHits.length})</span>`;
        napViewport.appendChild(h2);

        blockHits.slice(0, 45).forEach(({ part, block }) => {
          const wrap = document.createElement("div");
          wrap.className = "nap-para-card";
          const top = document.createElement("div");
          top.className = "nap-para-head";
          const lbl = document.createElement("span");
          lbl.className = "nap-pg-badge";
          lbl.innerHTML = `<strong class="nap-toc-num">${part.n ? `Lição ${part.n} • ${escapeHtml(part.title)}` : escapeHtml(part.title)}</strong> · p. ${block.pg || part.page || ""}`;
          const jumpBtn = document.createElement("button");
          jumpBtn.type = "button";
          jumpBtn.className = "mini-chip";
          jumpBtn.textContent = block.k === "s" ? `Abrir na Lição (§ ${block.n})` : "Abrir na Lição";
          jumpBtn.addEventListener("click", () => {
            setNapMode("lesson");
            renderNapLesson(part.id, block.k === "s" ? block.n : null);
          });
          top.appendChild(lbl);
          top.appendChild(jumpBtn);
          wrap.appendChild(top);
          wrap.appendChild(renderNapBlock(block, part, raw));
          napViewport.appendChild(wrap);
        });
      }

      if (!matchingLessons.length && !matchingIdx.length && !blockHits.length) {
        const empty = document.createElement("div");
        empty.className = "ref-box";
        empty.textContent = `Nenhum resultado para "${raw}" na Gramática Latina.`;
        napViewport.appendChild(empty);
      }
      napViewport.scrollTop = 0;
    }

    async function ensureNapoleaoReady() {
      if (napData || !napSection) return;
      try {
        napStatus.textContent = "Carregando Gramática Latina de Napoleão Mendes de Almeida...";
        const url =
          typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id
            ? chrome.runtime.getURL("data/napoleao_gramatica.json")
            : "data/napoleao_gramatica.json";
        napData = await (await fetch(url)).json();
        napPartMap.clear();
        napParaMap.clear();
        napOrderedIds = [];

        napData.parts.forEach((p) => {
          napPartMap.set(p.id, p);
          if (p.kind !== "index") napOrderedIds.push(p.id);
          if (p.kind === "lesson") {
            (p.blocks || []).forEach((b) => {
              if (b.k === "s" && !napParaMap.has(b.n)) {
                napParaMap.set(b.n, { partId: p.id, partTitle: `Lição ${p.n} • ${p.title}`, pg: b.pg });
              }
            });
          }
        });

        // Populate <select id="napPartSelect"> with <optgroup> by the 7 thematic parts
        napPartSel.innerHTML = "";
        const optPref = document.createElement("option");
        optPref.value = "pref";
        optPref.textContent = "Prefácio — A Verdadeira Importância do Latim (p. 9)";
        napPartSel.appendChild(optPref);

        (napData.meta.groups || []).forEach((g) => {
          const og = document.createElement("optgroup");
          og.label = g.t;
          for (let n = g.a; n <= g.b; n++) {
            const lp = napPartMap.get(`L${n}`);
            if (!lp) continue;
            const opt = document.createElement("option");
            opt.value = lp.id;
            opt.textContent = `Lição ${n} • ${lp.title} (p. ${lp.page})`;
            og.appendChild(opt);
          }
          napPartSel.appendChild(og);
        });

        const optResp = document.createElement("option");
        optResp.value = "resp";
        optResp.textContent = "Respostas dos Questionários e Exercícios (p. 483)";
        napPartSel.appendChild(optResp);

        napStatus.textContent = `Obra completa carregada: 104 Lições · ${napParaMap.size} Parágrafos (§) · 828 Tabelas · 4.568 Remissões no Índice Analítico.`;
        renderNapLesson("L1");
      } catch {
        if (napStatus) {
          napStatus.textContent = "Abra via extensão instalada no navegador para consultar a Gramática do Napoleão offline.";
        }
      }
    }

    if (napSection) {
      const greekTabBtn = document.querySelector('[data-wb-tab="greek"]');
      if (greekTabBtn) greekTabBtn.addEventListener("click", ensureNapoleaoReady);

      napModeBtns.forEach((btn) => {
        btn.addEventListener("click", async () => {
          await ensureNapoleaoReady();
          const m = btn.dataset.napMode;
          if (m === "toc") renderNapTOC();
          else if (m === "index") renderNapAnalyticalIndex(napSearchIn?.value || "");
          else if (m === "tables") {
            napCurrentMode = "tables";
            renderNapLesson(napCurrentId);
          } else {
            napCurrentMode = "lesson";
            renderNapLesson(napCurrentId);
          }
        });
      });

      napPartSel?.addEventListener("change", async () => {
        await ensureNapoleaoReady();
        if (napCurrentMode !== "tables") napCurrentMode = "lesson";
        renderNapLesson(napPartSel.value);
      });

      napFilterSel?.addEventListener("change", async () => {
        await ensureNapoleaoReady();
        if (napCurrentMode === "tables") napCurrentMode = "lesson";
        renderNapLesson(napCurrentId);
      });

      napPrevBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        const idx = napOrderedIds.indexOf(napCurrentId);
        if (idx > 0) renderNapLesson(napOrderedIds[idx - 1]);
      });

      napNextBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        const idx = napOrderedIds.indexOf(napCurrentId);
        if (idx >= 0 && idx < napOrderedIds.length - 1) renderNapLesson(napOrderedIds[idx + 1]);
      });

      napJumpAnsBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        const curPart = napPartMap.get(napCurrentId);
        if (curPart?.n) {
          runNapSearch(`Lição ${curPart.n}`);
          // Also scroll to answers if user wants the answer key
          const respPart = napPartMap.get("resp");
          if (respPart) {
            setNapMode("lesson");
            renderNapLesson("resp");
            const needle = `lição ${curPart.n}`;
            const item = Array.from(napViewport.children).find((el) =>
              normFold(el.textContent).includes(needle)
            );
            if (item) {
              item.classList.add("is-highlighted");
              setTimeout(() => item.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
            }
          }
        } else {
          setNapMode("lesson");
          renderNapLesson("resp");
        }
      });

      napSaveLessonBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        const part = napPartMap.get(napCurrentId);
        if (!part) return;
        const rules = (part.blocks || [])
          .filter((b) => b.k === "s")
          .map((b) => `- **§ ${b.n}:** ${b.x}`)
          .join("\n");
        await appendToNotes(`### Napoleão · ${part.n ? `Lição ${part.n} — ` : ""}${part.title}\n${rules || "(Seção salva)"}`);
        showToast(`${part.title} salva no Caderno!`);
      });

      napSearchBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        runNapSearch();
      });

      napSearchIn?.addEventListener("keydown", async (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          await ensureNapoleaoReady();
          runNapSearch();
        }
      });

      napClearBtn?.addEventListener("click", async () => {
        await ensureNapoleaoReady();
        if (napSearchIn) napSearchIn.value = "";
        napCurrentMode = "lesson";
        renderNapLesson(napCurrentId);
      });

      document.querySelectorAll("[data-nap-preset]").forEach((chip) => {
        chip.addEventListener("click", async () => {
          await ensureNapoleaoReady();
          runNapSearch(chip.dataset.napPreset);
        });
      });

      document.querySelectorAll("[data-nap-lesson]").forEach((chip) => {
        chip.addEventListener("click", async () => {
          await ensureNapoleaoReady();
          napCurrentMode = "lesson";
          renderNapLesson(chip.dataset.napLesson);
        });
      });

      // Delegated click handler for interactive § and L. links inside napViewport
      napViewport?.addEventListener("click", async (e) => {
        const paraLink = e.target.closest("[data-nap-goto-para]");
        if (paraLink) {
          e.preventDefault();
          const pNum = Number(paraLink.dataset.napGotoPara);
          const target = napParaMap.get(pNum);
          if (target) {
            napCurrentMode = "lesson";
            renderNapLesson(target.partId, pNum);
          }
          return;
        }
        const lesLink = e.target.closest("[data-nap-goto-lesson]");
        if (lesLink) {
          e.preventDefault();
          const lid = lesLink.dataset.napGotoLesson;
          if (napPartMap.has(lid)) {
            napCurrentMode = "lesson";
            renderNapLesson(lid);
          }
        }
      });
    }

    // Personal Glossary -> Anki CSV Export
    const glossaryList = document.getElementById("glossaryList");
    const glTerm = document.getElementById("glTermInput");
    const glTrans = document.getElementById("glTransInput");
    const glNotes = document.getElementById("glNotesInput");
    const glLang = document.getElementById("glLangSelect");

    function renderGlossary() {
      const st = getState();
      glossaryList.innerHTML = "";
      (st.glossary || []).forEach((item) => {
        const row = document.createElement("div");
        row.className = "todo-item";
        const text = document.createElement("div");
        text.className = "todo-text";
        const strong = document.createElement("strong");
        strong.textContent = `[${item.lang || "Latim"}] ${item.term}`;
        text.appendChild(strong);
        text.appendChild(document.createTextNode(` — ${item.translation}${item.notes ? " (" + item.notes + ")" : ""}`));

        const del = document.createElement("button");
        del.type = "button";
        del.className = "todo-del-btn";
        del.textContent = "×";
        del.addEventListener("click", async () => {
          const cur = getState();
          cur.glossary = (cur.glossary || []).filter((g) => g.id !== item.id);
          await saveState(cur);
          renderGlossary();
        });

        row.appendChild(text);
        row.appendChild(del);
        glossaryList.appendChild(row);
      });
    }

    document.getElementById("glossaryForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const term = glTerm.value.trim();
      const translation = glTrans.value.trim();
      if (!term || !translation) return;
      const cur = getState();
      cur.glossary = cur.glossary || [];
      cur.glossary.unshift({
        id: "gl_" + Date.now().toString(36),
        term,
        translation,
        notes: glNotes.value.trim(),
        lang: glLang.value
      });
      await saveState(cur);
      glTerm.value = "";
      glTrans.value = "";
      glNotes.value = "";
      renderGlossary();
      showToast("Termo salvo no glossário!");
    });

    document.getElementById("exportAnkiBtn").addEventListener("click", () => {
      const items = getState().glossary || [];
      if (!items.length) {
        showToast("Adicione termos antes de exportar.");
        return;
      }
      const csvCell = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
      const lines = items.map((g) =>
        [csvCell(g.term), csvCell(`${g.translation}${g.notes ? "<br><small>" + g.notes + "</small>" : ""}`), csvCell(g.lang || "Athena")].join(",")
      );
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "athena-glossario-anki.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Arquivo CSV para Anki baixado!");
    });

    /* ---------------------------------------------------------
       TAB 3: ESCOLÁSTICA — DISTINÇÕES & AXIOMAS
       --------------------------------------------------------- */
    const distFilter = document.getElementById("distinctionFilterInput");
    const distList = document.getElementById("distinctionsList");

    function renderDistinctions(filterText = "") {
      if (!ScholData || !distList) return;
      const q = filterText.trim().toLowerCase();
      distList.innerHTML = "";
      ScholData.distinctions
        .filter((d) => !q || d.term.toLowerCase().includes(q) || d.latin.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q))
        .forEach((d) => {
          const card = document.createElement("div");
          card.className = "lex-card";

          const head = document.createElement("div");
          head.className = "lex-card-head";
          const title = document.createElement("div");
          const strong = document.createElement("strong");
          strong.className = "lex-term-title";
          strong.textContent = d.term;
          const sub = document.createElement("span");
          sub.className = "lex-latin-sub";
          sub.textContent = ` (${d.latin})`;
          title.appendChild(strong);
          title.appendChild(sub);

          const searchLexBtn = document.createElement("button");
          searchLexBtn.type = "button";
          searchLexBtn.className = "mini-chip";
          searchLexBtn.textContent = "Ver nos 6 Léxicos →";
          searchLexBtn.addEventListener("click", () => {
            const firstWord = d.term.split(/[\s/()]+/)[0];
            switchTab("lexicons");
            runLexSearch(firstWord);
          });

          head.appendChild(title);
          head.appendChild(searchLexBtn);

          const desc = document.createElement("p");
          desc.className = "lex-excerpt";
          desc.textContent = d.desc;

          card.appendChild(head);
          card.appendChild(desc);
          distList.appendChild(card);
        });
    }
    distFilter.addEventListener("input", () => renderDistinctions(distFilter.value));

    /* ---------------------------------------------------------
       TAB 4: LÓGICA PROPOSICIONAL (FNC/FND) + MODAL KRIPKE
       --------------------------------------------------------- */
    const logicInput = document.getElementById("logicFormulaInput");
    const logicVerdict = document.getElementById("logicVerdict");
    const logicNormals = document.getElementById("logicNormals");
    const logicTableWrap = document.getElementById("logicTableWrap");

    function runLogic() {
      const expr = logicInput.value.trim();
      if (!expr) {
        logicVerdict.textContent = "";
        logicNormals.textContent = "";
        logicTableWrap.innerHTML = "";
        return;
      }
      try {
        const res = Engines.buildTruthTable(expr);
        logicVerdict.textContent = `${res.classification} · ${res.trueCount} de ${res.totalRows} valorações verdadeiras`;
        logicVerdict.className =
          "logic-verdict " +
          (res.trueCount === res.totalRows ? "is-tautology" : res.trueCount === 0 ? "is-contradiction" : "is-contingent");

        logicNormals.innerHTML = "";
        const fndDiv = document.createElement("div");
        fndDiv.textContent = `FND: ${res.fnd}`;
        const fncDiv = document.createElement("div");
        fncDiv.textContent = `FNC: ${res.fnc}`;
        logicNormals.appendChild(fndDiv);
        logicNormals.appendChild(fncDiv);

        const table = document.createElement("table");
        table.className = "truth-table";
        const thead = document.createElement("thead");
        const headRow = document.createElement("tr");
        res.vars.forEach((v) => {
          const th = document.createElement("th");
          th.textContent = v;
          headRow.appendChild(th);
        });
        const thRes = document.createElement("th");
        thRes.textContent = "Fórmula";
        headRow.appendChild(thRes);
        thead.appendChild(headRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");
        res.rows.forEach((r) => {
          const tr = document.createElement("tr");
          res.vars.forEach((v) => {
            const td = document.createElement("td");
            td.textContent = r.env[v] ? "V" : "F";
            td.className = r.env[v] ? "val-true" : "val-false";
            tr.appendChild(td);
          });
          const tdRes = document.createElement("td");
          tdRes.textContent = r.result ? "V" : "F";
          tdRes.className = "res-col " + (r.result ? "val-true" : "val-false");
          tr.appendChild(tdRes);
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        logicTableWrap.innerHTML = "";
        logicTableWrap.appendChild(table);
      } catch (err) {
        logicVerdict.textContent = err.message;
        logicVerdict.className = "logic-verdict is-error";
        logicNormals.textContent = "";
        logicTableWrap.innerHTML = "";
      }
    }

    document.getElementById("evalLogicBtn").addEventListener("click", runLogic);
    logicInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runLogic(); }
    });
    document.querySelectorAll("[data-logic-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        logicInput.value = btn.dataset.logicPreset;
        runLogic();
      });
    });

    // Logic Equivalence (F1 == F2) & Quine-McCluskey / Karnaugh Simplifier
    const logicCompInput = document.getElementById("logicCompareInput");
    const logicEquivBox = document.getElementById("logicEquivBox");
    const compareBtn = document.getElementById("compareLogicBtn");
    const simplifyBtn = document.getElementById("simplifyKmapBtn");

    if (compareBtn && logicEquivBox) {
      compareBtn.addEventListener("click", () => {
        logicEquivBox.classList.remove("is-hidden");
        try {
          const r = Engines.compareFormulas(logicInput.value, logicCompInput.value);
          if (r.equivalent) {
            logicEquivBox.textContent = "Equivalentes (F₁ ≡ F₂): possuem exatamente a mesma tabela-verdade.";
          } else {
            const ent = r.f1ImpliesF2 ? "F₁ ⊨ F₂ (mas não recíproca)" : r.f2ImpliesF1 ? "F₂ ⊨ F₁ (mas não recíproca)" : "Independentes";
            logicEquivBox.textContent = `Não equivalentes (${ent}) · Contraexemplo: ${r.firstDiff}`;
          }
        } catch (err) {
          logicEquivBox.textContent = err.message;
        }
      });
    }

    if (simplifyBtn && logicEquivBox) {
      simplifyBtn.addEventListener("click", () => {
        logicEquivBox.classList.remove("is-hidden");
        try {
          const r = Engines.simplifyBooleanQM(logicInput.value);
          const kSummary = r.kmap.map((c) => c.val ? "1" : "0").join(" ");
          logicEquivBox.textContent = `Simplificação Mínima (Quine-McCluskey / Karnaugh): ${r.simplified}  |  Mapa [${r.vars.join(",")}]: ${kSummary}`;
        } catch (err) {
          logicEquivBox.textContent = err.message;
        }
      });
    }

    // Syllogism 8-Rule Validator
    const sylMaj = document.getElementById("sylMajSelect");
    const sylMin = document.getElementById("sylMinSelect");
    const sylCon = document.getElementById("sylConSelect");
    const sylFig = document.getElementById("sylFigSelect");
    const sylResult = document.getElementById("sylResultBox");

    function runSyllogism() {
      if (!sylMaj || !sylResult) return;
      const res = Engines.validateSyllogism(sylMaj.value, sylMin.value, sylCon.value, sylFig.value);
      if (res.valid) {
        sylResult.textContent = `Válido! Modo: ${res.moodName} (${res.key}) — cumpre todas as 8 regras.`;
        sylResult.className = "logic-verdict is-tautology";
      } else {
        sylResult.textContent = `Inválido (${res.key}): ${res.errors.join(" | ")}`;
        sylResult.className = "logic-verdict is-contradiction";
      }
    }
    [sylMaj, sylMin, sylCon, sylFig].forEach((el) => {
      if (el) el.addEventListener("change", runSyllogism);
    });
    runSyllogism();

    // Modal Kripke tester
    const modalInput = document.getElementById("modalFormulaInput");
    const modalSys = document.getElementById("modalSystemSelect");
    const modalResult = document.getElementById("modalResultBox");

    function runModal() {
      try {
        const res = Engines.checkModalValidity(modalInput.value, modalSys.value);
        if (res.valid) {
          modalResult.textContent = res.message;
          modalResult.className = "logic-verdict is-tautology";
        } else {
          modalResult.textContent = `Inválida em ${res.system} — ${res.counterexample}`;
          modalResult.className = "logic-verdict is-contradiction";
        }
      } catch (err) {
        modalResult.textContent = err.message;
        modalResult.className = "logic-verdict is-error";
      }
    }
    document.getElementById("evalModalBtn").addEventListener("click", runModal);
    modalSys.addEventListener("change", runModal);
    document.querySelectorAll("[data-modal-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        modalInput.value = btn.dataset.modalPreset;
        runModal();
      });
    });

    // Urráburu Interactive Flashcards (Portuguese)
    const urrChipsRow = document.getElementById("urraburuChipsRow");
    const urrCardView = document.getElementById("urraburuCardView");
    if (ScholData?.urraburuCards && urrChipsRow && urrCardView) {
      let activeCardId = ScholData.urraburuCards[0].id;
      const renderUrrCard = (card) => {
        urrCardView.innerHTML = "";
        const head = document.createElement("div");
        head.className = "lex-card-head";
        const title = document.createElement("strong");
        title.className = "lex-term-title";
        title.textContent = card.title;
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "mini-chip";
        addBtn.textContent = "+ Caderno";
        addBtn.addEventListener("click", async () => {
          const body = card.items.map((it) => `- **[${it.tag}]** ${it.text}`).join("\n");
          await appendToNotes(`### ${card.title}\n${body}`);
          showToast("Ficha de Lógica salva no Caderno!");
        });
        head.appendChild(title);
        head.appendChild(addBtn);
        urrCardView.appendChild(head);

        card.items.forEach((it) => {
          const row = document.createElement("div");
          row.className = "urraburu-item";
          const badge = document.createElement("span");
          badge.className = `logic-tag tag-${it.tag}`;
          badge.textContent = it.tag;
          const txt = document.createElement("span");
          txt.textContent = it.text;
          row.appendChild(badge);
          row.appendChild(txt);
          urrCardView.appendChild(row);
        });
      };

      ScholData.urraburuCards.forEach((card) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mini-chip" + (card.id === activeCardId ? " is-active" : "");
        btn.textContent = card.label;
        btn.addEventListener("click", () => {
          activeCardId = card.id;
          urrChipsRow.querySelectorAll(".mini-chip").forEach((b) => b.classList.toggle("is-active", b === btn));
          renderUrrCard(card);
        });
        urrChipsRow.appendChild(btn);
      });
      renderUrrCard(ScholData.urraburuCards[0]);
    }

    // Compact Logica_compacta.json Explorer (Urráburu)
    const urrDispSel = document.getElementById("urraburuDispSelect");
    const urrTagSel = document.getElementById("urraburuTagSelect");
    const urrSearch = document.getElementById("urraburuSearchInput");
    const urrBookList = document.getElementById("urraburuBookList");
    let urrDataCache = null;

    function flattenUrrNode(node, pathAcc, out) {
      const path = pathAcc ? `${pathAcc} › ${node.h}` : node.h;
      (node.x || []).forEach((raw) => {
        const m = raw.match(/^([RDTPOSEQN]):([\s\S]+)$/);
        const tag = m ? m[1] : "N";
        const text = (m ? m[2] : raw).trim();
        out.push({ path, tag, text });
      });
      (node.c || []).forEach((child) => flattenUrrNode(child, path, out));
    }

    function renderUrrBook() {
      if (!urrDataCache || !urrBookList) return;
      const dispIdx = urrDispSel.value;
      const tagFilter = urrTagSel.value;
      const q = urrSearch.value.trim().toLowerCase();

      const items = [];
      const nodes = dispIdx === "all" ? urrDataCache.book.c : [urrDataCache.book.c[Number(dispIdx)]];
      nodes.forEach((n) => { if (n) flattenUrrNode(n, "", items); });

      const filtered = items
        .filter((it) => (tagFilter === "all" || it.tag === tagFilter) && (!q || it.text.toLowerCase().includes(q) || it.path.toLowerCase().includes(q)))
        .slice(0, 50);

      urrBookList.innerHTML = "";
      if (!filtered.length) {
        const empty = document.createElement("div");
        empty.className = "ref-box";
        empty.textContent = "Nenhum item encontrado para esse filtro.";
        urrBookList.appendChild(empty);
        return;
      }

      filtered.forEach((it) => {
        const card = document.createElement("div");
        card.className = "lex-card";
        const head = document.createElement("div");
        head.className = "lex-card-head";
        const pth = document.createElement("span");
        pth.className = "lex-latin-sub";
        pth.textContent = it.path;
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "mini-chip";
        addBtn.textContent = "+ Caderno";
        addBtn.addEventListener("click", async () => {
          await appendToNotes(`> **[${it.tag}]** *${it.path}*\n> ${it.text}`);
          showToast("Trecho do Urráburu salvo!");
        });
        head.appendChild(pth);
        head.appendChild(addBtn);

        const row = document.createElement("div");
        row.className = "urraburu-item";
        const badge = document.createElement("span");
        badge.className = `logic-tag tag-${it.tag}`;
        badge.textContent = it.tag;
        const txt = document.createElement("span");
        txt.textContent = it.text;
        row.appendChild(badge);
        row.appendChild(txt);

        card.appendChild(head);
        card.appendChild(row);
        urrBookList.appendChild(card);
      });
    }

    async function ensureUrrBookReady() {
      if (urrDataCache || !urrDispSel) return;
      try {
        const url =
          typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id
            ? chrome.runtime.getURL("data/logica_urraburu.json")
            : "data/logica_urraburu.json";
        urrDataCache = await (await fetch(url)).json();
        const optAll = document.createElement("option");
        optAll.value = "all";
        optAll.textContent = "Todas as Disputas (Urráburu)";
        urrDispSel.appendChild(optAll);
        urrDataCache.book.c.forEach((d, idx) => {
          const opt = document.createElement("option");
          opt.value = String(idx);
          opt.textContent = d.h.slice(0, 48);
          urrDispSel.appendChild(opt);
        });
        renderUrrBook();
      } catch {
        if (urrBookList) urrBookList.textContent = "Abra via extensão instalada no navegador para ler o compêndio.";
      }
    }

    const logicTabBtn = document.querySelector('[data-wb-tab="logic"]');
    if (logicTabBtn) logicTabBtn.addEventListener("click", ensureUrrBookReady);
    if (urrDispSel) urrDispSel.addEventListener("change", renderUrrBook);
    if (urrTagSel) urrTagSel.addEventListener("change", renderUrrBook);
    if (urrSearch) urrSearch.addEventListener("input", renderUrrBook);

    /* ---------------------------------------------------------
       TAB 5: MATEMÁTICA, PLOTTER 2D, MATRIZES & LATEX PREVIEW
       --------------------------------------------------------- */
    const mathInput = document.getElementById("mathExprInput");
    const mathResult = document.getElementById("mathResult");
    const plotInput = document.getElementById("plotExprInput");
    const plotCanvas = document.getElementById("plotCanvas");
    const matrixInput = document.getElementById("matrixInput");
    const matrixResult = document.getElementById("matrixResultBox");
    const latexInput = document.getElementById("latexPreviewInput");
    const latexOutput = document.getElementById("latexPreviewOutput");
    const symbolPaletteRow = document.getElementById("symbolPaletteRow");

    mathInput.addEventListener("input", () => {
      const raw = mathInput.value.trim();
      if (!raw) { mathResult.textContent = "= —"; return; }
      try {
        const val = Engines.evalMath(raw);
        mathResult.textContent = `= ${Number.isInteger(val) ? val : Number(val.toPrecision(12))}`;
      } catch (err) {
        mathResult.textContent = err.message;
      }
    });

    function runPlot() {
      const ok = Engines.plotFunction(plotCanvas, plotInput.value || "sin(x)/x");
      if (!ok) showToast("Expressão de gráfico inválida. Use variável x.");
    }
    document.getElementById("plotBtn").addEventListener("click", runPlot);
    plotInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); runPlot(); }
    });

    document.getElementById("evalMatrixBtn").addEventListener("click", () => {
      try {
        const res = Engines.analyzeMatrix(matrixInput.value);
        const fmtRow = (r) => "[ " + r.map((v) => Number(v.toFixed(4))).join("  ") + " ]";
        let out = `det(M) = ${Number(res.det.toFixed(6))}\nTransposta:\n${res.transpose.map(fmtRow).join("\n")}`;
        if (res.inverse) {
          out += `\nInversa M⁻¹:\n${res.inverse.map(fmtRow).join("\n")}`;
        } else {
          out += "\nMatriz singular (sem inversa).";
        }
        matrixResult.textContent = out;
      } catch (err) {
        matrixResult.textContent = err.message;
      }
    });

    const LatexStudio = window.AthenaLatex;
    const latexEngineMathJaxBtn = document.getElementById("latexEngineMathJaxBtn");
    const latexEngineMiktexBtn = document.getElementById("latexEngineMiktexBtn");
    const latexEngineStatus = document.getElementById("latexEngineStatus");
    const latexPresetsRow = document.getElementById("latexPresetsRow");
    const latexWarnBanner = document.getElementById("latexWarnBanner");
    const latexWarnText = document.getElementById("latexWarnText");
    const latexWarnCompileBtn = document.getElementById("latexWarnCompileBtn");
    const latexWhiteBtn = document.getElementById("latexWhiteBtn");
    const latexBlackBtn = document.getElementById("latexBlackBtn");
    const latexGoldBtn = document.getElementById("latexGoldBtn");
    const latexScaleSel = document.getElementById("latexScaleSelect");
    const latexCompileBtn = document.getElementById("latexCompileBtn");
    const latexPreambleIn = document.getElementById("latexPreambleInput");
    const latexDownloadSvgBtn = document.getElementById("latexDownloadSvgBtn");

    let latexInkColor = "white";
    let latexEngineMode = "mathjax";
    let lastMathJaxSvg = null;
    let lastMiktexRender = null;
    let latexDebounceTimer = null;
    const LATEX_PREF_KEY = "athena_latex_prefs_v1";

    function saveLatexPrefs() {
      if (typeof webext !== "undefined" && webext.storage?.local) {
        webext.storage.local
          .set({
            [LATEX_PREF_KEY]: {
              color: latexInkColor,
              scale: latexScaleSel?.value || "3",
              preamble: latexPreambleIn?.value || ""
            }
          })
          .catch(() => {});
      }
    }

    function setLatexWarn(msg, showBtn = true) {
      if (!latexWarnBanner) return;
      if (!msg) {
        latexWarnBanner.classList.add("is-hidden");
        return;
      }
      latexWarnText.textContent = msg;
      if (latexWarnCompileBtn) latexWarnCompileBtn.style.display = showBtn ? "inline-flex" : "none";
      latexWarnBanner.classList.remove("is-hidden");
    }

    function setLatexInk(color) {
      latexInkColor = color;
      latexWhiteBtn?.classList.toggle("is-active", color === "white");
      latexBlackBtn?.classList.toggle("is-active", color === "black");
      latexGoldBtn?.classList.toggle("is-active", color === "gold");
      latexOutput.classList.toggle("is-black-ink", color === "black");
      latexOutput.classList.toggle("is-gold-ink", color === "gold");
      saveLatexPrefs();
      if (latexEngineMode === "miktex") compileWithMiKTeX(false);
      else updateLatex();
    }

    function setLatexEngineMode(mode) {
      latexEngineMode = mode;
      latexEngineMathJaxBtn?.classList.toggle("is-active", mode === "mathjax");
      latexEngineMiktexBtn?.classList.toggle("is-active", mode === "miktex");
      if (latexDownloadSvgBtn) latexDownloadSvgBtn.style.display = mode === "mathjax" ? "inline-flex" : "none";
      if (mode === "mathjax") {
        lastMiktexRender = null;
        if (latexEngineStatus) {
          latexEngineStatus.textContent = "Motor MathJax 3 offline ativo · suporte completo AMS, Lógica, Filosofia e Fontes.";
        }
        updateLatex();
      } else {
        if (latexEngineStatus) {
          latexEngineStatus.textContent = "Motor MiKTeX real (pdflatex) · TikZ, tikz-cd, bussproofs, ebproof, stmaryrd, tipa.";
        }
        compileWithMiKTeX(false);
      }
    }

    async function compileWithMiKTeX(force = false) {
      if (!LatexStudio) return;
      const code = latexInput.value.trim();
      if (!code) {
        latexOutput.textContent = "—";
        setLatexWarn("");
        return;
      }
      const preamble = latexPreambleIn?.value || "";
      const scale = Number(latexScaleSel?.value || 3);
      if (latexCompileBtn) latexCompileBtn.disabled = true;
      setLatexWarn("");
      if (latexEngineStatus) latexEngineStatus.textContent = "Compilando com MiKTeX local...";

      const res = await LatexStudio.renderMiKTeX({
        code,
        preamble,
        color: latexInkColor,
        scale,
        force
      });
      if (latexCompileBtn) latexCompileBtn.disabled = false;

      if (!res?.ok) {
        lastMiktexRender = null;
        const errTxt = res?.hostMissing
          ? "Auxiliar local desconectado. Consulte host/install_host.ps1 (Chromium) ou host/install_gecko.py (Firefox) no README."
          : res?.error || "Erro na compilação MiKTeX.";
        if (latexEngineStatus) latexEngineStatus.textContent = "Falha na compilação MiKTeX.";
        setLatexWarn(errTxt, false);
        return;
      }

      lastMiktexRender = {
        ...res,
        code,
        preamble,
        color: latexInkColor,
        scale
      };
      latexOutput.innerHTML = "";
      const img = document.createElement("img");
      img.className = "latex-miktex-img";
      img.src = res.pngDataUrl;
      img.alt = "Fórmula compilada em MiKTeX";
      latexOutput.appendChild(img);
      if (latexEngineStatus) {
        latexEngineStatus.textContent = `MiKTeX OK · ${res.width}×${res.height} px · ${res.cached ? "cache instantâneo" : `${res.elapsedMs} ms`}`;
      }
    }

    function updateLatex() {
      if (!LatexStudio) {
        latexOutput.innerHTML = Engines.renderLatexToHtml(latexInput.value);
        return;
      }
      const raw = latexInput.value;
      const res = LatexStudio.renderMathJax(raw, latexInkColor);
      if (res.empty) {
        lastMathJaxSvg = null;
        latexOutput.textContent = "—";
        setLatexWarn("");
        return;
      }
      if (res.svg) {
        lastMathJaxSvg = res.svg;
        latexOutput.innerHTML = "";
        latexOutput.appendChild(res.svg);
      } else {
        lastMathJaxSvg = null;
        latexOutput.innerHTML = Engines.renderLatexToHtml(raw);
      }

      if (LatexStudio.needsMiKTeX(raw)) {
        setLatexWarn("Este código usa ambiente TeX avançado (TikZ / tikz-cd / forest / ebproof).", true);
      } else if (res.hasError) {
        setLatexWarn(`Comando não reconhecido no MathJax (${res.errorText || "sintaxe TeX"}). Use o MiKTeX Real:`, true);
      } else {
        setLatexWarn("");
      }
    }

    function hasCurrentMiktexPng() {
      return Boolean(
        lastMiktexRender &&
          lastMiktexRender.code === latexInput.value.trim() &&
          lastMiktexRender.preamble === (latexPreambleIn?.value || "") &&
          lastMiktexRender.color === latexInkColor &&
          lastMiktexRender.scale === Number(latexScaleSel?.value || 3)
      );
    }

    async function getExportPngArtifact() {
      const scale = Number(latexScaleSel?.value || 3);
      if (hasCurrentMiktexPng()) {
        const blob = await fetch(lastMiktexRender.pngDataUrl).then((r) => r.blob());
        return { blob, dataUrl: lastMiktexRender.pngDataUrl };
      }
      if (LatexStudio && lastMathJaxSvg) {
        const res = await LatexStudio.svgToPngCanvas(lastMathJaxSvg, latexInkColor, scale);
        return { blob: res.blob, dataUrl: res.pngDataUrl };
      }
      const canvas = Engines.renderLatexToCanvas(latexInput.value, latexInkColor);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      return { blob, dataUrl: canvas.toDataURL("image/png") };
    }

    if (LatexStudio && latexPresetsRow) {
      LatexStudio.PRESETS.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mini-chip";
        btn.textContent = p.label;
        btn.addEventListener("click", () => {
          latexInput.value = p.code;
          if (p.engine === "miktex") {
            setLatexEngineMode("miktex");
          } else {
            setLatexEngineMode("mathjax");
          }
        });
        latexPresetsRow.appendChild(btn);
      });
    }

    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      chrome.storage.local.get([LATEX_PREF_KEY], (res) => {
        const prefs = res?.[LATEX_PREF_KEY];
        if (prefs?.scale && latexScaleSel) latexScaleSel.value = String(prefs.scale);
        if (typeof prefs?.preamble === "string" && latexPreambleIn) latexPreambleIn.value = prefs.preamble;
        if (prefs?.color) setLatexInk(prefs.color);
      });
    }

    latexInput.addEventListener("input", () => {
      if (latexEngineMode === "miktex") return;
      clearTimeout(latexDebounceTimer);
      latexDebounceTimer = setTimeout(updateLatex, 55);
    });
    latexInput.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.key === "Enter") {
        e.preventDefault();
        setLatexEngineMode("miktex");
      }
    });
    latexPreambleIn?.addEventListener("change", saveLatexPrefs);
    latexScaleSel?.addEventListener("change", () => {
      saveLatexPrefs();
      if (latexEngineMode === "miktex") compileWithMiKTeX(false);
    });

    latexEngineMathJaxBtn?.addEventListener("click", () => setLatexEngineMode("mathjax"));
    latexEngineMiktexBtn?.addEventListener("click", () => setLatexEngineMode("miktex"));
    document.getElementById("latexCopyPromptBtn")?.addEventListener("click", async () => {
      const promptText = [
        "Responda sempre em um único bloco de código LaTeX pronto para copiar e colar, feito para um compilador que já está em modo matemático automático:",
        "- Proibido usar $ ou $$.",
        "- Envolva tudo em \\begin{aligned} ... \\end{aligned}, alinhando cada linha com & no início e quebrando com \\\\.",
        "- Coloque todo texto normal dentro de \\text{} ou \\textbf{}."
      ].join("\n");
      try {
        await navigator.clipboard.writeText(promptText);
        showToast("Comanda LaTeX copiada!");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = promptText;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        showToast(ok ? "Comanda LaTeX copiada!" : "Não foi possível copiar a comanda.");
      }
    });
    latexCompileBtn?.addEventListener("click", () => {
      latexEngineMode = "miktex";
      latexEngineMathJaxBtn?.classList.remove("is-active");
      latexEngineMiktexBtn?.classList.add("is-active");
      if (latexDownloadSvgBtn) latexDownloadSvgBtn.style.display = "none";
      compileWithMiKTeX(true);
    });
    latexWarnCompileBtn?.addEventListener("click", () => setLatexEngineMode("miktex"));

    latexWhiteBtn?.addEventListener("click", () => setLatexInk("white"));
    latexBlackBtn?.addEventListener("click", () => setLatexInk("black"));
    latexGoldBtn?.addEventListener("click", () => setLatexInk("gold"));

    document.getElementById("latexCopyPngBtn").addEventListener("click", async () => {
      try {
        const { blob } = await getExportPngArtifact();
        if (!blob) return;
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        const lbl = latexInkColor === "white" ? "branca" : latexInkColor === "black" ? "preta" : "dourada";
        showToast(`Imagem PNG transparente (${lbl}) copiada!`);
      } catch {
        showToast("Permissão de imagem bloqueada; use o botão PNG para baixar.");
      }
    });

    document.getElementById("latexDownloadPngBtn").addEventListener("click", async () => {
      try {
        const { dataUrl } = await getExportPngArtifact();
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `formula-athena-${latexInkColor}.png`;
        a.click();
      } catch {
        showToast("Erro ao gerar PNG da fórmula.");
      }
    });

    latexDownloadSvgBtn?.addEventListener("click", () => {
      if (!LatexStudio || !lastMathJaxSvg) {
        showToast("Gere uma fórmula no modo Instantâneo para baixar o SVG.");
        return;
      }
      const { svgText } = LatexStudio.serializeColoredSvg(lastMathJaxSvg, latexInkColor);
      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `formula-athena-${latexInkColor}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });

    (LatexStudio?.EXTENDED_SYMBOLS || Engines.SYMBOL_PALETTE).forEach((sym) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "char-chip";
      btn.textContent = sym;
      btn.title = "Clique: copiar · Shift+clique: inserir no editor LaTeX";
      btn.addEventListener("click", async (e) => {
        if (e.shiftKey && latexInput) {
          const start = latexInput.selectionStart ?? latexInput.value.length;
          const end = latexInput.selectionEnd ?? start;
          latexInput.value = latexInput.value.slice(0, start) + sym + latexInput.value.slice(end);
          latexInput.focus();
          latexInput.selectionStart = latexInput.selectionEnd = start + sym.length;
          if (latexEngineMode === "mathjax") updateLatex();
          return;
        }
        try {
          await navigator.clipboard.writeText(sym);
          showToast(`Símbolo copiado: ${sym}`);
        } catch {
          showToast(`Símbolo: ${sym}`);
        }
      });
      symbolPaletteRow.appendChild(btn);
    });

    /* ---------------------------------------------------------
       TAB 6: DEV TOOLS (BASES, JSON, REGEX, UNICODE INSPECTOR)
       --------------------------------------------------------- */
    const baseDec = document.getElementById("baseDecInput");
    const baseHex = document.getElementById("baseHexInput");
    const baseBin = document.getElementById("baseBinInput");

    function syncBases(from, valStr) {
      const clean = valStr.trim();
      if (!clean) { baseDec.value = ""; baseHex.value = ""; baseBin.value = ""; return; }
      let num;
      if (from === "dec") num = Number.parseInt(clean, 10);
      else if (from === "hex") num = Number.parseInt(clean.replace(/^0x/i, ""), 16);
      else num = Number.parseInt(clean.replace(/^0b/i, ""), 2);
      if (Number.isNaN(num)) return;
      if (from !== "dec") baseDec.value = String(num);
      if (from !== "hex") baseHex.value = "0x" + num.toString(16).toUpperCase();
      if (from !== "bin") baseBin.value = num.toString(2);
    }
    baseDec.addEventListener("input", () => syncBases("dec", baseDec.value));
    baseHex.addEventListener("input", () => syncBases("hex", baseHex.value));
    baseBin.addEventListener("input", () => syncBases("bin", baseBin.value));

    const jsonInput = document.getElementById("devJsonInput");
    const jsonStatus = document.getElementById("devJsonStatus");
    document.getElementById("devJsonFormatBtn").addEventListener("click", () => {
      try {
        jsonInput.value = JSON.stringify(JSON.parse(jsonInput.value), null, 2);
        jsonStatus.textContent = "JSON válido e formatado.";
      } catch (err) {
        jsonStatus.textContent = `Erro JSON: ${err.message}`;
      }
    });
    document.getElementById("devJsonMinBtn").addEventListener("click", () => {
      try {
        jsonInput.value = JSON.stringify(JSON.parse(jsonInput.value));
        jsonStatus.textContent = "JSON válido e minificado.";
      } catch (err) {
        jsonStatus.textContent = `Erro JSON: ${err.message}`;
      }
    });

    const regexPat = document.getElementById("devRegexPattern");
    const regexFlags = document.getElementById("devRegexFlags");
    const regexText = document.getElementById("devRegexText");
    const regexOut = document.getElementById("devRegexOutput");

    function runRegex() {
      const p = regexPat.value;
      if (!p) { regexOut.textContent = "—"; return; }
      try {
        const re = new RegExp(p, regexFlags.value || "g");
        const matches = Array.from(regexText.value.matchAll(re.global ? re : new RegExp(p, (regexFlags.value || "") + "g")));
        regexOut.textContent = matches.length
          ? `${matches.length} correspondência(s): ${matches.map((m) => `"${m[0]}"`).slice(0, 12).join(", ")}`
          : "Nenhuma correspondência.";
      } catch (err) {
        regexOut.textContent = `Regex inválida: ${err.message}`;
      }
    }
    regexPat.addEventListener("input", runRegex);
    regexFlags.addEventListener("input", runRegex);
    regexText.addEventListener("input", runRegex);

    const unicodeInput = document.getElementById("devUnicodeInput");
    const unicodeOut = document.getElementById("devUnicodeOutput");
    unicodeInput.addEventListener("input", () => {
      const val = unicodeInput.value;
      if (!val) { unicodeOut.textContent = "—"; return; }
      const pts = Array.from(val).map((ch) => {
        const cp = ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
        return `${ch} (U+${cp})`;
      });
      unicodeOut.textContent = `NFC len=${val.normalize("NFC").length} · NFD len=${val.normalize("NFD").length} | ${pts.join("  ")}`;
    });

    // Initial renders
    renderGlossary();
    renderDistinctions();
    runLogic();
    runModal();
    runPlot();
    updateLatex();

    // Handle ?lex=... or ?dict=... query params from Context Menu or Omnibox
    const params = new URLSearchParams(window.location.search);
    const lexParam = params.get("lex");
    const dictParam = params.get("dict");
    const dictLangParam = params.get("lang");
    if (dictParam) {
      modal.classList.remove("is-hidden");
      switchTab("dictionary");
      runDictSearch(dictLangParam || "lat", dictParam);
    } else if (lexParam) {
      modal.classList.remove("is-hidden");
      switchTab("lexicons");
      runLexSearch(lexParam);
    }

    return {
      openLexiconSearch: (term) => {
        modal.classList.remove("is-hidden");
        switchTab("lexicons");
        runLexSearch(term);
      },
      openDictionarySearch: (lang, term) => {
        modal.classList.remove("is-hidden");
        switchTab("dictionary");
        runDictSearch(lang || "lat", term);
      },
      openBibleSearch: async (query) => {
        modal.classList.remove("is-hidden");
        switchTab("bible");
        bibleSearchInput.value = query || "";
        await runBibleSearch();
      },
      openUrraburuSearch: async (query) => {
        modal.classList.remove("is-hidden");
        switchTab("logic");
        await ensureUrrBookReady();
        if (urrSearch) {
          urrSearch.value = query || "";
          renderUrrBook();
        }
      },
      openNapoleaoSearch: async (query) => {
        modal.classList.remove("is-hidden");
        switchTab("greek");
        await ensureNapoleaoReady();
        napSection?.scrollIntoView({ behavior: "smooth", block: "start" });
        if (query) runNapSearch(query);
      },
      refreshGlossary: renderGlossary
    };
  }

  return { init };
})();
