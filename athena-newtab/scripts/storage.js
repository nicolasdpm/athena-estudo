// Promise APIs in Firefox and Chromium MV3. Callbacks use chrome.* on both.
const webext = globalThis.browser ?? globalThis.chrome;
/* Storage wrapper supporting chrome.storage.local with localStorage fallback */
window.AthenaStorage = (function () {
  const STORAGE_KEY = "athena_estudo_state_v3";

  function cloneDefaults() {
    const D = window.ATHENA_DEFAULTS;
    return JSON.parse(
      JSON.stringify({
        groups: D.groups,
        shortcuts: D.shortcuts,
        settings: D.settings,
        todos: D.todos,
        notes: D.notes,
        glossary: D.glossary,
        workspaces: D.workspaces,
        autoDarkDomains: D.autoDarkDomains,
        focusBlockDomains: D.focusBlockDomains,
        pomodoroState: D.pomodoroState,
        pomodoroStats: D.pomodoroStats
      })
    );
  }

  function mergeWithDefaults(raw) {
    const base = cloneDefaults();
    if (!raw || typeof raw !== "object") return base;
    return {
      groups: Array.isArray(raw.groups) && raw.groups.length ? raw.groups : base.groups,
      shortcuts: Array.isArray(raw.shortcuts) ? raw.shortcuts : base.shortcuts,
      settings: Object.assign({}, base.settings, raw.settings || {}),
      todos: Array.isArray(raw.todos) ? raw.todos : base.todos,
      notes: typeof raw.notes === "string" ? raw.notes : base.notes,
      glossary: Array.isArray(raw.glossary) ? raw.glossary : base.glossary,
      workspaces: Array.isArray(raw.workspaces) && raw.workspaces.length ? raw.workspaces : base.workspaces,
      autoDarkDomains: Array.isArray(raw.autoDarkDomains) ? raw.autoDarkDomains : base.autoDarkDomains,
      focusBlockDomains: Array.isArray(raw.focusBlockDomains) ? raw.focusBlockDomains : base.focusBlockDomains,
      pomodoroState: Object.assign({}, base.pomodoroState, raw.pomodoroState || {}),
      pomodoroStats: Object.assign({}, base.pomodoroStats, raw.pomodoroStats || {})
    };
  }

  function hasChromeStorage() {
    return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  }

  async function load() {
    if (hasChromeStorage()) {
      return new Promise((resolve) => {
        chrome.storage.local.get([STORAGE_KEY], (result) => {
          resolve(mergeWithDefaults(result[STORAGE_KEY]));
        });
      });
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return mergeWithDefaults(saved ? JSON.parse(saved) : null);
    } catch {
      return cloneDefaults();
    }
  }

  async function save(state) {
    const clean = mergeWithDefaults(state);
    if (hasChromeStorage()) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [STORAGE_KEY]: clean }, () => resolve(clean));
      });
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore quota errors in fallback mode
    }
    return clean;
  }

  async function reset() {
    const fresh = cloneDefaults();
    await save(fresh);
    return fresh;
  }

  function subscribe(callback) {
    if (hasChromeStorage() && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes[STORAGE_KEY]) {
          callback(mergeWithDefaults(changes[STORAGE_KEY].newValue));
        }
      });
    } else {
      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY && e.newValue) {
          try {
            callback(mergeWithDefaults(JSON.parse(e.newValue)));
          } catch {
            // Ignore malformed storage event
          }
        }
      });
    }
  }

  return { load, save, reset, subscribe, cloneDefaults, mergeWithDefaults };
})();

// Automatic CSS and focus overlays need persistent access to the chosen sites.
window.AthenaSites = {
  valid(host) {
    return Boolean(host) && /^[\p{L}\p{N}.-]+$/u.test(host) && !host.includes("..");
  },
  async grant(hosts) {
    try {
      if (!webext?.permissions?.request) return false;
      if (!hosts.every((h) => this.valid(h))) return false;
      const origins = hosts.flatMap((host) => {
        const domain = new URL("https://" + host).hostname;
        return ["https", "http"].map((protocol) => `${protocol}://*.${domain}/*`);
      });
      return await webext.permissions.request({ origins });
    } catch {
      return false;
    }
  }
};
