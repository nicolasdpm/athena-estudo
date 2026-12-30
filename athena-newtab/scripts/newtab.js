/* Athena Estudo — New Tab Logic (CSP-compliant, local-first) */
(function () {
  const DEFAULTS = window.ATHENA_DEFAULTS;
  const Storage = window.AthenaStorage;

  let state = null;
  let epigraphIndex = 0;
  let editingShortcutId = null;
  let selectedSwatch = DEFAULTS.swatchColors[0];
  let draggedShortcutId = null;

  // Pomodoro state (in-memory per tab)
  const POMO_MODES = [
    { label: "25m", minutes: 25, isBreak: false },
    { label: "50m", minutes: 50, isBreak: false },
    { label: "5m", minutes: 5, isBreak: true }
  ];
  let pomoModeIdx = 0;
  let pomoSecondsLeft = POMO_MODES[0].minutes * 60;
  let pomoRunning = false;
  let pomoIntervalId = null;

  // Cached DOM references
  const els = {};

  function cacheElements() {
    const ids = [
      "wallpaperLayer", "focusToggleBtn", "pomoPill", "pomoTime",
      "pomoToggleBtn", "pomoModeBtn", "pomoResetBtn", "notesToggleBtn",
      "todoBadgeCount", "settingsToggleBtn", "clockBlock", "clockTime",
      "clockDate", "epigraphBtn", "epigraphText", "epigraphAuthor",
      "searchForm", "searchInput", "searchSubmitBtn", "engineBar", "groupTabsBar",
      "shortcutsGrid", "drawerBackdrop", "notesDrawer", "closeDrawerBtn",
      "todoForm", "todoInput", "todoList", "notesTextarea", "copyNotesBtn",
      "exportNotesBtn", "shortcutModal", "shortcutModalTitle",
      "closeShortcutModalBtn", "shortcutForm", "shortcutTitleInput",
      "shortcutUrlInput", "shortcutGroupSelect", "shortcutBadgeInput",
      "swatchRow", "shortcutEditActions", "moveLeftBtn", "moveRightBtn",
      "deleteShortcutBtn", "cancelShortcutBtn", "groupModal",
      "closeGroupModalBtn", "groupForm", "groupNameInput", "cancelGroupBtn",
      "settingsModal", "closeSettingsModalBtn", "backdropPresets",
      "wallpaperUrlInput", "clearWallpaperBtn", "wallpaperFileInput",
      "tileSizePresets", "toggleClock", "toggleEpigraph", "togglePomodoro",
      "exportBackupBtn", "importBackupBtn", "importBackupInput",
      "resetDefaultsBtn", "iconStylePresets", "workbenchModal",
      "workspacesToggleBtn", "workspacesModal", "closeWorkspacesBtn",
      "saveWorkspaceForm", "workspaceNameInput", "workspacesList",
      "toggleFocusBlock", "focusDomainInput", "addFocusDomainBtn",
      "focusDomainsList", "autoDarkDomainsList", "applyWallpaperUrlBtn",
      "toggleStripSearchHistory", "purgeOldSearchesBtn",
      "pomoCountBadge", "paletteToggleBtn", "cmdPaletteModal",
      "closePaletteBtn", "cmdPaletteInput", "toast"
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  let toastTimeout = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2400);
  }

  function sanitizeUrl(raw) {
    const trimmed = (raw || "").trim();
    if (!trimmed) return "";
    const withProto = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
      ? trimmed
      : "https://" + trimmed;
    try {
      const parsed = new URL(withProto);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch {
      return "";
    }
    return "";
  }

  function looksLikeDirectUrl(query) {
    if (!query || /\s/.test(query)) return false;
    if (/^https?:\/\//i.test(query)) return true;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(query);
  }

  function autoBadge(title) {
    const clean = (title || "").trim();
    if (!clean) return "★";
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  /* Clock & Epigraph */
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    els.clockTime.textContent = `${hh}:${mm}`;

    try {
      const formatted = new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long"
      }).format(now);
      els.clockDate.textContent = formatted;
    } catch {
      els.clockDate.textContent = now.toLocaleDateString("pt-BR");
    }
  }

  function pickInitialEpigraphIndex() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now - start) / 86400000);
    return dayOfYear % DEFAULTS.epigraphs.length;
  }

  function renderEpigraph() {
    const item = DEFAULTS.epigraphs[epigraphIndex % DEFAULTS.epigraphs.length];
    els.epigraphText.textContent = `“${item.text}”`;
    els.epigraphAuthor.textContent = `— ${item.author}`;
  }

  /* Pomodoro */
  function playGentleChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [528, 660];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const startAt = ctx.currentTime + idx * 0.22;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.12, startAt + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.95);
      });
    } catch {
      // Ignore audio restriction if blocked
    }
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function renderPomodoro() {
    const mins = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, "0");
    const secs = String(pomoSecondsLeft % 60).padStart(2, "0");
    els.pomoTime.textContent = `${mins}:${secs}`;
    els.pomoToggleBtn.textContent = pomoRunning ? "Pausar" : "Iniciar";
    els.pomoModeBtn.textContent = POMO_MODES[pomoModeIdx].label;
    els.pomoPill.classList.toggle("is-running", pomoRunning);
    els.pomoPill.classList.toggle("is-break", POMO_MODES[pomoModeIdx].isBreak);

    if (els.pomoCountBadge && state?.pomodoroStats) {
      const today = todayIso();
      const cnt = state.pomodoroStats.date === today ? (state.pomodoroStats.count || 0) : 0;
      els.pomoCountBadge.textContent = `✓${cnt}`;
      els.pomoCountBadge.classList.toggle("is-empty", cnt === 0);
    }
  }

  function syncPomodoroToStorage() {
    if (!state) return;
    state.pomodoroState = Object.assign({}, state.pomodoroState || {}, {
      running: pomoRunning,
      endAt: pomoRunning ? Date.now() + pomoSecondsLeft * 1000 : 0,
      modeMinutes: POMO_MODES[pomoModeIdx].minutes,
      isBreak: POMO_MODES[pomoModeIdx].isBreak
    });
    Storage.save(state);
  }

  function togglePomodoro() {
    if (pomoRunning) {
      clearInterval(pomoIntervalId);
      pomoIntervalId = null;
      pomoRunning = false;
      renderPomodoro();
      syncPomodoroToStorage();
      return;
    }
    pomoRunning = true;
    renderPomodoro();
    syncPomodoroToStorage();
    pomoIntervalId = setInterval(() => {
      if (pomoSecondsLeft > 0) {
        pomoSecondsLeft -= 1;
        renderPomodoro();
        return;
      }
      clearInterval(pomoIntervalId);
      pomoIntervalId = null;
      pomoRunning = false;
      playGentleChime();
      const finishedBreak = POMO_MODES[pomoModeIdx].isBreak;
      if (!finishedBreak && state) {
        const today = todayIso();
        const prev = state.pomodoroStats?.date === today ? (state.pomodoroStats.count || 0) : 0;
        state.pomodoroStats = { date: today, count: prev + 1 };
      }
      showToast(
        finishedBreak
          ? "Pausa concluída — pronto para retornar aos estudos."
          : "Ciclo de foco concluído! Faça uma breve pausa."
      );
      pomoSecondsLeft = POMO_MODES[pomoModeIdx].minutes * 60;
      renderPomodoro();
      syncPomodoroToStorage();
    }, 1000);
  }

  function cyclePomodoroMode() {
    clearInterval(pomoIntervalId);
    pomoIntervalId = null;
    pomoRunning = false;
    pomoModeIdx = (pomoModeIdx + 1) % POMO_MODES.length;
    pomoSecondsLeft = POMO_MODES[pomoModeIdx].minutes * 60;
    renderPomodoro();
    syncPomodoroToStorage();
  }

  function resetPomodoro() {
    clearInterval(pomoIntervalId);
    pomoIntervalId = null;
    pomoRunning = false;
    pomoSecondsLeft = POMO_MODES[pomoModeIdx].minutes * 60;
    renderPomodoro();
    syncPomodoroToStorage();
  }

  /* Appearance & Settings application */
  function applySettings() {
    const s = state.settings;
    document.body.dataset.backdrop = s.backdrop || "library";
    document.body.dataset.tileSize = s.tileSize || "normal";
    document.body.classList.toggle("is-focus-mode", Boolean(s.focusMode));

    els.focusToggleBtn.classList.toggle("is-active", Boolean(s.focusMode));
    els.focusToggleBtn.setAttribute("aria-pressed", String(Boolean(s.focusMode)));

    const wp = (s.customWallpaper || "").trim();
    if (wp) {
      els.wallpaperLayer.style.backgroundImage = `url("${wp.replace(/"/g, '\\"')}")`;
      document.body.classList.add("has-custom-wallpaper");
    } else {
      els.wallpaperLayer.style.backgroundImage = "";
      document.body.classList.remove("has-custom-wallpaper");
    }

    els.clockBlock.classList.toggle("is-hidden", !s.showClock);
    els.epigraphBtn.classList.toggle("is-hidden", !s.showEpigraph);
    els.pomoPill.classList.toggle("is-hidden", !s.showPomodoro);

    // Sync settings modal inputs
    els.toggleClock.checked = Boolean(s.showClock);
    els.toggleEpigraph.checked = Boolean(s.showEpigraph);
    els.togglePomodoro.checked = Boolean(s.showPomodoro);
    els.wallpaperUrlInput.value = wp.startsWith("data:") ? "" : wp;

    els.backdropPresets.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.backdrop === s.backdrop);
    });
    els.tileSizePresets.querySelectorAll(".preset-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tileSize === s.tileSize);
    });
    if (els.iconStylePresets) {
      const iconStyle = s.iconStyle || "favicon";
      els.iconStylePresets.querySelectorAll(".preset-btn").forEach((btn) => {
        btn.classList.toggle("is-active", btn.dataset.iconStyle === iconStyle);
      });
    }
    if (els.toggleFocusBlock) {
      els.toggleFocusBlock.checked = Boolean(s.focusBlockEnabled);
    }
    if (els.toggleStripSearchHistory) {
      els.toggleStripSearchHistory.checked = s.stripSearchHistory === true;
    }
  }

  function renderDomainChips() {
    if (!els.focusDomainsList || !els.autoDarkDomainsList) return;
    const renderList = (container, list, key, emptyMsg) => {
      container.innerHTML = "";
      if (!list || !list.length) {
        const span = document.createElement("span");
        span.className = "field-label";
        span.textContent = emptyMsg;
        container.appendChild(span);
        return;
      }
      list.forEach((dom) => {
        const chip = document.createElement("span");
        chip.className = "domain-chip";
        chip.textContent = dom;
        const del = document.createElement("button");
        del.type = "button";
        del.textContent = "×";
        del.setAttribute("aria-label", `Remover ${dom}`);
        del.addEventListener("click", async () => {
          state[key] = (state[key] || []).filter((d) => d !== dom);
          await Storage.save(state);
          renderDomainChips();
        });
        chip.appendChild(del);
        container.appendChild(chip);
      });
    };

    renderList(els.focusDomainsList, state.focusBlockDomains, "focusBlockDomains", "Nenhum site na lista.");
    renderList(els.autoDarkDomainsList, state.autoDarkDomains, "autoDarkDomains", "Ative no ícone da barra em qualquer site.");
  }

  function renderWorkspaces() {
    if (!els.workspacesList) return;
    els.workspacesList.innerHTML = "";
    (state.workspaces || []).forEach((ws) => {
      const card = document.createElement("div");
      card.className = "ws-card";
      const meta = document.createElement("div");
      meta.className = "ws-meta";
      const name = document.createElement("div");
      name.className = "ws-name";
      name.textContent = ws.name;
      const urls = document.createElement("div");
      urls.className = "ws-urls";
      urls.textContent = `${ws.urls.length} aba(s): ${ws.urls.join(" · ")}`;
      meta.appendChild(name);
      meta.appendChild(urls);

      const actions = document.createElement("div");
      actions.className = "drawer-actions-row";
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "btn btn-primary";
      openBtn.textContent = "Abrir Mesa";
      openBtn.addEventListener("click", () => {
        ws.urls.forEach((u) => {
          if (typeof webext !== "undefined" && webext.tabs?.create) {
            webext.tabs.create({ url: u, active: false });
          } else {
            window.open(u, "_blank", "noopener");
          }
        });
        els.workspacesModal.classList.add("is-hidden");
        showToast(`Mesa "${ws.name}" aberta (${ws.urls.length} abas).`);
      });
      actions.appendChild(openBtn);

      if (!ws.preset) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", async () => {
          state.workspaces = state.workspaces.filter((w) => w.id !== ws.id);
          await Storage.save(state);
          renderWorkspaces();
        });
        actions.appendChild(delBtn);
      }

      card.appendChild(meta);
      card.appendChild(actions);
      els.workspacesList.appendChild(card);
    });
  }

  /* Search Engines */
  function renderEngines() {
    const activeId = state.settings.searchEngineId || "google";
    const activeEngine =
      DEFAULTS.searchEngines.find((e) => e.id === activeId) || DEFAULTS.searchEngines[0];
    els.searchInput.placeholder = `${activeEngine.placeholder} (atalho: /)`;

    els.engineBar.innerHTML = "";
    DEFAULTS.searchEngines.forEach((engine) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "engine-chip" + (engine.id === activeEngine.id ? " is-active" : "");
      btn.textContent = engine.label;
      btn.addEventListener("click", async () => {
        state.settings.searchEngineId = engine.id;
        await Storage.save(state);
        renderEngines();
        els.searchInput.focus();
      });
      els.engineBar.appendChild(btn);
    });
  }

  function handleSearchSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    const raw = els.searchInput.value.trim();
    if (!raw) return;

    if (looksLikeDirectUrl(raw)) {
      const direct = sanitizeUrl(raw);
      if (direct) {
        window.location.href = direct;
        return;
      }
    }

    const activeEngine =
      DEFAULTS.searchEngines.find((eng) => eng.id === state.settings.searchEngineId) ||
      DEFAULTS.searchEngines[0];
    window.location.href = activeEngine.url + encodeURIComponent(raw);
  }

  /* Group Tabs & Monknow-style Shortcut Grid */
  function renderGroupTabs() {
    const activeId = state.settings.activeGroupId;
    els.groupTabsBar.innerHTML = "";

    state.groups.forEach((group) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "group-tab" + (group.id === activeId ? " is-active" : "");
      btn.textContent = group.name;
      btn.addEventListener("click", async () => {
        state.settings.activeGroupId = group.id;
        await Storage.save(state);
        renderGroupTabs();
        renderShortcuts();
      });
      els.groupTabsBar.appendChild(btn);
    });

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "group-tab" + (activeId === "__all__" ? " is-active" : "");
    allBtn.textContent = "Todos";
    allBtn.addEventListener("click", async () => {
      state.settings.activeGroupId = "__all__";
      await Storage.save(state);
      renderGroupTabs();
      renderShortcuts();
    });
    els.groupTabsBar.appendChild(allBtn);

    const addGroupBtn = document.createElement("button");
    addGroupBtn.type = "button";
    addGroupBtn.className = "group-add-btn";
    addGroupBtn.title = "Criar nova categoria de atalhos";
    addGroupBtn.setAttribute("aria-label", "Criar nova categoria");
    addGroupBtn.textContent = "+";
    addGroupBtn.addEventListener("click", () => {
      els.groupNameInput.value = "";
      els.groupModal.classList.remove("is-hidden");
      els.groupNameInput.focus();
    });
    els.groupTabsBar.appendChild(addGroupBtn);
  }

  function buildTileVisual(item, openTabs) {
    const tile = document.createElement("div");
    tile.className = "shortcut-tile";
    tile.style.setProperty("--tile-accent", item.color || "#d4a853");

    const badge = document.createElement("span");
    badge.className = "shortcut-badge";
    badge.textContent = item.badge || autoBadge(item.title);

    const style = state.settings.iconStyle || "favicon";
    if (style === "monogram") {
      tile.appendChild(badge);
      return tile;
    }

    let hostname = "";
    try {
      hostname = new URL(sanitizeUrl(item.url)).hostname;
    } catch {
      hostname = "";
    }

    if (!hostname) {
      tile.appendChild(badge);
      return tile;
    }

    const plate = document.createElement("div");
    plate.className = "shortcut-icon-plate";
    const img = document.createElement("img");
    img.className = "shortcut-favicon";
    img.alt = "";
    img.loading = "lazy";

    const isGecko = Boolean(
      typeof chrome !== "undefined" && chrome.runtime?.getManifest?.()?.browser_specific_settings?.gecko
    );
    const chromeFavicon =
      !isGecko && typeof chrome !== "undefined" && chrome.runtime?.id
        ? `${chrome.runtime.getURL("/_favicon/")}?pageUrl=${encodeURIComponent(item.url)}&size=64`
        : "";

    if (style === "google") {
      const googleFavicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`;
      let triedChromeFallback = false;
      function fallbackOrMonogram() {
        if (!triedChromeFallback && chromeFavicon) {
          triedChromeFallback = true;
          img.src = chromeFavicon;
          return;
        }
        plate.remove();
        tile.appendChild(badge);
      }

      img.addEventListener("error", fallbackOrMonogram);
      img.addEventListener("load", () => {
        if (!triedChromeFallback && img.naturalWidth > 0 && img.naturalWidth <= 16) {
          fallbackOrMonogram();
        } else if (triedChromeFallback && img.naturalWidth <= 16) {
          plate.remove();
          tile.appendChild(badge);
        }
      });

      img.src = googleFavicon;
      plate.appendChild(img);
      tile.appendChild(plate);
      return tile;
    }

    // Default private local mode ("favicon"):
    // - Chromium: strictly local /_favicon/ cache (never sends shortcuts to Google)
    // - Gecko: local favIconUrl (data:image/) from open tabs in the current window
    if (chromeFavicon) {
      img.addEventListener("error", () => {
        plate.remove();
        tile.appendChild(badge);
      });
      img.addEventListener("load", () => {
        if (img.naturalWidth <= 16) {
          plate.remove();
          tile.appendChild(badge);
        }
      });
      img.src = chromeFavicon;
      plate.appendChild(img);
      tile.appendChild(plate);
      return tile;
    }

    tile.appendChild(badge);
    if (openTabs) {
      openTabs
        .then((tabs) => {
          const tab = tabs.find((t) => {
            if (!t.url || !t.favIconUrl?.startsWith("data:image/")) return false;
            try {
              return new URL(t.url).hostname === hostname;
            } catch {
              return false;
            }
          });
          if (!tab) return;
          img.onload = () => badge.replaceWith(plate);
          img.onerror = () => plate.remove();
          img.src = tab.favIconUrl;
          plate.appendChild(img);
        })
        .catch(() => {});
    }
    return tile;
  }

  function renderShortcuts() {
    const activeGroup = state.settings.activeGroupId;
    const visible =
      activeGroup === "__all__"
        ? state.shortcuts
        : state.shortcuts.filter((s) => s.groupId === activeGroup);

    els.shortcutsGrid.innerHTML = "";
    const style = state.settings.iconStyle || "favicon";
    const isGecko = Boolean(
      typeof chrome !== "undefined" && chrome.runtime?.getManifest?.()?.browser_specific_settings?.gecko
    );
    const hasChromeFavicon = !isGecko && typeof chrome !== "undefined" && Boolean(chrome.runtime?.id);
    const openTabs =
      !hasChromeFavicon && style === "favicon" && typeof webext !== "undefined" && webext.tabs?.query
        ? webext.tabs.query({ currentWindow: true }).catch(() => [])
        : null;

    visible.forEach((item) => {
      const card = document.createElement("a");
      card.className = "shortcut-card";
      card.href = sanitizeUrl(item.url) || "#";
      card.draggable = true;
      card.dataset.id = item.id;
      card.title = `${item.title}\n${item.url}`;

      const tile = buildTileVisual(item, openTabs);

      const label = document.createElement("span");
      label.className = "shortcut-label";
      label.textContent = item.title;

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "shortcut-edit-btn";
      editBtn.title = "Editar atalho";
      editBtn.setAttribute("aria-label", `Editar ${item.title}`);
      editBtn.textContent = "⋮";
      editBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openShortcutModal(item.id);
      });

      // Drag and drop reordering
      card.addEventListener("dragstart", () => {
        draggedShortcutId = item.id;
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        draggedShortcutId = null;
        card.classList.remove("is-dragging");
        els.shortcutsGrid.querySelectorAll(".is-drag-over").forEach((el) => {
          el.classList.remove("is-drag-over");
        });
      });
      card.addEventListener("dragover", (ev) => {
        if (!draggedShortcutId || draggedShortcutId === item.id) return;
        ev.preventDefault();
        card.classList.add("is-drag-over");
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("is-drag-over");
      });
      card.addEventListener("drop", async (ev) => {
        ev.preventDefault();
        card.classList.remove("is-drag-over");
        if (!draggedShortcutId || draggedShortcutId === item.id) return;
        const fromIdx = state.shortcuts.findIndex((s) => s.id === draggedShortcutId);
        const toIdx = state.shortcuts.findIndex((s) => s.id === item.id);
        if (fromIdx === -1 || toIdx === -1) return;
        const [moved] = state.shortcuts.splice(fromIdx, 1);
        state.shortcuts.splice(toIdx, 0, moved);
        await Storage.save(state);
        renderShortcuts();
      });

      card.appendChild(editBtn);
      card.appendChild(tile);
      card.appendChild(label);
      els.shortcutsGrid.appendChild(card);
    });

    // "+ Novo atalho" tile
    const addTile = document.createElement("button");
    addTile.type = "button";
    addTile.className = "shortcut-card is-add-tile";
    addTile.style.background = "transparent";
    addTile.style.border = "none";
    addTile.style.padding = "0";
    addTile.style.fontFamily = "inherit";
    addTile.title = "Adicionar novo atalho";

    const tileBox = document.createElement("div");
    tileBox.className = "shortcut-tile";
    const plus = document.createElement("span");
    plus.className = "shortcut-badge";
    plus.textContent = "+";
    tileBox.appendChild(plus);

    const addLabel = document.createElement("span");
    addLabel.className = "shortcut-label";
    addLabel.textContent = "Novo atalho";

    addTile.appendChild(tileBox);
    addTile.appendChild(addLabel);
    addTile.addEventListener("click", () => openShortcutModal(null));
    els.shortcutsGrid.appendChild(addTile);
  }

  /* Shortcut Modal */
  function renderSwatches() {
    els.swatchRow.innerHTML = "";
    DEFAULTS.swatchColors.forEach((hex) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn" + (hex === selectedSwatch ? " is-selected" : "");
      btn.style.backgroundColor = hex;
      btn.setAttribute("aria-label", `Cor ${hex}`);
      btn.addEventListener("click", () => {
        selectedSwatch = hex;
        renderSwatches();
      });
      els.swatchRow.appendChild(btn);
    });
  }

  function populateGroupSelect(selectedId) {
    els.shortcutGroupSelect.innerHTML = "";
    state.groups.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      if (g.id === selectedId) opt.selected = true;
      els.shortcutGroupSelect.appendChild(opt);
    });
  }

  function openShortcutModal(id) {
    editingShortcutId = id;
    const existing = id ? state.shortcuts.find((s) => s.id === id) : null;

    if (existing) {
      els.shortcutModalTitle.textContent = "Editar atalho";
      els.shortcutTitleInput.value = existing.title;
      els.shortcutUrlInput.value = existing.url;
      els.shortcutBadgeInput.value = existing.badge || "";
      selectedSwatch = existing.color || DEFAULTS.swatchColors[0];
      populateGroupSelect(existing.groupId);
      els.shortcutEditActions.classList.remove("is-hidden");
    } else {
      els.shortcutModalTitle.textContent = "Novo atalho";
      els.shortcutTitleInput.value = "";
      els.shortcutUrlInput.value = "";
      els.shortcutBadgeInput.value = "";
      selectedSwatch = DEFAULTS.swatchColors[0];
      const fallbackGroup =
        state.settings.activeGroupId === "__all__"
          ? state.groups[0]?.id
          : state.settings.activeGroupId;
      populateGroupSelect(fallbackGroup);
      els.shortcutEditActions.classList.add("is-hidden");
    }

    renderSwatches();
    els.shortcutModal.classList.remove("is-hidden");
    els.shortcutTitleInput.focus();
  }

  function closeShortcutModal() {
    els.shortcutModal.classList.add("is-hidden");
    editingShortcutId = null;
  }

  async function saveShortcutForm(e) {
    e.preventDefault();
    const title = els.shortcutTitleInput.value.trim();
    const url = sanitizeUrl(els.shortcutUrlInput.value);
    const groupId = els.shortcutGroupSelect.value || state.groups[0].id;
    const badge = els.shortcutBadgeInput.value.trim() || autoBadge(title);

    if (!title || !url) {
      showToast("Informe um nome e uma URL válida (ex.: https://...).");
      return;
    }

    if (editingShortcutId) {
      const target = state.shortcuts.find((s) => s.id === editingShortcutId);
      if (target) {
        target.title = title;
        target.url = url;
        target.groupId = groupId;
        target.badge = badge;
        target.color = selectedSwatch;
      }
      showToast("Atalho atualizado.");
    } else {
      state.shortcuts.push({
        id: "sc_" + Date.now().toString(36),
        groupId,
        title,
        url,
        badge,
        color: selectedSwatch
      });
      showToast("Atalho adicionado.");
    }

    await Storage.save(state);
    closeShortcutModal();
    renderShortcuts();
  }

  async function moveEditingShortcut(delta) {
    if (!editingShortcutId) return;
    const activeGroup = state.settings.activeGroupId;
    const groupItems =
      activeGroup === "__all__"
        ? state.shortcuts
        : state.shortcuts.filter((s) => s.groupId === activeGroup);

    const posInGroup = groupItems.findIndex((s) => s.id === editingShortcutId);
    const neighbor = groupItems[posInGroup + delta];
    if (!neighbor) return;

    const idxA = state.shortcuts.findIndex((s) => s.id === editingShortcutId);
    const idxB = state.shortcuts.findIndex((s) => s.id === neighbor.id);
    if (idxA === -1 || idxB === -1) return;

    const tmp = state.shortcuts[idxA];
    state.shortcuts[idxA] = state.shortcuts[idxB];
    state.shortcuts[idxB] = tmp;

    await Storage.save(state);
    renderShortcuts();
  }

  async function deleteEditingShortcut() {
    if (!editingShortcutId) return;
    state.shortcuts = state.shortcuts.filter((s) => s.id !== editingShortcutId);
    await Storage.save(state);
    closeShortcutModal();
    renderShortcuts();
    showToast("Atalho removido.");
  }

  /* Study Drawer (Todos & Notes) */
  function openDrawer() {
    els.drawerBackdrop.classList.add("is-open");
    els.notesDrawer.classList.add("is-open");
    els.notesDrawer.inert = false;
    els.notesDrawer.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    if (els.notesDrawer.contains(document.activeElement)) {
      els.notesToggleBtn.focus();
    }
    els.drawerBackdrop.classList.remove("is-open");
    els.notesDrawer.classList.remove("is-open");
    els.notesDrawer.inert = true;
    els.notesDrawer.setAttribute("aria-hidden", "true");
  }

  function renderTodos() {
    const pendingCount = state.todos.filter((t) => !t.done).length;
    els.todoBadgeCount.textContent = String(pendingCount);
    els.todoBadgeCount.classList.toggle("is-empty", pendingCount === 0);

    els.todoList.innerHTML = "";
    state.todos.forEach((todo) => {
      const li = document.createElement("li");
      li.className = "todo-item" + (todo.done ? " is-done" : "");

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "todo-checkbox";
      cb.checked = Boolean(todo.done);
      cb.addEventListener("change", async () => {
        todo.done = cb.checked;
        await Storage.save(state);
        renderTodos();
      });

      const span = document.createElement("span");
      span.className = "todo-text";
      span.textContent = todo.text;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "todo-del-btn";
      del.setAttribute("aria-label", "Excluir tarefa");
      del.textContent = "×";
      del.addEventListener("click", async () => {
        state.todos = state.todos.filter((t) => t.id !== todo.id);
        await Storage.save(state);
        renderTodos();
      });

      li.appendChild(cb);
      li.appendChild(span);
      li.appendChild(del);
      els.todoList.appendChild(li);
    });
  }

  /* Event Bindings */
  function bindEvents() {
    els.focusToggleBtn.addEventListener("click", async () => {
      state.settings.focusMode = !state.settings.focusMode;
      await Storage.save(state);
      applySettings();
    });

    els.epigraphBtn.addEventListener("click", () => {
      epigraphIndex = (epigraphIndex + 1) % DEFAULTS.epigraphs.length;
      renderEpigraph();
    });

    els.pomoToggleBtn.addEventListener("click", togglePomodoro);
    els.pomoModeBtn.addEventListener("click", cyclePomodoroMode);
    els.pomoResetBtn.addEventListener("click", resetPomodoro);

    if (els.searchSubmitBtn) {
      els.searchSubmitBtn.addEventListener("click", handleSearchSubmit);
    }
    els.searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSearchSubmit();
      }
    });

    // Drawer
    els.notesToggleBtn.addEventListener("click", openDrawer);
    els.closeDrawerBtn.addEventListener("click", closeDrawer);
    els.drawerBackdrop.addEventListener("click", closeDrawer);

    els.todoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = els.todoInput.value.trim();
      if (!text) return;
      state.todos.unshift({ id: "td_" + Date.now().toString(36), text, done: false });
      els.todoInput.value = "";
      await Storage.save(state);
      renderTodos();
    });

    let notesTimer = null;
    els.notesTextarea.addEventListener("input", () => {
      state.notes = els.notesTextarea.value;
      clearTimeout(notesTimer);
      notesTimer = setTimeout(() => {
        Storage.save(state);
      }, 280);
    });

    els.copyNotesBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(els.notesTextarea.value);
        showToast("Notas copiadas para a área de transferência.");
      } catch {
        showToast("Não foi possível copiar automaticamente.");
      }
    });

    els.exportNotesBtn.addEventListener("click", () => {
      const content = `# Caderno de Estudos — Athena\n\n## Leituras e Tarefas\n${state.todos
        .map((t) => `- [${t.done ? "x" : " "}] ${t.text}`)
        .join("\n")}\n\n## Notas e Citações\n${state.notes || ""}\n`;
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "caderno-estudos-athena.md";
      a.click();
      URL.revokeObjectURL(url);
    });

    // Shortcut modal
    els.closeShortcutModalBtn.addEventListener("click", closeShortcutModal);
    els.cancelShortcutBtn.addEventListener("click", closeShortcutModal);
    els.shortcutForm.addEventListener("submit", saveShortcutForm);
    els.moveLeftBtn.addEventListener("click", () => moveEditingShortcut(-1));
    els.moveRightBtn.addEventListener("click", () => moveEditingShortcut(1));
    els.deleteShortcutBtn.addEventListener("click", deleteEditingShortcut);
    els.shortcutModal.addEventListener("click", (e) => {
      if (e.target === els.shortcutModal) closeShortcutModal();
    });

    // Group modal
    els.closeGroupModalBtn.addEventListener("click", () => els.groupModal.classList.add("is-hidden"));
    els.cancelGroupBtn.addEventListener("click", () => els.groupModal.classList.add("is-hidden"));
    els.groupModal.addEventListener("click", (e) => {
      if (e.target === els.groupModal) els.groupModal.classList.add("is-hidden");
    });
    els.groupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = els.groupNameInput.value.trim();
      if (!name) return;
      const id = "grp_" + Date.now().toString(36);
      state.groups.push({ id, name });
      state.settings.activeGroupId = id;
      await Storage.save(state);
      els.groupModal.classList.add("is-hidden");
      renderGroupTabs();
      renderShortcuts();
      showToast(`Categoria "${name}" criada.`);
    });

    // Workspaces modal
    if (els.workspacesToggleBtn) {
      els.workspacesToggleBtn.addEventListener("click", () => {
        renderWorkspaces();
        els.workspacesModal.classList.remove("is-hidden");
      });
      els.closeWorkspacesBtn.addEventListener("click", () => {
        els.workspacesModal.classList.add("is-hidden");
      });
      els.workspacesModal.addEventListener("click", (e) => {
        if (e.target === els.workspacesModal) els.workspacesModal.classList.add("is-hidden");
      });
      els.saveWorkspaceForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = els.workspaceNameInput.value.trim();
        if (!name) return;
        let urls = [];
        if (typeof webext !== "undefined" && webext.tabs?.query) {
          const tabs = await webext.tabs.query({ currentWindow: true });
          urls = tabs.map((t) => t.url).filter((u) => /^https?:\/\//i.test(u || ""));
        }
        if (!urls.length) {
          showToast("Nenhuma aba http/https aberta para salvar nesta janela.");
          return;
        }
        state.workspaces.unshift({
          id: "ws_" + Date.now().toString(36),
          name,
          preset: false,
          urls
        });
        els.workspaceNameInput.value = "";
        await Storage.save(state);
        renderWorkspaces();
        showToast(`Mesa "${name}" salva (${urls.length} abas)!`);
      });
    }

    // Focus Block & Auto-Dark domain controls
    if (els.toggleFocusBlock) {
      els.toggleFocusBlock.addEventListener("change", async () => {
        if (
          els.toggleFocusBlock.checked &&
          state.focusBlockDomains.length &&
          !(await AthenaSites.grant(state.focusBlockDomains))
        ) {
          els.toggleFocusBlock.checked = false;
          showToast("Ative a permissão dos sites para usar o foco.");
        }
        state.settings.focusBlockEnabled = els.toggleFocusBlock.checked;
        await Storage.save(state);
      });
      els.addFocusDomainBtn.addEventListener("click", async () => {
        const raw = els.focusDomainInput.value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
        if (!raw) return;
        if (!AthenaSites.valid(raw)) return showToast("Domínio inválido.");
        if (state.settings.focusBlockEnabled && !(await AthenaSites.grant([raw]))) {
          return showToast("O navegador não autorizou o acesso ao domínio.");
        }
        state.focusBlockDomains = state.focusBlockDomains || [];
        if (!state.focusBlockDomains.includes(raw)) {
          state.focusBlockDomains.push(raw);
          await Storage.save(state);
          renderDomainChips();
        }
        els.focusDomainInput.value = "";
      });
    }

    if (els.toggleStripSearchHistory) {
      els.toggleStripSearchHistory.addEventListener("change", async () => {
        if (
          els.toggleStripSearchHistory.checked &&
          !(await webext?.permissions?.request?.({ permissions: ["history"] }).catch(() => false))
        ) {
          els.toggleStripSearchHistory.checked = false;
          showToast("Permissão negada. Histórico preservado.");
          return;
        }
        state.settings.stripSearchHistory = els.toggleStripSearchHistory.checked;
        await Storage.save(state);
        showToast(
          state.settings.stripSearchHistory
            ? "Remoção automática de URLs de pesquisa ativada."
            : "Pesquisas voltarão a ser salvas no histórico."
        );
      });
    }

    if (els.purgeOldSearchesBtn) {
      els.purgeOldSearchesBtn.addEventListener("click", async () => {
        if (!confirm("Apagar do histórico todas as visitas às URLs de pesquisa reconhecidas entre os 5.000 endereços recentes?")) {
          return;
        }
        if (!(await webext?.permissions?.request?.({ permissions: ["history"] }).catch(() => false))) {
          showToast("Permissão de histórico ausente.");
          return;
        }
        if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
          showToast("Disponível apenas com a extensão ativa no navegador.");
          return;
        }
        chrome.runtime.sendMessage({ type: "ATHENA_PURGE_SEARCH_HISTORY" }, (res) => {
          if (res?.error) return showToast(res.error);
          const count = res?.count || 0;
          showToast(`${count} pesquisa(s) antiga(s) removida(s) do histórico!`);
        });
      });
    }

    // Settings modal
    els.settingsToggleBtn.addEventListener("click", () => {
      els.settingsModal.classList.remove("is-hidden");
    });
    els.closeSettingsModalBtn.addEventListener("click", () => {
      els.settingsModal.classList.add("is-hidden");
    });
    els.settingsModal.addEventListener("click", (e) => {
      if (e.target === els.settingsModal) els.settingsModal.classList.add("is-hidden");
    });

    els.backdropPresets.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-backdrop]");
      if (!btn) return;
      state.settings.backdrop = btn.dataset.backdrop;
      await Storage.save(state);
      applySettings();
    });

    els.tileSizePresets.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-tile-size]");
      if (!btn) return;
      state.settings.tileSize = btn.dataset.tileSize;
      await Storage.save(state);
      applySettings();
    });

    if (els.iconStylePresets) {
      els.iconStylePresets.addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-icon-style]");
        if (!btn) return;
        state.settings.iconStyle = btn.dataset.iconStyle;
        await Storage.save(state);
        applySettings();
        renderShortcuts();
      });
    }

    const NOTE_TEMPLATES = {
      disputatio:
        "\n### Quaestio: [Tema]\n- **Videtur quod (Objeções):** \n- **Sed contra:** \n- **Respondeo (Tese central):** \n- **Ad 1m:** \n",
      argumento:
        "\n### Análise de Argumento — [Autor / Obra]\n- **P1:** \n- **P2:** \n- **Conclusão (∴):** \n- **Críticas / Notas:** \n",
      algoritmo:
        "\n### Nota Técnica / Algoritmo — [Título]\n- **Problema:** \n- **Complexidade (Tempo / Espaço):** \n- **Invariante / Ideia-chave:** \n"
    };

    document.querySelectorAll("[data-note-tpl]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tpl = NOTE_TEMPLATES[btn.dataset.noteTpl];
        if (!tpl) return;
        const current = els.notesTextarea.value;
        els.notesTextarea.value = (current ? current.trimEnd() + "\n" : "") + tpl.trimStart();
        state.notes = els.notesTextarea.value;
        await Storage.save(state);
        els.notesTextarea.focus();
      });
    });

    function sanitizeWallpaperUrl(raw) {
      const trimmed = (raw || "").trim();
      if (!trimmed) return "";
      if (/^data:image\//i.test(trimmed)) return trimmed;
      const withProto = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) ? trimmed : "https://" + trimmed;
      try {
        const parsed = new URL(withProto);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return parsed.href;
        }
      } catch {
        return "";
      }
      return "";
    }

    async function applyWallpaperUrl() {
      const raw = els.wallpaperUrlInput.value.trim();
      const safe = raw ? sanitizeWallpaperUrl(raw) : "";
      if (raw && !safe) {
        showToast("Use uma URL HTTP(S) ou selecione o arquivo local.");
        return;
      }
      state.settings.customWallpaper = safe;
      await Storage.save(state);
      applySettings();
      showToast(safe ? "Papel de parede aplicado." : "Papel de parede removido.");
    }

    els.wallpaperUrlInput.addEventListener("change", applyWallpaperUrl);
    if (els.applyWallpaperUrlBtn) {
      els.applyWallpaperUrlBtn.addEventListener("click", applyWallpaperUrl);
    }

    els.clearWallpaperBtn.addEventListener("click", async () => {
      state.settings.customWallpaper = "";
      els.wallpaperUrlInput.value = "";
      els.wallpaperFileInput.value = "";
      await Storage.save(state);
      applySettings();
      showToast("Papel de parede removido.");
    });

    els.wallpaperFileInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rawDataUrl = reader.result;
        if (typeof rawDataUrl !== "string") return;
        const img = new Image();
        img.onload = async () => {
          const maxW = 1920;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL("image/jpeg", 0.85);
          state.settings.customWallpaper = compressed;
          await Storage.save(state);
          applySettings();
          showToast("Papel de parede aplicado!");
        };
        img.onerror = async () => {
          state.settings.customWallpaper = rawDataUrl;
          await Storage.save(state);
          applySettings();
          showToast("Papel de parede aplicado!");
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

    els.toggleClock.addEventListener("change", async () => {
      state.settings.showClock = els.toggleClock.checked;
      await Storage.save(state);
      applySettings();
    });

    els.toggleEpigraph.addEventListener("change", async () => {
      state.settings.showEpigraph = els.toggleEpigraph.checked;
      await Storage.save(state);
      applySettings();
    });

    els.togglePomodoro.addEventListener("change", async () => {
      state.settings.showPomodoro = els.togglePomodoro.checked;
      await Storage.save(state);
      applySettings();
    });

    els.exportBackupBtn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], {
        type: "application/json;charset=utf-8"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "athena-estudo-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup exportado.");
    });

    els.importBackupBtn.addEventListener("click", () => {
      els.importBackupInput.click();
    });

    els.importBackupInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          state = await Storage.save(parsed);
          renderAll();
          showToast("Backup restaurado com sucesso.");
        } catch {
          showToast("Arquivo JSON inválido.");
        }
      };
      reader.readAsText(file);
    });

    els.resetDefaultsBtn.addEventListener("click", async () => {
      if (!window.confirm("Restaurar atalhos e aparência padrão? Suas notas serão limpas se não tiver exportado.")) {
        return;
      }
      state = await Storage.reset();
      renderAll();
      showToast("Padrões restaurados.");
    });

    // Global keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.key === "/" && !inInput) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        els.searchInput.focus();
        els.searchInput.select();
      } else if (e.key === "Escape") {
        closeDrawer();
        closeShortcutModal();
        els.groupModal.classList.add("is-hidden");
        els.settingsModal.classList.add("is-hidden");
        if (els.workbenchModal) els.workbenchModal.classList.add("is-hidden");
        if (els.workspacesModal) els.workspacesModal.classList.add("is-hidden");
      }
    });
  }

  let workbenchApi = null;

  function openCommandPalette() {
    if (!els.cmdPaletteModal) return;
    els.cmdPaletteModal.classList.remove("is-hidden");
    els.cmdPaletteInput.value = "";
    els.cmdPaletteInput.focus();
  }

  function closeCommandPalette() {
    if (els.cmdPaletteModal) els.cmdPaletteModal.classList.add("is-hidden");
  }

  async function executeCommandPalette(raw) {
    const cmdStr = (raw || "").trim();
    if (!cmdStr) return;
    closeCommandPalette();
    const low = cmdStr.toLowerCase();

    if (low === "foco") { els.focusToggleBtn.click(); return; }
    if (low === "caderno") { openDrawer(); return; }
    if (low === "mesas") { els.workspacesToggleBtn?.click(); return; }

    const m = cmdStr.match(/^([a-z]+)\s*:\s*(.+)$/i);
    if (m && workbenchApi) {
      const prefix = m[1].toLowerCase();
      const arg = m[2].trim();
      const langMap = { lat: "lat", gr: "grc", grc: "grc", heb: "heb", ita: "ita", it: "ita", de: "deu", deu: "deu", fr: "fra", fra: "fra", pt: "por", por: "por" };
      if (prefix === "b" || prefix === "bib") { await workbenchApi.openBibleSearch(arg); return; }
      if (prefix === "lex") { workbenchApi.openLexiconSearch(arg); return; }
      if (prefix === "u" || prefix === "urr") { await workbenchApi.openUrraburuSearch(arg); return; }
      if (prefix === "nap" || prefix === "gram") { await workbenchApi.openNapoleaoSearch(arg); return; }
      if (langMap[prefix]) { workbenchApi.openDictionarySearch(langMap[prefix], arg); return; }
    }
    if (workbenchApi) workbenchApi.openLexiconSearch(cmdStr);
  }

  function renderAll() {
    applySettings();
    renderEngines();
    renderGroupTabs();
    renderShortcuts();
    renderTodos();
    renderDomainChips();
    renderWorkspaces();
    renderPomodoro();
    els.notesTextarea.value = state.notes || "";
  }

  async function init() {
    cacheElements();
    state = await Storage.load();
    epigraphIndex = pickInitialEpigraphIndex();
    updateClock();
    setInterval(updateClock, 15000);
    renderEpigraph();
    renderPomodoro();
    renderAll();
    bindEvents();
    if (window.AthenaWorkbench) {
      workbenchApi = window.AthenaWorkbench.init({
        showToast,
        getState: () => state,
        saveState: async (next) => {
          state = await Storage.save(next);
          renderAll();
        },
        appendToNotes: async (text) => {
          state.notes = (state.notes ? state.notes.trimEnd() + "\n\n" : "") + text;
          els.notesTextarea.value = state.notes;
          await Storage.save(state);
        }
      });
    }

    if (els.paletteToggleBtn) {
      els.paletteToggleBtn.addEventListener("click", openCommandPalette);
      els.closePaletteBtn.addEventListener("click", closeCommandPalette);
      els.cmdPaletteModal.addEventListener("click", (e) => {
        if (e.target === els.cmdPaletteModal) closeCommandPalette();
      });
      els.cmdPaletteInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); executeCommandPalette(els.cmdPaletteInput.value); }
      });
      document.querySelectorAll("[data-cmd-fill]").forEach((btn) => {
        btn.addEventListener("click", () => executeCommandPalette(btn.dataset.cmdFill));
      });
    }

    document.addEventListener("keydown", (e) => {
      if ((e.altKey && e.key.toLowerCase() === "k") || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "p")) {
        e.preventDefault();
        openCommandPalette();
      } else if (e.key === "Escape") {
        closeCommandPalette();
      }
    });

    Storage.subscribe((updated) => {
      state = updated;
      renderAll();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
