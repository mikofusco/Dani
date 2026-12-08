// Duoogle for Google Docs: highlight any text in a document to translate it, hear it, save it and practice it.
//
// Google Docs draws documents on a <canvas>, so normal page selection doesn't contain the text.
// Duoogle reads the highlighted text in this order:
//   1. Text in the page itself (older Docs layouts and accessibility/annotated mode).
//   2. Docs' hidden text-input frame, when it mirrors the selection.
//   3. Docs' own copy command, run when you click "Translate" (the same as pressing Ctrl+C).
// Copying text yourself (Ctrl+C) also translates it.
//
// Desktop: a small pop-up next to the selection; "More" opens the full Duoogle panel on the left.
// Phones/tablets: a Bongo button below the selection opens the Duoogle bottom sheet.
// Duoogle never changes the document: translations are only copied when you press Copy.
(function () {
  if (window.top !== window) return;
  const S = self.DUOOGLE_STORE, L = self.DUOOGLE_LESSON, M = self.DUOOGLE_MASCOT, LG = self.DUOOGLE_LANG;
  const Q = self.DUOOGLE_QUIZ, T = self.DUOOGLE_TRANSLATOR, SND = self.DUOOGLE_SOUND, E = self.DUOOGLE_ENGINE;
  const { el, esc } = L;

  const SEL_RECTS = ".kix-canvas-tile-selection rect, .kix-canvas-tile-selection > *:not(svg), .kix-selection-overlay";
  const EDITOR = ".kix-appview-editor";
  const MAX_CHARS = 400;

  let state, host, root, card, chip, mascot, current = null, lastText = "", loadToken = 0, pending = null;
  let shell, view;
  const touchLayout = () => shell && shell.layout() !== "desktop" && matchMedia("(pointer: coarse)").matches || (shell && shell.layout() === "mobile");

  // Full learning panel (left side on desktop, bottom sheet on phones).
  function openPanel(text, mode = "open") {
    hideAll();
    view.show(text, { fromSelection: true });
    shell.open(mode);
    shell.scrollTop();
  }

  // ---------- Selection geometry ----------
  function selectionRects() {
    return [...document.querySelectorAll(SEL_RECTS)]
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 1 && r.height > 1);
  }
  function unionRect(rects) {
    if (!rects.length) return null;
    const x1 = Math.min(...rects.map((r) => r.left)), y1 = Math.min(...rects.map((r) => r.top));
    const x2 = Math.max(...rects.map((r) => r.right)), y2 = Math.max(...rects.map((r) => r.bottom));
    return { left: x1, top: y1, right: x2, bottom: y2, width: x2 - x1, height: y2 - y1 };
  }
  const overlaps = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;

  // ---------- Reading the selected text ----------
  // 1. Text that exists in the page: legacy HTML rendering or annotated canvas (rect[aria-label]).
  function textFromPage(rects) {
    const editor = document.querySelector(EDITOR);
    if (!editor || !rects.length) return "";
    const words = [];
    const labelled = editor.querySelectorAll("svg rect[aria-label], svg g[aria-label]");
    if (labelled.length) {
      for (const n of labelled) {
        const r = n.getBoundingClientRect();
        if (rects.some((s) => overlaps(r, s))) words.push(n.getAttribute("aria-label"));
      }
      return words.join(" ").replace(/\s+/g, " ").trim();
    }
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest("#duoogle-docs-host") || !n.nodeValue.trim()) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const range = document.createRange();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const re = /\S+/g;
      let m;
      while ((m = re.exec(n.nodeValue))) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (r.width && rects.some((s) => overlaps(r, s))) words.push(m[0]);
      }
    }
    return words.join(" ").trim();
  }

  function eventFrameDoc() {
    const f = document.querySelector("iframe.docs-texteventtarget-iframe");
    try { return f && f.contentDocument; } catch { return null; }
  }

  // 2. Docs' hidden input frame.
  function textFromEventFrame() {
    const d = eventFrameDoc();
    if (!d || !d.body) return "";
    const t = (d.body.innerText || d.body.textContent || "").replace(/​/g, "").replace(/\s+/g, " ").trim();
    return t.length <= MAX_CHARS ? t : "";
  }

  // 3. Ask Docs to copy the selection and read what it copies (needs a click from the user).
  function textViaCopy() {
    const d = eventFrameDoc();
    if (!d) return Promise.resolve("");
    return new Promise((resolve) => {
      let got = "";
      const grab = (e) => { got = (e.clipboardData && e.clipboardData.getData("text/plain")) || got; };
      d.defaultView.addEventListener("copy", grab); // bubble phase: runs after Docs has filled in the data
      try {
        (d.activeElement || d.body).focus && (d.activeElement || d.body).focus();
        d.execCommand("copy");
      } catch {}
      setTimeout(() => { d.defaultView.removeEventListener("copy", grab); resolve(got.replace(/\s+/g, " ").trim()); }, 30);
    });
  }

  // ---------- UI ----------
  function mount() {
    if (host && document.contains(host)) return;
    if (!document.getElementById("duoogle-font")) {
      const st = document.createElement("style");
      st.id = "duoogle-font";
      st.textContent = `@font-face { font-family: "Nunito"; src: url("${chrome.runtime.getURL("fonts/nunito.woff2")}") format("woff2"); font-weight: 200 1000; font-display: swap; }`;
      document.head.append(st);
    }
    host = document.createElement("div");
    host.id = "duoogle-docs-host";
    host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:2147483000";
    const shadow = host.attachShadow({ mode: "open" });
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL("lib/ui.css");
    root = el("div", "dg-root");
    shadow.append(link, root);
    document.body.append(host);
    // Never take focus from the document: Docs keeps its selection and typing works as usual.
    root.addEventListener("mousedown", (e) => { if (!e.target.closest("select")) e.preventDefault(); });
  }

  // Put the card in the empty margin beside the page when there's room, so it never covers the text.
  // Otherwise place it just below the selection (or above it near the bottom of the screen).
  function place(node, anchor) {
    const w = node.offsetWidth || 340, h = node.offsetHeight || 200, gap = 12;
    const vw = innerWidth, vh = innerHeight;
    const pages = [...document.querySelectorAll(".kix-page-paginated, .kix-page, .kix-page-compact")]
      .map((p) => p.getBoundingClientRect()).filter((r) => r.width > 100);
    const page = pages.find((r) => anchor.top >= r.top - 4 && anchor.top <= r.bottom + 4) || pages[0];
    let left, top;
    if (page && page.right + gap + w <= vw - 8) {
      left = page.right + gap;
      top = anchor.top - 12;
    } else if (page && page.left - gap - w >= 8) {
      left = page.left - gap - w;
      top = anchor.top - 12;
    } else {
      left = anchor.left;
      top = anchor.bottom + gap;
      if (top + h > vh - 8 && anchor.top - gap - h > 8) top = anchor.top - gap - h;
    }
    node.style.left = Math.max(8, Math.min(left, vw - w - 8)) + "px";
    node.style.top = Math.max(8, Math.min(top, vh - h - 8)) + "px";
  }

  function hideAll() {
    loadToken++;
    if (card) card.remove();
    if (chip) chip.remove();
    card = chip = null;
    current = null;
    lastText = "";
  }

  // Small Bongo button shown when Duoogle can't read the selection on its own.
  function showChip(anchor) {
    mount();
    if (card) return;
    if (!chip) {
      chip = el("button", "dgd-chip", `${M.img(22)}<span>Translate</span>`);
      chip.title = "Translate the highlighted text with Duoogle";
      chip.onclick = async () => {
        const text = await textViaCopy();
        if (text) open(text, anchor);
        else showError(anchor, "I couldn't read that selection. Try copying it with Ctrl+C (⌘C on Mac).");
      };
      root.append(chip);
    }
    place(chip, anchor);
  }

  function buildCard(anchor) {
    mount();
    if (chip) { chip.remove(); chip = null; }
    if (!card) {
      card = el("div", "dg-card dgd-card");
      root.append(card);
    }
    card.innerHTML = "";
    const head = el("div", "dgd-head");
    const owl = el("div", "dgd-owl");
    mascot = M.create(30);
    // Match the theme, layout and animation settings of the main panel.
    root.classList.toggle("dark", shell.root.classList.contains("dark"));
    root.classList.toggle("dg-still", shell.root.classList.contains("dg-still"));
    root.dataset.density = shell.settings().density;
    owl.append(mascot.el);
    const bubble = el("div", "dgd-bubble");
    const sel = el("select", "dg-lang-select");
    for (const [code, l] of Object.entries(LG.LANGS)) sel.add(new Option(`${l.flag} ${l.name}`, code));
    sel.value = state.lang;
    sel.title = "Language you're learning (shared with Google Search)";
    sel.onchange = async () => { state = await S.update((s) => { s.lang = sel.value; }); if (current) open(current.text, anchor, true); };
    const close = el("button", "dg-icon-btn", "✕");
    close.title = "Close (Esc)";
    close.onclick = hideAll;
    head.append(owl, bubble, sel, close);
    const body = el("div", "dgd-body");
    card.append(head, body);
    return {
      body,
      owl: (mood, text, hold) => {
        const c = shell.settings();
        if (!c.celebrateCorrect && (mood === "cheer" || mood === "celebrate")) mood = "idle";
        mascot.set(c.animations ? mood : "idle", hold);
        if (text != null) bubble.innerHTML = text;
      },
      anchor,
    };
  }

  function showError(anchor, msg) {
    const ui = buildCard(anchor);
    ui.owl("confused", "Hmm, that one got away from me.");
    ui.body.innerHTML = `<p class="dgd-msg">${esc(msg)}</p>`;
    place(card, anchor);
  }

  async function open(text, anchor, force) {
    text = text.replace(/\s+/g, " ").trim().replace(/^[\s"“'(¡¿]+|[\s.,;:!?"”')]+$/g, "");
    if (!text) return;
    if (text.length > MAX_CHARS) text = text.slice(0, MAX_CHARS).replace(/\s+\S*$/, "") + "…";
    if (!force && text === lastText && card) return;
    lastText = text;
    state = await S.load();
    SND.setEnabled(state.sound !== false);
    const my = ++loadToken;
    const ui = buildCard(anchor);
    current = { text, ui };
    const LN = LG.LANGS[state.lang].name;
    ui.owl("think", `Ooh, what's this in ${LN}?`);
    ui.body.innerHTML = `<div class="dgd-original">${esc(text)}</div><div class="dg-skel"><i></i><i></i></div>`;
    place(card, anchor);
    const c = shell.settings();
    const f = await T.translate(text, state.lang, { autoDetect: c.autoDetect, native: c.nativeLang });
    if (my !== loadToken) return;
    if (!f) {
      ui.owl("confused", "I couldn't reach the translator.");
      ui.body.innerHTML = `<div class="dgd-original">${esc(text)}</div>
        <p class="dgd-msg">Check your internet connection, or your network may block Google Translate. </p>`;
      const retry = el("button", "dg-btn", "Try again");
      retry.onclick = () => open(text, anchor, true);
      ui.body.append(retry);
      place(card, anchor);
      return;
    }
    current.f = f;
    state = await S.update((s) => S.addHistory(s, f));
    showTranslation(ui, f);
  }

  function showTranslation(ui, f) {
    const lang = f.lang, LN = LG.LANGS[lang].name;
    const shown = f.reversed ? f.meaning || f.en : f.word, from = f.reversed ? f.word : f.en;
    const isTranslit = !/[a-z]/i.test(f.word);
    const saved = S.isSaved(state, lang, f.en);
    ui.owl("think", f.reversed ? `That's ${LN}! It means:` : f.same ? `Same word in ${LN}!` : `Here it is in ${LN}!`);
    const hi = (s, w) => {
      const i = s.toLowerCase().indexOf(w.toLowerCase());
      return i < 0 ? esc(s) : esc(s.slice(0, i)) + `<b>${esc(s.slice(i, i + w.length))}</b>` + esc(s.slice(i + w.length));
    };
    ui.body.innerHTML = `
      <div class="dgd-original">${esc(from)}</div>
      <div class="dgd-word">${esc(shown)}</div>
      ${f.pron ? `<div class="dg-pron">${isTranslit ? "Pronunciation" : "Sounds like"}: <b>${esc(f.pron)}</b></div>` : ""}
      ${f.example ? `<div class="dg-example dgd-example"><div>${hi(f.example, f.word)}<div class="en">${esc(f.exampleEn)}</div></div></div>` : ""}
      <div class="dgd-actions">
        <button class="dgd-act" data-a="listen" title="Listen">🔊<span>Listen</span></button>
        <button class="dgd-act ${saved ? "is-on" : ""}" data-a="save" title="Save to your word list">${saved ? "★" : "☆"}<span>${saved ? "Saved" : "Save"}</span></button>
        <button class="dgd-act" data-a="copy" title="Copy the translation (the document is never changed)">⧉<span>Copy</span></button>
        <button class="dgd-act" data-a="practice" title="Quick quiz">🎯<span>Practice</span></button>
        <button class="dgd-act" data-a="more" title="Open the full Duoogle panel: examples, related words and quizzes">⇤<span>More</span></button>
      </div>`;
    const btn = (a) => ui.body.querySelector(`[data-a="${a}"]`);
    btn("listen").onclick = () => L.speak(f.word, lang);
    btn("save").onclick = async () => {
      let now;
      state = await S.update((s) => { now = S.toggleSaved(s, { en: f.en, lang, word: f.word, pron: f.pron, example: f.example, exampleEn: f.exampleEn }); });
      btn("save").classList.toggle("is-on", now);
      btn("save").innerHTML = now ? "★<span>Saved</span>" : "☆<span>Save</span>";
      if (now) { SND.play("tick"); ui.owl("snack", "Saved. Right next to my bananas 🍌", 1800); }
      else ui.owl("idle", "Removed from your word list.");
    };
    btn("more").onclick = () => openPanel(current ? current.text : from);
    btn("copy").onclick = async () => {
      const ok = await self.DUOOGLE_VIEW.copyText(shown);
      btn("copy").innerHTML = ok ? "✓<span>Copied</span>" : "⧉<span>Copy</span>";
      ui.owl(ok ? "cheer" : "sad", ok ? "Copied! Paste it wherever you like." : "Couldn't copy. Try again.", 1500);
    };
    btn("practice").onclick = () => practice(ui, f);
    place(card, ui.anchor);
  }

  async function practice(ui, f) {
    ui.owl("think", "Getting your challenge ready…");
    ui.body.innerHTML = `<div class="dg-skel"><i></i><i></i><i></i></div>`;
    const pool = await Q.distractors(f, f.lang, S.level(state), state.history.filter((h) => h.lang === f.lang));
    if (pool.length < 3) { ui.owl("sad", "I couldn't build a quiz right now. Try again in a moment."); showTranslation(ui, f); return; }
    const lessonRoot = el("div", "dgd-lesson");
    ui.body.innerHTML = "";
    ui.body.append(lessonRoot);
    L.run(lessonRoot, {
      lesson: Q.buildLesson(f, pool, f.lang), lang: f.lang, owl: ui.owl,
      onAnswer: (c, ok) => S.update((s) => S.recordAnswer(s, f.lang, c.en, ok)),
      onDone: async ({ xp }) => { state = await S.update((s) => S.completeLesson(s, xp)); },
      onExit: async () => { state = await S.load(); showTranslation(ui, f); },
    });
    place(card, ui.anchor);
    new ResizeObserver(() => card && place(card, ui.anchor)).observe(lessonRoot);
  }

  // ---------- Watching the document ----------
  async function check() {
    pending = null;
    if (!shell.enabled()) { hideAll(); return; }
    const rects = selectionRects();
    if (!rects.length) { if (!card || !card.matches(":hover")) hideAll(); return; }
    const anchor = unionRect(rects);
    const text = textFromPage(rects) || textFromEventFrame(rects);
    if (touchLayout()) {
      // Touch screens: a Bongo button below the selection; the sheet opens only when tapped.
      shell.showSelectionButton(anchor, async () => {
        const t = text || await textViaCopy();
        if (t) openPanel(t, "preview");
      });
      return;
    }
    // Settings › Where it works › Google Docs: "Side panel" skips the small pop-up.
    if (text && shell.style() === "panel") openPanel(text);
    else if (text) open(text, anchor);
    else if (!card) showChip(anchor);
    else place(card, anchor);
  }
  const schedule = (ms = 220) => { clearTimeout(pending); pending = setTimeout(check, ms); };

  function attachToEventFrame() {
    const d = eventFrameDoc();
    if (!d || d.__duoogle) return;
    d.__duoogle = true;
    // Keyboard selection (Shift+arrows, Ctrl+A): check after the keys are released. Never blocks typing.
    d.addEventListener("keyup", (e) => { if (e.shiftKey || e.key === "Shift" || ((e.ctrlKey || e.metaKey) && e.key === "a")) schedule(); }, { passive: true });
    d.addEventListener("keydown", (e) => { if (e.key === "Escape") hideAll(); else if (card && !e.shiftKey && e.key.length === 1) hideAll(); }, { passive: true });
    // When the user copies text themselves, translate it.
    d.defaultView.addEventListener("copy", (e) => {
      const t = e.clipboardData && e.clipboardData.getData("text/plain");
      const rects = selectionRects();
      if (t && t.trim() && rects.length && e.isTrusted) setTimeout(() => open(t, unionRect(rects)), 0);
    });
  }

  async function start() {
    state = await S.load();
    shell = await self.DUOOGLE_SHELL.create({
      site: "docs", side: "left", dock: false, defaultOpen: false, keepFocus: true,
      fab: { right: "16px", bottom: "calc(96px + env(safe-area-inset-bottom))" },
      onLangChange: () => view.refresh(),
    });
    view = self.DUOOGLE_VIEW.create(shell, { site: "docs" });
    view.setHome((box) => { box.innerHTML = `<p class="dv-note">Highlight any text in your document to translate it. Duoogle never changes your document.</p>`; });
    view.showHome();
    // Mobile Docs and other HTML views use a normal text selection.
    shell.watchSelection((text) => openPanel(text, shell.layout() === "mobile" ? "preview" : "open"), { allowEditable: true, maxLen: MAX_CHARS });
    document.addEventListener("mouseup", (e) => {
      if (host && e.composedPath().includes(host)) return;
      if (e.composedPath().includes(shell.host)) return;
      schedule();
    }, true);
    document.addEventListener("mousedown", (e) => {
      if (host && e.composedPath().includes(host)) return;
      if (e.composedPath().includes(shell.host)) return;
      if (card || chip) hideAll(); // click elsewhere to dismiss
    }, true);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideAll(); }, true);
    document.addEventListener("touchend", (e) => { if (!e.composedPath().includes(shell.host)) schedule(500); }, { passive: true, capture: true });
    document.addEventListener("scroll", () => { if (card || chip) schedule(60); }, true);
    addEventListener("resize", () => { if (card || chip) schedule(60); });
    // Docs creates its input frame after load; keep trying to attach.
    setInterval(attachToEventFrame, 1000);
    attachToEventFrame();
    chrome.storage.onChanged.addListener((c) => {
      const n = c.duoogle && c.duoogle.newValue;
      if (n) SND.setEnabled(n.sound !== false);
    });
  }

  start();
})();
