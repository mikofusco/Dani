// One Duoogle learning profile: progress & settings, saved in chrome.storage.local and mirrored to
// chrome.storage.sync by the background worker, so every device signed in to the browser shares it.
(function () {
  const KEY = "duoogle";
  const DEFAULTS = {
    lang: "es",
    dailyGoal: 30,
    xpTotal: 0,
    streak: 0,
    lastLessonDay: null,
    today: { day: null, xp: 0, correct: 0, answered: 0, lessons: 0 },
    learned: {},      // { es: ["apple", ...] }  words answered correctly at least once
    stats: {},        // { "es:apple": { c: 2, w: 1 } }
    saved: [],        // [{ en, lang, word, pron, example, exampleEn, at }]
    history: [],      // recent translations: [{ en, lang, word, pron, at }]
    totalCorrect: 0,
    totalAnswered: 0,
    cardMinimized: false,
    sound: true,
    quiz: { answered: 0, correct: 0, byType: {} }, // question-card history
    achievements: {}, // { id: timestamp }
    sites: {},        // where Duoogle has been used: { search: 1, docs: 1, maps: 1, web: 1 }
    langsUsed: {},    // { fr: 1, es: 1 }
    removed: {},      // saved words deleted on some device: { "fr:beautiful": timestamp } (so sync doesn't bring them back)
    otherSites: true, // (old setting, kept for compatibility; see settings.sites.web)
    settings: null,   // filled from SETTINGS_DEFAULTS
    onboarding: { step: 0, done: false, skipped: false, at: 0 }, // Bongo's first-time introduction
    updatedAt: 0,
  };

  // Everything users can customize in Settings. Saved in the profile, so it follows them to every device.
  const ALL_TYPES = ["translation", "reverse", "choice", "fill", "meaning", "match", "pronounce", "listen", "spell",
    "synonym", "opposite", "usage", "grammar", "scenario", "related"];
  const SETTINGS_DEFAULTS = {
    // Language
    nativeLang: "en", autoDetect: true, preferMyLanguage: false, accents: {},
    // Learning
    difficulty: "auto", quizFrequency: "every", autoQuiz: true, questionsPerSession: 5, questionTypes: ALL_TYPES.slice(),
    showExamples: true, showRelated: true, showGrammar: true,
    // Appearance
    theme: "system", density: "standard", animations: true, floatingIcon: true, panelSide: "left", openMode: "auto",
    // Platforms
    sites: { search: true, docs: true, maps: true, web: true },
    styles: { search: "panel", docs: "popup", maps: "dropdown", web: "icon" },
    // Notifications & rewards
    reminders: false, xpNotifications: true, streakReminders: true, achievementAnimations: true, celebrateCorrect: true,
    // Privacy & data
    saveActivity: true, sync: true,
  };
  function normalizeSettings(raw, state) {
    const st = Object.assign(structuredClone(SETTINGS_DEFAULTS), raw || {});
    st.sites = Object.assign({}, SETTINGS_DEFAULTS.sites, raw && raw.sites);
    st.styles = Object.assign({}, SETTINGS_DEFAULTS.styles, raw && raw.styles);
    st.accents = Object.assign({}, raw && raw.accents);
    st.questionTypes = (st.questionTypes || []).filter((t) => ALL_TYPES.includes(t));
    if (!st.questionTypes.length) st.questionTypes = ALL_TYPES.slice();
    if (!raw && state && state.otherSites === false) st.sites.web = false;
    return st;
  }
  // Apply device-side preferences: sound effects and pronunciation accents.
  function applyPrefs(state) {
    if (self.DUOOGLE_SOUND) self.DUOOGLE_SOUND.setEnabled(state.sound !== false);
    const LG = self.DUOOGLE_LANG;
    if (!LG) return;
    for (const [code, l] of Object.entries(LG.LANGS)) {
      if (!l.defaultTts) l.defaultTts = l.tts;
      l.tts = (state.settings.accents || {})[code] || l.defaultTts;
    }
  }
  const ACCENTS = {
    es: [["es-ES", "Spain"], ["es-MX", "Mexico"], ["es-US", "United States"]],
    fr: [["fr-FR", "France"], ["fr-CA", "Canada"]],
    pt: [["pt-BR", "Brazil"], ["pt-PT", "Portugal"]],
    "zh-CN": [["zh-CN", "Mandarin (Mainland)"], ["zh-TW", "Mandarin (Taiwan)"], ["zh-HK", "Cantonese (Hong Kong)"]],
    de: [["de-DE", "Germany"], ["de-AT", "Austria"]],
    nl: [["nl-NL", "Netherlands"], ["nl-BE", "Belgium"]],
    ar: [["ar-SA", "Saudi Arabia"], ["ar-EG", "Egypt"]],
  };

  // Achievements: [id, emoji, title, description, test(state)]
  const ACHIEVEMENTS = [
    ["first", "🌱", "First word", "Translate your first word", (s) => s.history.length >= 1],
    ["saver", "⭐", "Collector", "Save 10 words", (s) => s.saved.length >= 10],
    ["learn25", "📘", "Bookworm", "Learn 25 words", (s) => Object.values(s.learned).reduce((n, l) => n + l.length, 0) >= 25],
    ["streak3", "🔥", "On fire", "Reach a 3-day streak", (s) => s.streak >= 3],
    ["streak7", "🏅", "Week warrior", "Reach a 7-day streak", (s) => s.streak >= 7],
    ["xp100", "⚡", "Century", "Earn 100 XP", (s) => s.xpTotal >= 100],
    ["xp500", "💎", "XP hero", "Earn 500 XP", (s) => s.xpTotal >= 500],
    ["quiz10", "🎯", "Sharp", "Answer 10 quiz questions correctly", (s) => s.quiz.correct >= 10],
    ["formats", "🧩", "All-rounder", "Try 10 different question types", (s) => Object.keys(s.quiz.byType).length >= 10],
    ["explorer", "🧭", "Explorer", "Use Duoogle in Search, Docs and Maps", (s) => s.sites.search && s.sites.docs && s.sites.maps],
    ["polyglot", "🌍", "Polyglot", "Translate into 3 languages", (s) => Object.keys(s.langsUsed).length >= 3],
  ].map(([id, icon, title, desc, test]) => ({ id, icon, title, desc, test }));

  // Unlocks any new achievements; returns them so the UI can celebrate.
  function checkAchievements(state) {
    const fresh = [];
    for (const a of ACHIEVEMENTS) {
      if (!state.achievements[a.id] && a.test(state)) { state.achievements[a.id] = Date.now(); fresh.push(a); }
    }
    return fresh;
  }

  function dayStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function yesterdayStr() {
    const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d);
  }

  function normalize(s) {
    const state = Object.assign(structuredClone(DEFAULTS), s || {});
    state.quiz = Object.assign({ answered: 0, correct: 0, byType: {} }, state.quiz);
    state.settings = normalizeSettings(s && s.settings, state);
    // People who used Duoogle before the introduction existed have clearly met Bongo already.
    const veteran = s && !s.onboarding && ((s.history && s.history.length) || s.xpTotal);
    state.onboarding = Object.assign({ step: 0, done: !!veteran, skipped: false, at: 0 }, s && s.onboarding);
    const today = dayStr();
    if (state.today.day !== today) state.today = { day: today, xp: 0, correct: 0, answered: 0, lessons: 0 };
    // A streak is broken if no lesson was done today or yesterday.
    if (state.lastLessonDay !== today && state.lastLessonDay !== yesterdayStr()) state.streak = 0;
    return state;
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    return normalize(data[KEY]);
  }
  async function save(state) {
    state.updatedAt = Date.now();
    await chrome.storage.local.set({ [KEY]: state });
    return state;
  }
  async function update(fn) {
    const state = await load();
    await fn(state);
    return save(state);
  }

  function level(state, lang = state.lang) {
    const fixed = { beginner: 1, intermediate: 2, advanced: 3 }[state.settings && state.settings.difficulty];
    if (fixed) return fixed;
    const n = (state.learned[lang] || []).length;
    return n < 8 ? 1 : n < 20 ? 2 : 3;
  }

  function recordAnswer(state, lang, en, correct) {
    if (state.settings.saveActivity !== false) {
      const k = `${lang}:${en}`;
      const s = state.stats[k] || (state.stats[k] = { c: 0, w: 0 });
      correct ? s.c++ : s.w++;
    }
    state.totalAnswered++;
    state.today.answered++;
    if (correct) {
      state.totalCorrect++;
      state.today.correct++;
      const list = state.learned[lang] || (state.learned[lang] = []);
      if (!list.includes(en)) list.push(en);
    }
  }

  function completeLesson(state, xp) {
    const today = dayStr();
    if (state.lastLessonDay !== today) {
      state.streak = state.lastLessonDay === yesterdayStr() ? state.streak + 1 : 1;
      state.lastLessonDay = today;
    }
    state.xpTotal += xp;
    state.today.xp += xp;
    state.today.lessons++;
  }

  function recordQuiz(state, type, correct) {
    state.quiz.answered++;
    if (correct) state.quiz.correct++;
    const t = state.quiz.byType[type] || (state.quiz.byType[type] = { c: 0, w: 0 });
    correct ? t.c++ : t.w++;
  }
  const markSite = (state, site) => { state.sites[site] = 1; };

  // ---------- Privacy & data ----------
  function clearHistory(state) { state.history = []; }
  function deleteSaved(state) {
    for (const w of state.saved) state.removed[`${w.lang}:${w.en}`] = Date.now();
    state.saved = [];
  }
  function resetProgress(state) {
    const keep = { lang: state.lang, dailyGoal: state.dailyGoal, sound: state.sound, settings: state.settings,
      saved: state.saved, removed: state.removed, history: state.history };
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, structuredClone(DEFAULTS), keep, { resetAt: Date.now() });
  }

  function isSaved(state, lang, en) {
    return state.saved.some((w) => w.lang === lang && w.en === en);
  }
  function toggleSaved(state, item) {
    const i = state.saved.findIndex((w) => w.lang === item.lang && w.en === item.en);
    const k = `${item.lang}:${item.en}`;
    if (i >= 0) { state.saved.splice(i, 1); state.removed[k] = Date.now(); return false; }
    delete state.removed[k];
    state.saved.unshift({ ...item, at: Date.now() });
    return true;
  }

  function addHistory(state, item) {
    state.langsUsed[item.lang] = 1;
    if (state.settings.saveActivity === false) return; // "Save my learning activity" is off
    state.history = state.history.filter((h) => !(h.lang === item.lang && h.en.toLowerCase() === item.en.toLowerCase()));
    state.history.unshift({ en: item.en, lang: item.lang, word: item.word, pron: item.pron || "", at: Date.now() });
    state.history.length = Math.min(state.history.length, 60);
    state.langsUsed[item.lang] = 1;
  }

  self.DUOOGLE_STORE = { KEY, DEFAULTS, SETTINGS_DEFAULTS, ALL_TYPES, ACCENTS, normalizeSettings, applyPrefs,
    clearHistory, deleteSaved, resetProgress, ACHIEVEMENTS, checkAchievements, addHistory, load, save, update, level, recordAnswer,
    recordQuiz, markSite, completeLesson, isSaved, toggleSaved, dayStr, normalize };
})();
