/* Default scholarly, classical, mathematical, and developer configuration */
window.ATHENA_DEFAULTS = {
  searchEngines: [
    {
      id: "google",
      label: "Google",
      url: "https://www.google.com/search?q=",
      placeholder: "Pesquisar no Google ou colar URL..."
    },
    {
      id: "logeion",
      label: "Logeion (Lat/Gr)",
      url: "https://logeion.uchicago.edu/",
      placeholder: "Buscar lema em Latim ou Grego no Logeion..."
    },
    {
      id: "sep",
      label: "Stanford SEP",
      url: "https://plato.stanford.edu/search/searcher.py?query=",
      placeholder: "Buscar na Stanford Encyclopedia of Philosophy..."
    },
    {
      id: "philpapers",
      label: "PhilPapers",
      url: "https://philpapers.org/s/",
      placeholder: "Buscar artigos no PhilPapers..."
    },
    {
      id: "arxiv",
      label: "arXiv",
      url: "https://arxiv.org/search/?searchtype=all&query=",
      placeholder: "Buscar preprints de matemática e computação no arXiv..."
    },
    {
      id: "github",
      label: "GitHub",
      url: "https://github.com/search?q=",
      placeholder: "Buscar repositórios e código no GitHub..."
    },
    {
      id: "wolfram",
      label: "Wolfram",
      url: "https://www.wolframalpha.com/input?i=",
      placeholder: "Calcular expressão no WolframAlpha..."
    }
  ],

  swatchColors: [
    "#d4a853", // Ouro antigo
    "#6b8afd", // Índigo claro
    "#4fb093", // Esmeralda noturna
    "#c97a63", // Terracota
    "#9b82f3", // Lavanda erudita
    "#58a6c9", // Turquesa ardósia
    "#c96c8a", // Rubi suave
    "#95a0b5"  // Prata fosca
  ],

  groups: [
    { id: "escolastica", name: "Escolástica & Patrística" },
    { id: "classicas", name: "Latim, Grego & Humanismo" },
    { id: "moderna", name: "Filosofia Moderna" },
    { id: "matematica", name: "Matemática & Lógica" },
    { id: "programacao", name: "Programação & Dev" },
    { id: "estudos", name: "Estudo & IA" }
  ],

  shortcuts: [
    // Escolástica & Patrística (9 + Novo = 10 -> grade 5x2)
    {
      id: "aquinascc",
      groupId: "escolastica",
      title: "Aquinas.cc",
      url: "https://aquinas.cc/",
      badge: "AQ",
      color: "#d4a853"
    },
    {
      id: "augustinuscc",
      groupId: "escolastica",
      title: "Augustinus.cc",
      url: "https://augustinus.cc/",
      badge: "AU",
      color: "#c97a63"
    },
    {
      id: "augustinusit",
      groupId: "escolastica",
      title: "Augustinus.it",
      url: "https://www.augustinus.it/",
      badge: "OA",
      color: "#58a6c9"
    },
    {
      id: "corpusthom",
      groupId: "escolastica",
      title: "Corpus Thomisticum",
      url: "https://www.corpusthomisticum.org/",
      badge: "CT",
      color: "#d4a853"
    },
    {
      id: "logicmuseum",
      groupId: "escolastica",
      title: "The Logic Museum",
      url: "https://www.logicmuseum.com/",
      badge: "LM",
      color: "#9b82f3"
    },
    {
      id: "isidore",
      groupId: "escolastica",
      title: "Isidore.co",
      url: "https://isidore.co/",
      badge: "IS",
      color: "#4fb093"
    },
    {
      id: "conimbricenses",
      groupId: "escolastica",
      title: "Conimbricenses",
      url: "https://www.conimbricenses.com/",
      badge: "CB",
      color: "#6b8afd"
    },
    {
      id: "newadvent",
      groupId: "escolastica",
      title: "New Advent Summa",
      url: "https://www.newadvent.org/summa/",
      badge: "ST",
      color: "#c97a63"
    },
    {
      id: "doccatholica",
      groupId: "escolastica",
      title: "Doc. Catholica",
      url: "https://www.documentacatholicaomnia.eu/",
      badge: "DC",
      color: "#95a0b5"
    },

    // Latim, Grego & Humanismo (9 + Novo = 10 -> grade 5x2)
    {
      id: "philologus",
      groupId: "classicas",
      title: "Philolog.us",
      url: "https://philolog.us/",
      badge: "PL",
      color: "#d4a853"
    },
    {
      id: "logeion",
      groupId: "classicas",
      title: "Logeion (UChicago)",
      url: "https://logeion.uchicago.edu/",
      badge: "Λ",
      color: "#58a6c9"
    },
    {
      id: "perseus",
      groupId: "classicas",
      title: "Perseus Digital",
      url: "https://www.perseus.tufts.edu/hopper/",
      badge: "Π",
      color: "#9b82f3"
    },
    {
      id: "scaife",
      groupId: "classicas",
      title: "Scaife Viewer",
      url: "https://scaife.perseus.org/",
      badge: "SV",
      color: "#6b8afd"
    },
    {
      id: "latinlib",
      groupId: "classicas",
      title: "The Latin Library",
      url: "https://www.thelatinlibrary.com/",
      badge: "LL",
      color: "#d4a853"
    },
    {
      id: "philatin",
      groupId: "classicas",
      title: "PHI Latin Texts",
      url: "https://latin.packhum.org/",
      badge: "PH",
      color: "#c97a63"
    },
    {
      id: "gallica",
      groupId: "classicas",
      title: "Gallica (BnF)",
      url: "https://gallica.bnf.fr/",
      badge: "GA",
      color: "#95a0b5"
    },
    {
      id: "gutenberg",
      groupId: "classicas",
      title: "Project Gutenberg",
      url: "https://www.gutenberg.org/",
      badge: "PG",
      color: "#4fb093"
    },
    {
      id: "archive_cl",
      groupId: "classicas",
      title: "Internet Archive",
      url: "https://archive.org/",
      badge: "IA",
      color: "#95a0b5"
    },

    // Filosofia Moderna (9 + Novo = 10 -> grade 5x2)
    {
      id: "sep",
      groupId: "moderna",
      title: "Stanford SEP",
      url: "https://plato.stanford.edu/",
      badge: "Φ",
      color: "#d4a853"
    },
    {
      id: "earlymodern",
      groupId: "moderna",
      title: "Early Modern Texts",
      url: "https://www.earlymoderntexts.com/",
      badge: "EM",
      color: "#4fb093"
    },
    {
      id: "philpapers",
      groupId: "moderna",
      title: "PhilPapers",
      url: "https://philpapers.org/",
      badge: "PP",
      color: "#6b8afd"
    },
    {
      id: "iep",
      groupId: "moderna",
      title: "Internet Encyc.",
      url: "https://iep.utm.edu/",
      badge: "IE",
      color: "#58a6c9"
    },
    {
      id: "scholar",
      groupId: "moderna",
      title: "Google Scholar",
      url: "https://scholar.google.com/",
      badge: "GS",
      color: "#4fb093"
    },
    {
      id: "scielo",
      groupId: "moderna",
      title: "SciELO",
      url: "https://www.scielo.br/",
      badge: "SC",
      color: "#c97a63"
    },
    {
      id: "wikisource",
      groupId: "moderna",
      title: "Wikisource",
      url: "https://pt.wikisource.org/",
      badge: "WS",
      color: "#95a0b5"
    },
    {
      id: "openlib",
      groupId: "moderna",
      title: "Open Library",
      url: "https://openlibrary.org/",
      badge: "OL",
      color: "#d4a853"
    },
    {
      id: "zotero",
      groupId: "moderna",
      title: "Zotero",
      url: "https://www.zotero.org/",
      badge: "Z",
      color: "#c96c8a"
    },

    // Matemática & Lógica (9 + Novo = 10 -> grade 5x2)
    {
      id: "wolfram",
      groupId: "matematica",
      title: "WolframAlpha",
      url: "https://www.wolframalpha.com/",
      badge: "WA",
      color: "#c97a63"
    },
    {
      id: "desmos",
      groupId: "matematica",
      title: "Desmos",
      url: "https://www.desmos.com/calculator",
      badge: "fx",
      color: "#4fb093"
    },
    {
      id: "overleaf",
      groupId: "matematica",
      title: "Overleaf (LaTeX)",
      url: "https://www.overleaf.com/",
      badge: "Te",
      color: "#4fb093"
    },
    {
      id: "arxivmath",
      groupId: "matematica",
      title: "arXiv Math",
      url: "https://arxiv.org/archive/math",
      badge: "aX",
      color: "#c96c8a"
    },
    {
      id: "nlab",
      groupId: "matematica",
      title: "nLab",
      url: "https://ncatlab.org/nlab/show/HomePage",
      badge: "nL",
      color: "#9b82f3"
    },
    {
      id: "proofwiki",
      groupId: "matematica",
      title: "ProofWiki",
      url: "https://proofwiki.org/wiki/Main_Page",
      badge: "PW",
      color: "#58a6c9"
    },
    {
      id: "mathse",
      groupId: "matematica",
      title: "Math StackExch.",
      url: "https://math.stackexchange.com/",
      badge: "∑",
      color: "#6b8afd"
    },
    {
      id: "oeis",
      groupId: "matematica",
      title: "OEIS",
      url: "https://oeis.org/",
      badge: "OE",
      color: "#58a6c9"
    },
    {
      id: "lean4",
      groupId: "matematica",
      title: "Lean 4 Live",
      url: "https://live.lean-lang.org/",
      badge: "∀",
      color: "#d4a853"
    },

    // Programação & Dev (9 + Novo = 10 -> grade 5x2)
    {
      id: "github",
      groupId: "programacao",
      title: "GitHub",
      url: "https://github.com/",
      badge: "GH",
      color: "#95a0b5"
    },
    {
      id: "devdocs",
      groupId: "programacao",
      title: "DevDocs",
      url: "https://devdocs.io/",
      badge: "DD",
      color: "#6b8afd"
    },
    {
      id: "mdn",
      groupId: "programacao",
      title: "MDN Web Docs",
      url: "https://developer.mozilla.org/",
      badge: "MD",
      color: "#58a6c9"
    },
    {
      id: "stackoverflow",
      groupId: "programacao",
      title: "Stack Overflow",
      url: "https://stackoverflow.com/",
      badge: "SO",
      color: "#c97a63"
    },
    {
      id: "cppref",
      groupId: "programacao",
      title: "cppreference",
      url: "https://en.cppreference.com/",
      badge: "C+",
      color: "#6b8afd"
    },
    {
      id: "pythondocs",
      groupId: "programacao",
      title: "Python Docs",
      url: "https://docs.python.org/3/",
      badge: "PY",
      color: "#d4a853"
    },
    {
      id: "rustdocs",
      groupId: "programacao",
      title: "Rust Docs",
      url: "https://doc.rust-lang.org/",
      badge: "RS",
      color: "#c97a63"
    },
    {
      id: "godbolt",
      groupId: "programacao",
      title: "Compiler Explorer",
      url: "https://godbolt.org/",
      badge: "CE",
      color: "#4fb093"
    },
    {
      id: "roadmap",
      groupId: "programacao",
      title: "Roadmap.sh",
      url: "https://roadmap.sh/",
      badge: "RM",
      color: "#9b82f3"
    },

    // Estudo & IA (9 + Novo = 10 -> grade 5x2)
    {
      id: "notebooklm",
      groupId: "estudos",
      title: "NotebookLM",
      url: "https://notebooklm.google.com/",
      badge: "NL",
      color: "#4fb093"
    },
    {
      id: "claude",
      groupId: "estudos",
      title: "Claude",
      url: "https://claude.ai/",
      badge: "CL",
      color: "#c97a63"
    },
    {
      id: "chatgpt",
      groupId: "estudos",
      title: "ChatGPT",
      url: "https://chatgpt.com/",
      badge: "CG",
      color: "#95a0b5"
    },
    {
      id: "anki",
      groupId: "estudos",
      title: "AnkiWeb",
      url: "https://ankiweb.net/",
      badge: "AK",
      color: "#58a6c9"
    },
    {
      id: "notion",
      groupId: "estudos",
      title: "Notion",
      url: "https://www.notion.so/",
      badge: "N",
      color: "#95a0b5"
    },
    {
      id: "deepl",
      groupId: "estudos",
      title: "DeepL",
      url: "https://www.deepl.com/translator",
      badge: "DL",
      color: "#6b8afd"
    },
    {
      id: "priberam",
      groupId: "estudos",
      title: "Priberam",
      url: "https://dicionario.priberam.org/",
      badge: "PR",
      color: "#c97a63"
    },
    {
      id: "docs",
      groupId: "estudos",
      title: "Google Docs",
      url: "https://docs.google.com/",
      badge: "GD",
      color: "#6b8afd"
    },
    {
      id: "gmail",
      groupId: "estudos",
      title: "Gmail",
      url: "https://mail.google.com/",
      badge: "GM",
      color: "#d4a853"
    }
  ],

  epigraphs: [
    {
      text: "O estudo da filosofia não visa saber o que os homens pensaram, mas qual é a verdade das coisas.",
      author: "São Tomás de Aquino (In De Caelo)"
    },
    {
      text: "Veritas est adaequatio rei et intellectus.",
      author: "São Tomás de Aquino (De Veritate)"
    },
    {
      text: "Crede ut intelligas, intellige ut credas.",
      author: "Santo Agostinho (Sermo 43)"
    },
    {
      text: "Fides quaerens intellectum.",
      author: "Santo Anselmo (Proslogion)"
    },
    {
      text: "Todos os homens, por natureza, desejam conhecer.",
      author: "Aristóteles (Metafísica, Α 980a)"
    },
    {
      text: "Que ninguém que ignore a geometria entre aqui.",
      author: "Inscrição da Academia de Platão"
    },
    {
      text: "Quando surgirem controvérsias, não haverá mais necessidade de disputas que entre dois calculadores: sentemo-nos e calculemos — Calculemus!",
      author: "Gottfried W. Leibniz"
    },
    {
      text: "O livro da natureza está escrito em caracteres matemáticos.",
      author: "Galileu Galilei (O Ensaiador)"
    },
    {
      text: "Dividir cada dificuldade em tantas parcelas quantas forem possíveis para melhor resolvê-las.",
      author: "René Descartes (Discurso do Método)"
    },
    {
      text: "Tudo o que é excelente é tão difícil quanto raro.",
      author: "Baruch de Spinoza (Ética, V, Prop. 42)"
    },
    {
      text: "Pensamentos sem conteúdo são vazios; intuições sem conceitos são cegas.",
      author: "Immanuel Kant (Crítica da Razão Pura)"
    },
    {
      text: "Quando tenho algum dinheiro, compro livros; se sobrar algo, compro comida e roupa.",
      author: "Erasmo de Roterdã"
    },
    {
      text: "O homem não é mais que um caniço, o mais fraco da natureza; mas é um caniço pensante.",
      author: "Blaise Pascal (Pensamentos)"
    },
    {
      text: "A filosofia é a verdadeira medicina da mente.",
      author: "Boécio (Consolação da Filosofia)"
    }
  ],

  settings: {
    backdrop: "library",
    customWallpaper: "",
    showClock: true,
    showEpigraph: true,
    showPomodoro: true,
    focusMode: false,
    tileSize: "normal",
    iconStyle: "monogram",
    activeGroupId: "escolastica",
    searchEngineId: "google",
    focusBlockEnabled: false,
    stripSearchHistory: false
  },

  todos: [
    { id: "t1", text: "Ler Summa Theologiae I, q. 2 (De Deo)", done: false },
    { id: "t2", text: "Revisar vocabulário grego/latino no Logeion / Philolog.us", done: false }
  ],

  notes: "",

  glossary: [
    {
      id: "g1",
      term: "οὐσία (ousía)",
      translation: "substância, essência, ser",
      notes: "Aristóteles, Categorias 5; Tomás, De Ente et Essentia",
      lang: "Grego"
    },
    {
      id: "g2",
      term: "adaequatio rei et intellectus",
      translation: "adequação da coisa e do intelecto",
      notes: "Definição clássica de verdade (De Veritate, q. 1, a. 1)",
      lang: "Latim"
    }
  ],

  workspaces: [
    {
      id: "ws_escolastica",
      name: "Mesa Escolástica",
      preset: true,
      urls: [
        "https://aquinas.cc/",
        "https://www.corpusthomisticum.org/",
        "https://logeion.uchicago.edu/"
      ]
    },
    {
      id: "ws_classicas",
      name: "Mesa Clássicas (Lat/Gr)",
      preset: true,
      urls: [
        "https://philolog.us/",
        "https://scaife.perseus.org/",
        "https://www.thelatinlibrary.com/"
      ]
    },
    {
      id: "ws_math",
      name: "Mesa Matemática",
      preset: true,
      urls: [
        "https://www.overleaf.com/",
        "https://www.wolframalpha.com/",
        "https://live.lean-lang.org/"
      ]
    },
    {
      id: "ws_dev",
      name: "Mesa Programação",
      preset: true,
      urls: [
        "https://github.com/",
        "https://devdocs.io/",
        "https://godbolt.org/"
      ]
    }
  ],

  autoDarkDomains: [],
  focusBlockDomains: ["x.com", "twitter.com", "instagram.com", "tiktok.com", "reddit.com"],
  pomodoroState: {
    running: false,
    endAt: 0,
    modeMinutes: 25,
    isBreak: false,
    bypassUntilByHost: {}
  },
  pomodoroStats: {
    date: "",
    count: 0
  }
};
