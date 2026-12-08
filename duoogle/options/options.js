// Full settings page: a left menu on wide screens, a stacked list on phones. Every change saves right away.
(async function () {
  const S = DUOOGLE_STORE, M = DUOOGLE_MASCOT, L = DUOOGLE_LESSON;
  const $ = (id) => document.getElementById(id);
  $("logo").innerHTML = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([c, col]) => `<span style="color:${col}">${c}</span>`).join("");
  $("owl").innerHTML = M.img(34);
  let state = await S.load();
  const look = () => {
    const c = state.settings;
    const dark = c.theme === "dark" || (c.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    $("app").classList.toggle("dark", dark);
    document.body.classList.toggle("dark", dark);
    $("app").dataset.density = c.density;
  };
  look();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", look);

  // "View saved vocabulary" opens a simple list in place of the settings.
  function showVocab() {
    const box = $("settings");
    box.innerHTML = `<button class="ds-back o-back">‹ Settings</button><div id="vocab"></div>`;
    box.querySelector(".o-back").onclick = () => mount();
    DUOOGLE_VOCAB_UI.mount($("vocab"), { lang: () => state.lang, state: () => state, owl: () => {},
      update: async (fn) => { state = await S.update(async (s) => { await fn(s); S.checkAchievements(s); }); return state; } });
  }
  function mount() {
    DUOOGLE_SETTINGS_UI.mount($("settings"), { mode: "auto", onShowVocab: showVocab, onChange: (s) => { state = s; look(); } });
  }
  chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c[S.KEY] && c[S.KEY].newValue) { state = S.normalize(c[S.KEY].newValue); look(); } });
  mount();
  void L;
})();
