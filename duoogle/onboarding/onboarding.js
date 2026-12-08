// Bongo's first-time introduction. Seven short screens: welcome → search → highlight → learn → languages →
// customize → "we're a team". Progress and choices are saved as you go (and synced), Skip works at any time,
// and Settings › "Replay the introduction" brings it back.
(async function () {
  const S = DUOOGLE_STORE, M = DUOOGLE_MASCOT, LG = DUOOGLE_LANG, L = DUOOGLE_LESSON, SND = DUOOGLE_SOUND, Q = DUOOGLE_QUIZ;
  const { el, esc } = L;
  const $ = (id) => document.getElementById(id);
  const app = $("app"), stage = $("stage"), bubble = $("bubble");
  let state = await S.load();
  S.applyPrefs(state);

  $("logo").innerHTML = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([c, col]) => `<span style="color:${col}">${c}</span>`).join("");

  // ---------- Bongo ----------
  const bongo = M.create(180);
  $("bongo").append(bongo.el);
  const calm = () => !state.settings.animations || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mood = (m, hold) => bongo.set(state.settings.animations ? m : "idle", hold);
  function sizeBongo() {
    const phone = innerWidth < 720 || innerHeight < 560;
    const solo = app.dataset.step === "welcome" || app.dataset.step === "final";
    bongo.el.style.setProperty("--mascot-size", (solo ? (phone ? 132 : 210) : phone ? 84 : 168) + "px");
  }
  addEventListener("resize", sizeBongo);

  function look() {
    const c = state.settings;
    const dark = c.theme === "dark" || (c.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    app.classList.toggle("dark", dark);
    document.body.classList.toggle("dark", dark);
    app.classList.toggle("dg-still", !c.animations);
  }
  look();

  const save = async (fn) => { state = await S.update(fn); S.applyPrefs(state); look(); return state; };
  const LN = () => LG.LANGS[state.lang].name;

  // Speech bubble: paragraphs appear one at a time (tap to show them all), each with its own expression.
  let run = 0;
  const wait = (ms, my) => new Promise((res, rej) => setTimeout(() => (my === run ? res() : rej("stale")), calm() ? Math.min(ms, 60) : ms));
  let sayId = 0;
  // React to something the user did: stops the scripted lines so they don't talk over the reaction.
  function react(m, html, hold = 1600) { sayId++; mood(m, hold); bubble.innerHTML = `<p class="ob-line is-on">${html}</p>`; }
  async function say(lines, my, gap = 1100) {
    const id = ++sayId;
    bubble.innerHTML = "";
    const ps = lines.map(([text]) => { const p = el("p", "ob-line", text); bubble.append(p); return p; });
    let all = false;
    bubble.onclick = () => { all = true; ps.forEach((p) => p.classList.add("is-on")); };
    for (let i = 0; i < lines.length; i++) {
      if (my !== run || id !== sayId) return;
      ps[i].classList.add("is-on");
      if (lines[i][1]) mood(lines[i][1]);
      if (i < lines.length - 1 && !all) await wait(gap, my).catch(() => {});
    }
  }

  // ---------- Steps ----------
  const STEPS = [
    { id: "welcome", next: "Alright, let's go!", render: welcome },
    { id: "search", render: searchDemo },
    { id: "highlight", render: highlightDemo },
    { id: "learn", render: learnDemo },
    { id: "languages", render: languages },
    { id: "customize", render: customize },
    { id: "final", next: "Let's go!", render: finale },
  ];
  let step = 0;

  $("dots").innerHTML = STEPS.map(() => "<i></i>").join("");
  function go(i, { skipped = false } = {}) {
    step = Math.max(0, Math.min(STEPS.length - 1, i));
    const s = STEPS[step];
    run++;
    app.dataset.step = s.id;
    $("bar").style.width = `${((step + 1) / STEPS.length) * 100}%`;
    $("count").textContent = `${step + 1} / ${STEPS.length}`;
    document.querySelector(".ob-progress").setAttribute("aria-valuenow", String(step + 1));
    [...$("dots").children].forEach((d, k) => d.classList.toggle("is-on", k <= step));
    $("back").hidden = step === 0;
    $("skip").hidden = s.id === "final";
    $("next").textContent = s.next || "Next";
    stage.innerHTML = "";
    stage.hidden = s.id === "welcome" || s.id === "final";
    sizeBongo();
    s.render(run, { skipped });
    $("main").scrollTop = 0;
    scrollTo(0, 0);
    save((st) => { st.onboarding.step = Math.max(st.onboarding.step, step); st.onboarding.at = Date.now(); });
    $("next").focus({ preventScroll: true });
  }
  $("next").onclick = () => (step === STEPS.length - 1 ? finish() : go(step + 1));
  $("back").onclick = () => go(step - 1);
  $("skip").onclick = async () => { await save((st) => { st.onboarding.skipped = true; }); go(STEPS.length - 1, { skipped: true }); };
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, select, textarea")) return;
    if (e.key === "ArrowRight" && step < STEPS.length - 1) go(step + 1);
    if (e.key === "ArrowLeft" && step > 0) go(step - 1);
  });

  async function finish() {
    await save((st) => { st.onboarding.done = true; st.onboarding.at = Date.now(); });
    SND.play("celebrate");
    location.href = "https://www.google.com/search?q=" + encodeURIComponent("good morning");
  }

  // ---------- 1. Welcome ----------
  function welcome(my) {
    say([
      ["Hey! So... Duo sent me.", "wave"],
      ["Apparently, he's getting pretty tired of waiting for you to finish your lessons.", "confused"],
      ["He said something about you being <i>“too busy”</i> again.", "meh"],
      ["Anyway, I'm here to see if I can get you learning without making you open another app.", "shrug"],
      ["Just search, highlight a word, and I'll take it from here.", "point"],
      ["Don't worry. I promise I'm a little less demanding than Duo.", "thumbs"],
    ], my, 1500);
  }

  // A small browser window for the demos.
  function browser(url, inner) {
    return `<div class="ob-win"><div class="ob-win-bar"><i></i><i></i><i></i><span>${esc(url)}</span></div><div class="ob-win-body">${inner}</div></div>`;
  }
  const replayBtn = (fn) => { const b = el("button", "ob-replay", "↻ Replay"); b.onclick = fn; stage.append(b); };
  const typeInto = async (node, text, my) => { node.textContent = ""; for (const ch of text) { node.textContent += ch; await wait(55, my); } };

  // ---------- 2. Search ----------
  function searchDemo(my) {
    say([["Looking up something? Might as well learn a word while you're at it.", "think"],
      ["Search like you always do. I'll show the translation, how to say it, an example and a quick quiz. You don't even have to ask.", "point"]], my, 1400);
    stage.innerHTML = browser("google.com/search", `
      <div class="ob-search"><span class="ob-glass">🔍</span><span class="ob-typed"></span><span class="ob-caret"></span></div>
      <div class="ob-results"><i></i><i></i><i></i><i></i></div>
      <div class="ob-mini">
        <div class="ob-mini-head">${M.img(20)}<b>Learn</b><span>Vocabulary</span><span>Settings</span></div>
        <div class="ob-mini-orig">beautiful</div>
        <div class="ob-mini-word"><button class="ob-say" title="Listen">🔊</button><div><b lang="es">hermoso</b><small>Sounds like: <b>ehr-MOH-soh</b></small></div></div>
        <div class="ob-mini-ex" lang="es">¡Qué día tan <b>hermoso</b>!<small>What a beautiful day!</small></div>
        <div class="ob-mini-row"><span class="ob-mini-save">☆ Save</span><span class="ob-mini-quiz">🎯 Quick quiz</span></div>
      </div>`);
    stage.querySelector(".ob-say").onclick = () => L.speak("hermoso", "es");
    const play = async () => {
      const mine = run;
      const win = stage.querySelector(".ob-win");
      win.classList.remove("is-found");
      try {
        await wait(500, mine);
        await typeInto(stage.querySelector(".ob-typed"), "beautiful in Spanish", mine);
        await wait(500, mine);
        win.classList.add("is-found");
        mood("surprised", 1200);
      } catch {}
    };
    replayBtn(play);
    play();
  }

  // ---------- 3. Highlight ----------
  const PLACES = [
    { id: "search", name: "Search", url: "google.com/search", text: "Cats are <w>curious</w> animals that sleep most of the day.", en: "curious", es: "curioso", pron: "koo-RYOH-soh" },
    { id: "docs", name: "Docs", url: "docs.google.com", text: "Meeting notes: the deadline is <w>tomorrow</w>, so please review the draft.", en: "tomorrow", es: "mañana", pron: "mah-NYAH-nah" },
    { id: "maps", name: "Maps", url: "google.com/maps", text: "Café de la Plaza · <w>Open</w> until 11 PM · Great terrace", en: "open", es: "abierto", pron: "ah-BYEHR-toh" },
    { id: "web", name: "Websites", url: "any website", text: "The view from the terrace is absolutely <w>breathtaking</w>.", en: "breathtaking", es: "impresionante", pron: "eem-preh-syoh-NAHN-teh" },
  ];
  function highlightDemo(my) {
    say([["See a word you don't know? Just highlight it. I'll take it from here.", "point"],
      ["Works in Google Search, Docs, Maps and most other websites. I never change your page or your documents.", "idle"]], my, 1500);
    let i = 0, timer = null;
    const tabs = el("div", "ob-places");
    tabs.setAttribute("role", "tablist");
    PLACES.forEach((p, k) => {
      const b = el("button", "ob-place", esc(p.name));
      b.setAttribute("role", "tab");
      b.onclick = () => { clearTimeout(timer); show(k, true); };
      tabs.append(b);
    });
    const box = el("div", "ob-hl-box");
    stage.append(tabs, box);
    async function show(k, manual) {
      i = k;
      const p = PLACES[k], mine = run;
      [...tabs.children].forEach((b, n) => { b.classList.toggle("is-on", n === k); b.setAttribute("aria-selected", String(n === k)); });
      box.innerHTML = browser(p.url, `<div class="ob-page ob-page-${p.id}">
          ${p.id === "maps" ? `<div class="ob-map"><i class="ob-pin">📍</i></div>` : p.id === "docs" ? `<div class="ob-doc-bar"><i></i><i></i><i></i><i></i></div>` : ""}
          <p class="ob-para">${p.text.replace(/<w>(.*?)<\/w>/, '<span class="ob-w">$1</span>')}</p>
          <span class="ob-selbtn">${M.img(18)}Translate</span>
          <div class="ob-pop"><b lang="es">${esc(p.es)}</b><small>${esc(p.en)} · ${esc(p.pron)}</small></div>
        </div>`);
      const page = box.querySelector(".ob-page");
      try {
        await wait(400, mine); page.classList.add("is-sel");
        await wait(700, mine); page.classList.add("is-btn");
        await wait(900, mine); page.classList.add("is-open"); mood("surprised", 900);
        if (!manual) { await wait(2600, mine); timer = setTimeout(() => mine === run && show((i + 1) % PLACES.length), 0); }
      } catch {}
    }
    show(0);
  }

  // ---------- 4. Learn (a real mini quiz) ----------
  const QUIZ = [
    { type: "🔘 Multiple choice", prompt: "Which one means “cat”?", options: ["perro", "gato", "casa"], answer: "gato", say: "gato" },
    { type: "🧩 Fill in the blank", prompt: "El ____ duerme en el sofá.", sub: "The cat sleeps on the sofa.", options: ["mesa", "gato", "rojo"], answer: "gato" },
    { type: "🗣️ Pronunciation", prompt: "How do you say “gracias”?", options: ["GRAY-shuz", "GRAH-syahs", "grah-KEE-ahs"], answer: "GRAH-syahs", say: "gracias" },
  ];
  const RIGHT = ["Look at you! Duo would be so confused right now.", "Correct. See? No app required.", "Yes! I'm telling Duo about this one."];
  const WRONG = ["Oof. I won't tell Duo. Try again.", "Close-ish. Have another go.", "Nope. We'll pretend that didn't happen."];
  function learnDemo(my) {
    say([["Quick questions, new words, and maybe a little XP. See? Learning isn't that hard.", "idle"], ["Go on, try one.", "point"]], my, 1300);
    let q = 0, xp = 0;
    const card = el("div", "ob-quiz");
    const feats = el("div", "ob-feats", [["🎲", "Randomized quizzes"], ["🔘", "Multiple choice"], ["🧩", "Fill in the blank"], ["🗣️", "Pronunciation"],
      ["⭐", "Saved vocabulary"], ["⚡", "XP & progress"]].map(([i, t]) => `<span><i>${i}</i>${t}</span>`).join(""));
    stage.append(card, feats);
    function render() {
      const it = QUIZ[q];
      card.innerHTML = `<div class="ob-quiz-head"><span class="dq-type">${it.type}</span><span class="ob-xp">⚡ <b>${xp}</b> XP</span></div>
        <div class="ob-quiz-prompt">${esc(it.prompt).replace("____", '<span class="dq-blank">____</span>')}${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</div>
        <div class="ob-quiz-opts">${it.options.map((o) => `<button class="dg-option">${esc(o)}</button>`).join("")}</div>
        <div class="ob-quiz-fb" role="status"></div>`;
      let done = false;
      card.querySelectorAll(".dg-option").forEach((b) => (b.onclick = () => {
        if (done) return;
        if (b.textContent === it.answer) {
          done = true;
          b.classList.add("is-right");
          xp += 10;
          card.querySelector(".ob-xp b").textContent = xp;
          card.querySelector(".ob-xp").classList.add("is-pop");
          SND.play("correct");
          react("celebrate", `${RIGHT[q % RIGHT.length]} <b>+10 XP</b>`, 1600);
          if (it.say) L.speak(it.say, "es");
          const fb = card.querySelector(".ob-quiz-fb");
          const more = el("button", "dg-btn dg-btn-ghost", q < QUIZ.length - 1 ? "Another one →" : "One more round ↻");
          more.onclick = () => { q = (q + 1) % QUIZ.length; render(); mood("think"); };
          fb.append(more);
        } else {
          b.classList.add("is-wrong");
          b.disabled = true;
          SND.play("wrong");
          react("meh", `${WRONG[q % WRONG.length]}`, 1600);
        }
      }));
    }
    render();
  }

  // ---------- 5. Languages ----------
  const QUIPS = { fr: "French? Ooh là là. Fancy.", es: "Spanish! ¡Excelente elección!", de: "German. Bold. Very long words ahead.", ja: "Japanese! Three alphabets? Sure, why not.",
    it: "Italian! Mostly hand gestures, right? Kidding.", ko: "Korean! Great choice. Fun alphabet.", zh: "Chinese! Tones are tricky. I've got you.", pt: "Portuguese! Bom dia to that." };
  const LEVELS = [["beginner", "Beginner", "“Hola” is about it."], ["intermediate", "Intermediate", "I can order food. Mostly."], ["advanced", "Advanced", "Just here to show off."]];
  function languages(my) {
    say([["Okay, what are we learning?", "think"]], my);
    const c = state.settings;
    stage.innerHTML = `
      <div class="ob-field"><label for="ob-native">I speak</label><select id="ob-native" class="ds-select"></select></div>
      <div class="ob-field"><span class="ob-label" id="ob-learn-l">I want to learn</span><div class="ob-langs" role="radiogroup" aria-labelledby="ob-learn-l"></div></div>
      <div class="ob-field"><span class="ob-label" id="ob-lvl-l">My level</span><div class="ob-levels" role="radiogroup" aria-labelledby="ob-lvl-l"></div></div>`;
    const nat = stage.querySelector("#ob-native");
    nat.add(new Option("🇺🇸 English", "en"));
    for (const [code, l] of Object.entries(LG.LANGS)) nat.add(new Option(`${l.flag} ${l.name}`, code));
    nat.value = c.nativeLang;
    nat.onchange = () => save((st) => { st.settings.nativeLang = nat.value; });
    const grid = stage.querySelector(".ob-langs");
    const paintLangs = () => grid.querySelectorAll("button").forEach((b) => { const on = b.dataset.l === state.lang; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
    for (const [code, l] of Object.entries(LG.LANGS)) {
      const b = el("button", "ob-lang", `<span>${l.flag}</span>${esc(l.name)}`);
      b.dataset.l = code;
      b.setAttribute("role", "radio");
      b.onclick = async () => {
        await save((st) => { st.lang = code; st.settings.preferMyLanguage = false; });
        paintLangs();
        const same = code === state.settings.nativeLang;
        react(same ? "shrug" : "surprised", same ? "You already speak that one. Overachiever. Pick another?" : QUIPS[code.split("-")[0]] || `${esc(l.name)}! Good choice. Duo would approve. Probably.`, 1200);
      };
      grid.append(b);
    }
    paintLangs();
    const lv = stage.querySelector(".ob-levels");
    const paintLv = () => lv.querySelectorAll("button").forEach((b) => { const on = b.dataset.v === state.settings.difficulty; b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
    const LINES = { beginner: ["Everyone starts somewhere. We'll go easy.", "idle"], intermediate: ["Nice. Less hand-holding. Well, a little.", "thumbs"], advanced: ["Oh, a show-off. I like it. Typed answers it is.", "shrug"] };
    for (const [v, t, d] of LEVELS) {
      const b = el("button", "ob-level", `<b>${t}</b><small>${esc(d)}</small>`);
      b.dataset.v = v;
      b.setAttribute("role", "radio");
      b.onclick = async () => { await save((st) => { st.settings.difficulty = v; }); paintLv(); react(LINES[v][1], `${LINES[v][0]}`, 1400); };
      lv.append(b);
    }
    paintLv();
  }

  // ---------- 6. Customize ----------
  function customize(my) {
    say([["Don't worry, you can make me work the way you want.", "shrug"],
      ["Change your learning preferences, quiz frequency, appearance, and more whenever you like.", "point"]], my, 1300);
    const c = () => state.settings;
    const seg = (label, key, opts) => {
      const row = el("div", "ob-field", `<span class="ob-label">${label}</span>`);
      const g = el("div", "ds-seg");
      g.setAttribute("role", "radiogroup");
      g.setAttribute("aria-label", label);
      const paint = () => g.querySelectorAll("button").forEach((b) => { const on = b.dataset.v === String(c()[key]); b.classList.toggle("is-on", on); b.setAttribute("aria-checked", String(on)); });
      for (const [v, t] of opts) {
        const b = el("button", "ds-seg-btn", esc(t));
        b.dataset.v = v;
        b.setAttribute("role", "radio");
        b.onclick = async () => { await save((st) => { st.settings[key] = v; }); paint(); };
        g.append(b);
      }
      paint();
      row.append(g);
      return row;
    };
    const toggle = (label, get, set, onChange) => {
      const row = el("label", "ob-toggle", `<span>${label}</span>`);
      const t = el("input", "ds-switch");
      Object.assign(t, { type: "checkbox", checked: get() });
      t.setAttribute("role", "switch");
      t.onchange = async () => { await save((st) => set(st, t.checked)); onChange && onChange(t.checked); };
      row.append(t);
      return row;
    };
    const grid = el("div", "ob-custom");
    grid.append(seg("Quiz me", "quizFrequency", [["every", "Every search"], ["sometimes", "Occasionally"], ["manual", "When I ask"]]));
    // Question types
    const types = el("div", "ob-field", `<span class="ob-label">Question types</span>`);
    const chips = el("div", "ds-chips");
    const paintChips = () => chips.querySelectorAll("button").forEach((b) => { const on = c().questionTypes.includes(b.dataset.t); b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
    for (const t of S.ALL_TYPES) {
      const [icon, name] = DUOOGLE_QUESTIONS.TYPES[t];
      const b = el("button", "ds-chip", `${icon} ${esc(name)}`);
      b.dataset.t = t;
      b.onclick = async () => {
        const on = new Set(c().questionTypes);
        if (on.has(t) && on.size === 1) { react("meh", `Zero question types? Nice try. Keep at least one.`, 1400); return; }
        on.has(t) ? on.delete(t) : on.add(t);
        await save((st) => { st.settings.questionTypes = S.ALL_TYPES.filter((x) => on.has(x)); });
        paintChips();
      };
      chips.append(b);
    }
    paintChips();
    types.append(chips);
    grid.append(types);
    grid.append(seg("Look", "theme", [["light", "Light"], ["dark", "Dark"], ["system", "System"]]));
    // Where it appears
    const where = el("div", "ob-field", `<span class="ob-label">Where I show up</span>`);
    const wbox = el("div", "ob-where");
    for (const [id, name] of [["search", "Google Search"], ["docs", "Google Docs"], ["maps", "Google Maps"], ["web", "Other websites"]]) {
      wbox.append(toggle(name, () => c().sites[id] !== false, (st, v) => { st.settings.sites[id] = v; },
        (v) => { if (!v) { react("meh", `Fine. I'll stay out of ${esc(name)}. For now.`, 1400); } }));
    }
    where.append(wbox);
    grid.append(where);
    const more = el("div", "ob-field", `<span class="ob-label">Me and notifications</span>`);
    const mbox = el("div", "ob-where");
    mbox.append(
      toggle("Mascot animations", () => c().animations, (st, v) => { st.settings.animations = v; },
        (v) => react(v ? "celebrate" : "idle", v ? "Ah, I can move again!" : "Fine. I'll stand very, very still.", 1400)),
      toggle("XP notifications", () => c().xpNotifications, (st, v) => { st.settings.xpNotifications = v; }),
      toggle("Streak reminders", () => c().streakReminders, (st, v) => { st.settings.streakReminders = v; }),
      toggle("Daily learning reminder", () => c().reminders, (st, v) => { st.settings.reminders = v; },
        (v) => { if (v) { react("thumbs", `A little dot on my toolbar icon until you hit your goal. Subtle. Unlike some owls.`, 1400); } }),
    );
    more.append(mbox);
    grid.append(more);
    const all = el("button", "ds-link ob-all", "Open all settings ↗");
    all.onclick = () => Q.send({ type: "openOptions" });
    stage.append(grid, all);
  }

  // ---------- 7. Final ----------
  async function finale(my, { skipped }) {
    if (skipped) {
      say([["Skipping already? Classic. Duo warned me about this.", "meh"],
        ["That's fine. Everything's set up, and you can replay the intro from Settings anytime.", "shrug"],
        ["Search, highlight, learn. I'll handle the rest. Ready?", "thumbs"]], my, 1500);
      return;
    }
    mood("celebrate");
    SND.play("celebrate");
    await wait(1200, my).catch(() => {});
    say([["Alright, we're officially a team.", "thumbs"],
      ["I'll be here whenever you search, read, write, or find something you don't understand.", "point"],
      [`Let's see how much ${esc(LN())} you can learn without Duo having to chase you around.`, "shrug"],
      ["Ready?", "thumbs"]], my, 1500);
  }

  // ---------- Start: replay from Settings, resume where you left off, or begin ----------
  chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch[S.KEY] && ch[S.KEY].newValue) { state = S.normalize(ch[S.KEY].newValue); look(); } });
  const replay = location.hash === "#replay";
  const resume = !replay && !state.onboarding.done && state.onboarding.step > 0 && state.onboarding.step < STEPS.length - 1;
  go(resume ? state.onboarding.step : 0);
  if (resume) setTimeout(() => { bubble.insertAdjacentHTML("afterbegin", `<p class="ob-line is-on ob-resume">Oh, you're back! We were right about here.</p>`); }, 50);
})();
