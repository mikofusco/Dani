// Duoogle on Google Maps: learn the language of the places you explore.
// Desktop: a Bongo tab on the right edge opens a dropdown side panel that keeps the map, search box and
// zoom controls visible. Phones: a floating Bongo button opens a compact bottom sheet.
// Translates place names, categories, addresses, descriptions, reviews and directions that Maps shows as text,
// plus anything you select. (Street names drawn on the map image itself can't be read.)
(function () {
  if (window.top !== window) return;
  const LG = self.DUOOGLE_LANG, L = self.DUOOGLE_LESSON, Q = self.DUOOGLE_QUIZ, E = self.DUOOGLE_ENGINE;
  const { el, esc } = L;
  const TRAVEL = ["Where is the station?", "How much does this cost?", "A table for two, please.", "The bill, please.",
    "Turn left", "Turn right", "Go straight ahead", "Is it far from here?", "I'm lost.", "Where is the bathroom?",
    "street", "square", "bus stop", "ticket", "museum", "beach", "restaurant", "hotel", "open", "closed"];

  const clean = (t) => (t || "").replace(/\s+/g, " ").replace(/^(Address|Located in|Phone|Website|Category):\s*/i, "").trim();

  // Readable information Maps currently shows (selectors use roles/attributes, which change less than class names).
  function mapInfo() {
    const out = [], seen = new Set();
    const add = (text, kind) => {
      text = clean(text);
      if (!text || text.length < 2 || text.length > 160 || seen.has(text.toLowerCase()) || !/\p{L}/u.test(text)) return;
      seen.add(text.toLowerCase());
      out.push({ text, kind });
    };
    const main = document.querySelector('[role="main"]') || document;
    main.querySelectorAll("h1").forEach((h) => add(h.textContent, "Place"));
    main.querySelectorAll('button[jsaction*="category"], [jsaction*="category"]').forEach((b) => add(b.textContent, "Category"));
    main.querySelectorAll('[data-item-id="address"], [data-item-id^="address"]').forEach((b) => add(b.getAttribute("aria-label") || b.textContent, "Address"));
    main.querySelectorAll('[data-item-id^="oh"], [aria-label*="hours" i]').forEach((b) => add((b.getAttribute("aria-label") || "").split(/[.;]/)[0], "Hours"));
    const generic = /^(about|overview|reviews?|photos?|menu|updates|directions|nearby|people also search for|web results|more)$/i;
    main.querySelectorAll("h2, [role='heading']").forEach((h) => { if (!generic.test(clean(h.textContent))) add(h.textContent, "Info"); });
    main.querySelectorAll("p").forEach((p) => add(p.textContent.slice(0, 150), "Description"));
    main.querySelectorAll("[data-review-id] span[lang], [data-review-id] .review-full-text, [data-review-id] span[jsaction] + span").forEach((r) => add(r.textContent.slice(0, 150), "Review"));
    document.querySelectorAll('[id^="section-directions-trip"] h1, [data-trip-index] h1, .directions-mode-step, [jstcache][class*="directions"] [class*="instruction"]').forEach((d) => add(d.textContent, "Directions"));
    const box = document.querySelector("#searchboxinput, input[name='q']");
    if (box && box.value) add(box.value, "Search");
    return out.slice(0, 14);
  }

  async function start() {
    const shell = await self.DUOOGLE_SHELL.create({
      site: "maps", fixedSide: "right", dock: false, defaultOpen: false,
      inset: { top: 72, right: 64, bottom: 24 },
      fab: { left: "12px", top: "42%" },
      onLangChange: () => view.refresh(),
    });
    const view = self.DUOOGLE_VIEW.create(shell, { site: "maps", backLabel: "Map & travel words" });

    view.setHome(async (box) => {
      const lang = shell.lang(), LN = LG.LANGS[lang].name;
      shell.owl("idle", `Exploring? Let's learn some ${LN} for the trip! ✈️`);
      const info = mapInfo();
      box.innerHTML = `
        <div class="dg-section">On the map <button class="dv-link dv-rescan" title="Read the map panel again">↻ Rescan</button></div>
        <div class="dv-chips">${info.length ? info.map((i, n) => `<button class="dv-chip" data-i="${n}"><small>${esc(i.kind)}</small>${esc(i.text)}</button>`).join("")
          : `<p class="dv-note">Open a place or directions in Maps, or select any text, and I'll translate it.</p>`}</div>
        <div class="dg-section">Travel phrases in ${esc(LN)}</div>
        <div class="dg-vocab-list dv-travel"><div class="dg-skel"><i></i><i></i></div></div>
        <button class="dg-btn dv-travel-quiz">🎯 Travel quiz</button>`;
      box.querySelectorAll(".dv-chip").forEach((b) => (b.onclick = () => { view.show(info[+b.dataset.i].text); shell.scrollTop(); }));
      box.querySelector(".dv-rescan").onclick = () => view.showHome();
      box.querySelector(".dv-travel-quiz").onclick = async () => {
        shell.expand();
        await view.show(E.pick(TRAVEL.filter((t) => LG.tokens(t).length <= 3)));
      };
      const picks = E.shuffle(TRAVEL).slice(0, 8);
      const r = await Q.send({ type: "translateMany", lines: picks, tl: lang, sl: "en" });
      const list = box.querySelector(".dv-travel");
      if (!list) return;
      list.innerHTML = "";
      picks.forEach((p, i) => {
        if (!r || !r.ok || !r.items[i]) return;
        const row = el("button", "dg-vocab-row", `<span class="w" lang="${esc(lang)}">${esc(r.items[i])}</span><span class="en">${esc(p)}</span><span class="go">›</span>`);
        row.onclick = () => { view.show(p); shell.scrollTop(); };
        list.append(row);
      });
      if (!list.children.length) list.innerHTML = `<p class="dv-note">Couldn't reach the translator right now.</p>`;
    });
    view.showHome();

    shell.watchSelection((text) => { view.show(text, { fromSelection: true }); shell.open("preview"); shell.scrollTop(); });
    // When the user opens another place, refresh the "On the map" list (if it's showing).
    let href = location.href;
    setInterval(() => {
      if (location.href === href) return;
      href = location.href;
      if (!view.current) setTimeout(() => view.showHome(), 1200);
    }, 1000);
  }

  start();
})();
