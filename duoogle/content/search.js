// Duoogle on Google Search: translates what you search (or highlight in the results) in the
// responsive Duoogle shell: a left side panel on desktop, a narrower panel on tablets, a bottom sheet on phones.
(function () {
  if (window.top !== window) return;
  const LG = self.DUOOGLE_LANG;
  let shell, view, rawQuery = null;
  const getQuery = () => (new URLSearchParams(location.search).get("q") || "").trim();

  async function start() {
    shell = await self.DUOOGLE_SHELL.create({
      site: "search", dock: true, defaultOpen: true,
      fab: { right: "16px", bottom: "calc(84px + env(safe-area-inset-bottom))" },
      onLangChange: () => { shell.clearLangOverride(); view.refresh(); },
    });
    view = self.DUOOGLE_VIEW.create(shell, { site: "search", maxChars: 250 });
    view.setHome((box) => { box.innerHTML = `<p class="dv-note">Search for a word, or highlight text in the results to translate it.</p>`; });
    shell.watchSelection((text) => {
      view.show(text, { fromSelection: true });
      shell.open("preview");
      shell.scrollTop();
    });
    shell.onEnabledChange = (on) => { rawQuery = null; if (on) run(); };
    run();
    setInterval(run, 800); // Google can change the search without a full page load.
  }

  function run() {
    const raw = getQuery();
    if (!raw || raw === rawQuery || !shell.enabled()) return;
    rawQuery = raw;
    const c = shell.settings();
    // "cat in French" switches language for this search, unless Settings say to always use the learning language.
    const parsed = c.autoDetect && !c.preferMyLanguage ? LG.parseQuery(raw) : { text: raw, lang: null };
    shell.setLangOverride(parsed.lang && LG.LANGS[parsed.lang] ? parsed.lang : null);
    view.setQuery(parsed.text);
    view.show(parsed.text, { force: true });
  }

  start();
})();
