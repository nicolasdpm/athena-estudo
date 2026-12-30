/* Athena Estudo — Toolbar Popup Logic */
(function () {
  const DEFAULTS = window.ATHENA_DEFAULTS;
  const Storage = window.AthenaStorage;

  const READER_DARK_CSS = `
    html {
      filter: invert(0.91) hue-rotate(180deg) contrast(0.95) !important;
      background-color: #111318 !important;
    }
    img, video, picture, svg, canvas, iframe {
      filter: invert(1) hue-rotate(180deg) !important;
    }
  `;

  const READER_SEPIA_CSS = `
    html {
      filter: sepia(0.28) brightness(0.92) contrast(0.98) !important;
    }
  `;

  let currentTab = null;
  let currentHost = "";
  let ytVideoMeta = null;

  function setStatus(msg) {
    document.getElementById("popupStatus").textContent = msg;
  }

  function autoBadge(title) {
    const clean = (title || "").trim();
    if (!clean) return "★";
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  async function getSelectedTextOnTab() {
    if (!currentTab?.id || !chrome.scripting || !/^https?:\/\//i.test(currentTab.url || "")) {
      return "";
    }
    try {
      const results = await webext.scripting.executeScript({
        target: { tabId: currentTab.id },
        func: () => (window.getSelection ? window.getSelection().toString().trim() : "")
      });
      return results?.[0]?.result || "";
    } catch {
      return "";
    }
  }

  async function copyTextSafely(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        return ok;
      } catch {
        return false;
      }
    }
  }

  async function copyPageCitation(format) {
    if (!currentTab?.url || !/^https?:|^file:/i.test(currentTab.url)) {
      setStatus("Abra uma página ou PDF para gerar citação.");
      return;
    }
    let info = {
      title: (currentTab.title || "Sem título").trim(),
      url: currentTab.url,
      host: (() => {
        try { return new URL(currentTab.url).hostname.replace(/^www\./, "") || "local"; } catch { return "local"; }
      })(),
      author: ""
    };

    if (currentTab.id && /^https?:\/\//i.test(currentTab.url)) {
      try {
        const results = await webext.scripting.executeScript({
          target: { tabId: currentTab.id },
          func: () => ({
            title: (document.title || "Sem título").trim(),
            url: window.location.href,
            host: window.location.hostname.replace(/^www\./, ""),
            author:
              document.querySelector('meta[name="author"], meta[name="citation_author"], meta[property="article:author"]')?.content || ""
          })
        });
        if (results?.[0]?.result) info = results[0].result;
      } catch {
        // Fallback to currentTab metadata if scripting is blocked
      }
    }

    const now = new Date();
    const year = now.getFullYear();
    const monthsPt = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
    const accessDate = `${now.getDate()} ${monthsPt[now.getMonth()]} ${year}`;

    let text = "";
    if (format === "bibtex") {
      const slug = info.host.split(".")[0].replace(/[^a-z0-9]/gi, "") || "web";
      const authorLine = info.author ? `  author = {${info.author}},\n` : "";
      text = `@misc{${slug}${year},\n${authorLine}  title = {${info.title}},\n  howpublished = {\\url{${info.url}}},\n  year = {${year}},\n  note = {Acesso em: ${accessDate}}\n}`;
    } else {
      const authorPart = info.author ? `${info.author.toUpperCase()}. ` : "";
      text = `${authorPart}${info.title}. Disponível em: <${info.url}>. Acesso em: ${accessDate}.`;
    }

    const ok = await copyTextSafely(text);
    setStatus(ok ? `Citação ${format.toUpperCase()} copiada!` : "Não foi possível copiar para a área de transferência.");
  }

  async function applyReaderCss(mode) {
    if (!currentTab?.id || !chrome.scripting) {
      setStatus("Abra uma página web comum para usar o modo leitura.");
      return;
    }
    if (!/^https?:\/\//i.test(currentTab.url || "")) {
      setStatus("Páginas internas do navegador não permitem filtro.");
      return;
    }

    try {
      await webext.scripting.removeCSS({ target: { tabId: currentTab.id }, css: READER_DARK_CSS }).catch(() => {});
      await webext.scripting.removeCSS({ target: { tabId: currentTab.id }, css: READER_SEPIA_CSS }).catch(() => {});

      if (mode === "dark") {
        await webext.scripting.insertCSS({ target: { tabId: currentTab.id }, css: READER_DARK_CSS });
        setStatus("Modo leitura escuro ativado.");
      } else if (mode === "sepia") {
        await webext.scripting.insertCSS({ target: { tabId: currentTab.id }, css: READER_SEPIA_CSS });
        setStatus("Modo leitura sépia ativado.");
      } else {
        setStatus("Visual original restaurado.");
      }
    } catch {
      setStatus("Não foi possível aplicar nesta página.");
    }
  }

  /* Run inside YouTube MAIN world to read active video's caption tracks */
  async function ytFetchTracksInPage() {
    const vid = new URLSearchParams(window.location.search).get("v");
    if (!vid) return null;

    let pr = null;
    const player = document.getElementById("movie_player");
    if (player && typeof player.getPlayerResponse === "function") {
      const cand = player.getPlayerResponse();
      if (cand?.videoDetails?.videoId === vid) pr = cand;
    }
    if (!pr && window.ytInitialPlayerResponse?.videoDetails?.videoId === vid) {
      pr = window.ytInitialPlayerResponse;
    }
    if (!pr) {
      const html = await fetch(window.location.href).then((r) => r.text());
      const m = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\});/s);
      if (m) {
        try { pr = JSON.parse(m[1]); } catch { pr = null; }
      }
    }

    const tracks = pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
    return {
      videoId: vid,
      title: pr?.videoDetails?.title || document.title.replace(/\s*-\s*YouTube$/, ""),
      author: pr?.videoDetails?.author || "",
      url: window.location.href,
      tracks: tracks.map((t) => ({
        baseUrl: t.baseUrl,
        lang: t.languageCode,
        kind: t.kind || "",
        vssId: t.vssId || "",
        name: t.name?.simpleText || t.name?.runs?.map((r) => r.text).join("") || t.languageCode,
        isAuto: t.kind === "asr"
      }))
    };
  }

  /* Run inside YouTube MAIN world to fetch exact track via player pot-signed timedtext, with SPA-safe DOM fallback */
  async function ytFetchCuesInPage(trackSpec) {
    const spec = typeof trackSpec === "string" ? { baseUrl: trackSpec } : (trackSpec || {});

    const parseJson3 = (rawText) => {
      if (!rawText || !rawText.trim().startsWith("{")) return [];
      try {
        const data = JSON.parse(rawText);
        const cues = [];
        for (const ev of data.events || []) {
          if (!ev.segs) continue;
          const txt = ev.segs.map((s) => s.utf8 || "").join("").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
          if (txt) cues.push({ startMs: ev.tStartMs || 0, durMs: ev.dDurationMs || 0, text: txt });
        }
        return cues;
      } catch {
        return [];
      }
    };

    const parseXml = (xmlStr) => {
      if (!xmlStr || !xmlStr.trim().startsWith("<")) return [];
      try {
        const doc = new DOMParser().parseFromString(xmlStr, "text/xml");
        const cues = [];
        doc.querySelectorAll("text, p").forEach((el) => {
          const start = Number.parseFloat(el.getAttribute("start") || "0") * 1000 || Number.parseInt(el.getAttribute("t") || "0", 10);
          const dur = Number.parseFloat(el.getAttribute("dur") || "0") * 1000 || Number.parseInt(el.getAttribute("d") || "0", 10);
          const txt = (el.textContent || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
          if (txt) cues.push({ startMs: start, durMs: dur, text: txt });
        });
        return cues;
      } catch {
        return [];
      }
    };

    const fetchSignedTimedText = async (urlStr, tlang) => {
      const u = new URL(urlStr);
      u.searchParams.set("fmt", "json3");
      if (tlang) u.searchParams.set("tlang", tlang);
      else u.searchParams.delete("tlang");

      try {
        const res = await fetch(u.toString(), { credentials: "include" });
        const raw = await res.text();
        const jsonCues = parseJson3(raw);
        if (jsonCues.length) return jsonCues;
      } catch { /* fall through */ }

      if (!tlang) {
        try {
          const ux = new URL(urlStr);
          ux.searchParams.delete("fmt");
          const res = await fetch(ux.toString(), { credentials: "include" });
          const xmlCues = parseXml(await res.text());
          if (xmlCues.length) return xmlCues;
        } catch { /* fall through */ }
      }
      return [];
    };

    const parseTimestampMs = (raw) => {
      const parts = String(raw || "").trim().split(":").map((n) => Number.parseInt(n, 10));
      if (!parts.length || parts.some(Number.isNaN)) return 0;
      return parts.reduce((acc, val) => acc * 60 + val, 0) * 1000;
    };

    const readDomTranscript = () => {
      const variants = [
        {
          host: "transcript-segment-view-model",
          ts: ".ytwTranscriptSegmentViewModelTimestamp",
          txt: "span.ytAttributedStringHost, span[role='text']"
        },
        {
          host: "ytd-transcript-segment-renderer",
          ts: ".segment-timestamp",
          txt: ".segment-text, yt-formatted-string.segment-text"
        }
      ];
      for (const v of variants) {
        const segs = Array.from(document.querySelectorAll(v.host));
        if (!segs.length) continue;
        const out = [];
        for (const seg of segs) {
          const tsEl = seg.querySelector(v.ts);
          const txtEl = seg.querySelector(v.txt);
          const text = (txtEl?.textContent || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
          if (text) {
            out.push({ startMs: parseTimestampMs(tsEl?.textContent), durMs: 0, text });
          }
        }
        if (out.length) return out;
      }
      return [];
    };

    const ensureTranscriptTabSelected = () => {
      const panel = document.querySelector(
        'ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]'
      );
      if (!panel) return false;
      const tabs = Array.from(panel.querySelectorAll('[role="tab"], button'));
      const tab = tabs.find((el) => /transcri/i.test(el.textContent || el.getAttribute("aria-label") || ""));
      if (tab && tab.getAttribute("aria-selected") !== "true") {
        tab.click();
        return true;
      }
      return false;
    };

    // 1) Fast path: direct timedtext fetch (works when no pot token is enforced)
    if (spec.baseUrl && spec.baseUrl !== "__DOM__") {
      const directCues = await fetchSignedTimedText(spec.baseUrl, spec.tlang);
      if (directCues.length) return { cues: directCues, source: "direct" };
    }

    // 2) Player-triggered timedtext with valid pot token via performance resource timings
    const player = document.getElementById("movie_player");
    if (player && spec.lang && typeof player.setOption === "function") {
      const prevTrack = typeof player.getOption === "function" ? player.getOption("captions", "track") : null;
      const subBtn = document.querySelector(".ytp-subtitles-button");
      const wasSubPressed = subBtn?.getAttribute("aria-pressed") === "true";

      try {
        player.loadModule?.("captions");
        const trackList = player.getOption?.("captions", "tracklist");
        if ((!Array.isArray(trackList) || !trackList.length) && subBtn && !wasSubPressed) {
          subBtn.click();
          await new Promise((r) => setTimeout(r, 250));
        }

        const trackObj = { languageCode: spec.lang };
        if (spec.kind) trackObj.kind = spec.kind;
        if (spec.vssId) trackObj.vss_id = spec.vssId;

        for (let attempt = 0; attempt < 2; attempt++) {
          performance.clearResourceTimings?.();
          player.setOption("captions", "track", {});
          await new Promise((r) => setTimeout(r, 80));
          player.setOption("captions", "track", trackObj);

          let matchedUrl = "";
          for (let i = 0; i < 24; i++) {
            await new Promise((r) => setTimeout(r, 125));
            const entries = performance
              .getEntriesByType("resource")
              .filter((e) => e.name.includes("timedtext") && e.name.includes("pot="));
            const exact = [...entries].reverse().find((e) => {
              try {
                return new URL(e.name).searchParams.get("lang") === spec.lang;
              } catch {
                return false;
              }
            });
            if (exact) {
              matchedUrl = exact.name;
              break;
            }
          }

          if (matchedUrl) {
            const cues = await fetchSignedTimedText(matchedUrl, spec.tlang);
            if (cues.length) return { cues, source: "timedtext_pot" };
          }

          if (attempt === 0 && subBtn && subBtn.getAttribute("aria-pressed") !== "true") {
            subBtn.click();
            await new Promise((r) => setTimeout(r, 250));
          }
        }
      } finally {
        try {
          if (prevTrack && typeof prevTrack === "object" && Object.keys(prevTrack).length) {
            player.setOption("captions", "track", prevTrack);
          } else {
            player.setOption("captions", "track", {});
          }
          if (!wasSubPressed && subBtn?.getAttribute("aria-pressed") === "true") {
            subBtn.click();
          }
        } catch { /* ignore restore errors */ }
      }
    }

    // 3) DOM Transcript panel fallback (guard against stale SPA panel from previous video!)
    if (spec.tlang) {
      return { cues: [], source: "none", error: "Não foi possível obter a tradução automática deste vídeo." };
    }

    const oldPanel = document.querySelector(
      'ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]'
    );
    const oldSegCount = readDomTranscript().length;
    const expandBtn = document.querySelector("#description-inline-expander tp-yt-paper-button#expand, tp-yt-paper-button#expand");
    if (expandBtn && expandBtn.offsetParent !== null) {
      expandBtn.click();
      await new Promise((r) => setTimeout(r, 250));
    }

    const transcriptBtn =
      document.querySelector("ytd-video-description-transcript-section-renderer button") ||
      document.querySelector('button[aria-label*="transcri" i], button[aria-label*="transcript" i]');

    // Close already-expanded panel if we can reopen cleanly for the current SPA video
    if (oldPanel && transcriptBtn) {
      const closeBtn = oldPanel.querySelector(
        '#visibility-button button, button[aria-label*="Fechar" i], button[aria-label*="Close" i]'
      );
      if (closeBtn) {
        closeBtn.click();
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (transcriptBtn) {
      transcriptBtn.click();
      for (let i = 0; i < 24; i++) {
        await new Promise((r) => setTimeout(r, 150));
        if (i === 3) ensureTranscriptTabSelected();
        const domCues = readDomTranscript();
        if (domCues.length && (!oldPanel || i >= 2 || domCues.length !== oldSegCount)) {
          return { cues: domCues, source: "dom_fallback" };
        }
      }
    }

    ensureTranscriptTabSelected();
    await new Promise((r) => setTimeout(r, 250));
    const finalDom = readDomTranscript();
    return { cues: finalDom, source: finalDom.length ? "dom_fallback" : "none" };
  }

  function formatCleanTranscript(meta, trackLabel, cues, cleanParagraphs) {
    const decodeEnt = (s) => {
      const ta = document.createElement("textarea");
      ta.innerHTML = s;
      return ta.value;
    };

    // Deduplicate consecutive identical or rolling-prefix cues common in ASR captions
    const deduped = [];
    for (const c of cues) {
      const clean = decodeEnt(c.text).replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
      if (!clean) continue;
      const last = deduped[deduped.length - 1];
      if (last) {
        if (last.text === clean) continue;
        if (clean.startsWith(`${last.text} `) && c.startMs - last.startMs < 3500) {
          last.text = clean;
          last.durMs = Math.max(last.durMs, c.durMs || 0);
          continue;
        }
      }
      deduped.push({ startMs: c.startMs, durMs: c.durMs || 0, text: clean });
    }

    const header = [
      meta.title,
      meta.author ? `Canal: ${meta.author}` : "",
      `Idioma: ${trackLabel}`,
      `URL: ${meta.url}`,
      "=".repeat(60),
      ""
    ]
      .filter((x) => x !== "")
      .join("\n");

    if (!cleanParagraphs) {
      const fmtTime = (ms) => {
        const totalSec = Math.floor(ms / 1000);
        const h = Math.floor(totalSec / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        return h > 0
          ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
          : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      };
      // Coalesce ultra-short ASR fragments into readable timestamped lines
      const lines = [];
      let curBlock = null;
      for (const c of deduped) {
        const shouldMerge =
          curBlock &&
          !/[.!?…]$/.test(curBlock.text) &&
          c.startMs - curBlock.startMs < 4000 &&
          curBlock.text.length + 1 + c.text.length <= 115;
        if (shouldMerge) {
          curBlock.text = `${curBlock.text} ${c.text}`;
        } else {
          if (curBlock) lines.push(curBlock);
          curBlock = { startMs: c.startMs, text: c.text };
        }
      }
      if (curBlock) lines.push(curBlock);
      return header + lines.map((c) => `[${fmtTime(c.startMs)}] ${c.text}`).join("\n") + "\n";
    }

    // Group into clean readable paragraphs (measure true silence only when durMs is known)
    const paragraphs = [];
    let buf = [];
    let bufLen = 0;
    for (let i = 0; i < deduped.length; i++) {
      const cur = deduped[i];
      const prev = deduped[i - 1];
      const gap = prev && prev.durMs > 0 ? cur.startMs - (prev.startMs + prev.durMs) : 0;
      buf.push(cur.text);
      bufLen += cur.text.length + 1;
      const endsSentence = /[.!?…]$/.test(cur.text);
      if ((gap > 2500 && bufLen > 180) || (endsSentence && bufLen >= 420) || bufLen >= 680) {
        paragraphs.push(buf.join(" "));
        buf = [];
        bufLen = 0;
      }
    }
    if (buf.length) paragraphs.push(buf.join(" "));
    return header + paragraphs.join("\n\n") + "\n";
  }

  async function triggerTextDownload(filename, content) {
    const isGecko = Boolean(
      typeof chrome !== "undefined" && chrome.runtime?.getManifest?.()?.browser_specific_settings?.gecko
    );
    if (typeof webext !== "undefined" && webext.downloads?.download) {
      if (!isGecko) {
        const dataUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`;
        await webext.downloads.download({ url: dataUrl, filename, saveAs: false });
        return;
      }
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const blobUrl = URL.createObjectURL(blob);
      try {
        await webext.downloads.download({ url: blobUrl, filename, saveAs: false });
      } finally {
        setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
      }
      return;
    }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function initYouTubeCard() {
    if (!currentTab?.id || !/^https?:\/\/([^/]+\.)?youtube\.com\/(watch|live\/)/i.test(currentTab.url || "")) return;
    const card = document.getElementById("ytTranscriptCard");
    const sel = document.getElementById("ytTrackSelect");
    const dlBtn = document.getElementById("ytDownloadTxtBtn");
    const notesBtn = document.getElementById("ytSendNotesBtn");
    card.style.display = "flex";
    sel.innerHTML = "<option>Carregando legendas...</option>";

    try {
      const res = await webext.scripting.executeScript({
        target: { tabId: currentTab.id },
        world: "MAIN",
        func: ytFetchTracksInPage
      });
      ytVideoMeta = res?.[0]?.result || {
        videoId: "",
        title: currentTab.title?.replace(/\s*-\s*YouTube$/, "") || "transcricao-youtube",
        author: "",
        url: currentTab.url,
        tracks: []
      };

      // Prefer manual over ASR, Portuguese/English first
      const sorted = [...(ytVideoMeta.tracks || [])].sort((a, b) => {
        const score = (t) => (t.isAuto ? 0 : 10) + (/^pt/i.test(t.lang) ? 5 : /^en/i.test(t.lang) ? 3 : 0);
        return score(b) - score(a);
      });
      sel.innerHTML = "";
      if (sorted.length) {
        const appendTrackOption = (label, spec, isSelected = false) => {
          const opt = document.createElement("option");
          opt.value = JSON.stringify(spec);
          opt.textContent = label;
          if (isSelected) opt.selected = true;
          sel.appendChild(opt);
        };

        sorted.forEach((t, idx) => {
          appendTrackOption(
            `${t.name}${t.isAuto ? " (auto)" : ""}`,
            { videoId: ytVideoMeta.videoId, baseUrl: t.baseUrl, lang: t.lang, kind: t.kind, vssId: t.vssId, tlang: "" },
            idx === 0
          );
        });

        const hasPt = sorted.some((t) => /^pt(-|$)/i.test(t.lang));
        if (!hasPt) {
          const base = sorted[0];
          appendTrackOption(`Português — tradução automática (base: ${base.name})`, {
            videoId: ytVideoMeta.videoId,
            baseUrl: base.baseUrl,
            lang: base.lang,
            kind: base.kind,
            vssId: base.vssId,
            tlang: "pt"
          });
        }
      } else {
        const opt = document.createElement("option");
        opt.value = JSON.stringify({ videoId: ytVideoMeta.videoId, baseUrl: "__DOM__" });
        opt.textContent = "Transcrição da página (YouTube)";
        sel.appendChild(opt);
      }

      const extractFormatted = async () => {
        let trackSpec = { videoId: ytVideoMeta.videoId, baseUrl: "__DOM__" };
        try {
          trackSpec = JSON.parse(sel.value);
        } catch {
          trackSpec = { videoId: ytVideoMeta.videoId, baseUrl: sel.value || "__DOM__" };
        }
        const trackLabel = sel.options[sel.selectedIndex]?.textContent || "Transcrição";
        setStatus(`Extraindo: ${trackLabel}...`);
        const cuesRes = await webext.scripting.executeScript({
          target: { tabId: currentTab.id },
          world: "MAIN",
          func: ytFetchCuesInPage,
          args: [trackSpec]
        });
        const payload = cuesRes?.[0]?.result || { cues: [], source: "none" };
        const cues = Array.isArray(payload) ? payload : payload.cues || [];
        if (!cues.length) {
          setStatus(payload.error || "Nenhuma legenda encontrada neste vídeo.");
          return null;
        }
        const cleanMode = document.getElementById("ytCleanParagraphsCb").checked;
        return {
          text: formatCleanTranscript(ytVideoMeta, trackLabel, cues, cleanMode),
          source: payload.source || "unknown"
        };
      };

      const runAction = async (handler) => {
        dlBtn.disabled = true;
        notesBtn.disabled = true;
        try {
          await handler();
        } catch (err) {
          setStatus(`Erro: ${err?.message || "falha ao extrair transcrição"}`);
        } finally {
          dlBtn.disabled = false;
          notesBtn.disabled = false;
        }
      };

      dlBtn.addEventListener("click", () =>
        runAction(async () => {
          const out = await extractFormatted();
          if (!out) return;
          const slug = (ytVideoMeta.title || "transcricao-youtube")
            .replace(/[\x00-\x1f\\/:*?"<>|]/g, "")
            .replace(/^\.+/, "")
            .replace(/\s+/g, "_")
            .slice(0, 60) || "transcricao-youtube";
          await triggerTextDownload(`${slug}.txt`, out.text);
          setStatus(
            out.source === "dom_fallback"
              ? "Baixado (modo página — idioma padrão do YouTube)."
              : "Transcrição .txt baixada!"
          );
        })
      );

      notesBtn.addEventListener("click", () =>
        runAction(async () => {
          const out = await extractFormatted();
          if (!out) return;
          const latest = await Storage.load();
          latest.notes = (latest.notes ? latest.notes.trimEnd() + "\n\n" : "") + out.text.trim();
          await Storage.save(latest);
          setStatus("Transcrição salva no Caderno!");
        })
      );
    } catch (err) {
      sel.innerHTML = "<option value=''>Recarregue o vídeo e tente novamente</option>";
      dlBtn.disabled = true;
      notesBtn.disabled = true;
      setStatus(`Erro ao ler vídeo: ${err?.message || "recarregue a guia"}`);
    }
  }

  function getCanonicalYoutubeUrl(rawUrl) {
    try {
      const u = new URL(rawUrl || "");
      if (!/(^|\.)youtube\.com$/i.test(u.hostname)) return "";
      if (u.pathname === "/watch" && u.searchParams.get("v")) {
        return `https://www.youtube.com/watch?v=${u.searchParams.get("v")}`;
      }
      const m = u.pathname.match(/^\/(shorts|live)\/([^/?#]+)/i);
      if (m) return `https://www.youtube.com/watch?v=${m[2]}`;
    } catch { /* ignore */ }
    return "";
  }

  function initYouTubeMediaCard() {
    const videoUrl = getCanonicalYoutubeUrl(currentTab?.url);
    if (!currentTab?.id || !videoUrl) return;

    const card = document.getElementById("ytMediaCard");
    const fmtSel = document.getElementById("ytMediaFormat");
    const qualSel = document.getElementById("ytMediaQuality");
    const compatWrap = document.getElementById("ytCompatWrap");
    const compatCb = document.getElementById("ytMediaCompatCb");
    const dlBtn = document.getElementById("ytMediaDownloadBtn");
    const probeBtn = document.getElementById("ytMediaProbeBtn");
    const progWrap = document.getElementById("ytMediaProgressWrap");
    const progFill = document.getElementById("ytMediaProgFill");
    const progText = document.getElementById("ytMediaProgText");
    const openFolderBtn = document.getElementById("ytMediaOpenFolderBtn");
    const setupBox = document.getElementById("ytMediaSetupBox");
    const copyCmdBtn = document.getElementById("ytCopyInstallCmdBtn");
    if (!card) return;

    card.style.display = "flex";
    const YT_JOB_KEY = "athena_yt_media_job_v1";
    const YT_PREF_KEY = "athena_yt_media_prefs_v1";
    let probedData = null;

    const DEFAULT_MP4_QUALS = [
      { value: "best", label: "Melhor disponível (até 4K)" },
      { value: "1080", label: "1080p (Full HD)" },
      { value: "720", label: "720p (HD)" },
      { value: "480", label: "480p (SD)" },
      { value: "360", label: "360p (Compacto)" }
    ];
    const DEFAULT_MP3_QUALS = [
      { value: "320", label: "320 kbps (Máxima)" },
      { value: "192", label: "192 kbps (Alta)" },
      { value: "128", label: "128 kbps (Compacta)" }
    ];

    function populateQualities(preferredVal) {
      const fmt = fmtSel.value;
      const prevVal = preferredVal || qualSel.value;
      qualSel.innerHTML = "";
      compatWrap.style.display = fmt === "mp4" ? "flex" : "none";
      dlBtn.textContent = fmt === "mp4" ? "Baixar MP4" : "Baixar MP3";

      let items = [];
      if (fmt === "mp3") {
        const ab = probedData?.audioBytes || {};
        items = DEFAULT_MP3_QUALS.map((q) => ({
          value: q.value,
          label: ab[q.value] ? `${q.label} · ~${ab[q.value]}` : q.label
        }));
      } else if (probedData?.heights?.length) {
        items = [{ value: "best", label: `Máxima (${probedData.heights[0].label}${probedData.heights[0].approxText ? " · ~" + probedData.heights[0].approxText : ""})` }];
        probedData.heights.forEach((h) => {
          items.push({
            value: String(h.height),
            label: `${h.label}${h.approxText ? " · ~" + h.approxText : ""}`
          });
        });
      } else {
        items = DEFAULT_MP4_QUALS;
      }

      items.forEach((it) => {
        const opt = document.createElement("option");
        opt.value = it.value;
        opt.textContent = it.label;
        qualSel.appendChild(opt);
      });

      if (prevVal && items.some((it) => it.value === prevVal)) {
        qualSel.value = prevVal;
      } else if (fmt === "mp4" && items.some((it) => it.value === "1080")) {
        qualSel.value = "1080";
      } else if (items.length) {
        qualSel.value = items[0].value;
      }
    }

    function savePrefs() {
      webext.storage.local.set({
        [YT_PREF_KEY]: { format: fmtSel.value, quality: qualSel.value, compatH264: compatCb.checked }
      }).catch(() => {});
    }

    function showSetupPrompt() {
      setupBox.style.display = "flex";
      copyCmdBtn.onclick = async () => {
        const { os } = await webext.runtime.getPlatformInfo();
        const gecko = Boolean(chrome.runtime.getManifest().browser_specific_settings?.gecko);
        if (!gecko && os !== "win") {
          setStatus("Para o auxiliar Chromium neste sistema, consulte o README.");
          return;
        }
        const cmd = gecko
          ? (os === "win" ? "py -3" : "python3") + " athena-newtab/host/install_gecko.py"
          : `powershell -ExecutionPolicy Bypass -File ".\\athena-newtab\\host\\install_host.ps1" -ExtensionId "${chrome.runtime.id}"`;
        await copyTextSafely(cmd);
        setStatus("Comando copiado! Rode na raiz do projeto com as dependências instaladas.");
      };
    }

    function renderJobState(job) {
      if (!job || (!job.status && !job.stage)) return;
      // Ignore very old finished jobs (> 2h)
      if (job.status !== "running" && Date.now() - (job.updatedAt || 0) > 2 * 3600 * 1000) return;

      progWrap.style.display = "flex";
      openFolderBtn.style.display = "none";
      const pct = Math.max(0, Math.min(100, Number(job.percent || 0)));
      progFill.style.width = `${pct}%`;

      if (job.status === "running") {
        dlBtn.disabled = true;
        const stageLbl =
          job.stage === "converting"
            ? "Processando FFmpeg (MP4/MP3)..."
            : job.stage === "preparing"
            ? "Preparando stream no YouTube..."
            : `Baixando ${pct}%${job.speed ? " · " + job.speed : ""}${job.eta ? " · ETA " + job.eta : ""}`;
        progText.textContent = stageLbl;
      } else if (job.status === "done") {
        dlBtn.disabled = false;
        progFill.style.width = "100%";
        progText.textContent = `Salvo em Downloads${job.sizeText ? " (" + job.sizeText + ")" : ""}`;
        if (job.filePath) {
          openFolderBtn.style.display = "inline-flex";
          openFolderBtn.onclick = () => {
            chrome.runtime.sendMessage({ type: "ATHENA_YT_OPEN_FOLDER", filePath: job.filePath });
          };
        }
      } else if (job.status === "error") {
        dlBtn.disabled = false;
        progFill.style.width = "0%";
        progText.textContent = `Erro: ${job.error || "falha no download"}`;
        if (job.hostMissing) showSetupPrompt();
      }
    }

    async function runProbe(showFeedback = false) {
      probeBtn.disabled = true;
      if (showFeedback) setStatus("Detectando resoluções e tamanhos...");
      chrome.runtime.sendMessage({ type: "ATHENA_YT_PROBE", url: videoUrl }, (resp) => {
        probeBtn.disabled = false;
        if (chrome.runtime.lastError) return;
        if (resp?.ok) {
          setupBox.style.display = "none";
          probedData = resp;
          populateQualities(qualSel.value);
          if (showFeedback) setStatus(`Qualidades detectadas (${resp.heights?.length || 0} resoluções)!`);
        } else if (resp?.hostMissing) {
          showSetupPrompt();
          if (showFeedback) setStatus("Ative o host local (botão abaixo).");
        } else if (showFeedback && resp?.error) {
          setStatus(`Erro ao consultar: ${resp.error}`);
        }
      });
    }

    chrome.storage.local.get([YT_PREF_KEY, YT_JOB_KEY], (res) => {
      const prefs = res?.[YT_PREF_KEY];
      if (prefs?.format) fmtSel.value = prefs.format;
      if (typeof prefs?.compatH264 === "boolean") compatCb.checked = prefs.compatH264;
      populateQualities(prefs?.quality);
      if (res?.[YT_JOB_KEY]) renderJobState(res[YT_JOB_KEY]);
      runProbe(false);
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[YT_JOB_KEY]?.newValue) {
        renderJobState(changes[YT_JOB_KEY].newValue);
      }
    });

    fmtSel.addEventListener("change", () => {
      populateQualities();
      savePrefs();
    });
    qualSel.addEventListener("change", savePrefs);
    compatCb.addEventListener("change", savePrefs);
    probeBtn.addEventListener("click", () => runProbe(true));

    dlBtn.addEventListener("click", () => {
      savePrefs();
      setupBox.style.display = "none";
      const fmt = fmtSel.value;
      const quality = qualSel.value;
      const compatH264 = compatCb.checked;
      dlBtn.disabled = true;
      progWrap.style.display = "flex";
      progFill.style.width = "3%";
      progText.textContent = "Iniciando download...";
      setStatus(`Baixando ${fmt.toUpperCase()} (${quality}) para Downloads...`);

      chrome.runtime.sendMessage(
        {
          type: "ATHENA_YT_DOWNLOAD",
          url: videoUrl,
          format: fmt,
          quality,
          compatH264,
          title: ytVideoMeta?.title || currentTab.title?.replace(/\s*-\s*YouTube$/, "") || "YouTube"
        },
        (resp) => {
          if (chrome.runtime.lastError || (resp && !resp.ok)) {
            dlBtn.disabled = false;
            const errMsg = chrome.runtime.lastError?.message || resp?.error || "Erro ao iniciar.";
            progText.textContent = `Erro: ${errMsg}`;
            if (resp?.hostMissing) showSetupPrompt();
          }
        }
      );
    });
  }

  async function init() {
    const state = await Storage.load();
    const titleInput = document.getElementById("pageTitleInput");
    const groupSelect = document.getElementById("pageGroupSelect");
    const logeionInput = document.getElementById("logeionWordInput");
    const autoDarkCb = document.getElementById("autoDarkCheckbox");

    state.groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      if (g.id === state.settings.activeGroupId) opt.selected = true;
      groupSelect.appendChild(opt);
    });

    if (typeof webext !== "undefined" && webext.tabs) {
      const tabs = await webext.tabs.query({ active: true, currentWindow: true });
      currentTab = tabs[0] || null;
      if (currentTab?.title) titleInput.value = currentTab.title.slice(0, 32);
      if (currentTab?.url && /^https?:\/\//i.test(currentTab.url)) {
        try {
          currentHost = new URL(currentTab.url).hostname.replace(/^www\./, "").toLowerCase();
          autoDarkCb.checked = (state.autoDarkDomains || []).includes(currentHost);
        } catch {
          currentHost = "";
        }
      }
      const selected = await getSelectedTextOnTab();
      if (selected && selected.length <= 40 && !/\s/.test(selected)) {
        logeionInput.value = selected;
      }
      initYouTubeCard();
      initYouTubeMediaCard();
    }

    function openInCurrentWindow(url) {
      if (typeof webext !== "undefined" && webext.tabs) {
        const opts = { url };
        if (currentTab?.windowId !== undefined) opts.windowId = currentTab.windowId;
        webext.tabs.create(opts);
      } else {
        window.open(url, "_blank", "noopener");
      }
    }

    document.getElementById("openNewTabBtn").addEventListener("click", () => {
      if (chrome?.runtime?.getURL) {
        openInCurrentWindow(chrome.runtime.getURL("newtab.html"));
      }
    });

    document.getElementById("clipQuoteBtn").addEventListener("click", async () => {
      const selected = await getSelectedTextOnTab();
      if (!selected) {
        setStatus("Selecione um trecho na página antes de capturar.");
        return;
      }
      const citation = `> "${selected}"\n— *${currentTab.title || "Fonte"}* (${currentTab.url})`;
      const latest = await Storage.load();
      latest.notes = (latest.notes ? latest.notes.trimEnd() + "\n\n" : "") + citation;
      await Storage.save(latest);
      try {
        await navigator.clipboard.writeText(citation);
        setStatus("Citação copiada e salva no Caderno!");
      } catch {
        setStatus("Citação salva no Caderno!");
      }
    });

    document.getElementById("copyBibtexBtn").addEventListener("click", () => copyPageCitation("bibtex"));
    document.getElementById("copyAbntBtn").addEventListener("click", () => copyPageCitation("abnt"));

    function openLogeion() {
      const word = logeionInput.value.trim();
      if (!word) { setStatus("Digite uma palavra em latim ou grego."); return; }
      openInCurrentWindow(`https://logeion.uchicago.edu/${encodeURIComponent(word)}`);
    }

    function openLocalLexicons() {
      const word = logeionInput.value.trim();
      if (!word) { setStatus("Digite um termo latino/escolástico."); return; }
      if (chrome?.runtime?.getURL) {
        openInCurrentWindow(chrome.runtime.getURL(`newtab.html?lex=${encodeURIComponent(word)}`));
      }
    }

    function openLocalDictionary() {
      const word = logeionInput.value.trim();
      const lang = document.getElementById("popupDictLang")?.value || "lat";
      if (!word) { setStatus("Digite uma palavra para consultar."); return; }
      if (chrome?.runtime?.getURL) {
        openInCurrentWindow(
          chrome.runtime.getURL(`newtab.html?dict=${encodeURIComponent(word)}&lang=${encodeURIComponent(lang)}`)
        );
      }
    }

    document.getElementById("dictLocalLookupBtn").addEventListener("click", openLocalDictionary);
    document.getElementById("logeionLookupBtn").addEventListener("click", openLogeion);
    document.getElementById("lexLocalLookupBtn").addEventListener("click", openLocalLexicons);
    logeionInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); openLocalDictionary(); }
    });

    autoDarkCb.addEventListener("change", async () => {
      if (!currentHost) {
        autoDarkCb.checked = false;
        setStatus("Abra um site http/https para ativar o Auto-Escuro.");
        return;
      }
      if (autoDarkCb.checked && !(await AthenaSites.grant([currentHost]))) {
        autoDarkCb.checked = false;
        setStatus("Sem permissão para aplicar o tema automaticamente.");
        return;
      }
      const latest = await Storage.load();
      latest.autoDarkDomains = latest.autoDarkDomains || [];
      if (autoDarkCb.checked) {
        if (!latest.autoDarkDomains.includes(currentHost)) latest.autoDarkDomains.push(currentHost);
        await Storage.save(latest);
        await applyReaderCss("dark");
        setStatus(`Auto-Escuro ativado para ${currentHost}`);
      } else {
        latest.autoDarkDomains = latest.autoDarkDomains.filter((d) => d !== currentHost);
        await Storage.save(latest);
        await applyReaderCss("normal");
        setStatus(`Auto-Escuro removido de ${currentHost}`);
      }
    });

    document.getElementById("savePageBtn").addEventListener("click", async () => {
      const url = currentTab?.url || "";
      if (!/^https?:\/\//i.test(url)) {
        setStatus("Abra um site http/https para salvar como atalho.");
        return;
      }
      const title = titleInput.value.trim() || "Atalho";
      const groupId = groupSelect.value || state.groups[0].id;
      const latest = await Storage.load();
      latest.shortcuts.push({
        id: "sc_" + Date.now().toString(36),
        groupId,
        title,
        url,
        badge: autoBadge(title),
        color: DEFAULTS.swatchColors[latest.shortcuts.length % DEFAULTS.swatchColors.length]
      });
      await Storage.save(latest);
      setStatus("Salvo na sua Nova Guia!");
    });

    document.getElementById("readerDarkBtn").addEventListener("click", () => applyReaderCss("dark"));
    document.getElementById("readerSepiaBtn").addEventListener("click", () => applyReaderCss("sepia"));
    document.getElementById("readerResetBtn").addEventListener("click", () => applyReaderCss("normal"));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
