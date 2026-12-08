// Duoogle Settings: one component used in the side panel / bottom sheet, the toolbar popup and the full settings page.
// Wide containers get a left menu; narrow ones get a stacked list → category page. Every change saves immediately.
(function () {
  const S = self.DUOOGLE_STORE, LG = self.DUOOGLE_LANG, L = self.DUOOGLE_LESSON;
  const { el, esc } = L;

  const langOptions = () => Object.entries(LG.LANGS).map(([c, l]) => [c, `${l.flag} ${l.name}`]);
  const nativeOptions = () => [["en", "🇺🇸 English"], ...langOptions()];
  const typeOptions = () => S.ALL_TYPES.map((t) => {
    const T = self.DUOOGLE_QUESTIONS ? self.DUOOGLE_QUESTIONS.TYPES[t] : null;
    return [t, T ? `${T[0]} ${T[1]}` : t];
  });
  const SITES = [
    ["search", "Google Search", [["panel", "Side panel"], ["icon", "Floating icon only"]]],
    ["docs", "Google Docs", [["popup", "Small pop-up on highlight"], ["panel", "Side panel"]]],
    ["maps", "Google Maps", [["dropdown", "Dropdown panel"], ["panel", "Full side panel"]]],
    ["web", "Other websites", [["icon", "Floating icon on highlight"], ["panel", "Open panel on highlight"]]],
  ];

  // Categories and their items. key = path in the profile ("settings.theme", "lang", ...).
  function categories() {
    return [
      { id: "language", icon: "🌐", title: "Language", desc: "What you learn and how it sounds", items: [
        { type: "select", key: "lang", label: "I'm learning", options: langOptions },
        { type: "select", key: "settings.nativeLang", label: "My language", desc: "Meanings of words you look up in the language you're learning are shown in this language.", options: nativeOptions },
        { type: "accent", label: "Pronunciation accent", desc: "Used when Duoogle reads words aloud (if your device has that voice)." },
        { type: "toggle", key: "settings.autoDetect", label: "Detect languages automatically", desc: "Recognizes words already in the language you're learning, and searches like “cat in French”." },
        { type: "toggle", key: "settings.preferMyLanguage", label: "Always use my learning language", desc: "Ignore other languages named in a search." },
      ] },
      { id: "learning", icon: "🎯", title: "Learning", desc: "Difficulty, quizzes and what's shown", items: [
        { type: "segmented", key: "settings.difficulty", label: "Difficulty", options: [["auto", "Auto"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]],
          desc: "Auto grows with the words you've learned. Beginner: 3 choices and hints. Advanced: typed answers." },
        { type: "segmented", key: "settings.quizFrequency", label: "Mini-quiz", options: [["every", "Every search"], ["sometimes", "Occasionally"], ["manual", "When I ask"]] },
        { type: "toggle", key: "settings.autoQuiz", label: "Open quizzes automatically", desc: "When off, quizzes wait in the Practice section until you open it." },
        { type: "slider", key: "settings.questionsPerSession", label: "Questions per session", min: 1, max: 10, step: 1, unit: "questions" },
        { type: "segmented", key: "dailyGoal", label: "Daily goal", options: [[10, "10 XP"], [20, "20 XP"], [30, "30 XP"], [50, "50 XP"]] },
        { type: "chips", key: "settings.questionTypes", label: "Question types", desc: "Pick the formats you like. At least one stays on.", options: typeOptions },
        { type: "toggle", key: "settings.showExamples", label: "Example sentences" },
        { type: "toggle", key: "settings.showRelated", label: "Related vocabulary" },
        { type: "toggle", key: "settings.showGrammar", label: "Grammar notes", desc: "Part of speech, other forms and meanings." },
      ] },
      { id: "appearance", icon: "🎨", title: "Appearance", desc: "Theme, size and the floating button", items: [
        { type: "segmented", key: "settings.theme", label: "Theme", options: [["light", "Light"], ["dark", "Dark"], ["system", "System"]] },
        { type: "segmented", key: "settings.density", label: "Layout", options: [["compact", "Compact"], ["standard", "Standard"], ["expanded", "Expanded"]],
          desc: "Expanded opens every section; Compact uses smaller text and spacing." },
        { type: "toggle", key: "settings.animations", label: "Mascot animations", desc: `${self.DUOOGLE_MASCOT ? self.DUOOGLE_MASCOT.NAME : "Mascot"} moves and reacts. Turn off for a still mascot.` },
        { type: "toggle", key: "settings.floatingIcon", label: "Floating button and tab", desc: "The icon that opens Duoogle. When off, use highlighting, the toolbar button or Alt+Shift+D." },
        { type: "segmented", key: "settings.panelSide", label: "Panel position", options: [["left", "Left"], ["right", "Right"]], desc: "Desktop and tablet. Google Maps always uses the right side, next to the map." },
        { type: "segmented", key: "settings.openMode", label: "Open the panel", options: [["auto", "Automatically"], ["manual", "When I ask"]], desc: "Automatically opens on Google searches." },
      ] },
      { id: "platforms", icon: "🧭", title: "Where it works", desc: "Turn sites on or off and pick the style", items: [
        ...SITES.map(([id, name, styles]) => ({ type: "site", id, label: name, styles })),
      ] },
      { id: "rewards", icon: "🏆", title: "Rewards & reminders", desc: "XP, streaks, celebrations, sound", items: [
        { type: "toggle", key: "settings.reminders", label: "Learning reminders", desc: "A small dot on the toolbar icon until you reach today's goal." },
        { type: "toggle", key: "settings.streakReminders", label: "Streak reminders", desc: "A gentle note in the panel when your streak is about to end." },
        { type: "toggle", key: "settings.xpNotifications", label: "XP notifications", desc: "A small “+10 XP” message when you earn XP." },
        { type: "toggle", key: "settings.achievementAnimations", label: "Achievement celebrations" },
        { type: "toggle", key: "settings.celebrateCorrect", label: "Mascot celebrates correct answers" },
        { type: "toggle", key: "sound", label: "Sound effects" },
      ] },
      { id: "privacy", icon: "🔒", title: "Privacy & data", desc: "What's saved and how to delete it", items: [
        { type: "info", html: `<b>What Duoogle stores:</b> your settings, saved words, recent translations, quiz results, XP, streak and achievements.
          They're kept in your browser and, if sync is on, in your browser account's sync storage so your other devices get them. There's no Duoogle server.
          <br><b>What's sent out:</b> only text you choose to translate, to Google Translate (or MyMemory as a backup).` },
        { type: "toggle", key: "settings.saveActivity", label: "Save my learning activity", desc: "Keeps recent translations and per-word quiz results. XP, streak and saved words are always kept." },
        { type: "toggle", key: "settings.sync", label: "Sync across my devices", desc: "Uses your browser account (Chrome or Firefox Sync)." },
        { type: "action", id: "vocab", label: "View saved vocabulary", run: (ctx) => ctx.onShowVocab && ctx.onShowVocab() },
        { type: "action", id: "history", label: "Clear translation history", confirm: "Clear your recent translations?", run: () => S.update((s) => S.clearHistory(s)), done: "History cleared" },
        { type: "action", id: "saved", label: "Delete saved vocabulary", danger: true, confirm: (st) => `Delete all ${st.saved.length} saved words on every device?`, run: () => S.update((s) => S.deleteSaved(s)), done: "Saved words deleted" },
        { type: "action", id: "reset", label: "Reset learning progress", danger: true, confirm: "Reset XP, streak, levels, quiz results and achievements? Saved words and settings stay.", run: () => S.update((s) => S.resetProgress(s)), done: "Progress reset" },
        { type: "action", id: "unsync", label: "Remove synced copy", confirm: "Remove Duoogle's data from your browser account's sync storage? This device keeps its copy.", run: () => self.DUOOGLE_QUIZ.send({ type: "clearSynced" }), done: "Synced copy removed" },
      ] },
    ];
  }

  const get = (o, path) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  const set = (o, path, v) => { const ks = path.split("."); const last = ks.pop(); ks.reduce((a, k) => a[k] || (a[k] = {}), o)[last] = v; };

  /** opts: { mode: "auto" | "stacked" | "sidebar", onShowVocab(), onChange(state), showFullLink } */
  function mount(container, opts = {}) {
    let state = null, active = null, toastTimer = null;
    const root = el("div", "ds");
    container.innerHTML = "";
    container.append(root);
    const toast = el("div", "ds-toast", "✓ Saved");
    toast.setAttribute("role", "status");

    const wide = () => opts.mode === "sidebar" || (opts.mode !== "stacked" && root.clientWidth >= 640);

    async function save(path, value) {
      state = await S.update((s) => { set(s, path, value); });
      S.applyPrefs(state);
      flash("✓ Saved");
      opts.onChange && opts.onChange(state, path);
      renderPane(true);
    }
    function flash(text) {
      toast.textContent = text;
      toast.classList.add("is-on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-on"), 1400);
    }

    function render() {
      const cats = categories();
      const isWide = wide();
      root.classList.toggle("is-wide", isWide);
      if (isWide && !active) active = cats[0].id;
      root.innerHTML = "";
      const nav = el("nav", "ds-nav");
      nav.setAttribute("aria-label", "Settings categories");
      nav.innerHTML = `<h2 class="ds-title">Settings</h2>`;
      for (const c of cats) {
        const b = el("button", `ds-cat ${active === c.id ? "is-on" : ""}`, `<span class="ds-cat-ico" aria-hidden="true">${c.icon}</span><span><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></span><span class="ds-go" aria-hidden="true">›</span>`);
        b.setAttribute("aria-current", active === c.id ? "page" : "false");
        b.onclick = () => { active = c.id; render(); const h = root.querySelector(".ds-pane h3"); h && h.focus(); };
        nav.append(b);
      }
      const reset = el("button", "ds-link ds-reset", "Reset all settings to default");
      reset.onclick = () => confirmIn(reset.parentElement, reset, "Reset every setting to its default? Your progress and words stay.", async () => {
        state = await S.update((s) => { s.settings = S.normalizeSettings(null); s.sound = true; s.dailyGoal = 30; });
        S.applyPrefs(state); flash("✓ Settings reset"); opts.onChange && opts.onChange(state, "settings"); render();
      });
      const navFoot = el("div", "ds-nav-foot");
      const intro = el("button", "ds-link ds-intro", `Replay ${self.DUOOGLE_MASCOT ? self.DUOOGLE_MASCOT.NAME : "the"}'s introduction`);
      intro.onclick = () => self.DUOOGLE_QUIZ.send({ type: "openIntro", replay: true });
      navFoot.append(intro, reset);
      if (opts.showFullLink) {
        const full = el("button", "ds-link", "Open full settings page ↗");
        full.onclick = () => self.DUOOGLE_QUIZ.send({ type: "openOptions" });
        navFoot.append(full);
      }
      nav.append(navFoot);
      const pane = el("section", "ds-pane");
      root.append(nav, pane, toast);
      root.dataset.view = isWide ? "both" : active ? "pane" : "list";
      renderPane(false);
    }

    function renderPane(keepScroll) {
      const pane = root.querySelector(".ds-pane");
      if (!pane) return;
      const cat = categories().find((c) => c.id === active);
      if (!cat) { pane.innerHTML = ""; return; }
      const scroll = pane.scrollTop;
      pane.innerHTML = "";
      const head = el("div", "ds-pane-head");
      if (!wide()) {
        const back = el("button", "ds-back", "‹ Settings");
        back.onclick = () => { active = null; render(); };
        head.append(back);
      }
      const h = el("h3", "ds-pane-title", `${cat.icon} ${esc(cat.title)}`);
      h.tabIndex = -1;
      head.append(h);
      pane.append(head);
      for (const item of cat.items) pane.append(control(item));
      if (keepScroll) pane.scrollTop = scroll;
    }

    function row(item, controlEl, inline = true) {
      const r = el("div", `ds-row ${inline ? "is-inline" : ""}`);
      const id = "ds-" + Math.random().toString(36).slice(2, 8);
      const text = el("div", "ds-text", `<label class="ds-label" for="${id}">${esc(item.label)}</label>${item.desc ? `<div class="ds-desc">${esc(item.desc)}</div>` : ""}`);
      controlEl.id = controlEl.id || id;
      r.append(text, controlEl);
      return r;
    }

    function control(item) {
      const v = item.key ? get(state, item.key) : null;
      switch (item.type) {
        case "toggle": {
          const t = el("input", "ds-switch");
          Object.assign(t, { type: "checkbox", checked: v !== false });
          t.setAttribute("role", "switch");
          t.onchange = () => save(item.key, t.checked);
          return row(item, t);
        }
        case "select": {
          const s = el("select", "ds-select");
          for (const [val, lab] of item.options()) s.add(new Option(lab, val));
          s.value = v;
          s.onchange = () => save(item.key, s.value);
          return row(item, s);
        }
        case "accent": {
          const list = S.ACCENTS[state.lang];
          const s = el("select", "ds-select");
          if (!list) { s.add(new Option("Standard", "")); s.disabled = true; }
          else { s.add(new Option("Default", "")); for (const [val, lab] of list) s.add(new Option(lab, val)); s.value = state.settings.accents[state.lang] || ""; }
          s.onchange = () => { const a = { ...state.settings.accents }; if (s.value) a[state.lang] = s.value; else delete a[state.lang]; save("settings.accents", a); };
          return row({ ...item, desc: list ? item.desc : `${LG.LANGS[state.lang].name} uses one standard accent.` }, s);
        }
        case "segmented": {
          const g = el("div", "ds-seg");
          g.setAttribute("role", "radiogroup");
          for (const [val, lab] of item.options) {
            const b = el("button", `ds-seg-btn ${String(v) === String(val) ? "is-on" : ""}`, esc(lab));
            b.setAttribute("role", "radio");
            b.setAttribute("aria-checked", String(String(v) === String(val)));
            b.onclick = () => save(item.key, typeof val === "number" ? val : val);
            g.append(b);
          }
          return row(item, g, false);
        }
        case "slider": {
          const wrap = el("div", "ds-slider");
          const r = el("input");
          Object.assign(r, { type: "range", min: item.min, max: item.max, step: item.step, value: v });
          const out = el("output", "", `${v} ${item.unit}`);
          r.oninput = () => (out.textContent = `${r.value} ${item.unit}`);
          r.onchange = () => save(item.key, +r.value);
          wrap.append(r, out);
          return row(item, wrap, false);
        }
        case "chips": {
          const g = el("div", "ds-chips");
          const on = new Set(v);
          for (const [val, lab] of item.options()) {
            const b = el("button", `ds-chip ${on.has(val) ? "is-on" : ""}`, esc(lab));
            b.setAttribute("aria-pressed", String(on.has(val)));
            b.onclick = () => {
              if (on.has(val) && on.size === 1) { flash("Keep at least one"); return; }
              on.has(val) ? on.delete(val) : on.add(val);
              save(item.key, S.ALL_TYPES.filter((t) => on.has(t)));
            };
            g.append(b);
          }
          const all = el("button", "ds-link", on.size === S.ALL_TYPES.length ? "" : "Select all");
          all.onclick = () => save(item.key, S.ALL_TYPES.slice());
          const box = el("div");
          box.append(g, all);
          return row(item, box, false);
        }
        case "site": {
          const r = el("div", "ds-row ds-site");
          const enabled = state.settings.sites[item.id] !== false;
          const t = el("input", "ds-switch");
          Object.assign(t, { type: "checkbox", checked: enabled, id: "ds-site-" + item.id });
          t.setAttribute("role", "switch");
          t.onchange = () => save(`settings.sites.${item.id}`, t.checked);
          const s = el("select", "ds-select");
          for (const [val, lab] of item.styles) s.add(new Option(lab, val));
          s.value = state.settings.styles[item.id];
          s.disabled = !enabled;
          s.setAttribute("aria-label", `${item.label} style`);
          s.onchange = () => save(`settings.styles.${item.id}`, s.value);
          const top = el("div", "ds-row is-inline", `<div class="ds-text"><label class="ds-label" for="ds-site-${item.id}">${esc(item.label)}</label></div>`);
          top.append(t);
          r.append(top, s);
          return r;
        }
        case "info":
          return el("div", "ds-info", item.html);
        case "action": {
          const r = el("div", "ds-row ds-action");
          const b = el("button", `ds-btn ${item.danger ? "is-danger" : ""}`, esc(item.label));
          b.onclick = () => {
            const go = async () => { await item.run({ onShowVocab: opts.onShowVocab }); state = await S.load(); if (item.done) flash("✓ " + item.done); opts.onChange && opts.onChange(state, item.id); };
            if (!item.confirm) return go();
            confirmIn(r, b, typeof item.confirm === "function" ? item.confirm(state) : item.confirm, go, item.danger);
          };
          r.append(b);
          return r;
        }
      }
      return el("div");
    }

    // Inline confirmation (no browser pop-ups that would block the page).
    function confirmIn(box, btn, text, onYes, danger = true) {
      btn.hidden = true;
      const c = el("div", "ds-confirm", `<p>${esc(text)}</p>`);
      c.setAttribute("role", "alertdialog");
      const yes = el("button", `ds-btn ${danger ? "is-danger" : ""}`, "Yes, continue");
      const no = el("button", "ds-btn", "Cancel");
      yes.onclick = async () => { c.remove(); btn.hidden = false; await onYes(); };
      no.onclick = () => { c.remove(); btn.hidden = false; btn.focus(); };
      c.append(yes, no);
      box.append(c);
      no.focus();
    }

    let lastWide = null;
    new ResizeObserver(() => { const w = wide(); if (w !== lastWide && state) { lastWide = w; render(); } }).observe(root);
    chrome.storage.onChanged.addListener((c, area) => {
      if (area === "local" && c[S.KEY] && c[S.KEY].newValue && state && c[S.KEY].newValue.updatedAt !== state.updatedAt) {
        state = S.normalize(c[S.KEY].newValue);
        renderPane(true);
      }
    });
    S.load().then((s) => { state = s; lastWide = wide(); render(); });
    return { open(id) { active = id; render(); } };
  }

  self.DUOOGLE_SETTINGS_UI = { mount, categories };
})();
