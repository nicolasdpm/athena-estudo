// Promise APIs in Firefox and Chromium MV3. Callbacks use chrome.* on both.
const webext = globalThis.browser ?? globalThis.chrome;
/* Athena Estudo — MV3 background (Context Menus, Omnibox, Auto-Dark & Focus Guard) */
const STORAGE_KEY = "athena_estudo_state_v3";

const READER_DARK_CSS = `
  html {
    filter: invert(0.91) hue-rotate(180deg) contrast(0.95) !important;
    background-color: #111318 !important;
  }
  img, video, picture, svg, canvas, iframe {
    filter: invert(1) hue-rotate(180deg) !important;
  }
`;

async function getState() {
  const res = await webext.storage.local.get([STORAGE_KEY]);
  return res[STORAGE_KEY] || {};
}

async function patchState(mutator) {
  const st = await getState();
  mutator(st);
  await webext.storage.local.set({ [STORAGE_KEY]: st });
  return st;
}

function setupContextMenus() {
  try {
    chrome.contextMenus.removeAll(() => {
      void chrome.runtime.lastError;
      const items = [
        { id: "athena_root", title: "Athena Estudo", contexts: ["selection", "page"] },
        { id: "athena_dict", parentId: "athena_root", title: "Consultar '%s' no Dicionário (Athena)", contexts: ["selection"] },
        { id: "athena_lexicon", parentId: "athena_root", title: "Buscar '%s' nos Léxicos Escolásticos", contexts: ["selection"] },
        { id: "athena_logeion", parentId: "athena_root", title: "Consultar '%s' no Logeion (Latim/Grego)", contexts: ["selection"] },
        { id: "athena_clip", parentId: "athena_root", title: "Enviar seleção c/ fonte para o Caderno", contexts: ["selection"] },
        { id: "athena_bibtex", parentId: "athena_root", title: "Copiar citação da página (BibTeX)", contexts: ["page", "selection"] },
        { id: "athena_abnt", parentId: "athena_root", title: "Copiar citação da página (ABNT)", contexts: ["page", "selection"] }
      ];
      items.forEach((cfg) => {
        chrome.contextMenus.create(cfg, () => {
          void chrome.runtime.lastError;
        });
      });
    });
  } catch {
    // Ignore context menu setup errors
  }
}

function setupOmniboxSuggestion() {
  try {
    const isChromiumSw = Boolean(chrome.runtime.getManifest().background?.service_worker);
    const description = isChromiumSw
      ? "Athena: use <match>dic [termo]</match>, <match>lex [termo]</match>, <match>log [palavra]</match>, <match>sep [tema]</match>, <match>gh [repo]</match> ou <match>note [texto]</match>"
      : "Athena: use dic [termo], lex [termo], log [palavra], sep [tema], gh [repo] ou note [texto]";
    const res = chrome.omnibox.setDefaultSuggestion({ description });
    if (res && typeof res.catch === "function") res.catch(() => {});
  } catch {
    // Ignore omnibox init errors
  }
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
  setupOmniboxSuggestion();
});
chrome.runtime.onStartup.addListener(() => {
  setupContextMenus();
  setupOmniboxSuggestion();
});
chrome.omnibox.onInputStarted.addListener(setupOmniboxSuggestion);

/* Helper injected into active tab to copy citation + display unobtrusive toast */
function copyFormattedCitationInPage(format) {
  const title = (document.title || "Sem título").trim();
  const url = window.location.href;
  const host = window.location.hostname.replace(/^www\./, "");
  const authorMeta =
    document.querySelector('meta[name="author"], meta[name="citation_author"], meta[property="article:author"]')?.content || "";
  const now = new Date();
  const year = now.getFullYear();
  const monthsPt = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  const accessDate = `${now.getDate()} ${monthsPt[now.getMonth()]} ${year}`;

  let citation = "";
  if (format === "bibtex") {
    const slug = host.split(".")[0].replace(/[^a-z0-9]/gi, "") || "web";
    const key = `${slug}${year}`;
    const authorField = authorMeta ? `  author = {${authorMeta}},\n` : "";
    citation = `@misc{${key},\n${authorField}  title = {${title}},\n  howpublished = {\\url{${url}}},\n  year = {${year}},\n  note = {Acesso em: ${accessDate}}\n}`;
  } else {
    const authorPart = authorMeta ? `${authorMeta.toUpperCase()}. ` : "";
    citation = `${authorPart}${title}. Disponível em: <${url}>. Acesso em: ${accessDate}.`;
  }

  const showResultToast = (ok) => {
    const toast = document.createElement("div");
    toast.textContent = ok
      ? `Athena: citação ${format.toUpperCase()} copiada!`
      : "Athena: clique na página e tente copiar novamente.";
    Object.assign(toast.style, {
      position: "fixed",
      bottom: "24px",
      right: "24px",
      zIndex: "2147483647",
      padding: "10px 16px",
      borderRadius: "10px",
      background: "#131722",
      color: "#ede9e0",
      border: "1px solid rgba(212,168,83,0.5)",
      fontFamily: "Segoe UI, system-ui, sans-serif",
      fontSize: "13px",
      boxShadow: "0 12px 30px rgba(0,0,0,0.45)"
    });
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2400);
  };

  navigator.clipboard.writeText(citation).then(
    () => showResultToast(true),
    () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = citation;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        showResultToast(ok);
      } catch {
        showResultToast(false);
      }
    }
  );
}

function showPageToast(msg) {
  const toast = document.createElement("div");
  toast.textContent = msg;
  Object.assign(toast.style, {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    zIndex: "2147483647",
    padding: "10px 16px",
    borderRadius: "10px",
    background: "#131722",
    color: "#ede9e0",
    border: "1px solid rgba(212,168,83,0.5)",
    fontFamily: "Segoe UI, system-ui, sans-serif",
    fontSize: "13px",
    boxShadow: "0 12px 30px rgba(0,0,0,0.45)"
  });
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const selected = (info.selectionText || "").trim();

  const createOpts = (url) => {
    const opts = { url };
    if (tab?.windowId !== undefined) opts.windowId = tab.windowId;
    return opts;
  };

  if (info.menuItemId === "athena_logeion" && selected) {
    webext.tabs.create(createOpts(`https://logeion.uchicago.edu/${encodeURIComponent(selected)}`));
    return;
  }

  if (info.menuItemId === "athena_dict" && selected) {
    const autoLang = /[\u0590-\u05ff]/.test(selected)
      ? "heb"
      : /[\u0370-\u03ff\u1f00-\u1fff]/.test(selected)
      ? "grc"
      : "lat";
    webext.tabs.create(
      createOpts(chrome.runtime.getURL(`newtab.html?dict=${encodeURIComponent(selected)}&lang=${autoLang}`))
    );
    return;
  }

  if (info.menuItemId === "athena_lexicon" && selected) {
    webext.tabs.create(createOpts(chrome.runtime.getURL(`newtab.html?lex=${encodeURIComponent(selected)}`)));
    return;
  }

  if (info.menuItemId === "athena_clip" && selected) {
    const title = tab?.title || "Fonte";
    const url = tab?.url || "";
    const entry = `> "${selected}"\n— *${title}* (${url})`;
    await patchState((st) => {
      st.notes = (st.notes ? String(st.notes).trimEnd() + "\n\n" : "") + entry;
    });
    if (tab?.id && /^https?:\/\//i.test(url)) {
      webext.scripting.executeScript({
        target: { tabId: tab.id },
        func: showPageToast,
        args: ["Athena: citação salva no Caderno!"]
      }).catch(() => {});
    }
    return;
  }

  if ((info.menuItemId === "athena_bibtex" || info.menuItemId === "athena_abnt") && tab?.id) {
    const fmt = info.menuItemId === "athena_bibtex" ? "bibtex" : "abnt";
    if (/^https?:\/\//i.test(tab.url || "")) {
      webext.scripting.executeScript({
        target: { tabId: tab.id },
        func: copyFormattedCitationInPage,
        args: [fmt]
      }).catch(() => {});
    }
  }
});

/* Omnibox: `at` + Tab (Chromium supports XML <match>; Firefox displays plain text) */
function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

chrome.omnibox.onInputChanged.addListener((text, suggest) => {
  const q = text.trim();
  if (!q) return;
  const isChromiumSw = Boolean(chrome.runtime.getManifest().background?.service_worker);
  const tag = isChromiumSw ? `<match>${escapeXml(q)}</match>` : q;
  suggest([
    { content: `dic ${q}`, description: `Consultar ${tag} no Dicionário (7 línguas)` },
    { content: `lex ${q}`, description: `Buscar ${tag} nos Léxicos Escolásticos` },
    { content: `log ${q}`, description: `Consultar ${tag} no Logeion (Latim/Grego)` },
    { content: `sep ${q}`, description: `Pesquisar ${tag} na Stanford SEP` },
    { content: `phil ${q}`, description: `Pesquisar ${tag} no PhilPapers` },
    { content: `gh ${q}`, description: `Pesquisar ${tag} no GitHub` },
    { content: `note ${q}`, description: `Salvar ${tag} direto no Caderno Athena` }
  ]);
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const raw = text.trim();
  if (!raw) return;
  const parts = raw.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const rest = parts.slice(1).join(" ").trim();

  let targetUrl = "";
  if (cmd === "note" && rest) {
    await patchState((st) => {
      st.notes = (st.notes ? String(st.notes).trimEnd() + "\n\n" : "") + `- ${rest}`;
    });
    targetUrl = chrome.runtime.getURL("newtab.html");
  } else if (cmd === "log" && rest) {
    targetUrl = `https://logeion.uchicago.edu/${encodeURIComponent(rest)}`;
  } else if (cmd === "dic" && rest) {
    targetUrl = chrome.runtime.getURL(`newtab.html?dict=${encodeURIComponent(rest)}`);
  } else if (cmd === "lex" && rest) {
    targetUrl = chrome.runtime.getURL(`newtab.html?lex=${encodeURIComponent(rest)}`);
  } else if (cmd === "sep" && rest) {
    targetUrl = `https://plato.stanford.edu/search/searcher.py?query=${encodeURIComponent(rest)}`;
  } else if (cmd === "phil" && rest) {
    targetUrl = `https://philpapers.org/s/${encodeURIComponent(rest)}`;
  } else if (cmd === "gh" && rest) {
    targetUrl = `https://github.com/search?q=${encodeURIComponent(rest)}`;
  } else {
    targetUrl = chrome.runtime.getURL(`newtab.html?lex=${encodeURIComponent(raw)}`);
  }

  if (disposition === "currentTab") {
    webext.tabs.update({ url: targetUrl });
  } else {
    webext.tabs.create({ url: targetUrl });
  }
});

/* Soft Focus Guard Overlay injected during active Pomodoro */
function injectFocusGuardOverlay(host, minsLeft) {
  if (document.getElementById("athena-focus-guard")) return;
  const overlay = document.createElement("div");
  overlay.id = "athena-focus-guard";
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "2147483647",
    background: "rgba(10, 12, 18, 0.96)",
    backdropFilter: "blur(10px)",
    color: "#ede9e0",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "14px",
    padding: "24px",
    fontFamily: "Segoe UI, system-ui, sans-serif",
    textAlign: "center"
  });

  const title = document.createElement("h2");
  title.textContent = `Modo Foco ativo (${minsLeft} min restantes)`;
  title.style.margin = "0";
  title.style.fontWeight = "600";
  title.style.color = "#d4a853";

  const quote = document.createElement("p");
  quote.textContent = "“Veritas est adaequatio rei et intellectus.” — Volte à leitura ou libere por 5 minutos se necessário.";
  quote.style.margin = "0";
  quote.style.maxWidth = "480px";
  quote.style.color = "#a4adbe";

  const row = document.createElement("div");
  row.style.display = "flex";
  row.style.gap = "10px";

  const backBtn = document.createElement("button");
  backBtn.textContent = "Fechar aba e voltar aos estudos";
  Object.assign(backBtn.style, {
    padding: "9px 16px",
    borderRadius: "10px",
    border: "none",
    background: "#d4a853",
    color: "#10131a",
    fontWeight: "600",
    cursor: "pointer"
  });
  backBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "ATHENA_CLOSE_SELF" });
  });

  const allowBtn = document.createElement("button");
  allowBtn.textContent = "Liberar 5 min";
  Object.assign(allowBtn.style, {
    padding: "9px 16px",
    borderRadius: "10px",
    border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(255,255,255,0.06)",
    color: "#ede9e0",
    cursor: "pointer"
  });
  allowBtn.addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "ATHENA_BYPASS_HOST", host });
    overlay.remove();
  });

  row.appendChild(backBtn);
  row.appendChild(allowBtn);
  overlay.appendChild(title);
  overlay.appendChild(quote);
  overlay.appendChild(row);
  document.body.appendChild(overlay);
}

const YT_HOST_NAME = "com.athena.yt_downloader";
const YT_JOB_KEY = "athena_yt_media_job_v1";
let activeYtPort = null;

function isHostMissingError(msg) {
  return /no such native application|native application.*not found|specified native messaging host not found|native host has exited|forbidden/i.test(String(msg || ""));
}

async function saveYtJob(job) {
  const payload = { ...job, updatedAt: Date.now() };
  await webext.storage.local.set({ [YT_JOB_KEY]: payload }).catch(() => {});
  try {
    if (job.status === "running") {
      await webext.action.setBadgeBackgroundColor({ color: "#d4a853" });
      await webext.action.setBadgeText({ text: job.percent > 0 ? `${job.percent}%` : "..." });
    } else if (job.status === "done") {
      await webext.action.setBadgeBackgroundColor({ color: "#22c55e" });
      await webext.action.setBadgeText({ text: "OK" });
      setTimeout(() => { webext.action.setBadgeText({ text: "" }).catch(() => {}); }, 6000);
    } else {
      await webext.action.setBadgeText({ text: "" });
    }
  } catch { /* ignore badge errors */ }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "ATHENA_CLOSE_SELF" && sender.tab?.id) {
    webext.tabs.remove(sender.tab.id).catch(() => {});
  } else if (msg?.type === "ATHENA_BYPASS_HOST" && msg.host) {
    patchState((st) => {
      if (!st.pomodoroState) st.pomodoroState = {};
      if (!st.pomodoroState.bypassUntilByHost) st.pomodoroState.bypassUntilByHost = {};
      st.pomodoroState.bypassUntilByHost[msg.host] = Date.now() + 5 * 60 * 1000;
    });
  } else if (msg?.type === "ATHENA_PURGE_SEARCH_HISTORY") {
    if (!webext.history) {
      sendResponse({ error: "Permissão de histórico ausente." });
      return;
    }
    webext.history
      .search({ text: "", maxResults: 5000, startTime: 0 })
      .then(async (items) => {
        const targets = items.filter((it) => it.url && isSearchQueryUrl(it.url));
        await Promise.all(targets.map((it) => webext.history.deleteUrl({ url: it.url }).catch(() => {})));
        sendResponse({ count: targets.length });
      })
      .catch(() => sendResponse({ count: 0 }));
    return true;
  } else if (msg?.type === "ATHENA_YT_PROBE") {
    try {
      chrome.runtime.sendNativeMessage(YT_HOST_NAME, { action: "probe", url: msg.url }, (resp) => {
        const err = chrome.runtime.lastError;
        if (err) {
          sendResponse({ ok: false, hostMissing: isHostMissingError(err.message), error: err.message });
          return;
        }
        sendResponse(resp || { ok: false, error: "Sem resposta do host local." });
      });
    } catch (e) {
      sendResponse({ ok: false, hostMissing: isHostMissingError(e.message), error: e.message });
    }
    return true;
  } else if (msg?.type === "ATHENA_YT_OPEN_FOLDER") {
    chrome.runtime.sendNativeMessage(YT_HOST_NAME, { action: "open_folder", filePath: msg.filePath || "" }, () => {
      void chrome.runtime.lastError;
      sendResponse({ ok: true });
    });
    return true;
  } else if (msg?.type === "ATHENA_LATEX_STATUS") {
    try {
      chrome.runtime.sendNativeMessage(YT_HOST_NAME, { action: "latex_status" }, (resp) => {
        const err = chrome.runtime.lastError;
        if (err) {
          sendResponse({ ok: false, hostMissing: isHostMissingError(err.message), error: err.message });
          return;
        }
        sendResponse(resp || { ok: false, error: "Sem resposta do host local." });
      });
    } catch (e) {
      sendResponse({ ok: false, hostMissing: isHostMissingError(e.message), error: e.message });
    }
    return true;
  } else if (msg?.type === "ATHENA_LATEX_RENDER") {
    try {
      chrome.runtime.sendNativeMessage(
        YT_HOST_NAME,
        {
          action: "render_latex",
          code: msg.code || "",
          preamble: msg.preamble || "",
          color: msg.color || "white",
          scale: msg.scale || 3,
          force: Boolean(msg.force)
        },
        (resp) => {
          const err = chrome.runtime.lastError;
          if (err) {
            sendResponse({ ok: false, hostMissing: isHostMissingError(err.message), error: err.message });
            return;
          }
          sendResponse(resp || { ok: false, error: "Sem resposta do host MiKTeX." });
        }
      );
    } catch (e) {
      sendResponse({ ok: false, hostMissing: isHostMissingError(e.message), error: e.message });
    }
    return true;
  } else if (msg?.type === "ATHENA_YT_DOWNLOAD") {
    if (activeYtPort) {
      try { activeYtPort.disconnect(); } catch { /* ignore */ }
      activeYtPort = null;
    }
    const jobId = "yt_" + Date.now().toString(36);
    const baseJob = {
      jobId,
      status: "running",
      stage: "preparing",
      percent: 2,
      format: msg.format || "mp4",
      quality: msg.quality || "1080",
      title: msg.title || "Vídeo YouTube",
      speed: "",
      eta: "",
      filePath: "",
      filename: "",
      sizeText: "",
      error: ""
    };
    saveYtJob(baseJob);

    try {
      const port = chrome.runtime.connectNative(YT_HOST_NAME);
      activeYtPort = port;
      let settled = false;

      port.onMessage.addListener((m) => {
        if (m.type === "progress") {
          saveYtJob({
            ...baseJob,
            status: "running",
            stage: m.stage || "downloading",
            percent: m.percent ?? 5,
            speed: m.speed || "",
            eta: m.eta || ""
          });
        } else if (m.type === "done") {
          settled = true;
          saveYtJob({
            ...baseJob,
            status: "done",
            stage: "done",
            percent: 100,
            filePath: m.filePath || "",
            filename: m.filename || "",
            sizeText: m.sizeText || ""
          });
          if (activeYtPort === port) activeYtPort = null;
          try { port.disconnect(); } catch { /* ignore */ }
        } else if (m.type === "error") {
          settled = true;
          saveYtJob({ ...baseJob, status: "error", stage: "error", percent: 0, error: m.error || "Falha no download." });
          if (activeYtPort === port) activeYtPort = null;
          try { port.disconnect(); } catch { /* ignore */ }
        }
      });

      port.onDisconnect.addListener(() => {
        const err = port.error || chrome.runtime.lastError;
        if (!settled) {
          const msgText = err?.message || "Conexão com host local encerrada.";
          saveYtJob({
            ...baseJob,
            status: "error",
            stage: "error",
            percent: 0,
            hostMissing: isHostMissingError(msgText),
            error: msgText
          });
        }
        if (activeYtPort === port) activeYtPort = null;
      });

      port.postMessage({
        action: "download",
        jobId,
        url: msg.url,
        format: msg.format || "mp4",
        quality: msg.quality || "1080",
        compatH264: msg.compatH264 !== false
      });
      sendResponse({ ok: true, jobId });
    } catch (e) {
      const msgText = e?.message || "Falha ao conectar host nativo.";
      saveYtJob({
        ...baseJob,
        status: "error",
        stage: "error",
        percent: 0,
        hostMissing: isHostMissingError(msgText),
        error: msgText
      });
      sendResponse({ ok: false, hostMissing: isHostMissingError(msgText), error: msgText });
    }
    return true;
  }
});

/* Auto-Dark per domain + Soft Focus Guard on tab updates */
webext.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !/^https?:\/\//i.test(tab.url || "")) return;

  let host = "";
  try {
    host = new URL(tab.url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return;
  }

  const st = await getState();
  const darkDomains = Array.isArray(st.autoDarkDomains) ? st.autoDarkDomains : [];
  const matchesDark = darkDomains.some((d) => host === d || host.endsWith("." + d));
  if (matchesDark) {
    webext.scripting.insertCSS({ target: { tabId }, css: READER_DARK_CSS }).catch(() => {});
  }

  const focusEnabled = Boolean(st.settings?.focusBlockEnabled);
  const pomo = st.pomodoroState || {};
  const activeFocus = focusEnabled && pomo.running && !pomo.isBreak && Date.now() < (pomo.endAt || 0);
  if (!activeFocus) return;

  const blocked = Array.isArray(st.focusBlockDomains) ? st.focusBlockDomains : [];
  const matchesBlock = blocked.some((d) => host === d || host.endsWith("." + d));
  if (!matchesBlock) return;

  const bypassUntil = pomo.bypassUntilByHost?.[host] || 0;
  if (Date.now() < bypassUntil) return;

  const minsLeft = Math.max(1, Math.ceil((pomo.endAt - Date.now()) / 60000));
  webext.scripting.executeScript({
    target: { tabId },
    func: injectFocusGuardOverlay,
    args: [host, minsLeft]
  }).catch(() => {});
});

/* Auto-remove search engine query URLs from browser history when enabled */
function isSearchQueryUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    return false;
  }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  const path = u.pathname;
  const sp = u.searchParams;

  if (/^google\.[a-z.]+$/.test(host) && path === "/search" && sp.has("q")) return true;
  if (/^scholar\.google\.[a-z.]+$/.test(host) && path === "/scholar" && sp.has("q")) return true;
  if (host === "bing.com" && path === "/search" && sp.has("q")) return true;
  if (host === "duckduckgo.com" && sp.has("q")) return true;
  if (host === "search.brave.com" && path === "/search" && sp.has("q")) return true;
  if (host === "ecosia.org" && path === "/search" && sp.has("q")) return true;
  if (host === "search.yahoo.com" && path.startsWith("/search")) return true;
  if (host === "youtube.com" && path === "/results" && sp.has("search_query")) return true;
  if (host === "github.com" && path === "/search" && sp.has("q")) return true;
  if (host === "plato.stanford.edu" && path.startsWith("/search")) return true;
  if (host === "philpapers.org" && path.startsWith("/s/")) return true;
  if (host === "arxiv.org" && path.startsWith("/search")) return true;
  if (host === "wolframalpha.com" && path === "/input" && sp.has("i")) return true;
  if (/^[a-z-]+\.wikipedia\.org$/.test(host) && path === "/w/index.php" && sp.has("search")) return true;
  return false;
}

async function onVisit(item) {
  if (!item?.url || !isSearchQueryUrl(item.url)) return;
  const st = await getState();
  const enabled = st.settings?.stripSearchHistory === true;
  if (!enabled) return;
  webext.history.deleteUrl({ url: item.url }).catch(() => {});
}

// Register only while the optional permission is present, including after restart.
function listenHistory() {
  const event = webext.history?.onVisited;
  if (event && !event.hasListener(onVisit)) event.addListener(onVisit);
}
webext.permissions?.onAdded?.addListener(listenHistory);
listenHistory();
