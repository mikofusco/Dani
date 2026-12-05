// Builds quizzes for ANY translated word or phrase (not just the built-in list).
(function () {
  const LG = self.DUOOGLE_LANG, E = self.DUOOGLE_ENGINE;
  const send = (msg) => new Promise((res) => {
    try { chrome.runtime.sendMessage(msg, (r) => res(chrome.runtime.lastError ? null : r)); } catch { res(null); }
  });
  const fold = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¡!¿?.,;:]/g, "").trim();

  // Wrong-answer choices: everyday words of the same kind, translated into the learner's language.
  async function distractors(focus, lang, level, extra = []) {
    const pool = [];
    const add = (c) => {
      if (!c || !c.word || !c.en) return;
      if (fold(c.word) === fold(focus.word) || fold(c.en) === fold(focus.en)) return;
      if (pool.some((p) => fold(p.word) === fold(c.word) || fold(p.en) === fold(c.en))) return;
      pool.push({ en: c.en, word: c.word, lang, pron: c.pron || "" });
    };
    const cands = E.shuffle(LG.commonFor(focus.en, level >= 2 ? focus.pos : null)).slice(0, 7);
    const r = await send({ type: "translateMany", lines: cands, tl: lang, sl: "en" });
    if (r && r.ok) cands.forEach((en, i) => add({ en, word: r.items[i] }));
    // Recent words count too, but only the same kind (word / phrase / sentence) so the answer isn't obvious.
    const kind = (t) => { const n = LG.tokens(t || "").length; return n >= 4 ? 2 : n >= 2 ? 1 : 0; };
    E.shuffle(extra).filter((c) => kind(c.en) === kind(focus.en)).forEach(add);
    // Offline fallback: built-in vocabulary.
    if (pool.length < 3 && self.DUOOGLE_VOCAB) {
      for (const e of E.shuffle(self.DUOOGLE_VOCAB.entries)) { if (e.t[lang]) add(E.card(e, lang)); if (pool.length >= 5) break; }
    }
    return pool;
  }

  function blank(sentence, word) {
    if (!sentence || !word) return null;
    const i = sentence.toLowerCase().indexOf(word.toLowerCase());
    if (i < 0) return null;
    return { before: sentence.slice(0, i), after: sentence.slice(i + word.length) };
  }

  const opt = (c, focus, label) => ({ label, correct: c === focus, card: c });

  function choiceQuestion(focus, pool, langName) {
    return {
      type: "choice", focus,
      prompt: `Which is “${focus.en}” in ${langName}?`,
      options: E.shuffle([focus, ...pool.slice(0, 3)]).map((c) => opt(c, focus, c.word)),
    };
  }

  function buildLesson(focus, pool, lang) {
    const LN = LG.LANGS[lang].name;
    const p = E.shuffle(pool);
    const qs = [choiceQuestion(focus, p, LN)];
    qs.push({
      type: "reverse", focus, audio: focus.word,
      prompt: `What does “${focus.word}” mean?`,
      options: E.shuffle([focus, ...E.shuffle(p).slice(0, 3)]).map((c) => opt(c, focus, c.en)),
    });
    const parts = blank(focus.example, focus.word);
    if (parts && p.length >= 2) {
      qs.push({
        type: "fill", focus, parts, hint: focus.exampleEn, prompt: "Fill in the blank",
        options: E.shuffle([focus, ...E.shuffle(p).slice(0, 2)]).map((c) => opt(c, focus, c.word)),
      });
    } else if (p.length >= 3) {
      qs.push({ type: "match", focus, prompt: "Tap the matching pairs", pairs: [focus, ...E.shuffle(p).slice(0, 3)] });
    }
    return { lang, questions: qs };
  }

  self.DUOOGLE_QUIZ = { send, distractors, buildLesson, choiceQuestion, blank };
})();
