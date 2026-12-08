// The Duoogle Learn tab, shared by every site and every screen size.
// By default it shows only the essentials: the selected text, its translation, pronunciation with 🔊,
// one example and Save. Everything else sits in expandable sections (More examples, Related vocabulary,
// Grammar, Practice) that load when opened, and that Settings can switch off or open automatically.
(function () {
  const S = self.DUOOGLE_STORE, L = self.DUOOGLE_LESSON, LG = self.DUOOGLE_LANG, Q = self.DUOOGLE_QUIZ;
  const T = self.DUOOGLE_TRANSLATOR, SND = self.DUOOGLE_SOUND;
  const { el, esc } = L;
  const base = (c) => (c || "").split("-")[0].toLowerCase();
  const hi = (s, w) => {
    const i = s.toLowerCase().indexOf((w || "").toLowerCase());
    return i < 0 || !w ? esc(s) : esc(s.slice(0, i)) + `<b>${esc(s.slice(i, i + w.length))}</b>` + esc(s.slice(i + w.length));
  };

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
      document.body.append(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch { return false; }
  }

  /** opts: { site, maxChars } */
  function create(shell, opts = {}) {
    const root = el("div", "dv");
    const picker = el("div", "dv-picker dv-more");
    const home = el("div", "dv-home");
    const main = el("div", "dv-main");
    root.append(picker, home, main);
    shell.body.append(root);
    let current = null, focus = null, token = 0, homeFn = null, query = null, selection = null, custom = null;

    // ---------- Word picker (Google Search: tap words of the search) ----------
    function setQuery(q) { query = q; selection = null; custom = null; renderPicker(); }
    function renderPicker() {
      picker.innerHTML = "";
      const words = query ? LG.tokens(query) : [];
      if (!query || (words.length < 2 && !custom)) return;
      picker.append(el("div", "dg-picker-label", "Tap a word to translate it, or two words for the phrase between them"));
      const row = el("div", "dg-picker-row");
      const all = el("button", `dg-token dg-token-all ${!selection && !custom ? "is-on" : ""}`, "Whole search");
      all.onclick = () => { selection = null; custom = null; renderPicker(); show(query); };
      row.append(all);
      const s = selection;
      words.forEach((w, i) => {
        const on = s && i >= Math.min(s.a, s.b) && i <= Math.max(s.a, s.b);
        const b = el("button", `dg-token ${on ? "is-on" : ""}`, esc(w));
        b.setAttribute("aria-pressed", String(!!on));
        b.onclick = () => {
          custom = null;
          if (s && s.a === s.b && s.a !== i) selection = { a: s.a, b: i };
          else if (s && s.a === i && s.b === i) selection = null;
          else selection = { a: i, b: i };
          renderPicker();
          show(selection ? words.slice(Math.min(selection.a, selection.b), Math.max(selection.a, selection.b) + 1).join(" ") : query);
        };
        row.append(b);
      });
      if (custom) row.append(el("button", "dg-token is-on", `“${esc(custom)}”`));
      picker.append(row);
    }

    // ---------- Home (e.g. Maps: places on screen + travel phrases) ----------
    function setHome(fn) { homeFn = fn; }
    function showHome() {
      current = null; focus = null; token++;
      main.innerHTML = "";
      home.innerHTML = "";
      if (homeFn) homeFn(home);
      shell.setBadge("");
    }

    // ---------- Translate & render ----------
    function clean(text) {
      text = (text || "").replace(/\s+/g, " ").trim().replace(/^[\s"“'(¡¿•·\-–]+|[\s.,;:!?"”')•·]+$/g, "");
      const max = opts.maxChars || 400;
      if (text.length > max) text = text.slice(0, max).replace(/\s+\S*$/, "") + "…";
      return text;
    }

    async function show(text, { force = false, fromSelection = false } = {}) {
      text = clean(text);
      if (!text) return;
      if (fromSelection) {
        custom = text;
        selection = null;
        renderPicker();
      }
      if (!force && text === current && focus) return;
      current = text;
      focus = null;
      home.innerHTML = "";
      const my = ++token;
      const lang = shell.lang(), LN = LG.LANGS[lang].name;
      shell.setBadge(text.length > 18 ? text.slice(0, 16) + "…" : text);
      shell.owl("think", `Translating “${esc(text.length > 60 ? text.slice(0, 58) + "…" : text)}” into ${LN}…`);
      main.innerHTML = `<div class="dv-original">${esc(text)}</div><div class="dg-skel"><i></i><i></i><i></i></div>`;
      const c = shell.settings();
      const f = await T.translate(text, lang, { autoDetect: c.autoDetect, native: c.nativeLang });
      if (my !== token) return;
      if (!f) {
        shell.owl("confused", "Hmm, I couldn't reach the translator. Check your connection and try again.");
        main.innerHTML = `<div class="dv-original">${esc(text)}</div>`;
        const retry = el("button", "dg-btn", "Try again");
        retry.onclick = () => show(text, { force: true });
        main.append(retry);
        return;
      }
      focus = f;
      await shell.update((s) => S.addHistory(s, f));
      shell.showTab("learn");
      render(f);
    }

    // Quiz frequency: every search, every third search ("occasionally") or only when the learner opens Practice.
    function quizDue() {
      const c = shell.settings();
      if (!c.autoQuiz || c.quizFrequency === "manual") return false;
      if (c.quizFrequency === "every") return true;
      let n = 0;
      try { n = +sessionStorage.getItem("duoogle-quiz-n") || 0; sessionStorage.setItem("duoogle-quiz-n", String(n + 1)); } catch {}
      return n % 3 === 0;
    }

    function render(f) {
      const lang = f.lang, LN = LG.LANGS[lang].name, c = shell.settings();
      const sentence = LG.tokens(f.en).length >= 4 || LG.tokens(f.word).length >= 4;
      const saved = S.isSaved(shell.state, lang, f.en);
      const meaning = f.reversed ? f.meaning || f.en : f.word;
      const shown = meaning, from = f.reversed ? f.word : f.en;
      const isTranslit = !/[a-z]/i.test(f.word);
      const expanded = c.density === "expanded";
      shell.owl(f.reversed || f.same ? "surprised" : "idle", f.reversed ? `Ooh, you're already reading ${LN}! “${esc(f.word)}” means “${esc(meaning)}”.`
        : f.same ? `“${esc(f.en)}” is the same in ${LN}. Free word. You're welcome.` : "", 1400);

      // Section availability (each can be switched off in Settings › Learning).
      const exs = (f.examplesEn || []).filter((e) => e.toLowerCase() !== (f.exampleEn || "").toLowerCase().replace(/\.$/, "")).slice(0, 2);
      const relWords = c.showRelated ? (sentence ? LG.keyWords(f.en, 5) : self.DUOOGLE_QUESTIONS.relatedWords(f.en, 4)) : [];
      const forms = lang === "fr" && !sentence ? self.DUOOGLE_QUESTIONS.frenchForms(f.word) : null;
      const hasGrammar = c.showGrammar && (f.pos || (f.alts && f.alts.length) || (f.dict && f.dict.length > 1) || forms);
      const quizOpen = quizDue();
      const sec = (id, title, open) => `<details class="dv-sec dv-sec-${id}" data-sec="${id}" ${open || expanded ? "open" : ""}>
          <summary><span>${title}</span><i aria-hidden="true">›</i></summary><div class="dv-sec-body"></div></details>`;

      main.innerHTML = `
        ${homeFn && opts.backLabel ? `<button class="dv-link dv-back">← ${esc(opts.backLabel || "Back")}</button>` : ""}
        <div class="dv-card">
          <div class="dv-original" title="Selected text">${esc(from)}</div>
          <div class="dg-word-row">
            <button class="dg-speak" title="Listen" aria-label="Listen to the ${esc(LN)} pronunciation">🔊</button>
            <div class="dg-word-wrap">
              <div class="dg-word ${sentence ? "dg-word-sentence" : ""}" lang="${esc(f.reversed ? c.nativeLang : lang)}">${esc(shown)}</div>
              ${f.pron ? `<div class="dg-pron">${isTranslit ? "Pronunciation" : "Sounds like"}: <b>${esc(f.pron)}</b></div>` : ""}
            </div>
          </div>
          ${f.example && c.showExamples !== false ? `<div class="dg-example"><button class="dg-ex-speak" title="Listen" aria-label="Listen to the example">🔊</button><div lang="${esc(lang)}">${hi(f.example, f.word)}<div class="en">${esc(f.exampleEn)}</div></div></div>` : ""}
          <div class="dv-actions">
            <button class="dg-btn dv-save ${saved ? "is-on" : ""}" aria-pressed="${saved}">${saved ? "★ Saved" : "☆ Save"}</button>
            <button class="dg-icon-btn dv-slow" title="Listen slowly" aria-label="Listen slowly">🐢</button>
            <button class="dg-icon-btn dv-copy" title="Copy the translation" aria-label="Copy the translation">⧉</button>
          </div>
        </div>
        <button class="dg-btn dg-btn-ghost dv-expand">More ▴</button>
        <div class="dv-more">
          ${c.showExamples !== false && exs.length ? sec("examples", "More examples") : ""}
          ${relWords.length ? sec("related", sentence ? "Useful words" : "Related vocabulary") : ""}
          ${hasGrammar ? sec("grammar", "Grammar") : ""}
          ${sec("practice", "Practice", quizOpen)}
          <div class="dg-credit">Translated by ${f.engine === "mymemory" ? "MyMemory" : f.engine === "chrome" ? "Chrome's built-in translator" : "Google Translate"} · Pronunciation guide is approximate</div>
        </div>`;

      const $ = (s) => main.querySelector(s);
      $(".dg-speak").onclick = () => L.speak(f.word, lang);
      $(".dv-slow").onclick = () => slow(f.word, lang);
      if ($(".dg-ex-speak")) $(".dg-ex-speak").onclick = () => L.speak(f.example, lang);
      $(".dv-expand").onclick = () => shell.expand();
      if ($(".dv-back")) $(".dv-back").onclick = () => showHome();
      $(".dv-copy").onclick = async () => {
        const ok = await copyText(shown);
        const b = $(".dv-copy");
        b.textContent = ok ? "✓" : "!";
        b.title = ok ? "Copied" : "Copy failed";
        setTimeout(() => { if (b.isConnected) { b.textContent = "⧉"; b.title = "Copy the translation"; } }, 1600);
      };
      $(".dv-save").onclick = async (ev) => {
        let now;
        const b = ev.currentTarget;
        await shell.update((s) => { now = S.toggleSaved(s, { en: f.en, lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); });
        b.classList.toggle("is-on", now);
        b.setAttribute("aria-pressed", String(now));
        b.textContent = now ? "★ Saved" : "☆ Save";
        if (now) SND.play("tick");
        shell.owl(now ? "snack" : "shrug", now ? "Saved. I'll keep it safe, right next to my bananas 🍌" : "Removed. It had a good run.", 1800);
      };

      // Sections fill in the first time they're opened.
      const loaders = { examples: (b) => moreExamples(f, b, exs), related: (b) => vocab(f, sentence, b, relWords),
        grammar: (b) => grammar(f, b, forms), practice: (b) => quiz(f, b) };
      main.querySelectorAll(".dv-sec").forEach((d) => {
        const load = () => { if (d.dataset.loaded) return; d.dataset.loaded = "1"; loaders[d.dataset.sec](d.querySelector(".dv-sec-body")); };
        d.addEventListener("toggle", () => { if (d.open) load(); });
        // On phones, opening a section from the small preview expands the sheet.
        d.querySelector("summary").addEventListener("click", () => { if (!d.open && shell.layout() === "mobile") shell.expand(); });
        if (d.open) load();
      });
    }

    function grammar(f, box, forms) {
      const LN = LG.LANGS[f.lang].name;
      const rows = [];
      if (f.pos) rows.push(`<div class="dv-g"><span>Part of speech</span><b>${esc(f.pos)}</b></div>`);
      if (forms) rows.push(`<div class="dv-g"><span>Forms</span><b lang="fr">${forms.map(esc).join(" · ")}</b><small>masculine · feminine · plural</small></div>`);
      if (f.alts && f.alts.length) rows.push(`<div class="dv-g"><span>Also in ${esc(LN)}</span><div>${f.alts.map((a) => `<button class="dg-alt" title="Listen">${esc(a)}</button>`).join("")}</div></div>`);
      for (const d of (f.dict || []).slice(f.pos ? 1 : 0, 3)) if (d.terms && d.terms.length) rows.push(`<div class="dv-g"><span>As ${esc(d.pos || "other")}</span><b>${d.terms.slice(0, 4).map(esc).join(", ")}</b></div>`);
      box.innerHTML = rows.join("") || `<p class="dv-empty">No grammar notes for this one.</p>`;
      box.querySelectorAll(".dg-alt").forEach((b) => (b.onclick = () => L.speak(b.textContent, f.lang)));
    }

    function slow(text, lang) {
      if (!("speechSynthesis" in self)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LG.LANGS[lang].tts;
      u.rate = 0.55;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }

    async function moreExamples(f, box, exs) {
      box.innerHTML = `<div class="dg-skel"><i></i><i></i></div>`;
      const r = await Q.send({ type: "translateMany", lines: exs, tl: f.lang, sl: "en" });
      if (focus !== f || !box.isConnected) return;
      if (!r || !r.ok) { box.innerHTML = `<p class="dv-empty">Couldn't load more examples.</p>`; return; }
      box.innerHTML = exs.map((e, i) => r.items[i]
        ? `<div class="dv-ex"><button class="dg-ex-speak" title="Listen" aria-label="Listen">🔊</button><div><div lang="${esc(f.lang)}">${esc(r.items[i])}</div><div class="en">${esc(e)}</div></div></div>` : "").join("");
      box.querySelectorAll(".dv-ex").forEach((row, i) => { const b = row.querySelector("button"); b.onclick = () => L.speak(r.items[i], f.lang); });
    }

    // Useful words for sentences, related vocabulary for single words.
    async function vocab(f, sentence, box, words) {
      box.innerHTML = `<div class="dg-skel"><i></i><i></i></div>`;
      const r = await Q.send({ type: "translateMany", lines: words, tl: f.lang, sl: sentence ? f.src || "auto" : "en" });
      if (focus !== f || !box.isConnected) return;
      if (!r || !r.ok) { box.innerHTML = `<p class="dv-empty">Couldn't load related words.</p>`; return; }
      box.innerHTML = "";
      const list = el("div", "dg-vocab-list");
      words.forEach((w, i) => {
        if (!r.items[i]) return;
        const row = el("button", "dg-vocab-row", `<span class="w">${esc(r.items[i])}</span><span class="en">${esc(w)}</span><span class="go">›</span>`);
        row.title = `Learn “${w}”`;
        row.onclick = () => openWord(w);
        list.append(row);
      });
      box.append(list);
    }

    function openWord(w) {
      const idx = query ? LG.tokens(query).findIndex((t) => t.toLowerCase() === w.toLowerCase()) : -1;
      if (idx >= 0) { selection = { a: idx, b: idx }; custom = null; } else { custom = w; selection = null; }
      renderPicker();
      shell.scrollTop();
      show(w);
    }
    shell.onOpenWord = openWord;

    async function quiz(f, box) {
      const st = shell.state, c = st.settings;
      box.innerHTML = `<div class="dg-skel"><i></i><i></i><i></i></div>`;
      const extra = st.history.filter((h) => h.lang === f.lang);
      const pool = await Q.distractors(f, f.lang, S.level(st, f.lang), extra);
      if (focus !== f || !box.isConnected) return;
      if (pool.length < 3) { box.innerHTML = `<p class="dv-empty">Not enough words for a quiz yet. Try another word.</p>`; return; }
      box.innerHTML = "";
      const card = el("div");
      const lessonBtn = el("button", "dg-btn dg-btn-ghost dg-btn-grow dv-start", "Quick lesson · 20 sec");
      box.append(card, lessonBtn);
      self.DUOOGLE_QUESTIONS.mount(card, {
        f, pool, lang: f.lang, level: S.level(st, f.lang), owl: shell.owl,
        types: c.questionTypes, session: c.questionsPerSession,
        onResult: (ok, xp, _first, type) => shell.update((s) => {
          S.recordAnswer(s, f.lang, f.en, ok);
          S.recordQuiz(s, type, ok);
          if (xp) S.completeLesson(s, xp);
        }),
      });
      lessonBtn.onclick = () => {
        const lang = f.lang;
        shell.expand();
        L.run(main, {
          lesson: Q.buildLesson(f, pool, lang), lang, owl: shell.owl,
          onAnswer: (cc, ok) => shell.update((s) => S.recordAnswer(s, lang, cc.en, ok)),
          onDone: async ({ xp }) => {
            const before = shell.state.today.xp;
            await shell.update((s) => S.completeLesson(s, xp));
            const now = shell.state;
            if (before < now.dailyGoal && now.today.xp >= now.dailyGoal) {
              setTimeout(() => SND.play("celebrate"), 1200);
              setTimeout(() => shell.owl("celebrate", `Daily goal done! 🔥 ${now.streak} day streak. Duo who?`), 1200);
            }
          },
          onExit: () => render(f),
        });
      };
    }

    return {
      show, showHome, setHome, setQuery, renderPicker,
      refresh: () => (current ? show(current, { force: true }) : showHome()),
      get current() { return current; }, get focus() { return focus; },
    };
  }

  self.DUOOGLE_VIEW = { create, copyText };
})();
