// Duoogle on other websites: highlight any text to translate and practice it.
// Nothing is shown until you select text (no tab on every page). Can be turned off in the popup.
(function () {
  if (window.top !== window || document.contentType !== "text/html") return;
  if (!document.documentElement || document.getElementById("duoogle-shell")) return;
  (async () => {
    const st = await self.DUOOGLE_STORE.load();
    if (st.otherSites === false) return;
    const shell = await self.DUOOGLE_SHELL.create({
      site: "web", side: "left", dock: false, defaultOpen: false, launcher: false,
      fab: { right: "16px", bottom: "calc(24px + env(safe-area-inset-bottom))" },
      onLangChange: () => view.refresh(),
    });
    shell.setState("closed", { remember: false });
    const view = self.DUOOGLE_VIEW.create(shell, { site: "web" });
    shell.watchSelection((text) => {
      view.show(text, { fromSelection: true });
      shell.open("preview");
      shell.scrollTop();
    });
  })();
})();
