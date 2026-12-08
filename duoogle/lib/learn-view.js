// The Duoogle learning view, shared by every site and every screen size.
// Renders into shell.body: translation → pronunciation → example first (the "preview"),
// then the rest (meanings, related vocabulary, quiz card, mini lesson), which the mobile
// preview sheet hides until the user expands it.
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
      const f = await T.translate(text, lang);
      if (my !== token) return;
      if (!f) {
        shell.owl("sad", "Hmm, I couldn't reach the translator. Check your connection and try again.");
        main.innerHTML = `<div class="dv-original">${esc(text)}</div>`;
        const retry = el("button", "dg-btn", "Try again");
        retry.onclick = () => show(text, { force: true });
        main.append(retry);
        return;
      }
      focus = f;
      await shell.update((s) => S.addHistory(s, f));
      render(f);
    }

    function render(f) {
      const lang = f.lang, LN = LG.LANGS[lang].name;
      const sentence = LG.tokens(f.en).length >= 4 || LG.tokens(f.word).length >= 4;
      const saved = S.isSaved(shell.state, lang, f.en);
      const shown = f.reversed ? f.en : f.word, from = f.reversed ? f.word : f.en;
      const srcName = f.reversed ? LN : LG.SOURCE_NAMES[f.src] || LG.SOURCE_NAMES[base(f.src)] || "Original";
      const isTranslit = !/[a-z]/i.test(f.word);
      shell.owl("surprised", f.reversed ? `That's ${LN}! “${esc(f.word)}” means “${esc(f.en)}”.`
        : f.same ? `“${esc(f.en)}” is the same word in ${LN}! Tap 🔊 to hear it.`
        : sentence ? `Here it is in ${LN}. I picked out some useful words too!`
        : `“${esc(f.en)}” in ${LN} is “${esc(f.word)}”. Say it with me!`, 1400);

      main.innerHTML = `
        ${homeFn && opts.backLabel ? `<button class="dv-link dv-back">← ${esc(opts.backLabel || "Back")}</button>` : ""}
        <div class="dv-from">${esc(srcName)} → ${esc(f.reversed ? "English" : LN)}</div>
        <div class="dv-original">${esc(from)}</div>
        <div class="dg-word-row">
          <button class="dg-speak" title="Listen" aria-label="Listen to the ${esc(LN)} pronunciation">🔊</button>
          <div class="dg-word-wrap">
            <div class="dg-word ${sentence ? "dg-word-sentence" : ""}" lang="${esc(f.reversed ? "en" : lang)}">${esc(shown)}</div>
            ${f.pron ? `<div class="dg-pron">${isTranslit ? "Pronunciation" : "Sounds like"}: <b>${esc(f.pron)}</b></div>` : ""}
          </div>
        </div>
        <div class="dv-actions">
          <button class="dg-btn dg-btn-ghost dv-save ${saved ? "is-on" : ""}" aria-pressed="${saved}">${saved ? "★ Saved" : "☆ Save"}</button>
          <button class="dg-btn dg-btn-ghost dv-copy" title="Copy the translation">⧉ Copy</button>
          <button class="dg-btn dg-btn-ghost dv-slow" title="Listen slowly">🐢 Slow</button>
        </div>
        ${f.example ? `<div class="dg-example"><button class="dg-ex-speak" title="Listen" aria-label="Listen to the example">🔊</button><div lang="${esc(lang)}">${hi(f.example, f.word)}<div class="en">${esc(f.exampleEn)}</div></div></div>` : ""}
        <button class="dg-btn dv-expand">Quiz, examples &amp; more ▴</button>
        <div class="dv-more">
          ${f.alts && f.alts.length ? `<div class="dg-alts">${f.pos ? `<span class="dg-pos">${esc(f.pos)}</span>` : ""}Also: ${f.alts.map((a) => `<button class="dg-alt">${esc(a)}</button>`).join("")}</div>` : f.pos ? `<div class="dg-alts"><span class="dg-pos">${esc(f.pos)}</span></div>` : ""}
          <div class="dv-examples"></div>
          <div class="dv-vocab"></div>
          <div class="dg-quick"></div>
          <button class="dg-btn dg-btn-grow dv-start" disabled>Practice · 20 sec</button>
          <div class="dg-credit">Translated by ${f.engine === "mymemory" ? "MyMemory" : f.engine === "chrome" ? "Chrome's built-in translator" : "Google Translate"} · Pronunciation guide is approximate</div>
        </div>`;

      const $ = (s) => main.querySelector(s);
      $(".dg-speak").onclick = () => L.speak(f.word, lang);
      $(".dv-slow").onclick = () => slow(f.word, lang);
      if ($(".dg-ex-speak")) $(".dg-ex-speak").onclick = () => L.speak(f.example, lang);
      main.querySelectorAll(".dg-alt").forEach((b) => (b.onclick = () => L.speak(b.textContent, lang)));
      $(".dv-expand").onclick = () => shell.expand();
      if ($(".dv-back")) $(".dv-back").onclick = () => showHome();
      $(".dv-copy").onclick = async () => {
        const ok = await copyText(shown);
        $(".dv-copy").textContent = ok ? "✓ Copied" : "Copy failed";
        setTimeout(() => { const b = $(".dv-copy"); if (b) b.textContent = "⧉ Copy"; }, 1600);
      };
      $(".dv-save").onclick = async (ev) => {
        let now;
        await shell.update((s) => { now = S.toggleSaved(s, { en: f.en, lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); });
        ev.target.classList.toggle("is-on", now);
        ev.target.setAttribute("aria-pressed", String(now));
        ev.target.textContent = now ? "★ Saved" : "☆ Save";
        if (now) SND.play("tick");
        shell.owl(now ? "snack" : "idle", now ? "Saved to your word list! 🍌 It's on all your devices now." : "Removed from your word list.", 1800);
      };
      moreExamples(f);
      vocab(f, sentence);
      quiz(f);
    }

    function slow(text, lang) {
      if (!("speechSynthesis" in self)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LG.LANGS[lang].tts;
      u.rate = 0.55;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }

    async function moreExamples(f) {
      const exs = (f.examplesEn || []).filter((e) => e.toLowerCase() !== (f.exampleEn || "").toLowerCase().replace(/\.$/, "")).slice(0, 2);
      if (!exs.length) return;
      const r = await Q.send({ type: "translateMany", lines: exs, tl: f.lang, sl: "en" });
      const box = main.querySelector(".dv-examples");
      if (!r || !r.ok || focus !== f || !box) return;
      box.innerHTML = `<div class="dg-section">More examples</div>` + exs.map((e, i) => r.items[i]
        ? `<div class="dv-ex"><div lang="${esc(f.lang)}">${esc(r.items[i])}</div><div class="en">${esc(e)}</div></div>` : "").join("");
    }

    // Useful words for sentences, related vocabulary for single words.
    async function vocab(f, sentence) {
      const words = sentence ? LG.keyWords(f.en, 5) : self.DUOOGLE_QUESTIONS.relatedWords(f.en, 4);
      if (!words.length) return;
      const r = await Q.send({ type: "translateMany", lines: words, tl: f.lang, sl: sentence ? f.src || "auto" : "en" });
      const box = main.querySelector(".dv-vocab");
      if (!r || !r.ok || focus !== f || !box) return;
      box.innerHTML = `<div class="dg-section">${sentence ? "Useful words" : "Related vocabulary"}</div>`;
      const list = el("div", "dg-vocab-list");
      words.forEach((w, i) => {
        if (!r.items[i]) return;
        const row = el("button", "dg-vocab-row", `<span class="w">${esc(r.items[i])}</span><span class="en">${esc(w)}</span><span class="go">›</span>`);
        row.title = `Learn “${w}”`;
        row.onclick = () => {
          const idx = query ? LG.tokens(query).findIndex((t) => t.toLowerCase() === w.toLowerCase()) : -1;
          if (idx >= 0) { selection = { a: idx, b: idx }; custom = null; } else { custom = w; selection = null; }
          renderPicker();
          shell.scrollTop();
          show(w);
        };
        list.append(row);
      });
      box.append(list);
    }

    async function quiz(f) {
      const st = shell.state;
      const extra = st.history.filter((h) => h.lang === f.lang);
      const pool = await Q.distractors(f, f.lang, S.level(st, f.lang), extra);
      const quick = main.querySelector(".dg-quick");
      if (focus !== f || pool.length < 3 || !quick) return;
      quick.innerHTML = `<div class="dg-section">Quick challenge</div>`;
      const box = el("div");
      quick.append(box);
      self.DUOOGLE_QUESTIONS.mount(box, {
        f, pool, lang: f.lang, level: S.level(st, f.lang), owl: shell.owl,
        onResult: (ok, xp, _first, type) => shell.update((s) => {
          S.recordAnswer(s, f.lang, f.en, ok);
          S.recordQuiz(s, type, ok);
          if (xp) S.completeLesson(s, xp);
        }),
      });
      const start = main.querySelector(".dv-start");
      start.disabled = false;
      start.onclick = () => {
        const lang = f.lang;
        shell.expand();
        L.run(main, {
          lesson: Q.buildLesson(f, pool, lang), lang, owl: shell.owl,
          onAnswer: (c, ok) => shell.update((s) => S.recordAnswer(s, lang, c.en, ok)),
          onDone: async ({ xp }) => {
            const before = shell.state.today.xp;
            await shell.update((s) => S.completeLesson(s, xp));
            const now = shell.state;
            if (before < now.dailyGoal && now.today.xp >= now.dailyGoal) {
              setTimeout(() => SND.play("celebrate"), 1200);
              setTimeout(() => shell.owl("celebrate", `Daily goal reached! 🔥 ${now.streak} day streak!`), 1200);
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
