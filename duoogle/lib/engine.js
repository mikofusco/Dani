// Word lookup, explanations and lesson generation.
(function () {
  const VOCAB = self.DUOOGLE_VOCAB;
  const LANGS = {
    es: { name: "Spanish", flag: "🇪🇸", tts: "es-ES" },
    fr: { name: "French", flag: "🇫🇷", tts: "fr-FR" },
    de: { name: "German", flag: "🇩🇪", tts: "de-DE" },
    it: { name: "Italian", flag: "🇮🇹", tts: "it-IT" },
    pt: { name: "Portuguese", flag: "🇧🇷", tts: "pt-BR" },
  };
  const byEn = new Map(VOCAB.entries.map((e) => [e.en, e]));

  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // Turn a vocab entry into a "card" for one language.
  function card(entry, lang) {
    const [word, article, pron, example] = entry.t[lang];
    return { en: entry.en, cat: entry.cat, level: entry.level, word, article, pron, example, exampleEn: entry.exampleEn, lang };
  }

  function display(c) {
    if (!c.article) return c.word;
    return c.article.endsWith("'") ? c.article + c.word : `${c.article} ${c.word}`;
  }

  // Short grammar note shown under the word.
  function explain(c) {
    const g = {
      el: "masculine", la: "feminine", las: "feminine plural", le: "masculine", les: "plural",
      der: "masculine", die: "feminine", das: "neuter", il: "masculine", i: "masculine plural",
      o: "masculine", a: "feminine", as: "feminine plural",
    };
    const LN = LANGS[c.lang].name;
    if (c.cat === "verbs") return `Verb (infinitive). In ${LN}, this is the dictionary form you'll conjugate.`;
    if (c.cat === "adjectives") return `Adjective. In ${LN}, it can change its ending to match the noun.`;
    if (!c.article) return `Everyday expression you'll hear all the time in ${LN}.`;
    if (c.article.endsWith("'")) return `Noun. “${c.article}” is used because the word starts with a vowel sound.`;
    let note = `Noun · ${g[c.article] || "noun"} (“${c.article}”).`;
    if (c.lang === "de") note += " German nouns are always capitalized.";
    return note;
  }

  function stems(tok) {
    const out = [tok];
    if (tok.endsWith("ies")) out.push(tok.slice(0, -3) + "y");
    if (tok.endsWith("es")) out.push(tok.slice(0, -2));
    if (tok.endsWith("s")) out.push(tok.slice(0, -1));
    if (tok.endsWith("ing")) out.push(tok.slice(0, -3), tok.slice(0, -3) + "e");
    return out;
  }

  // Find vocabulary words in a search query (English, or already in a target language).
  function findMatches(query) {
    const q = fold(query).replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
    if (!q) return [];
    const found = [];
    const add = (en) => { if (en && byEn.has(en) && !found.includes(en)) found.push(en); };
    for (const e of VOCAB.entries) if (e.en.includes(" ") && ` ${q} `.includes(` ${e.en} `)) add(e.en);
    const tokens = q.split(" ");
    for (const tok of tokens) {
      for (const s of stems(tok)) {
        if (byEn.has(s)) { add(s); break; }
        if (VOCAB.aliases[s]) { add(VOCAB.aliases[s]); break; }
      }
    }
    // Reverse lookup: the user searched a foreign word, e.g. "manzana".
    if (!found.length) {
      for (const e of VOCAB.entries) {
        for (const lang of Object.keys(e.t)) {
          if (tokens.includes(fold(e.t[lang][0]))) { add(e.en); break; }
        }
      }
    }
    return found;
  }

  function related(c, n = 4) {
    return shuffle(VOCAB.entries.filter((e) => e.cat === c.cat && e.en !== c.en)).slice(0, n).map((e) => card(e, c.lang));
  }

  function wordOfTheMoment(lang, level) {
    const pool = VOCAB.entries.filter((e) => e.level <= level);
    return card(pick(pool), lang);
  }

  // Choose distractors: harder (same category) as the learner levels up.
  function distractors(focus, lang, level, n) {
    const others = VOCAB.entries.filter((e) => e.en !== focus.en && e.t[lang][0] !== focus.word);
    const same = shuffle(others.filter((e) => e.cat === focus.cat));
    const rest = shuffle(others.filter((e) => e.cat !== focus.cat));
    const ordered = level >= 2 ? [...same, ...rest] : [...rest, ...same];
    const out = [];
    for (const e of ordered) {
      const c = card(e, lang);
      if (!out.some((o) => o.word === c.word)) out.push(c);
      if (out.length === n) break;
    }
    return out;
  }

  function blankSentence(c) {
    const idx = fold(c.example).indexOf(fold(c.word));
    if (idx < 0) return null;
    return { before: c.example.slice(0, idx), after: c.example.slice(idx + c.word.length) };
  }

  // Build a 3-question mini lesson (~20 seconds) around a focus card.
  // stats lets us prefer words the learner has missed before.
  function buildLesson(focus, lang, level, stats = {}) {
    const weak = VOCAB.entries
      .filter((e) => e.level <= level && e.en !== focus.en)
      .map((e) => ({ e, s: stats[`${lang}:${e.en}`] || { c: 0, w: 0 } }))
      .sort((a, b) => (b.s.w - b.s.c) - (a.s.w - a.s.c) || Math.random() - 0.5)
      .map((x) => card(x.e, lang));

    const qs = [];
    // 1. Multiple choice: pick the translation.
    qs.push({
      type: "choice", focus,
      prompt: `Which of these means “${focus.en}”?`,
      options: shuffle([focus, ...distractors(focus, lang, level, 3)]).map((c) => ({ label: display(c), correct: c.word === focus.word, card: c })),
    });

    // 2. Fill in the blank (use the focus sentence if it has one, otherwise a practice word).
    const fillCard = focus.example && blankSentence(focus) ? focus : weak.find((c) => blankSentence(c));
    if (fillCard) {
      qs.push({
        type: "fill", focus: fillCard, parts: blankSentence(fillCard), hint: fillCard.exampleEn,
        prompt: "Fill in the blank",
        options: shuffle([fillCard, ...distractors(fillCard, lang, level, 2)]).map((c) => ({ label: c.word, correct: c.word === fillCard.word, card: c })),
      });
    }

    // 3. Matching pairs.
    const pairCards = [focus];
    for (const c of [...related(focus, 3), ...weak]) {
      if (pairCards.length === 4) break;
      if (!pairCards.some((p) => p.en === c.en || p.word === c.word)) pairCards.push(c);
    }
    qs.push({ type: "match", prompt: "Tap the matching pairs", pairs: pairCards, focus });
    return { lang, questions: qs };
  }

  // Lesson from saved words (popup practice).
  function practiceLesson(lang, level, stats, saved) {
    const mine = saved.filter((w) => w.lang === lang);
    const focus = mine.length ? pick(mine) : wordOfTheMoment(lang, level);
    return buildLesson(focus, lang, level, stats);
  }

  self.DUOOGLE_ENGINE = { LANGS, card, display, explain, findMatches, related, wordOfTheMoment, buildLesson, practiceLesson, byEn, shuffle, pick };
})();
