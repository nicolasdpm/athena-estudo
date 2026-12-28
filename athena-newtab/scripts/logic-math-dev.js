/* Athena Estudo — Pure-JS Logic (Propositional + Modal Kripke), Math Plotter, Matrix, LaTeX & Dev Tools */
window.AthenaEngines = (function () {
  /* =========================================================
     1. POLYTONIC GREEK (BETA-CODE) & LATIN MACRONS
     ========================================================= */
  const GREEK_BASE = {
    a: "α", b: "β", g: "γ", d: "δ", e: "ε", z: "ζ", h: "η", q: "θ",
    i: "ι", k: "κ", l: "λ", m: "μ", n: "ν", c: "ξ", o: "ο", p: "π",
    r: "ρ", s: "σ", t: "τ", u: "υ", f: "φ", x: "χ", y: "ψ", w: "ω",
    A: "Α", B: "Β", G: "Γ", D: "Δ", E: "Ε", Z: "Ζ", H: "Η", Q: "Θ",
    I: "Ι", K: "Κ", L: "Λ", M: "Μ", N: "Ν", C: "Ξ", O: "Ο", P: "Π",
    R: "Ρ", S: "Σ", T: "Τ", U: "Υ", F: "Φ", X: "Χ", Y: "Ψ", W: "Ω"
  };

  const DIACRITICS = {
    ")": "\u0313",
    "(": "\u0314",
    "/": "\u0301",
    "\\": "\u0300",
    "=": "\u0342",
    "+": "\u0308",
    "|": "\u0345"
  };

  const GREEK_VOWELS = new Set(["α", "ε", "η", "ι", "ο", "υ", "ω", "Α", "Ε", "Η", "Ι", "Ο", "Υ", "Ω"]);

  function betaCodeToGreek(input) {
    if (!input) return "";
    let out = "";
    const chars = Array.from(input);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (GREEK_BASE[ch]) {
        let base = GREEK_BASE[ch];
        if (ch === "s") {
          const next = chars[i + 1];
          if (!next || !/[a-zA-Z)(\/\\=+|]/.test(next)) base = "ς";
        }
        const marks = [];
        while (i + 1 < chars.length && DIACRITICS[chars[i + 1]]) {
          marks.push(DIACRITICS[chars[i + 1]]);
          i++;
        }
        if (marks.length && (GREEK_VOWELS.has(base) || base === "ρ" || base === "Ρ")) {
          const order = { "\u0308": 1, "\u0313": 2, "\u0314": 2, "\u0301": 3, "\u0300": 3, "\u0342": 3, "\u0345": 4 };
          marks.sort((a, b) => (order[a] || 9) - (order[b] || 9));
          out += (base + marks.join("")).normalize("NFC");
        } else {
          out += base;
        }
      } else if (DIACRITICS[ch] && out.length > 0) {
        const last = out.slice(-1);
        out = out.slice(0, -1) + (last + DIACRITICS[ch]).normalize("NFC");
      } else {
        out += ch;
      }
    }
    return out;
  }

  const LATIN_MACRONS = ["ā", "ē", "ī", "ō", "ū", "ȳ", "Ā", "Ē", "Ī", "Ō", "Ū", "ǣ", "Ǣ", "ë"];
  const GREEK_QUICK_KEYS = [
    "ἀ", "ἁ", "ἄ", "ἅ", "ὰ", "ᾶ", "ᾳ", "ἐ", "ἑ", "ἔ", "ἕ",
    "ἠ", "ἡ", "ἤ", "ἥ", "ῆ", "ῃ", "ἰ", "ἱ", "ἴ", "ἵ", "ῖ",
    "ὀ", "ὁ", "ὄ", "ὅ", "ὐ", "ὑ", "ὔ", "ὕ", "ῦ", "ὠ", "ὡ", "ὤ", "ὥ", "ῶ", "ῳ"
  ];

  /* =========================================================
     2. PROPOSITIONAL & MODAL LOGIC PARSER
     ========================================================= */
  function tokenizeLogic(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (expr.startsWith("<->", i) || expr.startsWith("<=>", i)) {
        tokens.push({ type: "IFF", value: "<->" }); i += 3; continue;
      }
      if (expr.startsWith("->", i) || expr.startsWith("=>", i)) {
        tokens.push({ type: "IMP", value: "->" }); i += 2; continue;
      }
      if (expr.startsWith("[]", i)) {
        tokens.push({ type: "BOX", value: "□" }); i += 2; continue;
      }
      if (expr.startsWith("<>", i)) {
        tokens.push({ type: "DIA", value: "◇" }); i += 2; continue;
      }
      if (expr.startsWith("&&", i) || expr.startsWith("||", i)) {
        tokens.push({ type: ch === "&" ? "AND" : "OR", value: ch }); i += 2; continue;
      }
      if (ch === "□") { tokens.push({ type: "BOX", value: "□" }); i++; }
      else if (ch === "◇") { tokens.push({ type: "DIA", value: "◇" }); i++; }
      else if (ch === "↔") { tokens.push({ type: "IFF", value: "↔" }); i++; }
      else if (ch === "→") { tokens.push({ type: "IMP", value: "→" }); i++; }
      else if (ch === "&" || ch === "∧" || ch === "^") { tokens.push({ type: "AND", value: "∧" }); i++; }
      else if (ch === "|" || ch === "∨") { tokens.push({ type: "OR", value: "∨" }); i++; }
      else if (ch === "~" || ch === "!" || ch === "¬") { tokens.push({ type: "NOT", value: "¬" }); i++; }
      else if (ch === "(") { tokens.push({ type: "LP", value: "(" }); i++; }
      else if (ch === ")") { tokens.push({ type: "RP", value: ")" }); i++; }
      else if (ch === "v" && (i === 0 || /\s|\)/.test(expr[i - 1])) && (i + 1 === expr.length || /\s|\(/.test(expr[i + 1]))) {
        tokens.push({ type: "OR", value: "∨" }); i++;
      } else if (/[A-Za-z0-9_]/.test(ch)) {
        let word = ch; i++;
        while (i < expr.length && /[A-Za-z0-9_]/.test(expr[i])) word += expr[i++];
        tokens.push({ type: "VAR", value: word });
      } else {
        throw new Error(`Símbolo não reconhecido: "${ch}"`);
      }
    }
    return tokens;
  }

  function parseLogic(expr, maxVars = 5) {
    const tokens = tokenizeLogic(expr);
    if (!tokens.length) throw new Error("Digite uma fórmula lógica.");
    let pos = 0;
    const vars = new Set();
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseIff() {
      let node = parseImp();
      while (peek()?.type === "IFF") { consume(); node = { op: "IFF", left: node, right: parseImp() }; }
      return node;
    }
    function parseImp() {
      const left = parseOr();
      if (peek()?.type === "IMP") { consume(); return { op: "IMP", left, right: parseImp() }; }
      return left;
    }
    function parseOr() {
      let node = parseAnd();
      while (peek()?.type === "OR") { consume(); node = { op: "OR", left: node, right: parseAnd() }; }
      return node;
    }
    function parseAnd() {
      let node = parseUnary();
      while (peek()?.type === "AND") { consume(); node = { op: "AND", left: node, right: parseUnary() }; }
      return node;
    }
    function parseUnary() {
      const t = peek();
      if (t?.type === "NOT") { consume(); return { op: "NOT", arg: parseUnary() }; }
      if (t?.type === "BOX") { consume(); return { op: "BOX", arg: parseUnary() }; }
      if (t?.type === "DIA") { consume(); return { op: "DIA", arg: parseUnary() }; }
      return parseAtom();
    }
    function parseAtom() {
      const tok = peek();
      if (!tok) throw new Error("Fórmula incompleta.");
      if (tok.type === "LP") {
        consume();
        const inner = parseIff();
        if (peek()?.type !== "RP") throw new Error("Faltou fechar parêntese ')'.");
        consume();
        return inner;
      }
      if (tok.type === "VAR") {
        consume();
        vars.add(tok.value);
        return { op: "VAR", name: tok.value };
      }
      throw new Error(`Token inesperado: "${tok.value}"`);
    }

    const ast = parseIff();
    if (pos < tokens.length) throw new Error(`Token extra inesperado: "${tokens[pos].value}"`);
    const varList = Array.from(vars).sort();
    if (varList.length > maxVars) throw new Error(`Limite de ${maxVars} variáveis distintas.`);
    return { ast, vars: varList };
  }

  function evalPropositional(node, env) {
    switch (node.op) {
      case "VAR": return Boolean(env[node.name]);
      case "NOT": return !evalPropositional(node.arg, env);
      case "AND": return evalPropositional(node.left, env) && evalPropositional(node.right, env);
      case "OR": return evalPropositional(node.left, env) || evalPropositional(node.right, env);
      case "IMP": return !evalPropositional(node.left, env) || evalPropositional(node.right, env);
      case "IFF": return evalPropositional(node.left, env) === evalPropositional(node.right, env);
      case "BOX":
      case "DIA":
        throw new Error("Para operadores modais □ e ◇, use o Testador Modal (Kripke) abaixo.");
      default: return false;
    }
  }

  function buildTruthTable(expr) {
    const { ast, vars } = parseLogic(expr, 5);
    const totalRows = 1 << vars.length;
    const rows = [];
    let trueCount = 0;

    for (let mask = totalRows - 1; mask >= 0; mask--) {
      const env = {};
      vars.forEach((v, idx) => {
        env[v] = Boolean((mask >> (vars.length - 1 - idx)) & 1);
      });
      const result = evalPropositional(ast, env);
      if (result) trueCount++;
      rows.push({ env, result });
    }

    let classification = "Contingente";
    if (trueCount === totalRows) classification = "Tautologia (Válida)";
    else if (trueCount === 0) classification = "Contradição (Insatisfatível)";

    // Canonical DNF (FND) and CNF (FNC)
    const dnfClauses = [];
    const cnfClauses = [];
    rows.forEach((r) => {
      if (r.result) {
        dnfClauses.push("(" + vars.map((v) => (r.env[v] ? v : `¬${v}`)).join(" ∧ ") + ")");
      } else {
        cnfClauses.push("(" + vars.map((v) => (r.env[v] ? `¬${v}` : v)).join(" ∨ ") + ")");
      }
    });

    const fnd = dnfClauses.length ? (dnfClauses.length === totalRows ? "⊤ (Tautologia)" : dnfClauses.join(" ∨ ")) : "⊥ (Contradição)";
    const fnc = cnfClauses.length ? (cnfClauses.length === totalRows ? "⊥ (Contradição)" : cnfClauses.join(" ∧ ")) : "⊤ (Tautologia)";

    return { vars, rows, trueCount, totalRows, classification, fnd, fnc };
  }

  /* Modal Kripke Frame Evaluator (2 worlds: w0, w1) */
  function evalModal(node, world, valByWorld, adj) {
    switch (node.op) {
      case "VAR": return Boolean(valByWorld[world][node.name]);
      case "NOT": return !evalModal(node.arg, world, valByWorld, adj);
      case "AND": return evalModal(node.left, world, valByWorld, adj) && evalModal(node.right, world, valByWorld, adj);
      case "OR": return evalModal(node.left, world, valByWorld, adj) || evalModal(node.right, world, valByWorld, adj);
      case "IMP": return !evalModal(node.left, world, valByWorld, adj) || evalModal(node.right, world, valByWorld, adj);
      case "IFF": return evalModal(node.left, world, valByWorld, adj) === evalModal(node.right, world, valByWorld, adj);
      case "BOX": return adj[world].every((w2) => evalModal(node.arg, w2, valByWorld, adj));
      case "DIA": return adj[world].some((w2) => evalModal(node.arg, w2, valByWorld, adj));
      default: return false;
    }
  }

  function frameSatisfiesSystem(adj, system) {
    const hasEdge = (a, b) => adj[a].includes(b);
    const reflexive = hasEdge(0, 0) && hasEdge(1, 1);
    const symmetric = (!hasEdge(0, 1) || hasEdge(1, 0)) && (!hasEdge(1, 0) || hasEdge(0, 1));
    let transitive = true;
    for (let a = 0; a < 2; a++) {
      for (const b of adj[a]) {
        for (const c of adj[b]) {
          if (!hasEdge(a, c)) transitive = false;
        }
      }
    }
    if (system === "K") return true;
    if (system === "T") return reflexive;
    if (system === "S4") return reflexive && transitive;
    if (system === "S5") return reflexive && symmetric && transitive;
    return true;
  }

  function checkModalValidity(expr, system = "K") {
    const { ast, vars } = parseLogic(expr, 3);
    // Enumerate all 16 relations on {0, 1}
    for (let relMask = 0; relMask < 16; relMask++) {
      const adj = [[], []];
      if (relMask & 1) adj[0].push(0);
      if (relMask & 2) adj[0].push(1);
      if (relMask & 4) adj[1].push(0);
      if (relMask & 8) adj[1].push(1);
      if (!frameSatisfiesSystem(adj, system)) continue;

      const totalVal = 1 << (vars.length * 2);
      for (let vMask = 0; vMask < totalVal; vMask++) {
        const valByWorld = [{}, {}];
        vars.forEach((v, idx) => {
          valByWorld[0][v] = Boolean((vMask >> (idx * 2)) & 1);
          valByWorld[1][v] = Boolean((vMask >> (idx * 2 + 1)) & 1);
        });
        if (!evalModal(ast, 0, valByWorld, adj)) {
          const edges = [];
          if (adj[0].includes(0)) edges.push("w0→w0");
          if (adj[0].includes(1)) edges.push("w0→w1");
          if (adj[1].includes(0)) edges.push("w1→w0");
          if (adj[1].includes(1)) edges.push("w1→w1");
          const fmtVal = (w) => vars.map((vr) => `${vr}=${valByWorld[w][vr] ? "V" : "F"}`).join(", ") || "∅";
          return {
            valid: false,
            system,
            counterexample: `Falsa em w0 | R: {${edges.join(", ") || "∅"}} | w0(${fmtVal(0)}), w1(${fmtVal(1)})`
          };
        }
      }
    }
    return {
      valid: true,
      system,
      message: `Válida em todos os modelos de Kripke de 2 mundos para ${system}.`
    };
  }

  /* =========================================================
     2B. SYLLOGISM VALIDATOR (8 SCHOLASTIC RULES), EQUIVALENCE & KARNAUGH
     ========================================================= */
  const DIST = {
    A: { subj: true, pred: false, neg: false, part: false },
    E: { subj: true, pred: true, neg: true, part: false },
    I: { subj: false, pred: false, neg: false, part: true },
    O: { subj: false, pred: true, neg: true, part: true }
  };

  const CLASSIC_MOODS = {
    "1-AAA": "Barbara", "1-EAE": "Celarent", "1-AII": "Darii", "1-EIO": "Ferio",
    "1-AAI": "Barbari (subalterno / aristotélico)", "1-EAO": "Celaront (subalterno / aristotélico)",
    "2-EAE": "Cesare", "2-AEE": "Camestres", "2-EIO": "Festino", "2-AOO": "Baroco",
    "2-EAO": "Cesaro (subalterno)", "2-AEO": "Camestrop (subalterno)",
    "3-AAI": "Darapti (aristotélico: requer M não vazio)", "3-IAI": "Disamis", "3-AII": "Darii/Datisi",
    "3-EAO": "Felapton (aristotélico: requer M não vazio)", "3-OAO": "Bocardo", "3-EIO": "Ferison",
    "4-AAI": "Bramantip (aristotélico: requer P não vazio)", "4-AEE": "Camenes", "4-IAI": "Dimaris",
    "4-EAO": "Fesapo (aristotélico: requer M não vazio)", "4-EIO": "Fresison", "4-AEO": "Camenop (subalterno)"
  };
  CLASSIC_MOODS["3-AII"] = "Datisi";

  function validateSyllogism(maj, min, con, fig) {
    const f = Number(fig);
    const M = DIST[maj], N = DIST[min], C = DIST[con];
    const errors = [];

    // Term distribution by figure:
    // Fig 1: M-P, S-M | Fig 2: P-M, S-M | Fig 3: M-P, M-S | Fig 4: P-M, M-S
    const mDistInMaj = (f === 1 || f === 3) ? M.subj : M.pred;
    const pDistInMaj = (f === 1 || f === 3) ? M.pred : M.subj;
    const sDistInMin = (f === 1 || f === 2) ? N.subj : N.pred;
    const mDistInMin = (f === 1 || f === 2) ? N.pred : N.subj;

    if (!mDistInMaj && !mDistInMin) {
      errors.push("Regra 4: o termo médio (M) não é universal em nenhuma premissa.");
    }
    if (C.pred && !pDistInMaj) {
      errors.push("Regra 2 (Ilícito Maior): o termo maior (P) é universal na conclusão, mas particular na premissa maior.");
    }
    if (C.subj && !sDistInMin) {
      errors.push("Regra 2 (Ilícito Menor): o termo menor (S) é universal na conclusão, mas particular na premissa menor.");
    }
    if (M.neg && N.neg) {
      errors.push("Regra 5: de duas premissas negativas nada se conclui.");
    }
    if (!M.neg && !N.neg && C.neg) {
      errors.push("Regra 6: de duas premissas afirmativas não pode resultar conclusão negativa.");
    }
    if ((M.neg || N.neg) && !C.neg) {
      errors.push("Regra 7: havendo uma premissa negativa, a conclusão deve ser negativa.");
    }
    if ((M.part || N.part) && !C.part) {
      errors.push("Regra 7: havendo uma premissa particular, a conclusão deve ser particular.");
    }
    if (M.part && N.part) {
      errors.push("Regra 8: de duas premissas particulares nada se conclui.");
    }

    const key = `${f}-${maj}${min}${con}`;
    const moodName = CLASSIC_MOODS[key] || null;
    if (errors.length === 0 && !moodName) {
      errors.push("Modo inválido pela pressuposição existencial moderna (conclusão particular de premissas universais).");
    }

    return {
      valid: errors.length === 0,
      moodName,
      key,
      errors
    };
  }

  function compareFormulas(expr1, expr2) {
    const p1 = parseLogic(expr1, 5);
    const p2 = parseLogic(expr2, 5);
    const vars = Array.from(new Set([...p1.vars, ...p2.vars])).sort();
    if (vars.length > 5) throw new Error("Máximo de 5 variáveis combinadas.");
    const total = 1 << vars.length;
    let f1ImpliesF2 = true;
    let f2ImpliesF1 = true;
    let firstDiff = null;

    for (let mask = total - 1; mask >= 0; mask--) {
      const env = {};
      vars.forEach((v, idx) => { env[v] = Boolean((mask >> (vars.length - 1 - idx)) & 1); });
      const v1 = evalPropositional(p1.ast, env);
      const v2 = evalPropositional(p2.ast, env);
      if (v1 && !v2) f1ImpliesF2 = false;
      if (v2 && !v1) f2ImpliesF1 = false;
      if (v1 !== v2 && !firstDiff) {
        firstDiff = vars.map((v) => `${v}=${env[v] ? "V" : "F"}`).join(", ") + ` → F₁=${v1 ? "V" : "F"}, F₂=${v2 ? "V" : "F"}`;
      }
    }

    const equivalent = f1ImpliesF2 && f2ImpliesF1;
    return { equivalent, f1ImpliesF2, f2ImpliesF1, firstDiff };
  }

  function simplifyBooleanQM(expr) {
    const { ast, vars } = parseLogic(expr, 4);
    const n = vars.length;
    if (n === 0) throw new Error("Informe ao menos 1 variável.");
    const total = 1 << n;
    const minterms = [];
    const kmap = [];

    for (let m = 0; m < total; m++) {
      const env = {};
      vars.forEach((v, idx) => { env[v] = Boolean((m >> (n - 1 - idx)) & 1); });
      const val = evalPropositional(ast, env);
      kmap.push({ m, val });
      if (val) minterms.push(m);
    }

    if (minterms.length === 0) return { vars, simplified: "⊥ (Contradição / 0)", kmap };
    if (minterms.length === total) return { vars, simplified: "⊤ (Tautologia / 1)", kmap };

    const toBits = (num) => num.toString(2).padStart(n, "0");
    let groups = minterms.map((m) => ({ bits: toBits(m), covered: new Set([m]), used: false }));
    const primes = [];

    while (groups.length > 0) {
      const nextMap = new Map();
      for (let i = 0; i < groups.length; i++) {
        for (let j = i + 1; j < groups.length; j++) {
          let diffs = 0;
          let comb = "";
          for (let k = 0; k < n; k++) {
            if (groups[i].bits[k] === groups[j].bits[k]) comb += groups[i].bits[k];
            else { diffs++; comb += "-"; }
          }
          if (diffs === 1) {
            groups[i].used = true;
            groups[j].used = true;
            if (!nextMap.has(comb)) {
              nextMap.set(comb, {
                bits: comb,
                covered: new Set([...groups[i].covered, ...groups[j].covered]),
                used: false
              });
            }
          }
        }
      }
      groups.forEach((g) => {
        if (!g.used && !primes.some((p) => p.bits === g.bits)) primes.push(g);
      });
      groups = Array.from(nextMap.values());
    }

    // Essential prime implicants + greedy cover for remaining minterms
    const uncovered = new Set(minterms);
    const chosen = [];
    for (const m of minterms) {
      const owners = primes.filter((p) => p.covered.has(m));
      if (owners.length === 1 && !chosen.includes(owners[0])) {
        chosen.push(owners[0]);
        owners[0].covered.forEach((x) => uncovered.delete(x));
      }
    }
    while (uncovered.size > 0) {
      let best = null;
      let bestHit = -1;
      for (const p of primes) {
        if (chosen.includes(p)) continue;
        let hit = 0;
        p.covered.forEach((x) => { if (uncovered.has(x)) hit++; });
        if (hit > bestHit) { bestHit = hit; best = p; }
      }
      if (!best || bestHit <= 0) break;
      chosen.push(best);
      best.covered.forEach((x) => uncovered.delete(x));
    }

    const fmtTerm = (bits) => {
      const lits = [];
      for (let k = 0; k < n; k++) {
        if (bits[k] === "1") lits.push(vars[k]);
        else if (bits[k] === "0") lits.push(`¬${vars[k]}`);
      }
      return lits.length > 1 ? `(${lits.join(" ∧ ")})` : (lits[0] || "⊤");
    };

    return { vars, simplified: chosen.map((c) => fmtTerm(c.bits)).join(" ∨ "), kmap };
  }

  function arabicToRoman(num) {
    const n = Number.parseInt(num, 10);
    if (Number.isNaN(n) || n < 1 || n > 3999) throw new Error("Informe um inteiro entre 1 e 3999.");
    const table = [
      [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
      [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
      [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
    ];
    let rem = n;
    let out = "";
    for (const [val, sym] of table) {
      while (rem >= val) { out += sym; rem -= val; }
    }
    return out;
  }

  function romanToArabic(str) {
    const s = (str || "").trim().toUpperCase();
    if (!/^[IVXLCDM]+$/.test(s)) throw new Error("Use apenas algarismos romanos (I, V, X, L, C, D, M).");
    const vals = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      const cur = vals[s[i]];
      const nxt = vals[s[i + 1]] || 0;
      total += cur < nxt ? -cur : cur;
    }
    return total;
  }

  /* =========================================================
     3. SAFE MATH EVALUATOR, 2D PLOTTER & MATRIX CALCULATOR
     ========================================================= */
  function evalMath(expr, xValue = null) {
    const clean = (expr || "").trim().replace(/\^/g, "**");
    if (!clean) return "";

    const tokens = [];
    let i = 0;
    while (i < clean.length) {
      const ch = clean[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (clean.startsWith("**", i)) { tokens.push({ type: "OP", value: "**" }); i += 2; continue; }
      if ("+-*/%(),".includes(ch)) { tokens.push({ type: ch === "(" || ch === ")" || ch === "," ? ch : "OP", value: ch }); i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let num = ch; i++;
        while (i < clean.length && /[0-9.eE]/.test(clean[i])) {
          if ((clean[i] === "e" || clean[i] === "E") && (clean[i + 1] === "+" || clean[i + 1] === "-")) {
            num += clean[i] + clean[i + 1]; i += 2;
          } else { num += clean[i++]; }
        }
        const val = Number(num);
        if (Number.isNaN(val)) throw new Error("Número inválido.");
        tokens.push({ type: "NUM", value: val });
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let id = ch; i++;
        while (i < clean.length && /[A-Za-z0-9_]/.test(clean[i])) id += clean[i++];
        tokens.push({ type: "ID", value: id.toLowerCase() });
        continue;
      }
      throw new Error(`Caractere inválido: ${ch}`);
    }

    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];

    const CONSTS = { pi: Math.PI, e: Math.E, tau: Math.PI * 2, phi: (1 + Math.sqrt(5)) / 2 };
    const FUNCS = {
      sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
      asin: Math.asin, acos: Math.acos, atan: Math.atan,
      ln: Math.log, log: Math.log10, log2: Math.log2, exp: Math.exp,
      floor: Math.floor, ceil: Math.ceil, round: Math.round,
      pow: Math.pow, min: Math.min, max: Math.max,
      fact: (n) => {
        if (n < 0 || !Number.isInteger(n) || n > 170) throw new Error("Fatorial requer inteiro 0..170");
        let r = 1;
        for (let k = 2; k <= n; k++) r *= k;
        return r;
      }
    };

    function parseAdd() {
      let val = parseMul();
      while (peek()?.type === "OP" && (peek().value === "+" || peek().value === "-")) {
        const op = next().value;
        const rhs = parseMul();
        val = op === "+" ? val + rhs : val - rhs;
      }
      return val;
    }
    function parseMul() {
      let val = parsePow();
      while (peek()?.type === "OP" && ["*", "/", "%"].includes(peek().value)) {
        const op = next().value;
        const rhs = parsePow();
        if (op === "*") val *= rhs;
        else if (op === "/") val /= rhs;
        else val %= rhs;
      }
      return val;
    }
    function parsePow() {
      const base = parseUnary();
      if (peek()?.type === "OP" && peek().value === "**") {
        next();
        return Math.pow(base, parsePow());
      }
      return base;
    }
    function parseUnary() {
      if (peek()?.type === "OP" && peek().value === "-") { next(); return -parseUnary(); }
      if (peek()?.type === "OP" && peek().value === "+") { next(); return parseUnary(); }
      return parsePrimary();
    }
    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Expressão incompleta.");
      if (tok.type === "NUM") { next(); return tok.value; }
      if (tok.type === "(") {
        next();
        const val = parseAdd();
        if (peek()?.type !== ")") throw new Error("Faltou ')'.");
        next();
        return val;
      }
      if (tok.type === "ID") {
        next();
        if (tok.value === "x" && xValue !== null) return xValue;
        if (peek()?.type === "(") {
          const fn = FUNCS[tok.value];
          if (!fn) throw new Error(`Função desconhecida: ${tok.value}`);
          next();
          const args = [];
          if (peek()?.type !== ")") {
            args.push(parseAdd());
            while (peek()?.type === ",") { next(); args.push(parseAdd()); }
          }
          if (peek()?.type !== ")") throw new Error("Faltou ')'.");
          next();
          return fn(...args);
        }
        if (tok.value in CONSTS) return CONSTS[tok.value];
        throw new Error(`Identificador desconhecido: ${tok.value}`);
      }
      throw new Error("Expressão inválida.");
    }

    const result = parseAdd();
    if (pos < tokens.length) throw new Error("Tokens extras no final da expressão.");
    return result;
  }

  function plotFunction(canvas, expr, range = 8) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = "#0b0e15";
    ctx.fillRect(0, 0, w, h);

    const xMin = -range;
    const xMax = range;
    const yMax = range * (h / w);
    const yMin = -yMax;

    const toPxX = (x) => ((x - xMin) / (xMax - xMin)) * w;
    const toPxY = (y) => h - ((y - yMin) / (yMax - yMin)) * h;

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
      const px = toPxX(gx);
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, h); ctx.stroke();
    }
    for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
      const py = toPxY(gy);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(w, py); ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.2;
    const ox = toPxX(0);
    const oy = toPxY(0);
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(w, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, h); ctx.stroke();

    // Curve
    ctx.strokeStyle = "#d4a853";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let penDown = false;
    const steps = w * 2;
    for (let s = 0; s <= steps; s++) {
      const x = xMin + (s / steps) * (xMax - xMin);
      let y;
      try {
        y = evalMath(expr, x);
      } catch {
        return false;
      }
      if (!Number.isFinite(y) || Math.abs(y) > yMax * 4) {
        penDown = false;
        continue;
      }
      const px = toPxX(x);
      const py = toPxY(y);
      if (!penDown) { ctx.moveTo(px, py); penDown = true; }
      else { ctx.lineTo(px, py); }
    }
    ctx.stroke();
    return true;
  }

  function analyzeMatrix(text) {
    const rows = text
      .trim()
      .split(/\n+/)
      .map((r) => r.trim().split(/[\s,;]+/).map(Number))
      .filter((r) => r.length > 0 && !r.some(Number.isNaN));

    const n = rows.length;
    if ((n !== 2 && n !== 3) || rows.some((r) => r.length !== n)) {
      throw new Error("Informe uma matriz quadrada 2×2 ou 3×3 (uma linha por linha).");
    }

    const transpose = rows[0].map((_, c) => rows.map((r) => r[c]));
    let det = 0;
    let inverse = null;

    if (n === 2) {
      const [[a, b], [c, d]] = rows;
      det = a * d - b * c;
      if (Math.abs(det) > 1e-12) {
        inverse = [[d / det, -b / det], [-c / det, a / det]];
      }
    } else {
      const [[a, b, c], [d, e, f], [g, h, i]] = rows;
      det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
      if (Math.abs(det) > 1e-12) {
        const adj = [
          [(e * i - f * h), -(b * i - c * h), (b * f - c * e)],
          [-(d * i - f * g), (a * i - c * g), -(a * f - c * d)],
          [(d * h - e * g), -(a * h - b * g), (a * e - b * d)]
        ];
        inverse = adj.map((r) => r.map((v) => v / det));
      }
    }

    return { det, transpose, inverse };
  }

  /* =========================================================
     4. OFFLINE LATEX MATH PREVIEWER (SAFE TEXT->DOM/HTML)
     ========================================================= */
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderLatexToHtml(raw) {
    let s = escapeHtml((raw || "").trim());
    const map = {
      "\\\\forall": "∀", "\\\\exists": "∃", "\\\\nexists": "∄",
      "\\\\vdash": "⊢", "\\\\models": "⊨", "\\\\neg": "¬", "\\\\lnot": "¬",
      "\\\\land": "∧", "\\\\lor": "∨", "\\\\to": "→", "\\\\rightarrow": "→",
      "\\\\leftrightarrow": "↔", "\\\\iff": "⇔", "\\\\implies": "⇒",
      "\\\\Box": "□", "\\\\Diamond": "◇",
      "\\\\in": "∈", "\\\\notin": "∉", "\\\\subset": "⊂", "\\\\subseteq": "⊆",
      "\\\\cup": "∪", "\\\\cap": "∩", "\\\\emptyset": "∅",
      "\\\\sum": "∑", "\\\\prod": "∏", "\\\\int": "∫", "\\\\partial": "∂",
      "\\\\nabla": "∇", "\\\\infty": "∞", "\\\\approx": "≈", "\\\\equiv": "≡",
      "\\\\neq": "≠", "\\\\leq": "≤", "\\\\geq": "≥", "\\\\cdot": "·", "\\\\times": "×",
      "\\\\mathbb\\{R\\}": "ℝ", "\\\\mathbb\\{N\\}": "ℕ", "\\\\mathbb\\{Z\\}": "ℤ",
      "\\\\mathbb\\{Q\\}": "ℚ", "\\\\mathbb\\{C\\}": "ℂ",
      "\\\\alpha": "α", "\\\\beta": "β", "\\\\gamma": "γ", "\\\\delta": "δ",
      "\\\\epsilon": "ε", "\\\\theta": "θ", "\\\\lambda": "λ", "\\\\mu": "μ",
      "\\\\pi": "π", "\\\\sigma": "σ", "\\\\phi": "φ", "\\\\psi": "ψ", "\\\\omega": "ω",
      "\\\\Omega": "Ω", "\\\\Delta": "Δ", "\\\\Sigma": "Σ", "\\\\Phi": "Φ"
    };
    Object.entries(map).forEach(([k, v]) => {
      s = s.replace(new RegExp(k + "(?![a-zA-Z])", "g"), v);
    });
    // \frac{a}{b} and \sqrt{x}
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="ltx-frac"><span>$1</span><span>$2</span></span>');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√<span class="ltx-sqrt">$1</span>');
    s = s.replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>");
    s = s.replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>");
    s = s.replace(/\^([A-Za-z0-9])/g, "<sup>$1</sup>");
    s = s.replace(/_([A-Za-z0-9])/g, "<sub>$1</sub>");
    return s || "—";
  }

  function replaceLatexSymbolsPlain(raw) {
    let s = (raw || "").trim();
    const map = {
      "\\\\forall": "∀", "\\\\exists": "∃", "\\\\nexists": "∄",
      "\\\\vdash": "⊢", "\\\\models": "⊨", "\\\\neg": "¬", "\\\\lnot": "¬",
      "\\\\land": "∧", "\\\\lor": "∨", "\\\\to": "→", "\\\\rightarrow": "→",
      "\\\\leftrightarrow": "↔", "\\\\iff": "⇔", "\\\\implies": "⇒",
      "\\\\Box": "□", "\\\\Diamond": "◇",
      "\\\\in": "∈", "\\\\notin": "∉", "\\\\subset": "⊂", "\\\\subseteq": "⊆",
      "\\\\cup": "∪", "\\\\cap": "∩", "\\\\emptyset": "∅",
      "\\\\sum": "∑", "\\\\prod": "∏", "\\\\int": "∫", "\\\\partial": "∂",
      "\\\\nabla": "∇", "\\\\infty": "∞", "\\\\approx": "≈", "\\\\equiv": "≡",
      "\\\\neq": "≠", "\\\\leq": "≤", "\\\\geq": "≥", "\\\\cdot": "·", "\\\\times": "×",
      "\\\\mathbb\\{R\\}": "ℝ", "\\\\mathbb\\{N\\}": "ℕ", "\\\\mathbb\\{Z\\}": "ℤ",
      "\\\\mathbb\\{Q\\}": "ℚ", "\\\\mathbb\\{C\\}": "ℂ",
      "\\\\alpha": "α", "\\\\beta": "β", "\\\\gamma": "γ", "\\\\delta": "δ",
      "\\\\epsilon": "ε", "\\\\theta": "θ", "\\\\lambda": "λ", "\\\\mu": "μ",
      "\\\\pi": "π", "\\\\sigma": "σ", "\\\\phi": "φ", "\\\\psi": "ψ", "\\\\omega": "ω",
      "\\\\Omega": "Ω", "\\\\Delta": "Δ", "\\\\Sigma": "Σ", "\\\\Phi": "Φ"
    };
    Object.entries(map).forEach(([k, v]) => {
      s = s.replace(new RegExp(k + "(?![a-zA-Z])", "g"), v);
    });
    return s;
  }

  function tokenizeLatexForCanvas(raw) {
    const s = replaceLatexSymbolsPlain(raw);

    function parseSegment(str) {
      const nodes = [];
      let i = 0;

      function readBraced() {
        if (str[i] !== "{") {
          return str[i++] || "";
        }
        i++;
        let depth = 1;
        let out = "";
        while (i < str.length && depth > 0) {
          if (str[i] === "{") depth++;
          else if (str[i] === "}") { depth--; if (depth === 0) { i++; break; } }
          out += str[i++];
        }
        return out;
      }

      while (i < str.length) {
        if (str.startsWith("\\frac", i)) {
          i += 5;
          while (str[i] === " ") i++;
          const num = parseSegment(readBraced());
          while (str[i] === " ") i++;
          const den = parseSegment(readBraced());
          nodes.push({ kind: "frac", num, den });
        } else if (str.startsWith("\\sqrt", i)) {
          i += 5;
          while (str[i] === " ") i++;
          const body = parseSegment(readBraced());
          nodes.push({ kind: "sqrt", body });
        } else if (str[i] === "^") {
          i++;
          nodes.push({ kind: "sup", children: parseSegment(readBraced()) });
        } else if (str[i] === "_") {
          i++;
          nodes.push({ kind: "sub", children: parseSegment(readBraced()) });
        } else {
          let txt = "";
          while (i < str.length && !str.startsWith("\\frac", i) && !str.startsWith("\\sqrt", i) && str[i] !== "^" && str[i] !== "_") {
            txt += str[i++];
          }
          if (txt) nodes.push({ kind: "text", text: txt });
        }
      }
      return nodes;
    }

    return parseSegment(s);
  }

  function renderLatexToCanvas(raw, colorMode = "white") {
    const ink = colorMode === "black" ? "#111318" : "#ffffff";
    const scale = 2;
    const baseSize = 36;
    const fontFamily = '"Cambria Math", "Georgia", serif';

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    const nodes = tokenizeLatexForCanvas(raw);

    function measureNodes(list, fontSize) {
      let total = 0;
      const subSize = Math.round(fontSize * 0.64);
      const fracSize = Math.round(fontSize * 0.72);
      list.forEach((n) => {
        if (n.kind === "text") {
          mctx.font = `${fontSize}px ${fontFamily}`;
          n.w = mctx.measureText(n.text).width;
        } else if (n.kind === "sup" || n.kind === "sub") {
          n.w = measureNodes(n.children, subSize) + 2;
        } else if (n.kind === "frac") {
          n.nw = measureNodes(n.num, fracSize);
          n.dw = measureNodes(n.den, fracSize);
          n.w = Math.max(n.nw, n.dw) + 18;
        } else if (n.kind === "sqrt") {
          n.bw = measureNodes(n.body, fontSize);
          n.w = n.bw + 28;
        }
        total += n.w;
      });
      return total;
    }

    const totalWidth = measureNodes(nodes, baseSize);
    const padX = 28;
    const logicalW = Math.max(120, Math.ceil(totalWidth + padX * 2));
    const logicalH = 128;

    const canvas = document.createElement("canvas");
    canvas.width = logicalW * scale;
    canvas.height = logicalH * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, logicalW, logicalH);

    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.textBaseline = "middle";

    function drawNodes(ctxObj, list, startX, midY, fontSize) {
      let x = startX;
      const subSize = Math.round(fontSize * 0.64);
      const fracSize = Math.round(fontSize * 0.72);
      const subOffset = Math.round(fontSize * 0.36);

      list.forEach((n) => {
        if (n.kind === "text") {
          ctxObj.font = `${fontSize}px ${fontFamily}`;
          ctxObj.fillText(n.text, x, midY);
          x += n.w;
        } else if (n.kind === "sup") {
          drawNodes(ctxObj, n.children, x, midY - subOffset, subSize);
          x += n.w;
        } else if (n.kind === "sub") {
          drawNodes(ctxObj, n.children, x, midY + subOffset, subSize);
          x += n.w;
        } else if (n.kind === "frac") {
          drawNodes(ctxObj, n.num, x + (n.w - n.nw) / 2, midY - Math.round(fontSize * 0.52), fracSize);
          ctxObj.lineWidth = 2;
          ctxObj.beginPath();
          ctxObj.moveTo(x + 4, midY);
          ctxObj.lineTo(x + n.w - 4, midY);
          ctxObj.stroke();
          drawNodes(ctxObj, n.den, x + (n.w - n.dw) / 2, midY + Math.round(fontSize * 0.54), fracSize);
          x += n.w;
        } else if (n.kind === "sqrt") {
          ctxObj.lineWidth = 2;
          ctxObj.beginPath();
          ctxObj.moveTo(x + 4, midY + 2);
          ctxObj.lineTo(x + 11, midY + 15);
          ctxObj.lineTo(x + 20, midY - Math.round(fontSize * 0.56));
          ctxObj.lineTo(x + n.w - 3, midY - Math.round(fontSize * 0.56));
          ctxObj.stroke();
          drawNodes(ctxObj, n.body, x + 23, midY, fontSize);
          x += n.w;
        }
      });
    }

    drawNodes(ctx, nodes, padX, logicalH / 2, baseSize);
    return canvas;
  }

  const SYMBOL_PALETTE = [
    "∀", "∃", "∄", "⊢", "⊨", "¬", "∧", "∨", "→", "↔", "□", "◇",
    "∈", "∉", "⊂", "⊆", "∪", "∩", "∅", "ℝ", "ℕ", "ℤ", "ℚ", "ℂ",
    "∑", "∏", "∫", "∂", "∇", "∞", "≈", "≡", "≠", "≤", "≥", "λ",
    "α", "β", "γ", "δ", "ε", "θ", "μ", "π", "σ", "φ", "ψ", "ω"
  ];

  return {
    betaCodeToGreek,
    LATIN_MACRONS,
    GREEK_QUICK_KEYS,
    buildTruthTable,
    checkModalValidity,
    evalMath,
    plotFunction,
    analyzeMatrix,
    renderLatexToHtml,
    renderLatexToCanvas,
    validateSyllogism,
    compareFormulas,
    simplifyBooleanQM,
    arabicToRoman,
    romanToArabic,
    SYMBOL_PALETTE
  };
})();
