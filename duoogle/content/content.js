// Duoogle content script: adds a learning card to Google search results.
(function () {
  const S = self.DUOOGLE_STORE, E = self.DUOOGLE_ENGINE, L = self.DUOOGLE_LESSON, M = self.DUOOGLE_MASCOT;
  const { el, esc } = L;
  let host, root, currentQuery = null, renderToken = 0;

  const getQuery = () => new URLSearchParams(location.search).get("q") || "";

  function registerFont() {
    if (document.getElementById("duoogle-font")) return;
    const st = document.createElement("style");
    st.id = "duoogle-font";
    st.textContent = `@font-face { font-family: "Nunito"; src: url("${chrome.runtime.getURL("fonts/nunito.woff2")}") format("woff2"); font-weight: 200 1000; font-display: swap; }`;
    document.head.append(st);
  }

  function mount() {
    registerFont();
    if (host && document.contains(host)) return;
    host = document.createElement("div");
    host.id = "duoogle-host";
    const shadow = host.attachShadow({ mode: "open" });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL("lib/ui.css");
    root = el("div", "dg-root");
    shadow.append(link, root);

    const rhs = document.querySelector("#rhs");
    const center = document.querySelector("#center_col");
    if (rhs) { host.style.cssText = "display:block;margin:0 0 20px 0"; rhs.prepend(host); }
    else if (center) { host.style.cssText = "display:block;margin:4px 0 20px"; center.prepend(host); }
    else { host.style.cssText = "position:fixed;right:20px;bottom:20px;width:380px;z-index:2147483000"; document.body.append(host); }

    // Match Google's dark theme.
    const solid = [document.body, document.documentElement]
      .map((n) => (getComputedStyle(n).backgroundColor.match(/[\d.]+/g) || []).map(Number))
      .find((c) => c.length >= 3 && (c.length < 4 || c[3] > 0));
    if (solid && (solid[0] + solid[1] + solid[2]) / 3 < 100) root.classList.add("dark");
  }

  function translateViaBackground(text, lang) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: "translate", text, lang }, (r) => resolve(chrome.runtime.lastError ? null : r));
      } catch { resolve(null); }
    });
  }

  async function pickFocus(query, state) {
    const lang = state.lang, level = S.level(state);
    const matches = E.findMatches(query);
    if (matches.length) return { focus: E.card(E.byEn.get(matches[0]), lang), matches, kind: "match" };
    const words = query.trim().split(/\s+/);
    if (words.length <= 3 && query.length <= 40) {
      const r = await translateViaBackground(query.trim(), lang);
      if (r && r.ok) {
        return { focus: { en: query.trim().toLowerCase(), word: r.text, article: "", pron: "", lang, cat: null, fromApi: true }, matches: [], kind: "api" };
      }
    }
    return { focus: E.wordOfTheMoment(lang, level), matches: [], kind: "random" };
  }

  function ring(state) {
    const pct = Math.min(1, state.today.xp / state.dailyGoal);
    const r = 9, c = 2 * Math.PI * r;
    return `<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="${r}" stroke="#E5E5E5" stroke-width="4" fill="none"/>
      <circle cx="12" cy="12" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="4" fill="none" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/></svg>`;
  }

  const LOGO = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([ch, col]) => `<span style="color:${col}">${ch}</span>`).join("");

  function render(state, ctx) {
    const { focus, matches, kind } = ctx;
    const lang = state.lang, LN = E.LANGS[lang];
    root.innerHTML = "";
    const card = el("div", `dg-card ${state.cardMinimized ? "dg-min" : ""}`);

    // Header
    const head = el("div", "dg-head", `
      <div class="dg-logo">${M.img(26)}<span>${LOGO}</span></div>
      <span class="dg-pill">${LN.flag} Learning ${LN.name}</span>
      <div class="dg-spacer"></div>
      <div class="dg-mini-ring" title="Daily XP goal">${ring(state)}<span>${state.today.xp}/${state.dailyGoal} XP</span></div>
      <div class="dg-mini-ring" title="Day streak">🔥 ${state.streak}</div>`);
    const minBtn = el("button", "dg-icon-btn", state.cardMinimized ? "▾" : "▴");
    minBtn.title = state.cardMinimized ? "Expand" : "Minimize";
    minBtn.onclick = async () => {
      const s = await S.update((s) => { s.cardMinimized = !s.cardMinimized; });
      render(s, ctx);
    };
    head.append(minBtn);

    const body = el("div", "dg-body");
    const owlRow = el("div", "dg-owl-row");
    const owl = el("div", "dg-owl");
    const duo = M.create(60);
    owl.append(duo.el);
    const bubble = el("div", "dg-bubble");
    owlRow.append(owl, bubble);
    const setOwl = (mood, text) => { duo.set(mood); bubble.innerHTML = text; };
    const main = el("div");
    body.append(owlRow, main);

    // Progress footer
    const learned = (state.learned[lang] || []).length;
    const progress = el("div", "dg-progress", `
      <span>🔥 <b>${state.streak}</b> day streak</span>
      <div class="dg-track" title="Today's XP goal"><i style="width:${Math.min(100, (state.today.xp / state.dailyGoal) * 100)}%"></i></div>
      <span>📘 <b>${learned}</b> words · Lv ${S.level(state)}</span>`);

    card.append(head, body, progress);
    root.append(card);

    function showWord(c) {
      const intro = kind === "random" && c === focus
        ? `Here's a word of the moment while you search!`
        : c.fromApi ? `Ooh, “${esc(c.en)}” in ${LN.name}! Want to practice it?`
        : `New word! Here's “${esc(c.en)}” in ${LN.name}.`;
      setOwl("happy", intro);
      const saved = S.isSaved(state, lang, c.en);
      main.innerHTML = `
        <div class="dg-from">“${esc(c.en)}” in ${LN.name}</div>
        <div class="dg-word-row">
          <button class="dg-speak" title="Listen">🔊</button>
          <div><div class="dg-word">${esc(E.display(c))}</div>
          ${c.pron ? `<div class="dg-pron">Say it: <b>${esc(c.pron)}</b></div>` : ""}</div>
        </div>
        ${c.fromApi ? `<p class="dg-note">Translated with MyMemory. Machine translations can be imperfect.</p>` : `<p class="dg-note">${esc(E.explain(c))}</p>`}
        ${c.example ? `<div class="dg-example">${esc(c.example).replace(new RegExp(esc(c.word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), (m) => `<b>${m}</b>`)}
          <div class="en">${esc(c.exampleEn)}</div></div>` : ""}
        <div class="dg-related"></div>
        <div class="dg-actions">
          <button class="dg-btn dg-btn-ghost dg-save ${saved ? "is-on" : ""}">${saved ? "★ Saved" : "☆ Save word"}</button>
          <button class="dg-btn dg-btn-grow dg-start">Start 20-sec lesson</button>
        </div>`;
      main.querySelector(".dg-speak").onclick = () => L.speak(c.word, lang);
      const rel = main.querySelector(".dg-related");
      const others = matches.filter((m) => m !== c.en);
      if (others.length) {
        const also = el("div", "dg-also", "Also in your search:");
        others.forEach((en) => { const b = el("button", null, esc(en)); b.onclick = () => showWord(E.card(E.byEn.get(en), lang)); also.append(b); });
        rel.append(also);
      }
      const relCards = c.cat ? E.related(c, 4) : [];
      if (relCards.length) {
        rel.append(el("div", "dg-section", `Related vocabulary · ${esc(self.DUOOGLE_VOCAB.categories[c.cat])}`));
        const chips = el("div", "dg-chips");
        relCards.forEach((r) => {
          const b = el("button", "dg-chip", `${esc(r.word)}<small>${esc(r.en)}</small>`);
          b.onclick = () => showWord(r);
          chips.append(b);
        });
        rel.append(chips);
      }
      main.querySelector(".dg-save").onclick = async (ev) => {
        let nowSaved;
        state = await S.update((s) => { nowSaved = S.toggleSaved(s, { en: c.en, lang, word: c.word, article: c.article, pron: c.pron, example: c.example || "", exampleEn: c.exampleEn || "" }); });
        ev.target.classList.toggle("is-on", nowSaved);
        ev.target.textContent = nowSaved ? "★ Saved" : "☆ Save word";
        setOwl(nowSaved ? "cheer" : "happy", nowSaved ? "Saved to your word list! Practice it anytime from the toolbar." : "Removed from your word list.");
      };
      main.querySelector(".dg-start").onclick = () => startLesson(c);
    }

    function startLesson(c) {
      const lesson = E.buildLesson(c, lang, S.level(state), state.stats);
      L.run(main, {
        lesson, lang, owl: setOwl,
        onAnswer: (q, ok) => S.update((s) => S.recordAnswer(s, lang, q.en, ok)),
        onDone: async ({ xp }) => {
          const before = state.today.xp;
          state = await S.update((s) => S.completeLesson(s, xp));
          if (before < state.dailyGoal && state.today.xp >= state.dailyGoal) {
            setTimeout(() => setOwl("cheer", `Daily goal reached! 🔥 ${state.streak} day streak!`), 1200);
          }
        },
        onExit: async () => { state = await S.load(); render(state, { ...ctx, focus: c }); },
      });
    }

    if (state.cardMinimized) setOwl("happy", "");
    showWord(focus);
  }

  async function run() {
    const q = getQuery();
    if (!q || q === currentQuery) return;
    currentQuery = q;
    const token = ++renderToken;
    const state = await S.load();
    const ctx = await pickFocus(q, state);
    if (token !== renderToken) return;
    mount();
    render(state, ctx);
  }

  // Re-render when settings change in the popup (e.g. new language).
  chrome.storage.onChanged.addListener((changes) => {
    const n = changes.duoogle && changes.duoogle.newValue, o = changes.duoogle && changes.duoogle.oldValue;
    if (n && o && (n.lang !== o.lang || n.dailyGoal !== o.dailyGoal)) { currentQuery = null; run(); }
  });

  // Google sometimes updates results without a full page load.
  setInterval(run, 1000);
  run();
})();
