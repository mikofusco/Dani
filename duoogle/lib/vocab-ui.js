// Duoogle Vocabulary tab: progress, saved words, recent translations and achievements, plus
// "Practice saved words" with the same question card used everywhere. Used by the panel and the toolbar popup.
(function () {
  const S = self.DUOOGLE_STORE, L = self.DUOOGLE_LESSON, LG = self.DUOOGLE_LANG, Q = self.DUOOGLE_QUIZ, E = self.DUOOGLE_ENGINE;
  const { el, esc } = L;

  function ring(pct, size = 56) {
    const r = size / 2 - 6, c = 2 * Math.PI * r, h = size / 2;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="transform:rotate(-90deg)">
      <circle cx="${h}" cy="${h}" r="${r}" stroke="var(--dg-track,#E5E5E5)" stroke-width="7" fill="none"/>
      <circle cx="${h}" cy="${h}" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="7" fill="none" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, pct))}"/></svg>`;
  }

  /**
   * opts: {
   *   lang(): current language,  state(): current profile,
   *   update(fn): saves a change (and celebrates achievements),  owl(mood, text, hold),
   *   onOpenWord(text): open a word in the Learn tab (optional)
   * }
   */
  function mount(container, opts) {
    const root = el("div", "dvv");
    container.innerHTML = "";
    container.append(root);
    let practicing = false, filter = "saved";

    function render() {
      if (practicing) return;
      const st = opts.state(), lang = opts.lang(), LN = LG.LANGS[lang];
      const pct = st.today.xp / st.dailyGoal;
      const learned = (st.learned[lang] || []).length;
      const acc = st.totalAnswered ? Math.round((st.totalCorrect / st.totalAnswered) * 100) + "%" : "–";
      const mine = st.saved.filter((w) => w.lang === lang);
      const recent = st.history.filter((w) => w.lang === lang).slice(0, 12);
      const got = st.achievements || {};
      root.innerHTML = `
        <section class="dvv-progress" aria-label="Your progress">
          <div class="dvv-ring">${ring(pct)}<span>${Math.min(999, st.today.xp)}</span></div>
          <div class="dvv-goal"><b>${st.today.xp} / ${st.dailyGoal} XP today</b>
            <small>${pct >= 1 ? "Daily goal complete 🎉" : `${st.dailyGoal - st.today.xp} XP to go`}</small></div>
        </section>
        <div class="dvv-stats">
          <div><b>🔥 ${st.streak}</b><small>day streak</small></div>
          <div><b>📘 ${learned}</b><small>words learned</small></div>
          <div><b>🎯 ${acc}</b><small>accuracy</small></div>
          <div><b>Lv ${S.level(st, lang)}</b><small>${esc(LN.name)}</small></div>
        </div>
        <button class="dg-btn dg-btn-grow dvv-practice">${mine.length ? `Practice saved words (${mine.length})` : recent.length ? "Practice recent words" : "Practice"}</button>
        <div class="dvv-seg" role="tablist">
          <button role="tab" data-f="saved" aria-selected="${filter === "saved"}">⭐ Saved <span>${mine.length}</span></button>
          <button role="tab" data-f="recent" aria-selected="${filter === "recent"}">🕘 Recent <span>${recent.length}</span></button>
          <button role="tab" data-f="awards" aria-selected="${filter === "awards"}">🏆 Awards <span>${Object.keys(got).length}/${S.ACHIEVEMENTS.length}</span></button>
        </div>
        <div class="dvv-list"></div>`;
      root.querySelectorAll(".dvv-seg button").forEach((b) => (b.onclick = () => { filter = b.dataset.f; render(); }));
      root.querySelector(".dvv-practice").onclick = () => practice(mine.length ? mine : recent);
      const list = root.querySelector(".dvv-list");
      if (filter === "awards") {
        list.className = "dvv-list dvv-badges";
        list.innerHTML = S.ACHIEVEMENTS.map((a) => `<div class="dvv-badge ${got[a.id] ? "is-on" : ""}" title="${esc(a.desc)}">
          <span aria-hidden="true">${a.icon}</span><b>${esc(a.title)}</b><small>${got[a.id] ? "Unlocked" : esc(a.desc)}</small></div>`).join("");
        return;
      }
      list.className = "dvv-list";
      const items = filter === "saved" ? mine : recent;
      if (!items.length) {
        list.innerHTML = `<p class="dvv-empty">${filter === "saved"
          ? "Tap ☆ Save on any translation to build your word list. It syncs to your other devices."
          : st.settings.saveActivity === false ? "Activity saving is off (Settings › Privacy & data)." : "Words you translate show up here."}</p>`;
        return;
      }
      for (const w of items) {
        const row = el("div", "dvv-row");
        row.innerHTML = `<button class="dg-icon-btn" title="Listen" aria-label="Listen to ${esc(w.word)}">🔊</button>
          <button class="dvv-word" title="Open in Learn"><span class="w" lang="${esc(lang)}">${esc(E.display ? E.display(w) : w.word)}</span><span class="en">${esc(w.en)}</span></button>`;
        row.querySelector(".dg-icon-btn").onclick = () => L.speak(w.word, lang);
        const open = row.querySelector(".dvv-word");
        if (opts.onOpenWord) open.onclick = () => opts.onOpenWord(w.en); else open.disabled = true;
        if (filter === "saved") {
          const del = el("button", "dg-icon-btn", "✕");
          del.title = "Remove from saved words";
          del.setAttribute("aria-label", `Remove ${w.word}`);
          del.onclick = () => opts.update((s) => S.toggleSaved(s, w));
          row.append(del);
        } else {
          const saved = S.isSaved(st, lang, w.en);
          const sv = el("button", "dg-icon-btn", saved ? "★" : "☆");
          sv.title = saved ? "Saved" : "Save";
          sv.onclick = () => opts.update((s) => S.toggleSaved(s, { en: w.en, lang, word: w.word, pron: w.pron, example: w.example, exampleEn: w.exampleEn }));
          row.append(sv);
        }
        list.append(row);
      }
    }

    // A round of questions, each about a different saved (or recent) word.
    async function practice(words) {
      const st = opts.state(), lang = opts.lang();
      let pool = words.slice();
      if (!pool.length) {
        const v = E.wordOfTheMoment && E.wordOfTheMoment(lang, S.level(st, lang));
        if (v) pool = [v];
      }
      if (!pool.length) { opts.owl("think", "Translate a few words first and I'll quiz you on them!", 2000); return; }
      practicing = true;
      root.innerHTML = `<div class="dvv-practice-head"><button class="dv-link dvv-done">← Vocabulary</button><b>Practice</b></div><div class="dvv-card"><div class="dg-skel"><i></i><i></i><i></i></div></div>`;
      root.querySelector(".dvv-done").onclick = () => { practicing = false; render(); };
      const extra = st.history.filter((h) => h.lang === lang).concat(st.saved.filter((w) => w.lang === lang));
      let order = E.shuffle ? E.shuffle(pool) : pool, i = 0;
      const pick = async () => {
        const f = { ...order[i++ % order.length], lang };
        const dist = await Q.distractors(f, lang, S.level(opts.state(), lang), extra);
        return { f, pool: dist };
      };
      const first = await pick();
      i = 0;
      if (!practicing) return;
      self.DUOOGLE_QUESTIONS.mount(root.querySelector(".dvv-card"), {
        f: first.f, pool: first.pool, lang, level: S.level(st, lang), pick,
        types: st.settings.questionTypes, session: st.settings.questionsPerSession, owl: opts.owl,
        onResult: (ok, xp, _first, type, f) => opts.update((s) => {
          S.recordAnswer(s, lang, f.en, ok);
          S.recordQuiz(s, type, ok);
          if (xp) S.completeLesson(s, xp);
        }),
      });
    }

    render();
    return { render, get practicing() { return practicing; } };
  }

  self.DUOOGLE_VOCAB_UI = { mount, ring };
})();
