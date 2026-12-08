// Shared translation logic used by the Google Search card and the Google Docs pop-up.
(function () {
  const LG = self.DUOOGLE_LANG, Q = self.DUOOGLE_QUIZ;
  const base = (code) => (code || "").split("-")[0].toLowerCase();
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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

  // o: { autoDetect (default true): spot text already in the learning language and explain it instead,
  //      native: the learner's language for those explanations (default English) }
  async function translateText(text, lang, o = {}) {
    let r = await Q.send({ type: "translate", text, tl: lang });
    if (!r || !r.ok) r = await chromeTranslate(text, lang);
    if (!r || !r.ok) return null;
    const terms = (r.dict || []).flatMap((d) => d.terms);
    let f;
    // Single words are sometimes mis-detected (e.g. "mariposa" read as English and returned unchanged).
    const unchanged = r.text.trim().toLowerCase() === text.trim().toLowerCase();
    let back = null;
    if (o.autoDetect !== false && (base(r.src) === base(lang) || unchanged) && base(lang) !== "en") {
      back = await Q.send({ type: "translate", text, tl: "en", sl: lang });
      if (back && back.ok && back.text.trim().toLowerCase() === text.trim().toLowerCase()) back = null; // same word in both
    }
    if (back && back.ok) {
      // The search is already in the learning language: show its English meaning instead.
      f = { en: back.text, word: text, lang, src: lang, reversed: true, engine: back.engine,
        pron: pronFor(text, lang, back.srcTranslit && !/[ˈˌ]/.test(back.srcTranslit) ? back.srcTranslit : ""),
        pos: (back.dict[0] || {}).pos || "", alts: [] };
      if (o.native && base(o.native) !== "en" && base(o.native) !== base(lang)) {
        const m = await Q.send({ type: "translate", text, tl: o.native, sl: lang });
        if (m && m.ok) f.meaning = m.text;
      }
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
    f.dict = r.dict || [];
    f.examplesEn = (r.examples || []).filter((e) => e.split(/\s+/).length >= 2).slice(0, 4);
    return f;
  }


  self.DUOOGLE_TRANSLATOR = { translate: translateText, base };
})();
