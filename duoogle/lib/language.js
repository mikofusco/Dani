// Languages, pronunciation guides and vocabulary helpers.
(function () {
  const LANGS = {
    es: { name: "Spanish", flag: "🇪🇸", tts: "es-ES" },
    fr: { name: "French", flag: "🇫🇷", tts: "fr-FR" },
    de: { name: "German", flag: "🇩🇪", tts: "de-DE" },
    it: { name: "Italian", flag: "🇮🇹", tts: "it-IT" },
    pt: { name: "Portuguese", flag: "🇧🇷", tts: "pt-BR" },
    ja: { name: "Japanese", flag: "🇯🇵", tts: "ja-JP" },
    ko: { name: "Korean", flag: "🇰🇷", tts: "ko-KR" },
    "zh-CN": { name: "Chinese", flag: "🇨🇳", tts: "zh-CN" },
    ru: { name: "Russian", flag: "🇷🇺", tts: "ru-RU" },
    ar: { name: "Arabic", flag: "🇸🇦", tts: "ar-SA" },
    hi: { name: "Hindi", flag: "🇮🇳", tts: "hi-IN" },
    nl: { name: "Dutch", flag: "🇳🇱", tts: "nl-NL" },
    sv: { name: "Swedish", flag: "🇸🇪", tts: "sv-SE" },
    tr: { name: "Turkish", flag: "🇹🇷", tts: "tr-TR" },
    pl: { name: "Polish", flag: "🇵🇱", tts: "pl-PL" },
    el: { name: "Greek", flag: "🇬🇷", tts: "el-GR" },
    he: { name: "Hebrew", flag: "🇮🇱", tts: "he-IL" },
    vi: { name: "Vietnamese", flag: "🇻🇳", tts: "vi-VN" },
  };
  const SOURCE_NAMES = { en: "English", ...Object.fromEntries(Object.entries(LANGS).map(([k, v]) => [k, v.name])), zh: "Chinese", "zh-TW": "Chinese" };

  // --- "Sounds like" respelling for languages written in the Latin alphabet (approximate). ---
  const V = 1, C = 0;
  const RULES = {
    es: [
      [/ll/, "y", C], [/ñ/, "ny", C], [/qu(?=[eiéí])/, "k", C], [/gu(?=[eiéí])/, "g", C], [/g(?=[eiéí])/, "h", C],
      [/c(?=[eiéí])/, "s", C], [/ch/, "ch", C], [/rr/, "rr", C], [/j/, "h", C], [/h/, "", C], [/z/, "s", C], [/v/, "b", C],
      [/x/, "ks", C], [/c/, "k", C], [/y$/, "ee", V],
      [/a[iy](?![aeiouáéíóú])/, "eye", V], [/e[iy](?![aeiouáéíóú])/, "ay", V], [/o[iy](?![aeiouáéíóú])/, "oy", V], [/au/, "ow", V],
      [/u[aá]/, "wah", V], [/u[eé]/, "weh", V], [/u[oó]/, "woh", V], [/i[aá]/, "yah", V], [/i[eé]/, "yeh", V], [/i[oó]/, "yoh", V],
      [/[aá]/, "ah", V], [/[eé]/, "eh", V], [/[ií]/, "ee", V], [/[oó]/, "oh", V], [/[uúü]/, "oo", V],
    ],
    it: [
      [/gli(?=[aeou])/, "ly", C], [/gl(?=i)/, "ly", C], [/gn/, "ny", C], [/sci(?=[aou])/, "sh", C], [/sc(?=[eièé])/, "sh", C],
      [/uo/, "woh", V], [/ch/, "k", C], [/gh/, "g", C], [/ci(?=[aou])/, "ch", C], [/gi(?=[aou])/, "j", C], [/c(?=[eièé])/, "ch", C],
      [/g(?=[eièé])/, "j", C], [/z/, "ts", C], [/h/, "", C], [/qu/, "kw", C], [/c/, "k", C],
      [/[aà]/, "ah", V], [/[eèé]/, "eh", V], [/[iì]/, "ee", V], [/[oòó]/, "oh", V], [/[uù]/, "oo", V],
    ],
    pt: [
      [/lh/, "ly", C], [/nh/, "ny", C], [/ch/, "sh", C], [/ç/, "s", C], [/qu(?=[eiéí])/, "k", C], [/gu(?=[eiéí])/, "g", C],
      [/g(?=[eiéí])/, "zh", C], [/j/, "zh", C], [/c(?=[eiéí])/, "s", C], [/rr/, "h", C], [/^r/, "h", C], [/ss/, "s", C],
      [/(?<=[aeiouáéíóúâêôãõ])s(?=[aeiouáéíóúâêôãõ])/, "z", C], [/h/, "", C], [/x/, "sh", C], [/l$/, "w", C], [/c/, "k", C],
      [/t(?=(?:i|e$|es$))/, "ch", C], [/d(?=(?:i|e$|es$))/, "j", C],
      [/ões/, "oynss", V], [/ão/, "own", V], [/ãe/, "ayn", V], [/ã/, "ahn", V], [/em$/, "ayn", V],
      [/ou/, "oh", V], [/ei/, "ay", V], [/ai/, "eye", V], [/o(?=s?$)/, "oo", V], [/e(?=s?$)/, "ee", V],
      [/[aáâ]/, "ah", V], [/[eéê]/, "eh", V], [/[ií]/, "ee", V], [/[oóô]/, "oh", V], [/[uú]/, "oo", V],
    ],
    de: [
      [/tsch/, "ch", C], [/sch/, "sh", C], [/^st/, "sht", C], [/^sp/, "shp", C], [/chs/, "ks", C], [/ch/, "kh", C], [/ck/, "k", C],
      [/ß/, "s", C], [/tz/, "ts", C], [/z/, "ts", C], [/w/, "v", C], [/v/, "f", C], [/j/, "y", C], [/qu/, "kv", C],
      [/^s(?=[aeiouäöü])/, "z", C], [/d$/, "t", C], [/b$/, "p", C], [/g$/, "k", C],
      [/ie/, "ee", V], [/ei/, "eye", V], [/(?:eu|äu)/, "oy", V], [/au/, "ow", V], [/ä/, "eh", V], [/ö/, "ur", V], [/[üy]/, "ue", V],
      [/(?:aa|ah)/, "ah", V], [/(?:ee|eh)/, "ay", V], [/(?:oo|oh)/, "oh", V], [/uh/, "oo", V], [/ih/, "ee", V],
      [/er$/, "er", V], [/e$/, "uh", V], [/a/, "ah", V], [/e/, "eh", V], [/i/, "i", V], [/o/, "oh", V], [/u/, "oo", V],
    ],
    fr: [
      [/eaux?/, "oh", V], [/aux?$/, "oh", V], [/au/, "oh", V], [/oi/, "wah", V], [/où|ou/, "oo", V], [/(?:ai|ei)/, "eh", V],
      [/(?:eu|œu)/, "uh", V], [/(?:ain|ein|in|im|un)(?![aeiouyéènm])/, "an", V], [/(?:an|am|en|em)(?![aeiouyéènm])/, "ahn", V],
      [/(?:on|om)(?![aeiouyéènm])/, "ohn", V], [/(?:er|ez|et)$/, "ay", V], [/é/, "ay", V], [/[èêë]/, "eh", V],
      [/es$/, "", C], [/e$/, "", C], [/ent$/, "", C], [/ch/, "sh", C], [/gn/, "ny", C], [/qu/, "k", C], [/ph/, "f", C], [/th/, "t", C],
      [/œ/, "uh", V], [/ç/, "s", C], [/c(?=[eiyéè])/, "s", C], [/c/, "k", C], [/g(?=[eiyéè])/, "zh", C], [/j/, "zh", C], [/h/, "", C], [/'/, "", C],
      [/[stdxzp]$/, "", C], [/(?<=[aeiou])s(?=[aeiou])/, "z", C],
      [/e/, "uh", V], [/[aàâ]/, "ah", V], [/[iîy]/, "ee", V], [/[oô]/, "oh", V], [/[uû]/, "ew", V],
    ],
  };
  const VOWELS = /[aeiouyáéíóúàèìòùâêîôûäöüãõœ]/;

  function soundsLike(text, lang) {
    const rules = RULES[lang];
    if (!rules) return "";
    return text.toLowerCase().split(/\s+/).map((word) => {
      word = word.replace(/[¡!¿?.,;:"()]/g, "");
      if (lang === "it") word = word.replace(/([bdfglmnprstvz])\1/g, "$1");
      if (lang === "fr") word = word.replace(/^([a-z]{1,2})e$/, "$1œ");
      const units = [];
      let i = 0;
      while (i < word.length) {
        let hit = null;
        for (const [re, s, v] of rules) {
          const r = new RegExp(re.source, "y");
          r.lastIndex = i;
          // Anchors (^, $) are relative to the word.
          const m = r.exec(word);
          if (m && m[0].length) { hit = { s, v, n: m[0].length }; break; }
        }
        if (!hit) hit = { s: word[i], v: VOWELS.test(word[i]) ? V : C, n: 1 };
        if (hit.s) units.push(hit);
        i += hit.n;
      }
      // Split into syllables: hyphen between vowel sounds (V-CV, VC-CV).
      let out = "";
      for (let k = 0; k < units.length; k++) {
        out += units[k].s;
        if (units[k].v !== V) continue;
        let j = k + 1, cons = 0;
        while (j < units.length && units[j].v !== V) { cons++; j++; }
        if (j >= units.length) continue;
        if (cons === 0) out += "-";
        else if (cons === 1) { out += "-"; }
        else { out += units[k + 1].s + "-"; k++; }
      }
      return out;
    }).join(" ");
  }

  // --- Vocabulary helpers ---
  const STOP = new Set(("a an the and or but if of to in on at by for with from up down out over under about into onto " +
    "is are was were be been being am do does did done have has had having i me my mine you your yours he him his she her " +
    "it its we us our they them their this that these those what which who whom whose when where why how not no yes so " +
    "than too very can could will would shall should may might must just also there here near best top vs versus " +
    "get got go going make made s t don't isn't it's i'm im").split(" "));

  function tokens(text) {
    return text.split(/\s+/).map((t) => t.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "")).filter(Boolean);
  }

  function keyWords(text, max = 5) {
    const seen = new Set();
    return tokens(text)
      .filter((t) => !STOP.has(t.toLowerCase()) && t.length > 2 && !/^\d+$/.test(t))
      .filter((t) => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))
      .sort((a, b) => b.length - a.length)
      .slice(0, max);
  }

  // Everyday words, used as wrong-answer choices in quizzes (translated on the fly into any language).
  const COMMON = {
    noun: ["house", "car", "dog", "book", "water", "city", "friend", "tree", "school", "chair", "window", "music", "money", "door",
      "bread", "river", "mountain", "street", "teacher", "garden", "kitchen", "flower", "train", "beach", "apple", "computer"],
    verb: ["run", "eat", "sleep", "read", "write", "speak", "open", "buy", "sing", "swim", "drive", "cook", "learn", "walk", "play", "listen"],
    adjective: ["big", "small", "happy", "cold", "hot", "fast", "new", "old", "beautiful", "easy", "strong", "quiet", "expensive", "tired"],
    phrase: ["thank you", "see you later", "how are you", "good night", "excuse me", "I'm hungry", "nice to meet you",
      "what time is it", "I don't understand", "where is the station", "have a nice day", "let's go"],
    sentence: ["Where is the nearest train station?", "I would like a cup of coffee.", "The weather is nice today.",
      "Can you help me, please?", "My brother lives in a big city.", "We are going to the beach tomorrow.",
      "I don't understand the question.", "How much does this cost?"],
  };

  function commonFor(source, pos) {
    const n = tokens(source).length;
    const kind = n >= 4 ? "sentence" : n >= 2 ? "phrase" : ({ noun: "noun", verb: "verb", adjective: "adjective" }[pos] || null);
    const list = kind ? COMMON[kind] : [...COMMON.noun, ...COMMON.verb, ...COMMON.adjective];
    return list.filter((w) => w.toLowerCase() !== source.toLowerCase());
  }

  // --- Understanding the search ---
  // Finds the word or phrase the user actually wants, e.g. "how do you say cat in french" -> "cat" (French).
  const NAME_TO_CODE = {};
  for (const [code, l] of Object.entries(LANGS)) NAME_TO_CODE[l.name.toLowerCase()] = code;
  Object.assign(NAME_TO_CODE, { mandarin: "zh-CN", "brazilian portuguese": "pt", farsi: null, english: "en",
    español: "es", espanol: "es", français: "fr", francais: "fr", deutsch: "de", italiano: "it", português: "pt", portugues: "pt",
    "日本語": "ja", "한국어": "ko", "中文": "zh-CN" });
  const LANG_RE = Object.keys(NAME_TO_CODE).sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

  function parseQuery(raw) {
    let q = raw
      .replace(/\b(?:site|filetype|inurl|intitle|intext|related|before|after):\S+/gi, " ")
      .replace(/(^|\s)-\S+/g, " ")
      .replace(/["“”]/g, "")
      .replace(/\s+/g, " ").trim();
    let lang = null;
    const take = (m, group, langGroup) => {
      if (!m) return false;
      if (langGroup && m[langGroup]) lang = NAME_TO_CODE[m[langGroup].toLowerCase()] || null;
      q = m[group].trim();
      return true;
    };
    const L = `(${LANG_RE})`;
    const patterns = [
      [new RegExp(`^(?:how (?:do|would|to) (?:you |i )?say|how is|what is|what's|whats)\\s+(.+?)\\s+in\\s+${L}\\??$`, "i"), 1, 2],
      [new RegExp(`^translate\\s+(.+?)\\s+(?:to|into|in)\\s+${L}$`, "i"), 1, 2],
      [new RegExp(`^(.+?)\\s+(?:in|to|into)\\s+${L}(?:\\s+translation)?$`, "i"), 1, 2],
      [new RegExp(`^${L}\\s+(?:word|translation)\\s+for\\s+(.+)$`, "i"), 2, 1],
      [/^(?:define|definition of|meaning of|translate|synonyms? (?:of|for)|pronounce|how to pronounce|how to spell|spell)\s+(.+)$/i, 1],
      [/^what (?:does|do|is)\s+(.+?)\s+mean\??$/i, 1],
      [/^(.+?)\s+(?:meaning|definition|define|translation|translate|synonyms?|pronunciation)$/i, 1],
    ];
    for (const [re, g, lg] of patterns) if (take(q.match(re), g, lg)) break;
    q = q.replace(/^[\s?!.,;:]+|[\s?!.,;:]+$/g, "").slice(0, 250).trim();
    if (lang === "en") lang = null;
    return { text: q || raw.trim().slice(0, 250), lang };
  }

  self.DUOOGLE_LANG = { LANGS, SOURCE_NAMES, soundsLike, tokens, keyWords, commonFor, parseQuery };
})();
