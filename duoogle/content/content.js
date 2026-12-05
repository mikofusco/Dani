// Duoogle content script: translates whatever you search on Google and turns it into a quick lesson.
(function () {
  const S = self.DUOOGLE_STORE, E = self.DUOOGLE_ENGINE, L = self.DUOOGLE_LESSON, M = self.DUOOGLE_MASCOT;
  const LG = self.DUOOGLE_LANG, Q = self.DUOOGLE_QUIZ;
  const { el, esc } = L;
  const base = (code) => (code || "").split("-")[0].toLowerCase();
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  let host, root, state, query = null, rawQuery = null, queryLang = null, loadToken = 0;
  const SND = self.DUOOGLE_SOUND;
  const curLang = () => queryLang || state.lang;
  let ui = null; // references to the card's parts

  const getQuery = () => (new URLSearchParams(location.search).get("q") || "").trim();

  // ---------- Setup ----------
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
    else if (center) { host.style.cssText = "display:block;margin:4px 0 20px;max-width:652px"; center.prepend(host); }
    else { host.style.cssText = "position:fixed;right:20px;bottom:20px;width:400px;z-index:2147483000"; document.body.append(host); }

    const solid = [document.body, document.documentElement]
      .map((n) => (getComputedStyle(n).backgroundColor.match(/[\d.]+/g) || []).map(Number))
      .find((c) => c.length >= 3 && (c.length < 4 || c[3] > 0));
    if (solid && (solid[0] + solid[1] + solid[2]) / 3 < 100) root.classList.add("dark");
  }

  // ---------- Translation ----------
  const pronFor = (text, lang, translit) => translit || LG.soundsLike(text, lang);

  function exampleFrame(text, pos) {
    const n = LG.tokens(text).length;
    if (n >= 2) return `She said “${text}” with a big smile.`;
    if (pos === "verb") return `I want to ${text} today.`;
    if (pos === "adjective") return `The view from here is very ${text}.`;
    if (pos === "noun") return `I saw a ${text} on my way home.`;
    return `I learned the word “${text}” today.`;
  }

  // Last-resort translator built into recent Chrome versions (works on-device, no network).
  async function chromeTranslate(text, lang) {
    try {
      if (!("Translator" in self)) return null;
      const opts = { sourceLanguage: "en", targetLanguage: base(lang) };
      if ((await Translator.availability(opts)) === "unavailable") return null;
      const t = await Translator.create(opts);
      const out = await t.translate(text);
      return out ? { ok: true, text: out, src: "en", translit: "", dict: [], examples: [], engine: "chrome" } : null;
    } catch { return null; }
  }

  async function translateText(text, lang = state.lang) {
    let r = await Q.send({ type: "translate", text, tl: lang });
    if (!r || !r.ok) r = await chromeTranslate(text, lang);
    if (!r || !r.ok) return null;
    const terms = (r.dict || []).flatMap((d) => d.terms);
    let f;
    // Single words are sometimes mis-detected (e.g. "mariposa" read as English and returned unchanged).
    const unchanged = r.text.trim().toLowerCase() === text.trim().toLowerCase();
    let back = null;
    if ((base(r.src) === base(lang) || unchanged) && base(lang) !== "en") {
      back = await Q.send({ type: "translate", text, tl: "en", sl: lang });
      if (back && back.ok && back.text.trim().toLowerCase() === text.trim().toLowerCase()) back = null; // same word in both
    }
    if (back && back.ok) {
      // The search is already in the learning language: show its English meaning instead.
      f = { en: back.text, word: text, lang, src: lang, reversed: true, engine: back.engine,
        pron: pronFor(text, lang, back.srcTranslit && !/[ˈˌ]/.test(back.srcTranslit) ? back.srcTranslit : ""),
        pos: (back.dict[0] || {}).pos || "", alts: [] };
    } else {
      f = { en: text, word: r.text, lang, src: r.src, engine: r.engine, pron: pronFor(r.text, lang, r.translit),
        pos: (r.dict[0] || {}).pos || "", same: unchanged,
        alts: [...new Set(terms)].filter((t) => t.toLowerCase() !== r.text.toLowerCase()).slice(0, 4) };
    }
    f.example = ""; f.exampleEn = "";
    if (LG.tokens(f.en).length <= 3) {
      const real = (r.examples || []).find((e) => e.split(/\s+/).length >= 3);
      const exEn = real ? cap(real) + (/[.!?]$/.test(real) ? "" : ".") : exampleFrame(f.en, f.pos);
      const t = await Q.send({ type: "translate", text: exEn, tl: lang, sl: "en" });
      if (t && t.ok) { f.example = t.text; f.exampleEn = exEn; }
    }
    return f;
  }

  // ---------- Card ----------
  const LOGO = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([ch, col]) => `<span style="color:${col}">${ch}</span>`).join("");

  function ring() {
    const pct = Math.min(1, state.today.xp / state.dailyGoal), r = 9, c = 2 * Math.PI * r;
    return `<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="${r}" stroke="#E5E5E5" stroke-width="4" fill="none"/>
      <circle cx="12" cy="12" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="4" fill="none" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/></svg>`;
  }

  function refreshStats() {
    if (!ui) return;
    ui.stats.innerHTML = `<div class="dg-mini-ring" title="Daily XP goal">${ring()}<span>${state.today.xp}/${state.dailyGoal} XP</span></div>
      <div class="dg-mini-ring" title="Day streak">🔥 ${state.streak}</div>`;
    const learned = (state.learned[state.lang] || []).length;
    ui.progress.innerHTML = `<span>🔥 <b>${state.streak}</b> day streak</span>
      <div class="dg-track" title="Today's XP goal"><i style="width:${Math.min(100, (state.today.xp / state.dailyGoal) * 100)}%"></i></div>
      <span>📘 <b>${learned}</b> words · Lv ${S.level(state)}</span>`;
  }

  function buildCard() {
    root.innerHTML = "";
    const card = el("div", `dg-card ${state.cardMinimized ? "dg-min" : ""}`);
    const head = el("div", "dg-head");
    head.innerHTML = `<div class="dg-logo">${M.img(26)}<span>${LOGO}</span></div>`;
    const sel = el("select", "dg-lang-select");
    sel.title = "Language you're learning";
    for (const [code, l] of Object.entries(LG.LANGS)) sel.add(new Option(`${l.flag} ${l.name}`, code));
    sel.value = curLang();
    sel.onchange = async () => { queryLang = null; state = await S.update((s) => { s.lang = sel.value; }); refreshStats(); loadText(ui.current, true); };
    const stats = el("div", "dg-head-stats");
    const minBtn = el("button", "dg-icon-btn", state.cardMinimized ? "▾" : "▴");
    minBtn.title = state.cardMinimized ? "Expand" : "Minimize";
    minBtn.onclick = async () => {
      state = await S.update((s) => { s.cardMinimized = !s.cardMinimized; });
      card.classList.toggle("dg-min", state.cardMinimized);
      minBtn.textContent = state.cardMinimized ? "▾" : "▴";
    };
    const sndBtn = el("button", "dg-icon-btn", state.sound === false ? "🔇" : "🔔");
    sndBtn.title = "Sound effects on/off";
    sndBtn.onclick = async () => {
      state = await S.update((s) => { s.sound = s.sound === false; });
      SND.setEnabled(state.sound !== false);
      sndBtn.textContent = state.sound === false ? "🔇" : "🔔";
      if (state.sound !== false) SND.play("correct");
    };
    head.append(sel, el("div", "dg-spacer"), stats, sndBtn, minBtn);

    const body = el("div", "dg-body");
    const owlRow = el("div", "dg-owl-row");
    const owlBox = el("div", "dg-owl");
    const mascot = M.create(60);
    owlBox.append(mascot.el);
    const bubble = el("div", "dg-bubble");
    owlRow.append(owlBox, bubble);
    const picker = el("div", "dg-picker");
    const main = el("div", "dg-main");
    body.append(owlRow, picker, main);
    const progress = el("div", "dg-progress");
    card.append(head, body, progress);
    root.append(card);

    ui = { card, stats, progress, picker, main, sel, current: query, selection: null, custom: null,
      owl: (mood, text, holdMs) => { mascot.set(mood, holdMs); if (text != null) bubble.innerHTML = text; } };
    refreshStats();
    renderPicker();
  }

  // Search words as tappable chips: tap one word, or two words to translate the phrase between them.
  function renderPicker() {
    const words = LG.tokens(query);
    const { picker } = ui;
    picker.innerHTML = "";
    if (words.length < 2 && !ui.custom) return;
    picker.append(el("div", "dg-picker-label", "Tap a word to translate it, or tap two words for the phrase between them"));
    const row = el("div", "dg-picker-row");
    const all = el("button", `dg-token dg-token-all ${!ui.selection && !ui.custom ? "is-on" : ""}`, "Whole search");
    all.onclick = () => { ui.selection = null; ui.custom = null; renderPicker(); loadText(query); };
    row.append(all);
    const s = ui.selection;
    words.forEach((w, i) => {
      const on = s && i >= Math.min(s.a, s.b) && i <= Math.max(s.a, s.b);
      const b = el("button", `dg-token ${on ? "is-on" : ""}`, esc(w));
      b.onclick = () => {
        ui.custom = null;
        if (s && s.a === s.b && s.a !== i) ui.selection = { a: s.a, b: i };
        else if (s && s.a === i && s.b === i) ui.selection = null;
        else ui.selection = { a: i, b: i };
        renderPicker();
        const t = ui.selection ? words.slice(Math.min(ui.selection.a, ui.selection.b), Math.max(ui.selection.a, ui.selection.b) + 1).join(" ") : query;
        loadText(t);
      };
      row.append(b);
    });
    if (ui.custom) row.append(el("button", "dg-token is-on", `“${esc(ui.custom)}”`));
    picker.append(row);
  }

  async function loadText(text, force) {
    if (!text) return;
    if (!force && text === ui.current && ui.focus) return;
    ui.current = text;
    ui.focus = null;
    const my = ++loadToken;
    const LN = LG.LANGS[curLang()].name;
    ui.owl("think", `Translating “${esc(text)}” into ${LN}…`);
    ui.main.innerHTML = `<div class="dg-skel"><i></i><i></i><i></i></div>`;
    const f = await translateText(text, curLang());
    if (my !== loadToken) return;
    if (!f) {
      ui.owl("sad", "Hmm, I couldn't reach the translator. Check your connection and try again.");
      ui.main.innerHTML = "";
      const retry = el("button", "dg-btn", "Try again");
      retry.onclick = () => loadText(text, true);
      ui.main.append(retry);
      return;
    }
    ui.focus = f;
    state = await S.update((s) => S.addHistory(s, f));
    showResult(f);
  }

  function showResult(f) {
    const lang = f.lang, LN = LG.LANGS[lang].name;
    const srcName = f.reversed ? LN : LG.SOURCE_NAMES[f.src] || LG.SOURCE_NAMES[base(f.src)] || "Your search";
    const sentence = LG.tokens(f.en).length >= 4 || LG.tokens(f.word).length >= 4;
    const saved = S.isSaved(state, lang, f.en);
    ui.owl("surprised", f.reversed
      ? `You searched in ${LN}! “${esc(f.word)}” means “${esc(f.en)}”.`
      : f.same ? `“${esc(f.en)}” is the same word in ${LN}! Tap 🔊 to hear how it's said.`
      : sentence ? `Here's your whole search in ${LN}. I picked out some useful words too!`
      : `“${esc(f.en)}” in ${LN} is “${esc(f.word)}”. Tap 🔊 and say it with me!`, 1400);

    const hi = (s, w) => {
      const i = s.toLowerCase().indexOf(w.toLowerCase());
      return i < 0 ? esc(s) : esc(s.slice(0, i)) + `<b>${esc(s.slice(i, i + w.length))}</b>` + esc(s.slice(i + w.length));
    };
    const isTranslit = !/[a-z]/i.test(f.word); // non-Latin script: romanized spelling
    ui.main.innerHTML = `
      <div class="dg-from">${esc(f.reversed ? LN : srcName)} → ${esc(f.reversed ? "English" : LN)}</div>
      <div class="dg-original">${esc(f.reversed ? f.word : f.en)}</div>
      <div class="dg-word-row">
        <button class="dg-speak" title="Listen to the ${esc(LN)} pronunciation">🔊</button>
        <div class="dg-word-wrap">
          <div class="dg-word ${sentence ? "dg-word-sentence" : ""}">${esc(f.reversed ? f.en : f.word)}</div>
          ${f.pron ? `<div class="dg-pron">${isTranslit ? "Pronunciation" : "Sounds like"}: <b>${esc(f.pron)}</b></div>` : ""}
        </div>
      </div>
      ${f.reversed ? `<p class="dg-note">${esc(LN)} word you searched: <b>${esc(f.word)}</b></p>` : ""}
      ${f.alts && f.alts.length ? `<div class="dg-alts">${f.pos ? `<span class="dg-pos">${esc(f.pos)}</span>` : ""}Also: ${f.alts.map((a) => `<button class="dg-alt">${esc(a)}</button>`).join("")}</div>` : f.pos ? `<div class="dg-alts"><span class="dg-pos">${esc(f.pos)}</span></div>` : ""}
      ${f.example ? `<div class="dg-example"><button class="dg-ex-speak" title="Listen">🔊</button><div>${hi(f.example, f.word)}<div class="en">${esc(f.exampleEn)}</div></div></div>` : ""}
      <div class="dg-vocab"></div>
      <div class="dg-quick"></div>
      <div class="dg-actions">
        <button class="dg-btn dg-btn-ghost dg-save ${saved ? "is-on" : ""}">${saved ? "★ Saved" : "☆ Save"}</button>
        <button class="dg-btn dg-btn-grow dg-start" disabled>Practice · 20 sec</button>
      </div>
      <div class="dg-credit">Translated by ${f.engine === "mymemory" ? "MyMemory" : "Google Translate"} · Pronunciation guide is approximate</div>`;

    const $ = (s) => ui.main.querySelector(s);
    $(".dg-speak").onclick = () => L.speak(f.word, lang);
    if ($(".dg-ex-speak")) $(".dg-ex-speak").onclick = () => L.speak(f.example, lang);
    ui.main.querySelectorAll(".dg-alt").forEach((b) => (b.onclick = () => L.speak(b.textContent, lang)));
    $(".dg-save").onclick = async (ev) => {
      let now;
      state = await S.update((s) => { now = S.toggleSaved(s, { en: f.en, lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); });
      ev.target.classList.toggle("is-on", now);
      ev.target.textContent = now ? "★ Saved" : "☆ Save";
      ui.owl(now ? "cheer" : "idle", now ? "Saved to your word list! Practice it anytime from the toolbar." : "Removed from your word list.");
    };

    if (sentence && !f.reversed) showVocab(f);
    prepareQuiz(f);
  }

  // For full sentences: translate the most useful individual words.
  async function showVocab(f) {
    const box = ui.main.querySelector(".dg-vocab");
    const words = LG.keyWords(f.en, 5);
    if (!words.length) return;
    const r = await Q.send({ type: "translateMany", lines: words, tl: f.lang, sl: f.src || "auto" });
    if (!r || !r.ok || ui.focus !== f) return;
    box.innerHTML = `<div class="dg-section">Useful words in your search</div>`;
    const list = el("div", "dg-vocab-list");
    words.forEach((w, i) => {
      if (!r.items[i]) return;
      const row = el("button", "dg-vocab-row", `<span class="w">${esc(r.items[i])}</span><span class="en">${esc(w)}</span><span class="go">›</span>`);
      row.title = `Learn “${w}”`;
      row.onclick = () => {
        const idx = LG.tokens(query).findIndex((t) => t.toLowerCase() === w.toLowerCase());
        if (idx >= 0) { ui.selection = { a: idx, b: idx }; ui.custom = null; } else { ui.custom = w; ui.selection = null; }
        renderPicker();
        loadText(w);
      };
      list.append(row);
    });
    box.append(list);
  }

  // Quick check right after the translation, then an optional full mini lesson.
  async function prepareQuiz(f) {
    const extra = state.history.filter((h) => h.lang === f.lang);
    const pool = await Q.distractors(f, f.lang, S.level(state), extra);
    if (ui.focus !== f || pool.length < 3) return;
    const quick = ui.main.querySelector(".dg-quick");
    const q = Q.choiceQuestion(f, E.shuffle(pool), LG.LANGS[f.lang].name);
    quick.innerHTML = `<div class="dg-section">Quick check</div><div class="dg-quick-q">${esc(q.prompt)}</div>`;
    const grid = el("div", "dg-options");
    q.options.forEach((o) => {
      const b = el("button", "dg-option", esc(o.label));
      b.onclick = async () => {
        grid.querySelectorAll("button").forEach((x) => (x.disabled = true));
        const right = q.options.find((x) => x.correct);
        b.classList.add(o.correct ? "is-right" : "is-wrong");
        if (!o.correct) [...grid.children][q.options.indexOf(right)].classList.add("is-right");
        L.speak(f.word, f.lang);
        SND.play(o.correct ? "correct" : "wrong");
        if (o.correct) { ui.owl("cheer", "Yes! That's it! +5 XP 🎉"); setTimeout(() => ui.owl("celebrate", null, 1400), 950); }
        else ui.owl("sad", `So close! It's “${esc(f.word)}”${f.pron ? `, said “${esc(f.pron)}”` : ""}. You'll get it next time!`);
        state = await S.update((s) => { S.recordAnswer(s, f.lang, f.en, o.correct); if (o.correct) S.completeLesson(s, 5); });
        refreshStats();
      };
      grid.append(b);
    });
    quick.append(grid);

    const start = ui.main.querySelector(".dg-start");
    start.disabled = false;
    start.onclick = () => {
      const lang = f.lang;
      L.run(ui.main, {
        lesson: Q.buildLesson(f, pool, lang), lang, owl: ui.owl,
        onAnswer: (c, ok) => S.update((s) => S.recordAnswer(s, lang, c.en, ok)),
        onDone: async ({ xp }) => {
          const before = state.today.xp;
          state = await S.update((s) => S.completeLesson(s, xp));
          refreshStats();
          if (before < state.dailyGoal && state.today.xp >= state.dailyGoal) {
            setTimeout(() => SND.play("celebrate"), 1200);
            setTimeout(() => ui.owl("celebrate", `Daily goal reached! 🔥 ${state.streak} day streak!`), 1200);
          }
        },
        onExit: async () => { state = await S.load(); refreshStats(); showResult(f); },
      });
    };
  }

  // ---------- Translate any text you highlight on the results page ----------
  let fab;
  function setupSelection() {
    fab = document.createElement("button");
    fab.textContent = "🎧 Translate";
    fab.style.cssText = "position:absolute;display:none;z-index:2147483001;border:0;border-radius:12px;padding:6px 12px;" +
      "background:#58CC02;color:#fff;font:800 13px Nunito,Arial,sans-serif;box-shadow:0 3px 0 #46A302;cursor:pointer";
    document.body.append(fab);
    document.addEventListener("mouseup", (e) => {
      if (e.target === fab || (host && e.composedPath().includes(host))) return;
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel ? sel.toString().trim().replace(/\s+/g, " ") : "";
        if (!text || text.length > 120 || !sel.rangeCount) { fab.style.display = "none"; return; }
        const r = sel.getRangeAt(0).getBoundingClientRect();
        fab.style.left = `${r.left + scrollX}px`;
        fab.style.top = `${r.bottom + scrollY + 6}px`;
        fab.style.display = "block";
        fab.onclick = () => {
          fab.style.display = "none";
          if (!ui) return;
          if (state.cardMinimized) ui.card.querySelector(".dg-head .dg-icon-btn").click();
          ui.custom = text; ui.selection = null;
          renderPicker();
          loadText(text);
          host.scrollIntoView({ behavior: "smooth", block: "nearest" });
        };
      }, 10);
    });
    document.addEventListener("mousedown", (e) => { if (e.target !== fab) fab.style.display = "none"; });
  }

  // ---------- Start ----------
  async function run() {
    const raw = getQuery();
    if (!raw || raw === rawQuery) return;
    rawQuery = raw;
    const parsed = LG.parseQuery(raw);
    query = parsed.text;
    queryLang = parsed.lang && LG.LANGS[parsed.lang] ? parsed.lang : null;
    state = await S.load();
    SND.setEnabled(state.sound !== false);
    const q = query;
    mount();
    buildCard();
    loadText(q, true);
  }

  // Settings changed in the popup (language, goal): refresh.
  chrome.storage.onChanged.addListener(async (changes) => {
    const n = changes.duoogle && changes.duoogle.newValue, o = changes.duoogle && changes.duoogle.oldValue;
    if (!n || !o || !ui) return;
    if (n.sound !== o.sound) SND.setEnabled(n.sound !== false);
    if (n.lang !== o.lang && n.lang !== state.lang) { state = await S.load(); queryLang = null; ui.sel.value = state.lang; refreshStats(); loadText(ui.current, true); }
    else if (n.dailyGoal !== o.dailyGoal) { state = await S.load(); refreshStats(); }
  });

  setupSelection();
  setInterval(run, 800); // Google can change the search without a full page load.
  run();
})();
