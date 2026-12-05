// Progress & settings, saved in chrome.storage.local.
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
  };

  function dayStr(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function yesterdayStr() {
    const d = new Date(); d.setDate(d.getDate() - 1); return dayStr(d);
  }

  function normalize(s) {
    const state = Object.assign(structuredClone(DEFAULTS), s || {});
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
    await chrome.storage.local.set({ [KEY]: state });
    return state;
  }
  async function update(fn) {
    const state = await load();
    await fn(state);
    return save(state);
  }

  function level(state, lang = state.lang) {
    const n = (state.learned[lang] || []).length;
    return n < 8 ? 1 : n < 20 ? 2 : 3;
  }

  function recordAnswer(state, lang, en, correct) {
    const k = `${lang}:${en}`;
    const s = state.stats[k] || (state.stats[k] = { c: 0, w: 0 });
    correct ? s.c++ : s.w++;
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

  function isSaved(state, lang, en) {
    return state.saved.some((w) => w.lang === lang && w.en === en);
  }
  function toggleSaved(state, item) {
    const i = state.saved.findIndex((w) => w.lang === item.lang && w.en === item.en);
    if (i >= 0) { state.saved.splice(i, 1); return false; }
    state.saved.unshift({ ...item, at: Date.now() });
    return true;
  }

  function addHistory(state, item) {
    state.history = state.history.filter((h) => !(h.lang === item.lang && h.en.toLowerCase() === item.en.toLowerCase()));
    state.history.unshift({ en: item.en, lang: item.lang, word: item.word, pron: item.pron || "", at: Date.now() });
    state.history.length = Math.min(state.history.length, 60);
  }

  self.DUOOGLE_STORE = { addHistory, load, save, update, level, recordAnswer, completeLesson, isSaved, toggleSaved, dayStr };
})();
