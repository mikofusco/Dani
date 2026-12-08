// Dynamic question card: turns any searched or selected word into one of 15 question formats.
// Formats are shuffled, never repeat back to back, adapt to the learner's level, and fall back
// to another format when one doesn't suit the word (e.g. no known opposite).
(function () {
  const LG = self.DUOOGLE_LANG, E = self.DUOOGLE_ENGINE, Q = self.DUOOGLE_QUIZ, L = self.DUOOGLE_LESSON;
  const { el, esc } = L;
  const fold = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[¡!¿?.,;:"“”«»()]/g, "").replace(/\s+/g, " ").trim();
  const same = (a, b) => fold(a) === fold(b);
  const latin = (s) => /[a-z]/i.test(s || "") && !/[^\p{Script=Latin}\s\d\p{P}]/u.test(s);
  const nTok = (s) => LG.tokens(s || "").length;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  const TYPES = {
    translation: ["✍️", "Translation"],
    reverse: ["🔁", "Reverse translation"],
    choice: ["🔘", "Multiple choice"],
    fill: ["🧩", "Fill in the blank"],
    meaning: ["💬", "Sentence meaning"],
    match: ["🔗", "Word matching"],
    pronounce: ["🗣️", "Pronunciation"],
    listen: ["🎧", "Listen and identify"],
    spell: ["🔤", "Spelling challenge"],
    synonym: ["🤝", "Synonym challenge"],
    opposite: ["↔️", "Opposite meaning"],
    usage: ["📝", "Word usage"],
    grammar: ["📐", "Grammar challenge"],
    scenario: ["🌍", "Real-life scenario"],
    related: ["🧠", "Related vocabulary"],
  };

  // ---------- Small built-in English knowledge (translated on the fly into any language) ----------
  const ANTONYMS = {};
  ("big small|hot cold|happy sad|good bad|fast slow|new old|beautiful ugly|easy difficult|strong weak|quiet loud|" +
    "expensive cheap|open close|buy sell|day night|light dark|rich poor|young old|tall short|long short|high low|" +
    "clean dirty|full empty|early late|love hate|win lose|start finish|come go|give take|push pull|laugh cry|" +
    "wet dry|hard soft|man woman|boy girl|brother sister|father mother|morning evening|summer winter|hello goodbye|" +
    "yes no|always never|before after|inside outside|left right|first last|question answer|friend enemy|true false|" +
    "safe dangerous|near far|thick thin|fat thin|heavy light|sweet bitter|remember forget|arrive leave|up down|" +
    "pretty ugly|nice mean|cheerful sad|tired rested|sick healthy|full hungry|sunny rainy|north south|east west|" +
    "king queen|husband wife|son daughter|white black|asleep awake|alive dead|healthy sick|polite rude|warm cool")
    .split("|").forEach((p) => { const [a, b] = p.split(" "); ANTONYMS[a] = ANTONYMS[a] || b; ANTONYMS[b] = ANTONYMS[b] || a; });

  const SYNONYMS = {
    beautiful: "pretty", big: "large", small: "little", happy: "glad", fast: "quick", begin: "start", start: "begin",
    finish: "end", end: "finish", house: "home", home: "house", angry: "mad", smart: "clever", clever: "smart",
    hard: "difficult", difficult: "hard", easy: "simple", simple: "easy", sad: "unhappy", talk: "speak", speak: "talk",
    look: "watch", buy: "purchase", car: "automobile", child: "kid", kid: "child", friend: "buddy", quiet: "calm",
    calm: "quiet", tired: "sleepy", scared: "afraid", afraid: "scared", rich: "wealthy", cold: "chilly", hot: "warm",
    shop: "store", store: "shop", gift: "present", present: "gift", job: "work", work: "job", road: "street", street: "road",
    funny: "amusing", huge: "enormous", tiny: "small", pretty: "beautiful", hello: "hi", goodbye: "bye", thanks: "thank you",
    "thank you": "thanks", fix: "repair", repair: "fix", choose: "pick", pick: "choose", answer: "reply", wrong: "incorrect",
  };

  const TOPICS = {
    food: "apple bread water coffee cheese milk rice egg chicken soup pizza fruit banana tea sugar salad cake meat fish",
    animals: "dog cat bird horse cow butterfly mouse lion rabbit bear duck pig sheep owl elephant monkey",
    weather: "sun rain snow wind cloud storm sunny rainy weather",
    family: "mother father brother sister son daughter grandmother grandfather baby family parents",
    body: "hand head eye mouth foot heart nose ear arm leg hair",
    home: "house kitchen door window bed chair table room bathroom sofa garden",
    school: "book teacher school pencil student class notebook homework lesson exam",
    travel: "train car plane airport ticket hotel station beach passport suitcase bus map",
    city: "street city bank store shop restaurant park museum hospital market",
    nature: "tree flower river mountain sea forest lake grass ocean",
    clothes: "shirt shoe shoes hat dress coat jacket pants sock",
    feelings: "happy sad angry tired love scared excited nervous calm",
    colors: "red blue green yellow black white orange purple pink brown",
    time: "day night morning week year today tomorrow yesterday hour minute evening",
    music: "music song sing guitar dance listen piano concert",
  };
  const TOPIC_OF = {};
  for (const [t, words] of Object.entries(TOPICS)) words.split(" ").forEach((w) => { TOPIC_OF[w] = TOPIC_OF[w] || t; });

  const SCENES = {
    hello: "You walk into a small shop and greet the shopkeeper.",
    hi: "You walk into a small shop and greet the shopkeeper.",
    "good morning": "You meet your neighbor at 8 a.m.",
    "good night": "Your family is heading off to bed.",
    "good evening": "You arrive at a dinner party at 7 p.m.",
    goodbye: "You're leaving a friend's party.",
    bye: "You're leaving a friend's party.",
    "see you later": "You're leaving class and will see your friend this afternoon.",
    "thank you": "A stranger holds the door open for you.",
    thanks: "A stranger holds the door open for you.",
    please: "You politely ask a waiter for the menu.",
    sorry: "You accidentally bump into someone on the bus.",
    "i'm sorry": "You accidentally bump into someone on the bus.",
    "excuse me": "You need to get past someone in a crowded hallway.",
    "how are you": "You meet a friend you haven't seen in a while.",
    "nice to meet you": "Someone introduces you to their cousin.",
    "i'm hungry": "It's lunchtime and your stomach is growling.",
    "i don't understand": "Someone gives you directions too quickly.",
    "where is the bathroom": "You're at a restaurant and need the restroom.",
    "where is the station": "You're lost and need to catch a train.",
    "how much does this cost": "You're at a market and want to know a price.",
    "have a nice day": "You're leaving a café after paying.",
    "happy birthday": "It's your friend's birthday today.",
    "congratulations": "Your friend just passed their driving test.",
    "good luck": "Your friend is about to take an exam.",
    cheers: "Everyone raises their glasses at dinner.",
    "let's go": "Your friends are ready to leave for the movie.",
    "what time is it": "You don't have a watch and want to know the time.",
  };
  const SCENE_FOR_POS = {
    noun: [(w) => `You're in a shop looking for: “${w}”. What do you ask?`, (x) => `Excuse me, where is the ${x}?`],
    adjective: [(w) => `Your friend shows you something “${w}”. What do you say?`, (x) => `Wow, it's so ${x}!`],
    verb: [(w) => `You tell a friend your plan for this afternoon: to “${w}”. What do you say?`, (x) => `This afternoon I want to ${x}.`],
  };
  const USAGE_FRAMES = {
    noun: ["I left my {x} at home.", ["book", "phone", "umbrella", "key", "bag"]],
    verb: ["We {x} together every weekend.", ["cook", "swim", "dance", "run", "sing"]],
    adjective: ["The soup is too {x}.", ["hot", "salty", "cold", "sweet", "spicy"]],
  };

  // Typical word endings, used to make grammar choices (gender, number, verb forms).
  const ENDINGS = {
    es: ["o", "a", "os", "as", "e", "es"], it: ["o", "a", "i", "e"], pt: ["o", "a", "os", "as", "e", "es"],
    fr: ["", "e", "s", "es"], de: ["", "e", "en", "er", "es", "em"], nl: ["", "e", "en"], sv: ["", "a", "t", "na"],
    pl: ["y", "a", "e", "i", "ego"], tr: ["", "ler", "lar", "i", "ı"], vi: null,
  };

  // French has many irregular forms, so build real ones instead of guessing endings.
  const FR_FAMILIES = ["beau belle beaux belles", "nouveau nouvelle nouveaux nouvelles", "vieux vieille vieilles",
    "bon bonne bons bonnes", "blanc blanche blancs blanches", "long longue longs longues", "gentil gentille gentils gentilles",
    "gros grosse grosses", "frais fraîche fraîches", "doux douce douces", "fou folle fous folles"].map((f) => f.split(" "));
  const FR_RULES = [["eux", ["eux", "euse", "euses"]], ["if", ["if", "ive", "ifs", "ives"]], ["el", ["el", "elle", "els", "elles"]],
    ["en", ["en", "enne", "ens", "ennes"]], ["on", ["on", "onne", "ons", "onnes"]], ["er", ["er", "ère", "ers", "ères"]],
    ["et", ["et", "ette", "ets", "ettes"]], ["euse", ["eux", "euse", "euses"]], ["ive", ["if", "ive", "ifs", "ives"]]];
  function frenchForms(form) {
    const low = form.toLowerCase();
    const fam = FR_FAMILIES.find((f) => f.includes(low));
    if (fam) return fam;
    for (const [end, set] of FR_RULES) {
      for (const e of set) if (low.endsWith(e) && low.length - e.length >= 2) return set.map((x) => low.slice(0, -e.length) + x);
      void end;
    }
    return null;
  }

  // ---------- Translation helper (cached per session) ----------
  const tCache = new Map();
  async function tr(lines, lang) {
    const need = lines.filter((l) => !tCache.has(lang + "|" + l));
    if (need.length) {
      const r = await Q.send({ type: "translateMany", lines: need, tl: lang, sl: "en" });
      if (r && r.ok) need.forEach((l, i) => r.items[i] && tCache.set(lang + "|" + l, r.items[i]));
    }
    return lines.map((l) => tCache.get(lang + "|" + l) || null);
  }

  // ---------- Generators: each returns a question or null when the format doesn't fit ----------
  const nOpts = (ctx) => (ctx.level === 1 ? 3 : 4);
  // Wrong-answer candidates. samePos: only words of the same kind (so sentence frames stay grammatical).
  const others = (ctx, n, key = "word", samePos = false) => {
    const seen = new Set([fold(ctx.f[key])]);
    let pool = E.shuffle(ctx.pool);
    if (samePos && ctx.f.pos) {
      const like = new Set(LG.commonFor(ctx.f.en, ctx.f.pos).map((w) => w.toLowerCase()));
      const same = pool.filter((p) => like.has(p.en.toLowerCase()));
      if (same.length >= n) pool = same;
    }
    return pool.filter((p) => p[key] && !seen.has(fold(p[key])) && seen.add(fold(p[key]))).slice(0, n);
  };
  const choices = (right, wrong) => {
    const all = [{ label: right, correct: true }];
    for (const w of wrong) if (w && !all.some((o) => same(o.label, w))) all.push({ label: w, correct: false });
    return all.length >= 3 ? E.shuffle(all) : null;
  };
  const quote = (s) => `“${esc(s)}”`;
  const hintFor = (word, level) => level >= 3 ? "" :
    `Hint: ${level === 1 ? "starts with" : "begins"} “${word.charAt(0)}” · ${[...word].length} letters`;

  const G = {
    choice(ctx) {
      const { f, LN } = ctx;
      const opts = choices(f.word, others(ctx, nOpts(ctx) - 1).map((p) => p.word));
      return opts && { prompt: `Which is ${quote(f.en)} in ${LN}?`, options: opts, answer: f.word };
    },

    reverse(ctx) {
      const { f } = ctx;
      const opts = choices(f.en, others(ctx, nOpts(ctx) - 1, "en").map((p) => p.en));
      return opts && { prompt: `What does ${quote(f.word)} mean in English?`, audio: f.word, options: opts, answer: f.en };
    },

    translation(ctx) {
      const { f, LN, level } = ctx;
      if (nTok(f.word) > 3 || !latin(f.word) || f.same) return null;
      return { prompt: `Type ${quote(f.en)} in ${LN}.`, input: true, answer: f.word,
        accept: [f.word, ...(f.alts || [])], hint: hintFor(f.word, level), placeholder: `Type in ${LN}…` };
    },

    fill(ctx) {
      const { f, level } = ctx;
      const parts = Q.blank(f.example, f.word);
      if (!parts || nTok(f.word) > 2) return null;
      const sentence = `${esc(parts.before)}<span class="dq-blank">____</span>${esc(parts.after)}`;
      if (level >= 3 && latin(f.word)) {
        return { prompt: "Fill in the blank.", sentence, sub: f.exampleEn, input: true, answer: f.word, accept: [f.word],
          placeholder: "Type the missing word…" };
      }
      const opts = choices(f.word, others(ctx, nOpts(ctx) - 1).map((p) => p.word));
      return opts && { prompt: "Fill in the blank.", sentence, sub: level === 1 ? f.exampleEn : "", options: opts, answer: f.word };
    },

    meaning(ctx) {
      const { f } = ctx;
      if (!f.example || !f.exampleEn) return null;
      const i = f.exampleEn.toLowerCase().indexOf(f.en.toLowerCase());
      if (i < 0) return null;
      const swap = (en) => f.exampleEn.slice(0, i) + en + f.exampleEn.slice(i + f.en.length);
      const opts = choices(f.exampleEn, others(ctx, nOpts(ctx) - 1, "en", true).map((p) => swap(p.en)));
      return opts && { prompt: "What does this sentence mean?", sentence: esc(f.example), audio: f.example, options: opts,
        answer: f.exampleEn, wide: true };
    },

    match(ctx) {
      const { f, level } = ctx;
      if (nTok(f.word) > 3) return null;
      const rest = others(ctx, level === 1 ? 2 : 3).filter((p) => !same(p.en, f.en) && nTok(p.word) <= 3);
      if (rest.length < 2) return null;
      return { prompt: "Match each word with its meaning.", pairs: E.shuffle([f, ...rest]).map((p) => ({ word: p.word, en: p.en })),
        answer: f.word };
    },

    pronounce(ctx) {
      const { f, lang } = ctx;
      if (!f.pron || !latin(f.word) || !LG.soundsLike("a", lang)) return null;
      const wrong = others(ctx, 6).map((p) => LG.soundsLike(p.word, lang)).filter((p) => p && !same(p, f.pron));
      const opts = choices(f.pron, wrong.slice(0, nOpts(ctx) - 1));
      return opts && { prompt: `Which pronunciation matches ${quote(f.word)}?`, audio: f.word, options: opts, answer: f.pron,
        explain: `${f.word} sounds like “${f.pron}”.` };
    },

    listen(ctx) {
      const { f } = ctx;
      if (!("speechSynthesis" in self) || nTok(f.word) > 6) return null;
      const opts = choices(f.word, others(ctx, nOpts(ctx) - 1).map((p) => p.word));
      return opts && { prompt: "Listen and tap the word you hear.", audio: f.word, autoplay: true, bigAudio: true, options: opts,
        answer: f.word, explain: `You heard “${f.word}” (${f.en}).` };
    },

    spell(ctx) {
      const { f, level, LN } = ctx;
      if (nTok(f.word) > 2 || [...f.word].length > 18 || !latin(f.word) || !("speechSynthesis" in self)) return null;
      return { prompt: `Listen, then spell the ${LN} word for ${quote(f.en)}.`, audio: f.word, autoplay: true, bigAudio: true,
        input: true, answer: f.word, accept: [f.word], strictAccents: true, hint: hintFor(f.word, level), placeholder: "Spell it…" };
    },

    async synonym(ctx) {
      const { f, lang } = ctx;
      if (nTok(f.word) > 3) return null;
      let syn = (f.alts || []).find((a) => !same(a, f.word) && nTok(a) <= 3);
      if (!syn && SYNONYMS[f.en.toLowerCase()]) [syn] = await tr([SYNONYMS[f.en.toLowerCase()]], lang);
      if (!syn || same(syn, f.word)) return null;
      const wrong = others(ctx, 6).map((p) => p.word).filter((w) => !same(w, syn));
      const opts = choices(syn, wrong.slice(0, nOpts(ctx) - 1));
      return opts && { prompt: `Which word has a similar meaning to ${quote(f.word)}?`, audio: f.word, options: opts, answer: syn,
        explain: `“${syn}” and “${f.word}” both mean about “${f.en}”.` };
    },

    async opposite(ctx) {
      const { f, lang } = ctx;
      const ant = ANTONYMS[f.en.toLowerCase().trim()];
      if (!ant) return null;
      const wrongEn = E.shuffle(LG.commonFor(f.en, f.pos || null)).filter((w) => w !== ant && w !== ANTONYMS[ant]).slice(0, nOpts(ctx) - 1);
      const [antW, ...wrong] = await tr([ant, ...wrongEn], lang);
      if (!antW || same(antW, f.word)) return null;
      const opts = choices(antW, wrong.filter((w) => w && !same(w, f.word)));
      return opts && { prompt: `Which word means the opposite of ${quote(f.word)}?`, audio: f.word, options: opts, answer: antW,
        explain: `The opposite of “${f.word}” (${f.en}) is “${antW}” (${ant}).` };
    },

    async related(ctx) {
      const { f, lang } = ctx;
      const topic = TOPIC_OF[f.en.toLowerCase().trim()];
      if (!topic) return null;
      const mates = E.shuffle(TOPICS[topic].split(" ").filter((w) => w !== f.en.toLowerCase()));
      const otherTopics = E.shuffle(Object.keys(TOPICS).filter((t) => t !== topic)).slice(0, nOpts(ctx) - 1);
      const wrongEn = otherTopics.map((t) => E.pick(TOPICS[t].split(" ")));
      const [mate, ...wrong] = await tr([mates[0], ...wrongEn], lang);
      if (!mate || same(mate, f.word)) return null;
      const opts = choices(mate, wrong);
      return opts && { prompt: `Which word belongs in the same group as ${quote(f.word)}?`, audio: f.word, options: opts,
        answer: mate, explain: `“${f.word}” and “${mate}” (${mates[0]}) are both about ${topic}.` };
    },

    async scenario(ctx) {
      const { f, lang } = ctx;
      const key = f.en.toLowerCase().replace(/[?!.]/g, "").trim();
      if (SCENES[key]) {
        const pool = E.shuffle(Object.keys(SCENES).filter((k) => SCENES[k] !== SCENES[key])).slice(0, nOpts(ctx) - 1);
        const wrong = await tr(pool, lang);
        const opts = choices(f.word, wrong);
        return opts && { prompt: `${SCENES[key]} What do you say?`, options: opts, answer: f.word, scene: true };
      }
      const frame = SCENE_FOR_POS[f.pos] || (nTok(f.en) === 1 ? SCENE_FOR_POS.noun : null);
      if (!frame) return null;
      const wrongEn = others(ctx, nOpts(ctx) - 1, "en", true).map((p) => p.en).filter((w) => nTok(w) <= 2);
      const lines = [f.en, ...wrongEn].map(frame[1]);
      const out = await tr(lines, lang);
      if (!out[0] || !fold(out[0]).includes(fold(f.word).split(" ")[0].slice(0, 4))) return null;
      const opts = choices(out[0], out.slice(1));
      return opts && { prompt: frame[0](f.en), options: opts, answer: out[0], scene: true, wide: true, explain: `${out[0]} — “${lines[0]}”` };
    },

    async usage(ctx) {
      const { f, lang } = ctx;
      if (!f.example || !fold(f.example).includes(fold(f.word)) || nTok(f.word) > 2) return null;
      const kinds = Object.keys(USAGE_FRAMES).filter((k) => k !== (f.pos || "noun"));
      const picks = kinds.map((k) => [USAGE_FRAMES[k][0], E.pick(USAGE_FRAMES[k][1].filter((w) => !same(w, f.en)))]);
      const out = await tr(picks.flatMap(([fr, w]) => [fr.replace("{x}", w), w]), lang);
      const wrong = [];
      for (let i = 0; i < picks.length; i++) {
        const s = out[i * 2], w = out[i * 2 + 1];
        if (!s || !w) continue;
        const at = s.toLowerCase().indexOf(w.toLowerCase());
        if (at >= 0) wrong.push(s.slice(0, at) + f.word + s.slice(at + w.length));
      }
      const opts = choices(f.example, wrong);
      return opts && { prompt: `Which sentence uses ${quote(f.word)} correctly?`, options: opts, answer: f.example, wide: true,
        explain: `${f.example} — “${f.exampleEn}”` };
    },

    grammar(ctx) {
      const { f, lang } = ctx;
      const ends = ENDINGS[lang];
      if (!ends || !f.example || nTok(f.word) > 1 || !latin(f.word)) return null;
      const w = fold(f.word);
      const toks = LG.tokens(f.example);
      let form = null;
      for (const len of [Math.max(3, w.length - 2), 3]) {
        form = toks.find((t) => fold(t).startsWith(w.slice(0, len)) && Math.abs(t.length - w.length) <= 3);
        if (form) break;
      }
      if (!form && lang === "fr") {
        const fam = FR_FAMILIES.find((fm) => fm.includes(w));
        form = fam && toks.find((t) => fam.includes(t.toLowerCase()));
      }
      if (!form) return null;
      let forms = lang === "fr" ? frenchForms(form) : null;
      if (!forms) {
        const sorted = [...ends].sort((a, b) => b.length - a.length);
        const end = sorted.find((e) => e && form.toLowerCase().endsWith(e) && form.length - e.length >= 3) || "";
        const stem = form.slice(0, form.length - end.length);
        forms = ends.map((e) => stem + e);
      }
      const keepCase = (v) => (form[0] === form[0].toUpperCase() ? cap(v) : v);
      const variants = E.shuffle([...new Set(forms.map(keepCase))].filter((v) => v.toLowerCase() !== form.toLowerCase() && v.length >= 2));
      const opts = choices(form, variants.slice(0, nOpts(ctx) - 1));
      const parts = Q.blank(f.example, form);
      if (!opts || !parts) return null;
      return { prompt: "Choose the correct form to complete the sentence.",
        sentence: `${esc(parts.before)}<span class="dq-blank">____</span>${esc(parts.after)}`, sub: f.exampleEn,
        options: opts, answer: form, explain: `The sentence needs “${form}”: ${f.example}` };
    },
  };

  // ---------- Picking formats: shuffled, no repeats in a row, no identical question twice ----------
  const RKEY = "duoogle-q-recent";
  const recentTypes = () => { try { return JSON.parse(sessionStorage.getItem(RKEY)) || []; } catch { return []; } };
  const remember = (t) => { try { sessionStorage.setItem(RKEY, JSON.stringify([t, ...recentTypes().filter((x) => x !== t)].slice(0, 8))); } catch {} };
  const seenSigs = new Map(); // word -> Set(signature)
  const sigOf = (type, q) => [type, fold(q.answer), q.prompt, (q.options || []).map((o) => fold(o.label)).sort().join(","),
    (q.pairs || []).map((p) => fold(p.word)).sort().join(",")].join("|");

  // types: the formats the learner switched on in Settings (all 15 by default). If none of them fits
  // this word, the simplest formats that always work are used instead.
  async function next(f, pool, lang, level, avoid, types) {
    const ctx = { f, pool, lang, level, LN: LG.LANGS[lang].name };
    const allowed = types && types.length ? new Set(types) : null;
    const recent = recentTypes();
    const key = lang + ":" + fold(f.en);
    const seen = seenSigs.get(key) || new Set();
    seenSigs.set(key, seen);
    const rank = (t) => { const i = recent.indexOf(t); return i < 0 ? 99 : i; };
    const order = E.shuffle(Object.keys(G).filter((t) => !allowed || allowed.has(t))).sort((a, b) => rank(b) - rank(a));
    const tries = order.filter((t) => t !== recent[0] && t !== avoid).concat(order.filter((t) => t === recent[0] || t === avoid));
    const fallback = ["choice", "reverse", "translation"].filter((t) => !tries.includes(t));
    for (let pass = 0; pass < 3; pass++) {
      for (const type of pass < 2 ? tries : fallback) {
        let q = null;
        try { q = await G[type](ctx); } catch { q = null; }
        if (!q) continue;
        const sig = sigOf(type, q);
        if (seen.has(sig)) continue;
        seen.add(sig);
        remember(type);
        const xp = level >= 3 ? 15 : 10;
        return { ...q, type, icon: TYPES[type][0], label: TYPES[type][1], xp };
      }
      // Every possible question for this word has been shown: start a fresh round.
      if (pass === 0) seen.clear();
    }
    return null;
  }

  // ---------- Bongo's reactions: friendly, a little sarcastic, a little competitive with Duo ----------
  const pickLine = (list) => list[Math.floor(Math.random() * list.length)];
  const RIGHT = ["Nice! Duo would never believe this.", "Correct. See? No app required.", "Look at you go.", "Yes! I'm telling Duo about this one.",
    "Nailed it. I'll pretend I'm not impressed.", "Correct! Somewhere, an owl just felt a disturbance."];
  const RIGHT_LATER = ["Got there! That still counts.", "Second time's the charm.", "Yes! Persistence. Duo would be proud. Or jealous."];
  const WRONG = (a) => pickLine([`Oof. It's “${a}”. I won't tell Duo.`, `Nope, it's “${a}”. We'll pretend that didn't happen.`,
    `It's “${a}”. Happens to the best of us.`, `Close-ish. It's “${a}”. Next one's yours.`]);
  const MISS = ["Ooh, so close. One more try.", "Not quite. I believe in you. Mostly.", "Hmm, no. Give it another go."];

  // ---------- The card ----------
  // opts: { f, pool, lang, level, types, session (questions per round), owl(mood, text, holdMs), onResult(ok, xp, firstTry, type) }
  function mount(box, opts) {
    let { f, pool } = opts;
    const { lang } = opts;
    const SND = self.DUOOGLE_SOUND;
    const total = Math.max(1, opts.session || 5);
    let current = null, token = 0, n = 0, right = 0, earned = 0;
    box.innerHTML = "";
    const card = el("div", "dq-card");
    box.append(card);
    const speak = (t) => L.speak(t, lang);
    const stop = (e) => e.stopPropagation(); // keep Google's keyboard shortcuts out of the card

    async function load(avoid, announce) {
      const my = ++token;
      card.classList.add("is-loading");
      if (n >= total) return summary();
      // opts.pick (optional): a new word for every question, e.g. "Practice saved words".
      if (opts.pick) { const p = await opts.pick(); if (my !== token) return; if (p) ({ f, pool } = p); }
      const q = await next(f, pool, lang, opts.level, avoid, opts.types);
      if (my !== token) return;
      card.classList.remove("is-loading");
      if (!q) { box.innerHTML = ""; return; }
      n++;
      current = q;
      render(q);
      if (announce) opts.owl("think", `New one: ${q.label.toLowerCase()}. No pressure. Some pressure.`, 2200);
    }

    function render(q) {
      let tries = 0, done = false, selected = null;
      const mistakeLimit = 2;
      card.innerHTML = `
        <div class="dq-head">
          <span class="dq-type">${q.icon} ${esc(q.label)}</span>
          ${total > 1 ? `<span class="dq-count" title="Question ${n} of ${total}">${n}/${total}</span>` : ""}
          <span class="dq-xp" title="XP for a correct answer">+${q.xp} XP</span>
          <button class="dq-refresh" title="Give me a different question" aria-label="New question">↻</button>
        </div>
        <div class="dq-prompt">${q.prompt}</div>
        ${q.sentence ? `<div class="dq-sentence">${q.audio && !q.bigAudio ? `<button class="dq-say" title="Listen">🔊</button>` : ""}<div>${q.sentence}${q.sub ? `<div class="dq-sub">${esc(q.sub)}</div>` : ""}</div></div>` : ""}
        ${q.bigAudio ? `<div class="dq-audio-row"><button class="dq-big-audio" title="Play again">🔊</button><button class="dq-slow" title="Play slowly">🐢</button></div>` : ""}
        ${q.audio && !q.sentence && !q.bigAudio ? `<button class="dq-say dq-say-inline" title="Listen">🔊 Listen</button>` : ""}
        <div class="dq-body"></div>
        ${q.hint ? `<div class="dq-hint">${esc(q.hint)}</div>` : ""}
        <div class="dq-feedback" role="status"></div>
        <div class="dq-foot"><button class="dg-btn dq-submit" disabled>Submit</button></div>`;
      const $ = (s) => card.querySelector(s);
      const body = $(".dq-body"), fb = $(".dq-feedback"), submit = $(".dq-submit");
      $(".dq-refresh").onclick = () => { SND && SND.play("tick"); n--; load(q.type, true); };
      card.querySelectorAll(".dq-say, .dq-big-audio").forEach((b) => (b.onclick = () => speak(q.audio)));
      if ($(".dq-slow")) $(".dq-slow").onclick = () => slowSpeak(q.audio);
      if (q.autoplay) setTimeout(() => speak(q.audio), 350);

      const finish = async (ok, msg) => {
        done = true;
        const xp = ok ? (tries === 0 ? q.xp : Math.round(q.xp / 2)) : 0;
        card.classList.add(ok ? "is-right" : "is-revealed");
        fb.className = `dq-feedback ${ok ? "ok" : "bad"}`;
        fb.innerHTML = ok
          ? `<b>${tries === 0 ? "Correct!" : "Got it!"}</b> +${xp} XP${q.explain ? `<div>${esc(q.explain)}</div>` : ""}`
          : `<b>The answer is “${esc(q.answer)}”.</b>${q.explain ? `<div>${esc(q.explain)}</div>` : ""}`;
        if (ok) { $(".dq-xp").textContent = `+${xp} XP ✓`; $(".dq-xp").classList.add("is-earned"); }
        $(".dq-foot").hidden = false;
        submit.disabled = false;
        if (ok) right++;
        earned += xp;
        submit.textContent = n >= total ? "See results →" : "Next question →";
        submit.onclick = () => load(q.type, false);
        SND && SND.play(ok ? "correct" : "wrong");
        if (ok) {
          opts.owl("cheer", msg || `${pickLine(tries === 0 ? RIGHT : RIGHT_LATER)} +${xp} XP`);
          setTimeout(() => opts.owl("celebrate", null, 1400), 950);
        } else {
          opts.owl("meh", esc(WRONG(q.answer)));
        }
        await opts.onResult(ok, xp, tries === 0, q.type, f);
      };
      const miss = (msg) => {
        tries++;
        SND && SND.play("wrong");
        if (tries >= mistakeLimit) return finish(false);
        fb.className = "dq-feedback bad";
        fb.innerHTML = `<b>Not quite.</b> ${msg || "Try again!"}`;
        opts.owl("meh", pickLine(MISS), 1600);
        card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
      };

      if (q.options) {
        const grid = el("div", `dg-options ${q.wide || q.options.length === 3 ? "dq-options-wide" : ""}`);
        q.options.forEach((o) => {
          const b = el("button", "dg-option", esc(o.label));
          b.onclick = () => {
            if (done) return;
            grid.querySelectorAll(".is-selected").forEach((x) => x.classList.remove("is-selected"));
            b.classList.add("is-selected");
            selected = { o, b };
            submit.disabled = false;
            fb.className = "dq-feedback"; fb.innerHTML = "";
          };
          grid.append(b);
        });
        body.append(grid);
        submit.onclick = () => {
          if (!selected || done) return;
          const { o, b } = selected;
          b.classList.remove("is-selected");
          if (o.correct) {
            b.classList.add("is-right");
            grid.querySelectorAll("button").forEach((x) => (x.disabled = true));
            return finish(true);
          }
          b.classList.add("is-wrong");
          b.disabled = true;
          selected = null;
          submit.disabled = true;
          miss();
          if (done) {
            grid.querySelectorAll("button").forEach((x) => (x.disabled = true));
            [...grid.children][q.options.findIndex((x) => x.correct)].classList.add("is-right");
          }
        };
      } else if (q.input) {
        const inp = el("input", "dq-input");
        Object.assign(inp, { type: "text", placeholder: q.placeholder || "Type your answer…", spellcheck: false, autocomplete: "off" });
        inp.setAttribute("lang", lang);
        inp.addEventListener("keydown", (e) => { stop(e); if (e.key === "Enter" && !submit.disabled) submit.click(); });
        ["keyup", "keypress"].forEach((t) => inp.addEventListener(t, stop));
        inp.oninput = () => { if (!done) { submit.disabled = !inp.value.trim(); fb.className = "dq-feedback"; fb.innerHTML = ""; } };
        body.append(inp);
        submit.onclick = () => {
          if (done) return;
          const val = inp.value.trim();
          const exact = q.accept.some((a) => a.toLowerCase().replace(/[.!?¡¿]/g, "").trim() === val.toLowerCase().replace(/[.!?¡¿]/g, "").trim());
          const loose = q.accept.some((a) => same(a, val));
          if (exact || loose) {
            inp.disabled = true;
            inp.classList.add("is-right");
            if (!exact) q.explain = `Watch the accents: “${q.answer}”.`;
            return finish(true);
          }
          inp.classList.add("is-wrong");
          setTimeout(() => inp.classList.remove("is-wrong"), 400);
          miss(q.hint ? "Check the hint and try again." : "Check your spelling and try again.");
          if (done) { inp.disabled = true; inp.value = q.answer; }
        };
      } else if (q.pairs) {
        $(".dq-foot").hidden = true;
        const grid = el("div", "dq-match");
        const left = E.shuffle(q.pairs), right = E.shuffle(q.pairs);
        let pickL = null, pickR = null, matched = 0;
        const btn = (p, side) => {
          const b = el("button", "dg-option", esc(side === "l" ? p.word : p.en));
          b.dataset.side = side;
          b.onclick = () => {
            if (done || b.disabled) return;
            if (side === "l") { speak(p.word); pickL && pickL.b.classList.remove("is-selected"); pickL = { p, b }; }
            else { pickR && pickR.b.classList.remove("is-selected"); pickR = { p, b }; }
            b.classList.add("is-selected");
            if (!pickL || !pickR) return;
            const a = pickL, c = pickR;
            pickL = pickR = null;
            [a.b, c.b].forEach((x) => x.classList.remove("is-selected"));
            if (a.p === c.p) {
              [a.b, c.b].forEach((x) => { x.classList.add("is-right"); x.disabled = true; });
              SND && SND.play("tick");
              if (++matched === q.pairs.length) finish(true, tries ? null : "Perfect matching! 🎉");
            } else {
              [a.b, c.b].forEach((x) => { x.classList.add("is-wrong"); setTimeout(() => x.classList.remove("is-wrong"), 450); });
              tries = Math.min(tries + 1, 1); // a mismatch halves the XP but never ends the round
              SND && SND.play("wrong");
              opts.owl("meh", "Not a match. Those two have never even met.", 1400);
            }
          };
          return b;
        };
        left.forEach((p, i) => { grid.append(btn(p, "l"), btn(right[i], "r")); });
        body.append(grid);
      }
    }

    // End of a round: a short summary and a way to go again.
    function summary() {
      card.classList.remove("is-loading");
      const pct = right / total;
      card.innerHTML = `<div class="dq-summary">
          <div class="dq-summary-big">${pct === 1 ? "🎉" : pct >= 0.6 ? "👏" : "💪"} ${right}/${total} correct</div>
          <div class="dq-summary-sub">+${earned} XP this round</div>
          <button class="dg-btn dq-again">Practice again</button></div>`;
      card.querySelector(".dq-again").onclick = () => { n = 0; right = 0; earned = 0; load(null, false); };
      if (pct === 1) opts.owl("celebrate", `Perfect round! ${right}/${total}. Duo who?`, 1600);
      else opts.owl(pct >= 0.6 ? "thumbs" : "shrug", pct >= 0.6 ? `${right}/${total}. Not bad at all.` : `${right}/${total}. We'll call it a warm-up.`, 1600);
    }

    function slowSpeak(text) {
      if (!("speechSynthesis" in self)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LG.LANGS[lang].tts;
      u.rate = 0.55;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }

    load(null, false);
    return { refresh: () => { n = Math.max(0, n - 1); load(current && current.type, true); }, get current() { return current; } };
  }

  // English words from the same everyday topic (for the "Related vocabulary" list).
  const relatedWords = (en, n = 4) => {
    const t = TOPIC_OF[(en || "").toLowerCase().trim()];
    return t ? E.shuffle(TOPICS[t].split(" ").filter((w) => w !== en.toLowerCase())).slice(0, n) : [];
  };

  self.DUOOGLE_QUESTIONS = { TYPES, next, mount, relatedWords, frenchForms, generators: G };
})();
