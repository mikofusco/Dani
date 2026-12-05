// Hoot: Duoogle's original owl guide, with expressions and animations.
(function () {
  const NAME = "Hoot";

  function face(mood) {
    if (mood === "surprised") {
      return `
        <path d="M32 28 q12 -8 22 -2" stroke="#2F7A00" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M88 28 q-12 -8 -22 -2" stroke="#2F7A00" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="44" cy="48" r="4.5" fill="#2B2B2B"/><circle cx="76" cy="48" r="4.5" fill="#2B2B2B"/>
        <circle cx="45.5" cy="46.5" r="1.6" fill="#fff"/><circle cx="77.5" cy="46.5" r="1.6" fill="#fff"/>`;
    }
    if (mood === "cheer" || mood === "celebrate") {
      return `
        <path d="M36 50 q8 -10 16 0" stroke="#2B2B2B" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M68 50 q8 -10 16 0" stroke="#2B2B2B" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="34" cy="62" rx="5" ry="3" fill="#FF9EB0" opacity=".8"/>
        <ellipse cx="86" cy="62" rx="5" ry="3" fill="#FF9EB0" opacity=".8"/>`;
    }
    const dx = mood === "think" ? 3 : 0, dy = mood === "think" ? -3 : mood === "sad" ? 4 : 1;
    const brows = mood === "sad"
      ? `<path d="M31 37 q8 0 16 -6" stroke="#2F7A00" stroke-width="4" fill="none" stroke-linecap="round"/>
         <path d="M89 37 q-8 0 -16 -6" stroke="#2F7A00" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : "";
    return `${brows}
      <circle cx="${44 + dx}" cy="${48 + dy}" r="6.5" fill="#2B2B2B"/>
      <circle cx="${76 + dx}" cy="${48 + dy}" r="6.5" fill="#2B2B2B"/>
      <circle cx="${46 + dx}" cy="${46 + dy}" r="2.2" fill="#fff"/>
      <circle cx="${78 + dx}" cy="${46 + dy}" r="2.2" fill="#fff"/>`;
  }

  function wings(mood) {
    if (mood === "celebrate") {
      return `<path d="M24 58 q-22 -18 -12 -48 q18 14 20 44 z" fill="#3E9A00"/>
              <path d="M96 58 q22 -18 12 -48 q-18 14 -20 44 z" fill="#3E9A00"/>`;
    }
    if (mood === "surprised") {
      return `<path d="M22 66 q-14 -6 -14 -22 q12 4 16 18 z" fill="#3E9A00"/>
              <path d="M98 66 q14 -6 14 -22 q-12 4 -16 18 z" fill="#3E9A00"/>`;
    }
    if (mood === "cheer") {
      return `<path d="M22 62 q-16 -14 -10 -34 q14 10 18 30 z" fill="#3E9A00"/>
              <path d="M98 62 q16 -14 10 -34 q-14 10 -18 30 z" fill="#3E9A00"/>`;
    }
    if (mood === "think") {
      return `<ellipse cx="20" cy="74" rx="8" ry="18" fill="#3E9A00"/>
              <path d="M98 70 q-10 2 -28 -2 q4 -8 14 -8 q12 0 14 10 z" fill="#3E9A00"/>`;
    }
    if (mood === "sad") {
      return `<ellipse cx="22" cy="80" rx="7" ry="17" fill="#3E9A00" transform="rotate(12 22 80)"/>
              <ellipse cx="98" cy="80" rx="7" ry="17" fill="#3E9A00" transform="rotate(-12 98 80)"/>`;
    }
    return `<ellipse cx="20" cy="74" rx="8" ry="18" fill="#3E9A00"/>
            <ellipse cx="100" cy="74" rx="8" ry="18" fill="#3E9A00"/>`;
  }

  function svg(mood = "idle", size = 64) {
    if (mood === "happy") mood = "idle";
    const lids = mood === "idle" || mood === "think"
      ? `<g class="mascot-lids"><ellipse cx="44" cy="48" rx="15.5" ry="15.5" fill="#58CC02" style="transform:scaleY(0);transform-box:fill-box;transform-origin:50% 0"/><ellipse cx="76" cy="48" rx="15.5" ry="15.5" fill="#58CC02" style="transform:scaleY(0);transform-box:fill-box;transform-origin:50% 0"/></g>`
      : "";
    const mouth = mood === "sad"
      ? `<path d="M55 78 q5 -4 10 0" stroke="#E07B00" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
      : mood === "cheer" || mood === "celebrate" ? `<path d="M56 72 q4 4 8 0" stroke="#E07B00" stroke-width="2" fill="none"/>` : "";
    const beak = mood === "surprised"
      ? `<path d="M54 63 h12 l-6 5 z" fill="#FF9600" stroke="#FF9600" stroke-width="3" stroke-linejoin="round"/>
         <ellipse cx="60" cy="72" rx="4.5" ry="5" fill="#B35900"/><path d="M56 70 q4 -3 8 0" stroke="#FF9600" stroke-width="2.5" fill="none"/>`
      : `<path d="M54 64 h12 l-6 8 z" fill="#FF9600" stroke="#FF9600" stroke-width="3" stroke-linejoin="round"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${NAME} the owl">
      <path d="M30 26 L24 6 L46 20 Z" fill="#3E9A00"/>
      <path d="M90 26 L96 6 L74 20 Z" fill="#3E9A00"/>
      ${wings(mood)}
      <rect x="22" y="14" width="76" height="94" rx="36" fill="#58CC02"/>
      <ellipse cx="60" cy="84" rx="26" ry="20" fill="#D7FFB8"/>
      <path d="M44 80 q4 4 8 0 M56 80 q4 4 8 0 M68 80 q4 4 8 0 M50 90 q4 4 8 0 M62 90 q4 4 8 0"
        stroke="#89E219" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="48" r="15" fill="#fff"/>
      <circle cx="76" cy="48" r="15" fill="#fff"/>
      ${face(mood)}
      ${lids}
      <circle cx="44" cy="48" r="16.5" fill="none" stroke="#1CB0F6" stroke-width="3.5"/>
      <circle cx="76" cy="48" r="16.5" fill="none" stroke="#1CB0F6" stroke-width="3.5"/>
      <path d="M58 46 q2 -3 4 0" stroke="#1CB0F6" stroke-width="3.5" fill="none"/>
      ${beak}
      ${mouth}
      <ellipse cx="48" cy="108" rx="8" ry="4" fill="#FF9600"/>
      <ellipse cx="72" cy="108" rx="8" ry="4" fill="#FF9600"/>
    </svg>`;
  }

  const img = (size = 32) => svg("idle", size);

  // Animated mascot that reacts to answers. Returns { el, set(mood) }.
  function create(size = 64) {
    const el = document.createElement("div");
    el.className = "mascot mascot-idle";
    el.style.setProperty("--mascot-size", size + "px");
    el.innerHTML = `<div class="mascot-shadow"></div><div class="mascot-body">${svg("idle", size)}</div><div class="mascot-fx"></div>`;
    const body = el.querySelector(".mascot-body"), fx = el.querySelector(".mascot-fx");
    let mood = "idle";

    function sparkles() {
      fx.innerHTML = "";
      const n = 7;
      for (let i = 0; i < n; i++) {
        const s = document.createElement("i");
        s.className = "mascot-spark";
        const a = (-160 + (140 / (n - 1)) * i) * (Math.PI / 180);
        s.style.setProperty("--dx", Math.cos(a) * size * 0.75 + "px");
        s.style.setProperty("--dy", Math.sin(a) * size * 0.75 + "px");
        s.style.animationDelay = 0.12 + i * 0.02 + "s";
        s.style.background = ["#FFC800", "#1CB0F6", "#FF4B4B", "#58CC02"][i % 4];
        fx.append(s);
      }
    }

    let timer = null;
    // set(mood, holdMs): with holdMs, return to idle afterwards (e.g. a quick "surprised" reveal).
    function set(next, holdMs) {
      clearTimeout(timer);
      next = next === "happy" || !next ? "idle" : next;
      if (holdMs) timer = setTimeout(() => { if (mood === next) set("idle"); }, holdMs);
      body.innerHTML = svg(next, size);
      el.className = "mascot";
      void el.offsetWidth; // restart the animation, even for the same mood twice
      el.className = `mascot mascot-${next}`;
      fx.innerHTML = next === "sad" ? `<i class="mascot-drop"></i>` : "";
      if (next === "cheer" || next === "celebrate") sparkles();
      mood = next;
    }
    return { el, set, get mood() { return mood; } };
  }

  self.DUOOGLE_MASCOT = { NAME, svg, img, create };
})();
