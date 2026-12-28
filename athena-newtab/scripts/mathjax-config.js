/* MathJax 3 offline configuration (MV3 CSP-safe external script) */
window.MathJax = {
  startup: {
    typeset: false
  },
  svg: {
    fontCache: "none",
    mtextInheritFont: false
  },
  tex: {
    packages: {
      "[+]": [
        "ams",
        "boldsymbol",
        "braket",
        "bussproofs",
        "cancel",
        "cases",
        "color",
        "empheq",
        "enclose",
        "extpfeil",
        "gensymb",
        "mathtools",
        "mhchem",
        "newcommand",
        "noerrors",
        "noundefined",
        "physics",
        "textcomp",
        "textmacros",
        "unicode",
        "upgreek",
        "verb"
      ]
    },
    inlineMath: [["$", "$"], ["\\(", "\\)"]],
    displayMath: [["$$", "$$"], ["\\[", "\\]"]],
    macros: {
      /* Semantic brackets & Gödel corners */
      llbracket: "\\unicode{x27E6}",
      rrbracket: "\\unicode{x27E7}",
      llparenthesis: "\\unicode{x2987}",
      rrparenthesis: "\\unicode{x2988}",
      gnum: ["\\ulcorner #1 \\urcorner", 1],
      corner: ["\\ulcorner #1 \\urcorner", 1],
      den: ["\\unicode{x27E6} #1 \\unicode{x27E7}", 1],

      /* Modal, counterfactual & logic operators */
      strictif: "\\mathrel{\\unicode{x297D}}",
      boxright: "\\mathrel{\\Box\\!\\!\\rightarrow}",
      diamondright: "\\mathrel{\\Diamond\\!\\!\\rightarrow}",
      nec: "\\Box",
      poss: "\\Diamond",
      proves: "\\vdash",
      nproves: "\\nvdash",
      entails: "\\models",
      nentails: "\\nvDash",
      forces: "\\Vdash",
      nforces: "\\nVdash",
      imp: "\\rightarrow",
      biimp: "\\leftrightarrow",
      xor: "\\oplus",
      nand: "\\uparrow",
      nor: "\\downarrow",
      defeq: "\\triangleq",
      coloneqq: "\\mathrel{:=}",
      eqqcolon: "\\mathrel{=:}",
      mapsfrom: "\\mathrel{\\unicode{x21A4}}",
      lightning: "\\unicode{x21AF}",
      contradiction: "\\unicode{x21AF}",

      /* Number sets & bold helpers */
      R: "\\mathbb{R}",
      N: "\\mathbb{N}",
      Z: "\\mathbb{Z}",
      Q: "\\mathbb{Q}",
      C: "\\mathbb{C}",
      mathds: ["\\mathbb{#1}", 1],
      bm: ["\\boldsymbol{#1}", 1]
    }
  }
};
