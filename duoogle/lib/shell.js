// Duoogle's responsive shell, shared by Google Search, Docs, Maps and other websites.
//
//   desktop  (wide screen, mouse):  side panel (left by default) that slides open, resizes, collapses to a Sprout tab
//   tablet   (medium or touch):     narrower overlay side panel with touch-size controls
//   mobile   (phone, any rotation): floating Sprout button → compact preview sheet → expanded bottom sheet
//
// The same header, mascot, content area and progress footer are used everywhere; only the frame changes.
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
   *   fab: { left|right, top|bottom }, mobile Sprout button position (CSS values)
   *   keepFocus: boolean,              clicks on the panel never take focus from the page (Google Docs)
   *   defaultOpen: boolean,            first-visit state
   *   onLangChange(lang)
   * }
   */
  async function create(opts) {
    registerFont();
    const site = opts.site;
    let state = await S.load();
    const prefsAll = (await chrome.storage.local.get(UI_KEY))[UI_KEY] || {};
    const prefs = prefsAll[site] || (prefsAll[site] = {});
    const savePrefs = () => chrome.storage.local.set({ [UI_KEY]: prefsAll });
    SND.setEnabled(state.sound !== false);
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
    root.dataset.side = opts.side || "left";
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

    const head = el("div", "dg-head dgs-head");
    head.innerHTML = `<div class="dg-logo">${M.img(24)}<span class="dgs-logo-text">${LOGO}</span></div>`;
    const sel = el("select", "dg-lang-select");
    sel.setAttribute("aria-label", "Language you're learning");
    for (const [code, l] of Object.entries(LG.LANGS)) sel.add(new Option(`${l.flag} ${l.name}`, code));
    sel.value = state.lang;
    const stats = el("div", "dg-head-stats");
    const sndBtn = el("button", "dg-icon-btn");
    const expandBtn = el("button", "dg-icon-btn dgs-expand-btn");
    const closeBtn = el("button", "dg-icon-btn dgs-close-btn");
    head.append(sel, el("div", "dg-spacer"), stats, sndBtn, expandBtn, closeBtn);

    const owlRow = el("div", "dg-owl-row dgs-owl-row");
    const mascot = M.create(48);
    const owlBox = el("div", "dg-owl");
    owlBox.append(mascot.el);
    const bubble = el("div", "dg-bubble");
    bubble.setAttribute("aria-live", "polite");
    owlRow.append(owlBox, bubble);
    const content = el("div", "dgs-content");
    const body = el("div", "dgs-body");
    content.append(body);
    const foot = el("div", "dg-progress dgs-foot");
    const toast = el("div", "dgs-toast");
    toast.setAttribute("role", "status");
    frame.append(grip, resize, head, owlRow, content, foot, toast);

    const tab = el("button", "dgs-tab", `${M.img(34)}<span class="dgs-tab-label">Duoogle</span><span class="dgs-badge" hidden></span>`);
    tab.setAttribute("aria-controls", "dgs-frame");
    const fab = el("button", "dgs-fab", `${M.img(40)}<span class="dgs-badge" hidden></span>`);
    fab.setAttribute("aria-controls", "dgs-frame");
    for (const [k, v] of Object.entries(opts.fab || { right: "16px", bottom: "88px" })) fab.style[k] = v;
    const selBtn = el("button", "dgs-selbtn", `${M.img(24)}<span>Translate</span>`);
    selBtn.setAttribute("aria-label", "Translate the selected text with Duoogle");
    selBtn.hidden = true;
    root.append(frame, tab, fab, selBtn);

    const inset = opts.inset || {};
    frame.style.setProperty("--dgs-top", (inset.top || 0) + "px");
    frame.style.setProperty("--dgs-bottom", (inset.bottom || 0) + "px");
    frame.style.setProperty("--dgs-edge", (inset.right || inset.left || 0) + "px");
    if (inset.top || inset.bottom || inset.right || inset.left) root.classList.add("dgs-floating");
    if (opts.launcher === false) root.classList.add("dgs-quiet"); // no Sprout tab until the user first opens Duoogle here

    // Dark pages get the dark theme.
    const solid = [document.body, document.documentElement].filter(Boolean)
      .map((n) => (getComputedStyle(n).backgroundColor.match(/[\d.]+/g) || []).map(Number))
      .find((c) => c.length >= 3 && (c.length < 4 || c[3] > 0));
    if (solid && (solid[0] + solid[1] + solid[2]) / 3 < 100) root.classList.add("dark");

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
      const dock = opts.dock && layout === "desktop" && root.dataset.state === "open" && opts.side !== "right" && innerWidth - width() >= 900;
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
      closeBtn.textContent = mobile ? "✕" : opts.side === "right" ? "»" : "«";
      closeBtn.title = mobile ? "Minimize to Sprout (your word stays here)" : "Collapse panel (Esc)";
      closeBtn.setAttribute("aria-label", closeBtn.title);
      sndBtn.textContent = state.sound === false ? "🔇" : "🔔";
      sndBtn.title = "Sound effects on/off";
      sndBtn.setAttribute("aria-label", sndBtn.title);
    }

    // states: closed | preview (mobile only) | open
    function setState(next, { remember = true, focus = false } = {}) {
      if (layout !== "mobile" && next === "preview") next = "open";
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
    const remembered = () => layout === "mobile" ? (prefs.sheet ? (prefs.sheet === "min" ? "closed" : "preview") : opts.defaultOpen === false ? "closed" : "preview")
      : (prefs.open ?? opts.defaultOpen ?? true) ? "open" : "closed";

    // ---------- Controls ----------
    tab.onclick = () => setState(isOpen() ? "closed" : "open", { focus: lastKeyboard });
    fab.onclick = () => setState("preview", { focus: lastKeyboard });
    closeBtn.onclick = () => setState("closed");
    expandBtn.onclick = () => setState(root.dataset.state === "open" ? "preview" : "open", { remember: false });
    sndBtn.onclick = async () => {
      await update((s) => { s.sound = s.sound === false; });
      SND.setEnabled(state.sound !== false);
      updateButtons();
      if (state.sound !== false) SND.play("correct");
    };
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
      const startX = e.clientX, startW = width(), dir = opts.side === "right" ? -1 : 1;
      root.classList.add("is-resizing");
      const move = (ev) => setWidth(startW + (ev.clientX - startX) * dir, false);
      const up = () => { resize.removeEventListener("pointermove", move); root.classList.remove("is-resizing"); savePrefs(); applyDock(); };
      resize.addEventListener("pointermove", move);
      resize.addEventListener("pointerup", up, { once: true });
      resize.addEventListener("pointercancel", up, { once: true });
    });
    resize.addEventListener("keydown", (e) => {
      const step = (e.key === "ArrowRight" ? 20 : e.key === "ArrowLeft" ? -20 : 0) * (opts.side === "right" ? -1 : 1);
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

    // ---------- Progress ----------
    function ring() {
      const pct = Math.min(1, state.today.xp / state.dailyGoal), r = 9, c = 2 * Math.PI * r;
      return `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="${r}" stroke="#E5E5E5" stroke-width="4" fill="none"/>
        <circle cx="12" cy="12" r="${r}" stroke="${pct >= 1 ? "#FFC800" : "#58CC02"}" stroke-width="4" fill="none" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 12 12)"/></svg>`;
    }
    function refreshStats() {
      stats.innerHTML = `<div class="dg-mini-ring" title="Today's XP goal">${ring()}<span>${state.today.xp}/${state.dailyGoal} XP</span></div>
        <div class="dg-mini-ring" title="Day streak">🔥 ${state.streak}</div>`;
      const lang = api.lang();
      const learned = (state.learned[lang] || []).length;
      const ach = Object.keys(state.achievements).length;
      foot.innerHTML = `<span title="Day streak">🔥 <b>${state.streak}</b></span>
        <div class="dg-track" title="Today's XP goal: ${state.today.xp}/${state.dailyGoal}" role="progressbar" aria-valuemin="0" aria-valuemax="${state.dailyGoal}" aria-valuenow="${state.today.xp}"><i style="width:${Math.min(100, (state.today.xp / state.dailyGoal) * 100)}%"></i></div>
        <span title="Words learned in ${esc(LG.LANGS[lang].name)}">📘 <b>${learned}</b> · Lv ${S.level(state, lang)}</span>
        <span title="Achievements">🏆 <b>${ach}</b>/${S.ACHIEVEMENTS.length}</span>`;
      sel.value = api.lang();
    }

    let toastTimer;
    function celebrate(list) {
      if (!list.length) return;
      const a = list[0];
      toast.innerHTML = `<b>🏆 Achievement unlocked!</b><span>${a.icon} ${esc(a.title)} · ${esc(a.desc)}</span>`;
      toast.classList.add("is-on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-on"), 4000);
      setTimeout(() => { SND.play("celebrate"); mascot.set("celebrate", 1800); }, 600);
    }

    // All profile changes go through here: saves, refreshes the footer and celebrates achievements.
    async function update(fn) {
      let fresh = [];
      state = await S.update(async (s) => { await fn(s); fresh = S.checkAchievements(s); });
      refreshStats();
      celebrate(fresh);
      return state;
    }

    // Changes from other tabs, the popup or another device (via sync).
    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area !== "local" || !changes[S.KEY]) return;
      const n = changes[S.KEY].newValue;
      if (!n) return;
      const langChanged = n.lang !== state.lang;
      state = S.normalize(n);
      SND.setEnabled(state.sound !== false);
      refreshStats();
      updateButtons();
      if (langChanged) opts.onLangChange && opts.onLangChange(state.lang);
    });

    // ---------- Selection button ----------
    let selAction = null;
    function showSelectionButton(rect, onTap, label = "Translate") {
      selAction = onTap;
      const mobile = layout === "mobile";
      selBtn.classList.toggle("is-touch", mobile || layout === "tablet");
      selBtn.querySelector("span").textContent = label;
      selBtn.hidden = false;
      const bw = selBtn.offsetWidth || 120, bh = selBtn.offsetHeight || 40;
      // On touch screens the browser's own selection menu sits above the text and the handles hang below it,
      // so Sprout goes further below the selection.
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
    function watchSelection(onText, { maxLen = 300, allowEditable = false } = {}) {
      let timer, pointerDown = false;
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
      lang: () => override || state.lang,
      setLangOverride(l) { override = l && LG.LANGS[l] ? l : null; sel.value = api.lang(); refreshStats(); },
      clearLangOverride() { override = null; },
      open(mode = "preview", o) { setState(layout === "mobile" ? mode : "open", o); },
      expand() { setState("open", { remember: false }); },
      close() { setState("closed"); },
      isOpen, setState, remembered, update, refreshStats, celebrate,
      owl(mood, text, holdMs) { mascot.set(mood, holdMs); if (text != null) bubble.innerHTML = text; },
      setBadge(text) {
        root.querySelectorAll(".dgs-badge").forEach((b) => { b.hidden = !text; b.textContent = text || ""; });
      },
      showSelectionButton, hideSelectionButton, watchSelection,
      scrollTop() { content.scrollTop = 0; },
      onStateChange: null, onLayout: null,
    };
    applyLayout();
    refreshStats();
    setState(remembered(), { remember: false });
    return api;
  }

  self.DUOOGLE_SHELL = { create, detectLayout };
})();
