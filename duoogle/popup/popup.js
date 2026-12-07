(async function () {
  const Q = DUOOGLE_QUIZ, S = DUOOGLE_STORE, E = DUOOGLE_ENGINE, L = DUOOGLE_LESSON, M = DUOOGLE_MASCOT;
  const $ = (id) => document.getElementById(id);
  let state = await S.load();

  $("logo").innerHTML = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([c, col]) => `<span style="color:${col}">${c}</span>`).join("");
  for (const [code, l] of Object.entries(E.LANGS)) $("lang").add(new Option(`${l.flag} ${l.name}`, code));

  const headDuo = M.create(56), lessonDuo = M.create(48);
  $("owl").append(headDuo.el);
  $("lessonOwl").append(lessonDuo.el);

  function ringSvg(pct) {
    const r = 26, c = 2 * Math.PI * r;
    return `<svg width="64" height="64" viewBox="0 0 64 64" style="transform:rotate(-90deg)">
      <circle cx="32" cy="32" r="${r}" stroke="#E5E5E5" stroke-width="8" fill="none"/>
      <circle cx="32" cy="32" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="8" fill="none"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, pct))}"/></svg>`;
  }

  let draw = function () {
    const lang = state.lang, LN = E.LANGS[lang];
    const pct = state.today.xp / state.dailyGoal;
    $("lang").value = lang;
    $("goal").value = String(state.dailyGoal);
    $("sound").value = state.sound === false ? "off" : "on";
    DUOOGLE_SOUND.setEnabled(state.sound !== false);
    if (headDuo.mood !== (pct >= 1 ? "celebrate" : "idle")) headDuo.set(pct >= 1 ? "celebrate" : "idle");
    $("greet").textContent = pct >= 1 ? `Goal smashed! ${M.NAME} is proud of you.`
      : state.today.xp > 0 ? `${M.NAME} says: keep it going!`
      : `${M.NAME} says: ¡Hola! Ready for a quick lesson?`;
    $("ring").innerHTML = ringSvg(pct);
    $("goalText").textContent = `${state.today.xp} / ${state.dailyGoal} XP today`;
    $("goalSub").textContent = pct >= 1 ? "Daily goal complete 🎉"
      : `${state.dailyGoal - state.today.xp} XP to go · about ${Math.ceil((state.dailyGoal - state.today.xp) / 15)} quick lesson(s)`;
    $("streak").textContent = state.streak;
    $("xp").textContent = state.xpTotal;
    $("learned").textContent = (state.learned[lang] || []).length;
    $("acc").textContent = state.totalAnswered ? Math.round((state.totalCorrect / state.totalAnswered) * 100) + "%" : "–";
    $("level").textContent = `${S.level(state)} in ${LN.name}`;

    const mine = state.saved.filter((w) => w.lang === lang);
    $("savedCount").textContent = mine.length ? `(${mine.length})` : "";
    $("practice").textContent = mine.length ? "Practice saved words" : "Practice now";
    const ul = $("saved");
    ul.innerHTML = "";
    if (!mine.length) ul.innerHTML = `<li class="empty">Tap ☆ Save on any translation to build your list. It syncs to all your devices.</li>`;
    for (const w of mine) {
      const li = document.createElement("li");
      li.innerHTML = `<button class="dg-icon-btn" title="Listen">🔊</button><span class="w">${L.esc(E.display(w))}</span><span class="en">${L.esc(w.en)}</span><button class="dg-icon-btn" title="Remove">✕</button>`;
      const [play, del] = li.querySelectorAll("button");
      play.onclick = () => L.speak(w.word, lang);
      del.onclick = async () => { state = await S.update((s) => S.toggleSaved(s, w)); draw(); };
      ul.append(li);
    }
  };

  // Achievements
  function drawAch() {
    const got = state.achievements || {};
    $("achCount").textContent = `(${Object.keys(got).length}/${S.ACHIEVEMENTS.length})`;
    $("ach").innerHTML = S.ACHIEVEMENTS.map((a) => `<div class="p-badge ${got[a.id] ? "is-on" : ""}" title="${L.esc(a.desc)}">
      <span>${a.icon}</span><b>${L.esc(a.title)}</b><small>${L.esc(a.desc)}</small></div>`).join("");
    $("other").checked = state.otherSites !== false;
  }
  const baseDraw = draw;
  draw = () => { baseDraw(); drawAch(); };
  $("other").onchange = async (e) => { state = await S.update((s) => { s.otherSites = e.target.checked; }); };

  // Quick translate: works anywhere, including pages where extensions can't run.
  $("tform").onsubmit = async (e) => {
    e.preventDefault();
    const text = $("tinput").value.trim();
    if (!text) return;
    const box = $("tresult");
    box.innerHTML = `<div class="dg-skel"><i></i><i></i></div>`;
    const f = await DUOOGLE_TRANSLATOR.translate(text, state.lang);
    if (!f) { box.innerHTML = `<p class="p-err">Couldn't reach the translator. Check your connection.</p>`; return; }
    state = await S.update((s) => { S.addHistory(s, f); S.checkAchievements(s); });
    const shown = f.reversed ? f.en : f.word, saved = S.isSaved(state, f.lang, f.en);
    box.innerHTML = `<div class="p-tword"><button class="dg-speak dg-speak-sm" title="Listen">🔊</button><b>${L.esc(shown)}</b></div>
      ${f.pron ? `<div class="dg-pron">Sounds like: <b>${L.esc(f.pron)}</b></div>` : ""}
      ${f.example ? `<div class="p-tex">${L.esc(f.example)}<div>${L.esc(f.exampleEn)}</div></div>` : ""}
      <button class="dg-btn dg-btn-ghost p-tsave">${saved ? "★ Saved" : "☆ Save"}</button>`;
    box.querySelector(".dg-speak").onclick = () => L.speak(f.word, f.lang);
    box.querySelector(".p-tsave").onclick = async (ev) => {
      let now;
      state = await S.update((s) => { now = S.toggleSaved(s, { en: f.en, lang: f.lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); S.checkAchievements(s); });
      ev.target.textContent = now ? "★ Saved" : "☆ Save";
      draw();
    };
    draw();
  };

  // Progress made in another tab or on another device shows up here right away.
  chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c[S.KEY]) { state = S.normalize(c[S.KEY].newValue); draw(); } });

  $("lang").onchange = async (e) => { state = await S.update((s) => { s.lang = e.target.value; }); draw(); };
  $("sound").onchange = async (e) => {
    state = await S.update((s) => { s.sound = e.target.value === "on"; });
    DUOOGLE_SOUND.setEnabled(state.sound);
    if (state.sound) DUOOGLE_SOUND.play("correct");
  };
  $("goal").onchange = async (e) => { state = await S.update((s) => { s.dailyGoal = +e.target.value; }); draw(); };

  $("practice").onclick = async () => {
    const lang = state.lang;
    const setOwl = (mood, text) => { lessonDuo.set(mood); $("lessonBubble").innerHTML = text; };
    $("lessonArea").hidden = false;
    $("practice").hidden = true;
    const mine = state.saved.filter((w) => w.lang === lang);
    const recent = state.history.filter((w) => w.lang === lang);
    let focus = E.pick(mine.length ? mine : recent.length ? recent : [null]);
    if (!focus) {
      const v = E.wordOfTheMoment(lang, S.level(state));
      if (v) focus = v;
    }
    if (!focus) {
      setOwl("think", "Search something on Google first and I'll turn it into a lesson!");
      $("lessonRoot").innerHTML = "";
      setTimeout(() => { $("lessonArea").hidden = true; $("practice").hidden = false; }, 2500);
      return;
    }
    setOwl("think", "Getting your lesson ready…");
    $("lessonRoot").innerHTML = `<div class="dg-skel"><i></i><i></i><i></i></div>`;
    const pool = await Q.distractors(focus, lang, S.level(state), [...mine, ...recent]);
    L.run($("lessonRoot"), {
      lesson: Q.buildLesson(focus, pool, lang), lang, owl: setOwl,
      onAnswer: (c, ok) => S.update((s) => S.recordAnswer(s, lang, c.en, ok)),
      onDone: async ({ xp }) => { state = await S.update((s) => S.completeLesson(s, xp)); },
      onExit: async () => { state = await S.load(); $("lessonArea").hidden = true; $("practice").hidden = false; draw(); },
    });
  };

  draw();
})();
