async () => {
  async function waitFor(callback) {
    for (let i = 0; i < 120; i++) {
      const value = callback();
      if (value) return value;
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
    throw new Error("Sem resposta de " + callback);
  }

  const result = {};
  result.entries = (await AthenaLexiconEngine.ensureCoreLoaded()).entries.length;
  result.latin = (await AthenaDictEngine.search("lat", "amo")).length;
  result.genesis = (await AthenaBibleEngine.getChapter(0, 1)).verses.length;
  result.logic = AthenaEngines.buildTruthTable("p ∨ ¬p").classification;
  result.math = !!(await waitFor(() => window.MathJax?.typesetPromise));
  const button = await waitFor(() => document.querySelector('#lexResults button[data-action="read-ocr"]'));
  button.click();
  result.ocr = await waitFor(() => document.querySelector("dialog.lex-page p")?.textContent.length);
  const state = await AthenaStorage.load();
  result.history = state.settings.stripSearchHistory;
  if (await webext.permissions.contains({ permissions: ["history"] })) {
    throw new Error("Permissão de histórico inesperada");
  }
  state.notes = "Teste local";
  await AthenaStorage.save(state);
  result.notes = (await AthenaStorage.load()).notes === state.notes;
  result.gecko = !!chrome.runtime.getManifest().browser_specific_settings?.gecko;
  const panel = document.createElement("iframe");
  panel.src = "popup.html";
  document.body.append(panel);
  result.groups = await waitFor(() => panel.contentDocument?.querySelector("#pageGroupSelect")?.options.length);
  return result;
}
