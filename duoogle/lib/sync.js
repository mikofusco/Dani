// Cross-device sync for the Duoogle profile (runs in the background worker).
// The full profile lives in chrome.storage.local; a compact copy is mirrored to chrome.storage.sync,
// which the browser syncs to every device signed in to the same browser account (Chrome or Firefox).
// storage.sync limits: 8 KB per item, ~100 KB total, so the profile is split into chunks.
(function () {
  const S = self.DUOOGLE_STORE;
  const META = "dgs_meta", PART = "dgs_", CHUNK = 3500, MAX_CHUNKS = 24;
  // Escape non-ASCII so every chunk's byte size is predictable.
  const ascii = (str) => str.replace(/[\u007f-￿]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

  function compact(st, level) {
    const keepSaved = [250, 150, 80][level], keepHist = [25, 10, 0][level];
    const saved = st.saved.slice(0, keepSaved).map((w) => level
      ? { en: w.en, lang: w.lang, word: w.word, pron: w.pron, at: w.at }
      : { en: w.en, lang: w.lang, word: w.word, pron: w.pron, example: w.example, exampleEn: w.exampleEn, at: w.at });
    const statKeys = Object.keys(st.stats).slice(-[400, 150, 0][level]);
    const removed = Object.fromEntries(Object.entries(st.removed || {})
      .filter(([, t]) => Date.now() - t < 90 * 864e5).slice(-150));
    return {
      lang: st.lang, dailyGoal: st.dailyGoal, sound: st.sound, otherSites: st.otherSites,
      xpTotal: st.xpTotal, streak: st.streak, lastLessonDay: st.lastLessonDay, today: st.today,
      learned: st.learned, stats: Object.fromEntries(statKeys.map((k) => [k, st.stats[k]])), saved, removed,
      history: st.history.slice(0, keepHist), totalCorrect: st.totalCorrect, totalAnswered: st.totalAnswered,
      quiz: st.quiz, achievements: st.achievements, sites: st.sites, langsUsed: st.langsUsed, updatedAt: st.updatedAt,
      settings: st.settings, resetAt: st.resetAt || 0, onboarding: st.onboarding,
    };
  }

  async function push(state, device) {
    let str = "";
    for (let level = 0; level < 3; level++) {
      str = ascii(JSON.stringify(compact(state, level)));
      if (Math.ceil(str.length / CHUNK) <= MAX_CHUNKS) break;
    }
    const n = Math.min(MAX_CHUNKS, Math.ceil(str.length / CHUNK));
    const old = (await chrome.storage.sync.get(META))[META];
    const items = { [META]: { n, updatedAt: state.updatedAt, device } };
    for (let i = 0; i < n; i++) items[PART + i] = str.slice(i * CHUNK, (i + 1) * CHUNK);
    await chrome.storage.sync.set(items);
    if (old && old.n > n) await chrome.storage.sync.remove([...Array(old.n - n)].map((_, i) => PART + (n + i)));
  }

  async function pull() {
    const meta = (await chrome.storage.sync.get(META))[META];
    if (!meta || !meta.n) return null;
    const keys = [...Array(meta.n)].map((_, i) => PART + i);
    const parts = await chrome.storage.sync.get(keys);
    try { return { meta, state: JSON.parse(keys.map((k) => parts[k] || "").join("")) }; } catch { return null; }
  }

  // Combine two copies of the profile without losing progress made on either device.
  function merge(local, remote) {
    const A = S.normalize(local), B = S.normalize(remote);
    const newer = (B.updatedAt || 0) > (A.updatedAt || 0) ? B : A;
    const m = S.normalize(structuredClone(A));
    for (const k of ["lang", "dailyGoal", "sound", "otherSites", "settings"]) m[k] = structuredClone(newer[k]);
    // A progress reset on one device wins over older progress from another.
    const resetA = A.resetAt || 0, resetB = B.resetAt || 0;
    if (resetB > resetA && (A.updatedAt || 0) < resetB) return S.normalize(structuredClone(B));
    if (resetA > resetB && (B.updatedAt || 0) < resetA) return S.normalize(structuredClone(A));
    for (const k of ["xpTotal", "totalCorrect", "totalAnswered"]) m[k] = Math.max(A[k] || 0, B[k] || 0);
    // The introduction counts as seen once any device has finished or skipped it.
    m.onboarding = { step: Math.max(A.onboarding.step, B.onboarding.step), done: A.onboarding.done || B.onboarding.done,
      skipped: A.onboarding.skipped || B.onboarding.skipped, at: Math.max(A.onboarding.at, B.onboarding.at) };
    if ((B.lastLessonDay || "") > (A.lastLessonDay || "")) { m.lastLessonDay = B.lastLessonDay; m.streak = B.streak; }
    else if (B.lastLessonDay === A.lastLessonDay) m.streak = Math.max(A.streak, B.streak);
    m.today = A.today.day === B.today.day ? (B.today.xp > A.today.xp ? B.today : A.today) : (B.today.day > A.today.day ? B.today : A.today);
    m.learned = {};
    for (const src of [A.learned, B.learned]) for (const [l, list] of Object.entries(src)) m.learned[l] = [...new Set([...(m.learned[l] || []), ...list])];
    m.stats = { ...A.stats };
    for (const [k, v] of Object.entries(B.stats)) { const a = m.stats[k] || { c: 0, w: 0 }; m.stats[k] = { c: Math.max(a.c, v.c), w: Math.max(a.w, v.w) }; }
    m.removed = { ...A.removed };
    for (const [k, t] of Object.entries(B.removed || {})) m.removed[k] = Math.max(m.removed[k] || 0, t);
    const saved = new Map();
    for (const w of [...A.saved, ...B.saved]) {
      const k = `${w.lang}:${w.en}`, prev = saved.get(k);
      if (!prev || (w.at || 0) > (prev.at || 0)) saved.set(k, { ...prev, ...w });
    }
    m.saved = [...saved.values()].filter((w) => !(m.removed[`${w.lang}:${w.en}`] > (w.at || 0))).sort((x, y) => (y.at || 0) - (x.at || 0));
    const hist = new Map();
    for (const h of [...A.history, ...B.history]) {
      const k = `${h.lang}:${h.en.toLowerCase()}`;
      if (!hist.has(k) || (h.at || 0) > (hist.get(k).at || 0)) hist.set(k, h);
    }
    m.history = [...hist.values()].sort((x, y) => (y.at || 0) - (x.at || 0)).slice(0, 60);
    m.quiz = { answered: Math.max(A.quiz.answered, B.quiz.answered), correct: Math.max(A.quiz.correct, B.quiz.correct), byType: { ...A.quiz.byType } };
    for (const [t, v] of Object.entries(B.quiz.byType)) { const a = m.quiz.byType[t] || { c: 0, w: 0 }; m.quiz.byType[t] = { c: Math.max(a.c, v.c), w: Math.max(a.w, v.w) }; }
    m.achievements = { ...B.achievements, ...A.achievements };
    for (const [id, t] of Object.entries(B.achievements)) m.achievements[id] = Math.min(m.achievements[id] || t, t);
    m.sites = { ...A.sites, ...B.sites };
    m.langsUsed = { ...A.langsUsed, ...B.langsUsed };
    m.updatedAt = Math.max(A.updatedAt || 0, B.updatedAt || 0);
    return m;
  }

  // Comparable fingerprint (ignores local-only fields).
  const fingerprint = (st) => JSON.stringify(compact(S.normalize(st), 0));

  self.DUOOGLE_SYNC = { push, pull, merge, fingerprint };
})();
