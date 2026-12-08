// Duoogle's responsive shell, shared by Google Search, Docs, Maps and other websites.
//
//   desktop  (wide screen, mouse):  side panel (left by default) that slides open, resizes, collapses to a Bongo tab
//   tablet   (medium or touch):     narrower overlay side panel with touch-size controls
//   mobile   (phone, any rotation): floating Bongo button → compact preview sheet → expanded bottom sheet
//
// The same compact header and Learn | Vocabulary | Settings tabs are used everywhere; only the frame changes.
// Settings (theme, layout density, panel side, open mode, floating icon, per-site on/off and style) apply live.
(function () {
  const S = self.DUOOGLE_STORE, M = self.DUOOGLE_MASCOT, LG = self.DUOOGLE_LANG, L = self.DUOOGLE_LESSON, SND = self.DUOOGLE_SOUND;
  const { el, esc } = L;
  const UI_KEY = "duoogleUi"; // layout preferences stay on this device (not synced)
  const LOGO = [["D", "#58CC02"], ["u", "#58CC02"], ["o", "#4285F4"], ["o", "#EA4335"], ["g", "#FBBC05"], ["l", "#4285F4"], ["e", "#34A853"]]
    .map(([ch, col]) => `<span style="color:${col}">${ch}</span>`).join("");

  function detectLayout() {
    const w = innerWidth, h = innerHeight;
    const coarse = matchMedia("(pointer: coarse)").matches;
    if (w < 640 || (coarse && Math.min(w, h) < 600)) return "mobile";
    if (w < 1100 || coarse) return "tablet";
    return "desktop";
  }

  function registerFont() {
    if (document.getElementById("duoogle-font")) return;
    const st = document.createElement("style");
    st.id = "duoogle-font";
    st.textContent = `@font-face { font-family: "Nunito"; src: url("${chrome.runtime.getURL("fonts/nunito.woff2")}") format("woff2"); font-weight: 200 1000; font-display: swap; }
      html.duoogle-docked { margin-left: var(--duoogle-dock, 0px) !important; transition: margin-left .25s ease; }`;
    (document.head || document.documentElement).append(st);
  }

  /**
   * opts: {
   *   site: "search" | "docs" | "maps" | "web",
   *   side: "left" | "right",          desktop/tablet panel side
   *   dock: boolean,                   push the page over instead of covering it (desktop, when there's room)
   *   inset: { top, right, bottom },   desktop panel inset in px (e.g. to keep Maps controls visible)
   *   fab: { left|right, top|bottom }, mobile Bongo button position (CSS values)
   *   keepFocus: boolean,              clicks on the panel never take focus from the page (Google Docs)
   *   defaultOpen: boolean,            first-visit state
   *   onLangChange(lang)
   * }
   */
  async function create(opts) {
    registerFont();
    const site = opts.site;
    let state = await S.load();
    S.applyPrefs(state);
    const prefsAll = (await chrome.storage.local.get(UI_KEY))[UI_KEY] || {};
    const prefs = prefsAll[site] || (prefsAll[site] = {});
    const savePrefs = () => chrome.storage.local.set({ [UI_KEY]: prefsAll });
    const cfg = () => state.settings;
    const style = () => cfg().styles[site];
    const enabled = () => cfg().sites[site] !== false;
    const side = () => opts.fixedSide || cfg().panelSide || opts.side || "left";
    if (!state.sites[site]) state = await S.update((s) => { S.markSite(s, site); S.checkAchievements(s); });

    // ---------- DOM ----------
    const host = document.createElement("div");
    host.id = "duoogle-shell";
    host.style.cssText = "all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483000";
    const shadow = host.attachShadow({ mode: "open" });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL("lib/ui.css");
    const root = el("div", "dg-root dgs-root");
    root.dataset.site = site;
    root.dataset.side = side();
    root.dataset.state = "closed";
    root.style.visibility = "hidden"; // until the stylesheet loads
    link.onload = () => (root.style.visibility = "");
    setTimeout(() => (root.style.visibility = ""), 1500);
    shadow.append(link, root);
    document.documentElement.append(host);

    const frame = el("aside", "dgs-frame");
    frame.id = "dgs-frame";
    frame.setAttribute("aria-label", "Duoogle language panel");
    frame.tabIndex = -1;
    const grip = el("button", "dgs-grip", "<i></i>");
    grip.setAttribute("aria-label", "Drag to resize the Duoogle sheet");
    const resize = el("div", "dgs-resize");
    Object.assign(resize, { tabIndex: 0, title: "Drag to resize (or use ← →)" });
    resize.setAttribute("role", "separator");
    resize.setAttribute("aria-orientation", "vertical");
    resize.setAttribute("aria-label", "Resize Duoogle panel");

    // Compact header: small mascot, language, today's progress, (gear and expand on phones), close.
    const head = el("div", "dg-head dgs-head");
    const mascot = M.create(30);
    const logo = el("div", "dg-logo dgs-logo");
    logo.append(mascot.el);
    logo.insertAdjacentHTML("beforeend", `<span class="dgs-logo-text">${LOGO}</span>`);
    const sel = el("select", "dg-lang-select");
    sel.setAttribute("aria-label", "Language you're learning");
    for (const [code, l] of Object.entries(LG.LANGS)) sel.add(new Option(`${l.flag} ${l.name}`, code));
    sel.value = state.lang;
    const stats = el("button", "dgs-stats");
    stats.title = "Your progress";
    const gearBtn = el("button", "dg-icon-btn dgs-gear-btn", "⚙");
    Object.assign(gearBtn, { title: "Settings" });
    gearBtn.setAttribute("aria-label", "Settings");
    const expandBtn = el("button", "dg-icon-btn dgs-expand-btn");
    const closeBtn = el("button", "dg-icon-btn dgs-close-btn");
    head.append(logo, sel, el("div", "dg-spacer"), stats, gearBtn, expandBtn, closeBtn);

    // Three sections: Learn (translations and quizzes), Vocabulary (saved words and progress), Settings.
    const tabs = el("div", "dgs-tabs");
    tabs.setAttribute("role", "tablist");
    const TABS = [["learn", "Learn"], ["vocab", "Vocabulary"], ["settings", "Settings"]];
    for (const [id, label] of TABS) {
      const b = el("button", `dgs-tabbtn dgs-tab-${id}`, label);
      Object.assign(b, { id: `dgs-t-${id}` });
      b.setAttribute("role", "tab");
      b.setAttribute("aria-controls", `dgs-p-${id}`);
      b.onclick = () => showTab(id);
      tabs.append(b);
    }
    const status = el("div", "dgs-status");
    status.setAttribute("aria-live", "polite");
    status.hidden = true;
    const content = el("div", "dgs-content");
    const body = el("div", "dgs-body dgs-pane");
    const vocabPane = el("div", "dgs-pane dgs-vocab");
    const settingsPane = el("div", "dgs-pane dgs-settings");
    [["learn", body], ["vocab", vocabPane], ["settings", settingsPane]].forEach(([id, p]) => {
      p.id = `dgs-p-${id}`;
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", `dgs-t-${id}`);
    });
    content.append(body, vocabPane, settingsPane);
    const toast = el("div", "dgs-toast");
    toast.setAttribute("role", "status");
    frame.append(grip, resize, head, tabs, status, content, toast);

    const tab = el("button", "dgs-tab", `${M.img(34)}<span class="dgs-tab-label">Duoogle</span><span class="dgs-badge" hidden></span>`);
    tab.setAttribute("aria-controls", "dgs-frame");
    const fab = el("button", "dgs-fab", `${M.img(40)}<span class="dgs-badge" hidden></span>`);
    fab.setAttribute("aria-controls", "dgs-frame");
    for (const [k, v] of Object.entries(opts.fab || { right: "16px", bottom: "88px" })) fab.style[k] = v;
    const selBtn = el("button", "dgs-selbtn", `${M.img(24)}<span>Translate</span>`);
    selBtn.setAttribute("aria-label", "Translate the selected text with Duoogle");
    selBtn.hidden = true;
    root.append(frame, tab, fab, selBtn);

    if (opts.launcher === false) root.classList.add("dgs-quiet"); // no Bongo tab until the user first opens Duoogle here

    // ---------- Settings that change the look ----------
    const solid = [document.body, document.documentElement].filter(Boolean)
      .map((n) => (getComputedStyle(n).backgroundColor.match(/[\d.]+/g) || []).map(Number))
      .find((c) => c.length >= 3 && (c.length < 4 || c[3] > 0));
    const darkPage = !!(solid && (solid[0] + solid[1] + solid[2]) / 3 < 100);
    const darkOS = matchMedia("(prefers-color-scheme: dark)");
    function applySettings() {
      const c = cfg();
      // System: follow the device's dark mode, or the page's own dark background.
      root.classList.toggle("dark", c.theme === "dark" || (c.theme === "system" && (darkOS.matches || darkPage)));
      root.dataset.density = c.density;
      root.classList.toggle("dg-still", !c.animations);
      root.classList.toggle("dgs-noicon", !c.floatingIcon);
      root.dataset.side = side();
      // Google Maps "dropdown" floats below the search box; "panel" is a full-height side panel.
      const inset = opts.inset && !(site === "maps" && style() === "panel") ? opts.inset : {};
      frame.style.setProperty("--dgs-top", (inset.top || 0) + "px");
      frame.style.setProperty("--dgs-bottom", (inset.bottom || 0) + "px");
      frame.style.setProperty("--dgs-edge", (inset.right || inset.left || 0) + "px");
      root.classList.toggle("dgs-floating", !!(inset.top || inset.bottom || inset.right || inset.left));
      host.style.display = enabled() ? "" : "none";
    }
    darkOS.addEventListener("change", applySettings);

    // ---------- Layout & state ----------
    let layout = detectLayout();
    let lastKeyboard = false;
    const widthLimits = () => [280, Math.max(300, Math.min(600, innerWidth * 0.5))];
    const defaultWidth = () => layout === "tablet" ? Math.round(Math.min(340, innerWidth * 0.42)) : Math.round(Math.min(420, Math.max(330, innerWidth * 0.26)));
    function width() {
      const [lo, hi] = widthLimits();
      const w = layout === "tablet" ? (prefs.widthTablet || defaultWidth()) : (prefs.width || defaultWidth());
      return Math.round(Math.max(lo, Math.min(hi, w)));
    }

    function applyDock() {
      const html = document.documentElement;
      const dock = opts.dock && enabled() && layout === "desktop" && root.dataset.state === "open" && side() === "left" && innerWidth - width() >= 900;
      html.classList.toggle("duoogle-docked", !!dock);
      html.style.setProperty("--duoogle-dock", dock ? width() + "px" : "0px");
    }

    function applyLayout() {
      layout = detectLayout();
      root.dataset.layout = layout;
      frame.style.setProperty("--dgs-w", width() + "px");
      const st = root.dataset.state;
      if (layout !== "mobile" && st === "preview") root.dataset.state = "open";
      frame.setAttribute("role", layout === "mobile" ? "dialog" : "complementary");
      updateButtons();
      applyDock();
    }

    function updateButtons() {
      const st = root.dataset.state, mobile = layout === "mobile";
      const open = st !== "closed";
      tab.setAttribute("aria-expanded", String(open));
      fab.setAttribute("aria-expanded", String(open));
      tab.title = open ? "Hide Duoogle" : "Open Duoogle (Alt+Shift+D)";
      fab.title = "Open Duoogle";
      expandBtn.hidden = !mobile;
      expandBtn.textContent = st === "open" ? "▾" : "▴";
      expandBtn.title = st === "open" ? "Show less" : "Show quiz, examples & more";
      expandBtn.setAttribute("aria-label", expandBtn.title);
      closeBtn.textContent = mobile ? "✕" : side() === "right" ? "»" : "«";
      closeBtn.title = mobile ? `Minimize to ${M.NAME} (your word stays here)` : "Collapse panel (Esc)";
      closeBtn.setAttribute("aria-label", closeBtn.title);
      gearBtn.hidden = !mobile;
    }

    // states: closed | preview (mobile only) | open
    function setState(next, { remember = true, focus = false } = {}) {
      if (layout !== "mobile" && next === "preview") next = "open";
      if (!enabled()) next = "closed";
      root.dataset.state = next;
      if (next !== "closed") root.classList.remove("dgs-quiet");
      if (remember) {
        if (layout === "mobile") prefs.sheet = next === "closed" ? "min" : "preview";
        else prefs.open = next === "open";
        savePrefs();
      }
      updateButtons();
      applyDock();
      if (next !== "closed") hideSelectionButton();
      if (focus && next !== "closed") setTimeout(() => frame.focus({ preventScroll: true }), 50);
      api.onStateChange && api.onStateChange(next);
    }

    const isOpen = () => root.dataset.state !== "closed";
    // "When I ask" (or Search set to icon only) never opens the panel by itself.
    const manual = () => cfg().openMode === "manual" || (site === "search" && style() === "icon");
    const remembered = () => manual() ? "closed" : layout === "mobile" ? (prefs.sheet ? (prefs.sheet === "min" ? "closed" : "preview") : opts.defaultOpen === false ? "closed" : "preview")
      : (prefs.open ?? opts.defaultOpen ?? true) ? "open" : "closed";

    // ---------- Controls ----------
    tab.onclick = () => setState(isOpen() ? "closed" : "open", { focus: lastKeyboard });
    fab.onclick = () => setState("preview", { focus: lastKeyboard });
    closeBtn.onclick = () => setState("closed");
    expandBtn.onclick = () => setState(root.dataset.state === "open" ? "preview" : "open", { remember: false });
    gearBtn.onclick = () => { showTab(activeTab === "settings" ? "learn" : "settings"); setState("open", { remember: false }); };
    stats.onclick = () => { showTab("vocab"); if (layout === "mobile") setState("open", { remember: false }); };
    sel.onchange = async () => {
      await update((s) => { s.lang = sel.value; });
      opts.onLangChange && opts.onLangChange(sel.value);
    };
    document.addEventListener("keydown", (e) => { lastKeyboard = true; if (e.altKey && e.shiftKey && (e.key === "D" || e.key === "d" || e.code === "KeyD")) { e.preventDefault(); setState(isOpen() ? "closed" : remembered() === "closed" ? (layout === "mobile" ? "preview" : "open") : remembered(), { focus: true }); } }, true);
    document.addEventListener("pointerdown", () => { lastKeyboard = false; }, true);
    frame.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); setState("closed"); (layout === "mobile" ? fab : tab).focus(); } });
    // Keys typed inside the panel belong to Duoogle, not to the page's shortcuts.
    ["keydown", "keyup", "keypress"].forEach((t) => frame.addEventListener(t, (e) => { if (e.key !== "Escape") e.stopPropagation(); }));
    if (opts.keepFocus) {
      root.addEventListener("mousedown", (e) => { if (!e.composedPath().some((n) => n.matches && n.matches("select, input, textarea"))) e.preventDefault(); });
    }

    // Resizing the side panel (mouse, touch or keyboard).
    resize.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      resize.setPointerCapture(e.pointerId);
      const startX = e.clientX, startW = width(), dir = side() === "right" ? -1 : 1;
      root.classList.add("is-resizing");
      const move = (ev) => setWidth(startW + (ev.clientX - startX) * dir, false);
      const up = () => { resize.removeEventListener("pointermove", move); root.classList.remove("is-resizing"); savePrefs(); applyDock(); };
      resize.addEventListener("pointermove", move);
      resize.addEventListener("pointerup", up, { once: true });
      resize.addEventListener("pointercancel", up, { once: true });
    });
    resize.addEventListener("keydown", (e) => {
      const step = (e.key === "ArrowRight" ? 20 : e.key === "ArrowLeft" ? -20 : 0) * (side() === "right" ? -1 : 1);
      if (step) { e.preventDefault(); setWidth(width() + step, true); }
    });
    function setWidth(w, save) {
      const [lo, hi] = widthLimits();
      w = Math.round(Math.max(lo, Math.min(hi, w)));
      if (layout === "tablet") prefs.widthTablet = w; else prefs.width = w;
      frame.style.setProperty("--dgs-w", w + "px");
      resize.setAttribute("aria-valuenow", String(w));
      if (save) { savePrefs(); applyDock(); }
    }

    // Dragging the mobile sheet: up to expand, down to shrink or minimize.
    grip.addEventListener("pointerdown", (e) => {
      if (layout !== "mobile") return;
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const y0 = e.clientY;
      let dy = 0;
      frame.classList.add("is-dragging");
      const move = (ev) => { dy = ev.clientY - y0; frame.style.setProperty("--dgs-drag", Math.max(-60, dy) + "px"); };
      const up = () => {
        grip.removeEventListener("pointermove", move);
        frame.classList.remove("is-dragging");
        frame.style.setProperty("--dgs-drag", "0px");
        const st = root.dataset.state;
        if (dy < -40) setState("open", { remember: false });
        else if (dy > 60) setState(st === "open" ? "preview" : "closed");
        else if (Math.abs(dy) < 6) setState(st === "open" ? "preview" : "open", { remember: false });
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", up, { once: true });
      grip.addEventListener("pointercancel", up, { once: true });
    });

    let resizeTimer;
    addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { const before = layout; applyLayout(); if (before !== layout) { setState(isOpen() ? (layout === "mobile" ? "preview" : "open") : "closed", { remember: false }); api.onLayout && api.onLayout(layout); } }, 120); });
    if (screen.orientation) screen.orientation.addEventListener("change", () => setTimeout(applyLayout, 200));

    // ---------- Progress (small, in the header) ----------
    function ring() {
      const pct = Math.min(1, state.today.xp / state.dailyGoal), r = 9, c = 2 * Math.PI * r;
      return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${r}" stroke="var(--dg-track,#E5E5E5)" stroke-width="4" fill="none"/>
        <circle cx="12" cy="12" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="4" fill="none" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 12 12)"/></svg>`;
    }
    function refreshStats() {
      stats.innerHTML = `${ring()}<span class="dgs-xp">${state.today.xp}/${state.dailyGoal}</span><span class="dgs-streak">🔥${state.streak}</span>`;
      stats.setAttribute("aria-label", `${state.today.xp} of ${state.dailyGoal} XP today, ${state.streak} day streak. Open Vocabulary.`);
      sel.value = api.lang();
      if (vocabUi && activeTab === "vocab" && !vocabUi.practicing) vocabUi.render();
    }

    // Short, optional messages: XP earned, achievements, streak reminders. They never block the page.
    let toastTimer;
    function showToast(html, ms = 2400, kind = "") {
      toast.className = `dgs-toast is-on ${kind}`;
      toast.innerHTML = html;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-on"), ms);
    }
    function celebrate(list) {
      if (!list.length || !cfg().achievementAnimations) return;
      const a = list[0];
      showToast(`<b>🏆 Achievement unlocked! Don't let it go to your head.</b><span>${a.icon} ${esc(a.title)} · ${esc(a.desc)}</span>`, 4000, "is-award");
      setTimeout(() => { SND.play("celebrate"); owl("celebrate", null, 1800); }, 600);
    }

    // The mascot: small, in the header. It reacts now and then; messages show in a slim line under the tabs.
    let statusTimer;
    function owl(mood, text, holdMs) {
      const c = cfg();
      if (!c.celebrateCorrect && (mood === "cheer" || mood === "celebrate")) mood = "idle";
      mascot.set(c.animations ? mood : "idle", holdMs);
      if (text == null) return;
      status.innerHTML = text;
      status.hidden = !text;
      clearTimeout(statusTimer);
      if (text && mood !== "think") statusTimer = setTimeout(() => (status.hidden = true), 5000);
    }

    // All profile changes go through here: saves, refreshes progress, shows XP and achievements.
    async function update(fn) {
      let fresh = [];
      const xpBefore = state.today.xp;
      state = await S.update(async (s) => { await fn(s); fresh = S.checkAchievements(s); });
      refreshStats();
      const gained = state.today.xp - xpBefore;
      if (fresh.length && cfg().achievementAnimations) celebrate(fresh);
      else if (gained > 0 && cfg().xpNotifications) {
        const goal = xpBefore < state.dailyGoal && state.today.xp >= state.dailyGoal;
        showToast(`<b>+${gained} XP</b>${goal ? `<span>Daily goal done! 🔥 ${state.streak} day streak. Duo who?</span>` : ""}`, goal ? 3200 : 1600, "is-xp");
      }
      return state;
    }

    function streakReminder() {
      const o = state.onboarding;
      if (!o.done && !o.skipped && !sessionStorage.getItem("duoogle-intro-hint")) {
        try { sessionStorage.setItem("duoogle-intro-hint", "1"); } catch {}
        owl("wave", `Hi, I'm ${M.NAME}. Duo sent me. <button class="dgs-intro-link">Take the 1-minute intro</button>`);
        const b = status.querySelector(".dgs-intro-link");
        if (b) b.onclick = () => self.DUOOGLE_QUIZ.send({ type: "openIntro" });
        return;
      }
      if (!cfg().streakReminders || state.streak < 1 || state.today.xp > 0) return;
      owl("meh", `🔥 Your ${state.streak}-day streak is getting nervous. One question keeps it alive.`);
    }

    // Changes from other tabs, the popup, the settings page or another device (via sync).
    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area !== "local" || !changes[S.KEY]) return;
      const n = changes[S.KEY].newValue;
      if (!n) return;
      const langChanged = n.lang !== state.lang;
      const wasEnabled = enabled();
      state = S.normalize(n);
      S.applyPrefs(state);
      applySettings();
      refreshStats();
      updateButtons();
      applyDock();
      if (!enabled()) { setState("closed", { remember: false }); hideSelectionButton(); }
      if (wasEnabled !== enabled()) api.onEnabledChange && api.onEnabledChange(enabled());
      if (langChanged) opts.onLangChange && opts.onLangChange(state.lang);
    });

    // ---------- Tabs ----------
    let activeTab = "learn", vocabUi = null, settingsUi = null;
    function showTab(id) {
      activeTab = id;
      tabs.querySelectorAll(".dgs-tabbtn").forEach((b) => {
        const on = b.id === `dgs-t-${id}`;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      [["learn", body], ["vocab", vocabPane], ["settings", settingsPane]].forEach(([k, p]) => (p.hidden = k !== id));
      root.dataset.tab = id;
      if (id === "vocab") {
        if (!vocabUi) vocabUi = self.DUOOGLE_VOCAB_UI.mount(vocabPane, { lang: () => api.lang(), state: () => state, update, owl,
          onOpenWord: (w) => { showTab("learn"); api.onOpenWord && api.onOpenWord(w); } });
        else if (!vocabUi.practicing) vocabUi.render();
      }
      if (id === "settings" && !settingsUi) settingsUi = self.DUOOGLE_SETTINGS_UI.mount(settingsPane, { mode: "stacked", showFullLink: true, onShowVocab: () => showTab("vocab") });
      content.scrollTop = 0;
    }
    tabs.addEventListener("keydown", (e) => {
      const i = TABS.findIndex(([id]) => id === activeTab);
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      const visible = TABS.filter(([id]) => !(layout === "mobile" && id === "settings"));
      const j = (visible.findIndex(([id]) => id === TABS[i][0]) + d + visible.length) % visible.length;
      showTab(visible[j][0]);
      tabs.querySelector(`#dgs-t-${visible[j][0]}`).focus();
    });

    // ---------- Selection button ----------
    let selAction = null;
    function showSelectionButton(rect, onTap, label = "Translate") {
      if (!enabled()) return;
      selAction = onTap;
      const mobile = layout === "mobile";
      selBtn.classList.toggle("is-touch", mobile || layout === "tablet");
      selBtn.querySelector("span").textContent = label;
      selBtn.hidden = false;
      const bw = selBtn.offsetWidth || 120, bh = selBtn.offsetHeight || 40;
      // On touch screens the browser's own selection menu sits above the text and the handles hang below it,
      // so Bongo goes further below the selection.
      let top = rect.bottom + (mobile ? 34 : 8);
      if (top + bh > innerHeight - 8) top = rect.top - bh - (mobile ? 56 : 8);
      const left = Math.max(8, Math.min(rect.right - bw / 2, innerWidth - bw - 8));
      selBtn.style.left = left + "px";
      selBtn.style.top = Math.max(8, top) + "px";
    }
    function hideSelectionButton() { selBtn.hidden = true; selAction = null; }
    // Act on pointerup so the page keeps its selection (and the phone keeps its selection handles).
    selBtn.addEventListener("pointerdown", (e) => e.preventDefault());
    selBtn.addEventListener("mousedown", (e) => e.preventDefault());
    selBtn.addEventListener("click", (e) => { e.preventDefault(); const a = selAction; hideSelectionButton(); a && a(); });

    // Generic selection watcher for ordinary web pages (mouse, keyboard and touch selection).
    // direct(): when true, open straight away instead of showing the floating button.
    function watchSelection(onText, { maxLen = 300, allowEditable = false, direct = null } = {}) {
      let timer, pointerDown = false, lastDirect = "";
      const check = () => {
        if (pointerDown) return;
        const s = getSelection();
        const text = s && s.rangeCount ? s.toString().replace(/\s+/g, " ").trim() : "";
        if (!text || text.length > maxLen || !/[\p{L}]/u.test(text)) return hideSelectionButton();
        const node = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement);
        if (node && node.closest("input[type=password]")) return hideSelectionButton();
        if (!allowEditable && node && node.closest("input, textarea, [contenteditable=''], [contenteditable='true']")) return hideSelectionButton();
        const range = s.getRangeAt(0);
        const rects = [...range.getClientRects()].filter((r) => r.width || r.height);
        const r = rects[rects.length - 1] || range.getBoundingClientRect();
        if (!r || (!r.width && !r.height)) return;
        if (direct && direct() && enabled()) { if (text !== lastDirect) { lastDirect = text; hideSelectionButton(); onText(text, r); } return; }
        showSelectionButton(r, () => onText(text, r));
      };
      const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(check, ms); };
      document.addEventListener("selectionchange", () => schedule(layout === "mobile" ? 400 : 250));
      document.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.composedPath().includes(host)) { pointerDown = true; } }, true);
      document.addEventListener("pointerup", (e) => { if (pointerDown) { pointerDown = false; schedule(120); } else if (e.composedPath().includes(host)) return; }, true);
      document.addEventListener("scroll", () => { if (!selBtn.hidden) schedule(80); }, { passive: true, capture: true });
    }

    // ---------- Public API ----------
    let override = null;
    const api = {
      host, root, frame, body, content, layout: () => layout, get state() { return state; },
      settings: cfg, style, enabled, manual, showTab, tab: () => activeTab, toast: showToast,
      lang: () => override || state.lang,
      setLangOverride(l) { override = l && LG.LANGS[l] ? l : null; sel.value = api.lang(); refreshStats(); },
      clearLangOverride() { override = null; },
      open(mode = "preview", o) { setState(layout === "mobile" ? mode : "open", o); },
      expand() { setState("open", { remember: false }); },
      close() { setState("closed"); },
      isOpen, setState, remembered, update, refreshStats, celebrate, owl,
      setBadge(text) {
        root.querySelectorAll(".dgs-badge").forEach((b) => { b.hidden = !text; b.textContent = text || ""; });
      },
      showSelectionButton, hideSelectionButton, watchSelection,
      scrollTop() { content.scrollTop = 0; },
      onStateChange: null, onLayout: null, onEnabledChange: null, onOpenWord: null,
    };
    applySettings();
    showTab("learn");
    applyLayout();
    refreshStats();
    setState(remembered(), { remember: false });
    setTimeout(streakReminder, 1500);
    return api;
  }

  self.DUOOGLE_SHELL = { create, detectLayout };
})();
