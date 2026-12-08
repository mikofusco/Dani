// Duoogle on other websites: highlight any text to translate and practice it.
// Nothing is shown until you select text (no tab on every page). Settings › Where it works can turn it off,
// or open the panel straight away instead of showing the small floating button first.
(function () {
  if (window.top !== window || document.contentType !== "text/html") return;
  if (!document.documentElement || document.getElementById("duoogle-shell")) return;
  (async () => {
    const st = await self.DUOOGLE_STORE.load();
    if (st.settings && st.settings.sites.web === false) return; // off: nothing is added to the page
    const shell = await self.DUOOGLE_SHELL.create({
      site: "web", dock: false, defaultOpen: false, launcher: false,
      fab: { right: "16px", bottom: "calc(24px + env(safe-area-inset-bottom))" },
      onLangChange: () => view.refresh(),
    });
    shell.setState("closed", { remember: false });
    const view = self.DUOOGLE_VIEW.create(shell, { site: "web" });
    shell.watchSelection((text) => {
      view.show(text, { fromSelection: true });
      shell.open("preview");
      shell.scrollTop();
    }, { direct: () => shell.style() === "panel" });
  })();
})();
