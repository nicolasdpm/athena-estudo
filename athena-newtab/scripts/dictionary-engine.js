/* Athena Estudo — Multi-Language Offline Dictionary Engine (Classical + Medieval Latin, Greek LSJ+Wikt, Hebrew, IT, DE, FR, PT) */
window.AthenaDictEngine = (function () {
  const shardCache = new Map();
  let metaCache = null;

  const GREEK_MAP = {
    "α": "a", "β": "b", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "e",
    "θ": "t", "ι": "i", "κ": "k", "λ": "l", "μ": "m", "ν": "n", "ξ": "x",
    "ο": "o", "π": "p", "ρ": "r", "σ": "s", "ς": "s", "τ": "t", "υ": "u",
    "φ": "p", "χ": "c", "ψ": "p", "ω": "o"
  };

  function dataUrl(path) {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }

  function foldAscii(s) {
    return (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/æ/g, "ae")
      .replace(/œ/g, "oe")
      .replace(/ß/g, "ss");
  }

  function stripHebrewNiqqud(s) {
    return (s || "").replace(/[\u0591-\u05C7]/g, "");
  }

  function greekToLatinKey(s) {
    const nfd = (s || "").toLowerCase().normalize("NFD");
    let out = "";
    for (const ch of nfd) {
      if (/\p{Mn}/u.test(ch)) continue;
      if (GREEK_MAP[ch]) out += GREEK_MAP[ch];
      else if (ch >= "a" && ch <= "z") out += ch;
    }
    return out;
  }

  function translitPhoneticToGreekShort(lat) {
    return (lat || "")
      .toLowerCase()
      .replace(/ph/g, "p")
      .replace(/th/g, "t")
      .replace(/ch|kh/g, "c")
      .replace(/ps/g, "p")
      .replace(/rh/g, "r")
      .replace(/y/g, "u")
      .replace(/^h([aeiouy])/, "$1");
  }

  function buildGreekQueryCandidates(raw) {
    const q = (raw || "").trim();
    const candidates = new Set();

    // 1. Direct ASCII transliteration (e.g., "ousia", "aletheia", "phronesis", "theologia")
    const plainLat = foldAscii(q).replace(/[^a-z]/g, "");
    if (plainLat) {
      candidates.add(plainLat);
      candidates.add(translitPhoneticToGreekShort(plainLat));
      candidates.add(plainLat.replace(/^h/, ""));
    }

    // 2. If user typed Greek letters directly (polytonic or monotonic)
    const strippedGreek = q
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^α-ω]/g, "");
    if (strippedGreek) {
      candidates.add(strippedGreek);
      const gk = greekToLatinKey(strippedGreek);
      if (gk) candidates.add(gk);
    }

    // 3. If user typed Beta-Code (explicitly contains ) ( / \ = + | or q/c/w)
    if (window.AthenaEngines && /[)(\/\\=+|]/.test(q)) {
      const converted = window.AthenaEngines.betaCodeToGreek(q);
      const bg = converted.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^α-ω]/g, "");
      if (bg) {
        candidates.add(bg);
        const bgk = greekToLatinKey(bg);
        if (bgk) candidates.add(bgk);
      }
    }

    return Array.from(candidates).filter(Boolean);
  }

  async function ensureMeta() {
    if (metaCache) return metaCache;
    const r = await fetch(dataUrl("data/dict/dict_meta.json"));
    metaCache = await r.json();
    return metaCache;
  }

  async function loadShard(filename) {
    if (shardCache.has(filename)) return shardCache.get(filename);
    try {
      const r = await fetch(dataUrl(`data/dict/${filename}`));
      if (!r.ok) return [];
      const data = await r.json();
      shardCache.set(filename, data);
      return data;
    } catch {
      return [];
    }
  }

  function getShardFiles(lang, rawQuery) {
    if (lang === "heb") return ["heb_all.json"];

    if (lang === "grc") {
      const cands = buildGreekQueryCandidates(rawQuery);
      const buckets = new Set();
      cands.forEach((c) => {
        const gk = greekToLatinKey(c);
        const first = gk[0] || c[0];
        if (first && first >= "a" && first <= "z") {
          buckets.add(first);
          if (first === "h" && (gk[1] || c[1]) >= "a" && (gk[1] || c[1]) <= "z") buckets.add(gk[1] || c[1]);
          if (first === "y") buckets.add("u");
          if (first === "k") buckets.add("c");
          if (first === "f") buckets.add("p");
        }
      });
      if (!buckets.size) buckets.add("_other");
      return Array.from(buckets).map((b) => `grc_${b}.json`);
    }

    const f = foldAscii(rawQuery).replace(/^['\-*\s]+/, "");
    const first = f[0];
    if (!first || first < "a" || first > "z") return [`${lang}__other.json`];

    const buckets = new Set([first]);
    if (lang === "lat") {
      if (first === "i") buckets.add("j");
      if (first === "j") buckets.add("i");
      if (first === "u") buckets.add("v");
      if (first === "v") buckets.add("u");
    }
    return Array.from(buckets).map((b) => `${lang}_${b}.json`);
  }

  async function search(lang, rawQuery) {
    const q = (rawQuery || "").trim();
    if (!q) return [];

    const files = getShardFiles(lang, q);
    const shards = await Promise.all(files.map(loadShard));
    const entries = shards.flat();

    let queryCands = [];
    if (lang === "grc") {
      queryCands = buildGreekQueryCandidates(q);
    } else if (lang === "heb") {
      queryCands = [stripHebrewNiqqud(foldAscii(q))];
    } else {
      queryCands = [foldAscii(q)];
    }

    const results = [];
    for (const item of entries) {
      const keys = (item.k || "").split("|").filter(Boolean);
      let score = 0;

      for (const k of keys) {
        const cleanK = k.replace(/-/g, "");
        for (const fq of queryCands) {
          if (cleanK === fq) {
            score = Math.max(score, 100);
          } else if (cleanK.startsWith(fq)) {
            score = Math.max(score, 65 - Math.min(25, cleanK.length - fq.length));
          } else if (fq.length >= 3 && cleanK.includes(fq)) {
            score = Math.max(score, 25);
          }
        }
      }

      if (score === 0 && lang === "heb" && queryCands[0]?.length >= 2) {
        const defText = foldAscii((item.d || []).join(" "));
        if (defText.includes(queryCands[0])) score = 10;
      }

      if (score > 0) {
        // Prefer canonical Lewis & Short / LSJ slightly ahead of Wiktionary on exact ties
        const isPrimary = (item.m || "").includes("Lewis & Short") || !(item.m || "").includes("Wiktionary");
        results.push({ score: score + (isPrimary ? 2 : 0), item });
      }
    }

    results.sort((a, b) => b.score - a.score || a.item.h.localeCompare(b.item.h));
    return results.slice(0, 35).map((r) => r.item);
  }

  return { ensureMeta, search };
})();
