// Toolbar popup: the same Learn | Vocabulary | Settings sections as the panel, for any page
// (including pages where extensions can't run). On phones (Firefox for Android) it opens as a full page.
(async function () {
  const Q = DUOOGLE_QUIZ, S = DUOOGLE_STORE, E = DUOOGLE_ENGINE, L = DUOOGLE_LESSON, M = DUOOGLE_MASCOT;
  const $ = (id) => document.getElementById(id);
  let state = await S.load();
  S.applyPrefs(state);

  $("logo").innerHTML = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([c, col]) => `<span style="color:${col}">${c}</span>`).join("");
  for (const [code, l] of Object.entries(E.LANGS)) $("lang").add(new Option(`${l.flag} ${l.name}`, code));
  const mascot = M.create(30);
  $("owl").append(mascot.el);
  const owl = (mood, text, hold) => {
    const c = state.settings;
    if (!c.celebrateCorrect && (mood === "cheer" || mood === "celebrate")) mood = "idle";
    mascot.set(c.animations ? mood : "idle", hold);
    if (text != null) $("lessonBubble").innerHTML = text;
  };

  function applyLook() {
    const c = state.settings, app = $("app");
    app.classList.toggle("dark", c.theme === "dark" || (c.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches));
    app.dataset.density = c.density;
    app.classList.toggle("dg-still", !c.animations);
    document.body.classList.toggle("dark", app.classList.contains("dark"));
  }

  const update = async (fn) => { state = await S.update(async (s) => { await fn(s); S.checkAchievements(s); }); draw(); return state; };

  // ---------- Tabs ----------
  let tab = "learn", vocabUi = null;
  function showTab(id) {
    tab = id;
    for (const t of ["learn", "vocab", "settings"]) {
      $("p-" + t).hidden = t !== id;
      $("t-" + t).classList.toggle("is-on", t === id);
      $("t-" + t).setAttribute("aria-selected", String(t === id));
    }
    if (id === "vocab") {
      if (!vocabUi) vocabUi = DUOOGLE_VOCAB_UI.mount($("p-vocab"), { lang: () => state.lang, state: () => state, update, owl,
        onOpenWord: (w) => { showTab("learn"); $("tinput").value = w; $("tform").requestSubmit(); } });
      else if (!vocabUi.practicing) vocabUi.render();
    }
    if (id === "settings" && !$("p-settings").firstChild) DUOOGLE_SETTINGS_UI.mount($("p-settings"), { mode: "stacked", showFullLink: true, onShowVocab: () => showTab("vocab") });
  }
  ["learn", "vocab", "settings"].forEach((t) => ($("t-" + t).onclick = () => showTab(t)));
  $("gear").onclick = () => Q.send({ type: "openOptions" });
  $("goal").onclick = () => showTab("vocab");

  let draw = function () {
    const pct = state.today.xp / state.dailyGoal;
    $("lang").value = state.lang;
    applyLook();
    $("ring").innerHTML = DUOOGLE_VOCAB_UI.ring(pct, 48);
    $("goalText").textContent = `${state.today.xp} / ${state.dailyGoal} XP today · 🔥 ${state.streak}`;
    $("goalSub").textContent = pct >= 1 ? "Daily goal complete 🎉" : `${state.dailyGoal - state.today.xp} XP to go`;
    const mine = state.saved.filter((w) => w.lang === state.lang);
    $("practice").textContent = mine.length ? `Practice saved words (${mine.length})` : "Practice now";
    if (vocabUi && tab === "vocab" && !vocabUi.practicing) vocabUi.render();
  };

  // ---------- Quick translate ----------
  $("tform").onsubmit = async (e) => {
    e.preventDefault();
    const text = $("tinput").value.trim();
    if (!text) return;
    const box = $("tresult");
    box.innerHTML = `<div class="dg-skel"><i></i><i></i></div>`;
    const c = state.settings;
    const f = await DUOOGLE_TRANSLATOR.translate(text, state.lang, { autoDetect: c.autoDetect, native: c.nativeLang });
    if (!f) { box.innerHTML = `<p class="p-err">Couldn't reach the translator. Check your connection.</p>`; return; }
    await update((s) => S.addHistory(s, f));
    const shown = f.reversed ? f.meaning || f.en : f.word, saved = S.isSaved(state, f.lang, f.en);
    box.innerHTML = `<div class="p-tword"><button class="dg-speak dg-speak-sm" title="Listen">🔊</button><b>${L.esc(shown)}</b></div>
      ${f.pron ? `<div class="dg-pron">Sounds like: <b>${L.esc(f.pron)}</b></div>` : ""}
      ${f.example && c.showExamples ? `<div class="p-tex">${L.esc(f.example)}<div>${L.esc(f.exampleEn)}</div></div>` : ""}
      <button class="dg-btn dg-btn-ghost p-tsave">${saved ? "★ Saved" : "☆ Save"}</button>`;
    box.querySelector(".dg-speak").onclick = () => L.speak(f.word, f.lang);
    box.querySelector(".p-tsave").onclick = async (ev) => {
      let now;
      const b = ev.currentTarget;
      await update((s) => { now = S.toggleSaved(s, { en: f.en, lang: f.lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); });
      b.textContent = now ? "★ Saved" : "☆ Save";
    };
  };

  // ---------- Practice (question card, words you saved or looked up) ----------
  $("practice").onclick = async () => {
    const lang = state.lang;
    const mine = state.saved.filter((w) => w.lang === lang);
    const recent = state.history.filter((w) => w.lang === lang);
    const words = mine.length ? mine : recent.length ? recent : [E.wordOfTheMoment(lang, S.level(state))].filter(Boolean);
    if (!words.length) return;
    $("lessonArea").hidden = false;
    $("practice").hidden = true;
    owl("think", "Getting your questions ready…");
    $("lessonRoot").innerHTML = `<div class="dg-skel"><i></i><i></i><i></i></div>`;
    const order = E.shuffle(words);
    let i = 0;
    const extra = [...mine, ...recent];
    const pick = async () => { const f = { ...order[i++ % order.length], lang }; return { f, pool: await Q.distractors(f, lang, S.level(state), extra) }; };
    const first = await pick();
    i = 0;
    owl("idle", "");
    DUOOGLE_QUESTIONS.mount($("lessonRoot"), {
      f: first.f, pool: first.pool, lang, level: S.level(state), pick, owl,
      types: state.settings.questionTypes, session: state.settings.questionsPerSession,
      onResult: (ok, xp, _first, type, f) => update((s) => { S.recordAnswer(s, lang, f.en, ok); S.recordQuiz(s, type, ok); if (xp) S.completeLesson(s, xp); }),
    });
  };

  // Progress made in another tab or on another device shows up here right away.
  chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c[S.KEY] && c[S.KEY].newValue) { state = S.normalize(c[S.KEY].newValue); S.applyPrefs(state); draw(); } });
  $("lang").onchange = (e) => update((s) => { s.lang = e.target.value; });

  // First time here? Offer Bongo's introduction (never forced; ✕ dismisses it on every device).
  function drawIntro() {
    const o = state.onboarding;
    $("intro").hidden = o.done || o.skipped;
    if (o.step > 0) { $("introTitle").textContent = `Finish Bongo's intro (step ${o.step + 1} of 7)`; $("introSub").textContent = "He saved your spot. Of course he did."; $("introGo").textContent = "Continue"; }
  }
  $("introOwl").innerHTML = M.svg("wave", 40);
  $("introGo").onclick = () => Q.send({ type: "openIntro" });
  $("introX").onclick = async () => { await update((s) => { s.onboarding.skipped = true; }); drawIntro(); };
  const baseDraw = draw;
  draw = () => { baseDraw(); drawIntro(); };

  showTab("learn");
  draw();
})();
