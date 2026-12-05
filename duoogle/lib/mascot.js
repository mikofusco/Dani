// Sprout: Duoogle's original owl mascot (wears headphones). Flat vector art (crisp at any size) with six expressions.
// Moods: idle, think (curious), surprised, cheer (happy), sad (disappointed), celebrate (excited).
(function () {
  const NAME = "Sprout";
  const C = {
    body: "#58CC02", dark: "#46A302", belly: "#E3FCB8", band: "#1CB0F6", cup: "#1480C4",
    eye: "#FFFFFF", pupil: "#1F2A37", beak: "#FF9600", mouth: "#C2410C", cheek: "#FF8FA3", feet: "#FF9600",
  };
  const EYES = { l: 46, r: 74, y: 50 };
  let uid = 0;

  // Wings: the outer <g> is animated by CSS; the inner pose is set per mood.
  function wings(mood) {
    const pose = { idle: 0, think: 0, surprised: 35, cheer: 75, sad: -14, celebrate: 125 }[mood] || 0;
    const wing = (side) => {
      const left = side === "l";
      const d = left
        ? "M26 64 C14 66 9 80 15 92 C19 90 24 82 28 72 Z"
        : "M94 64 C106 66 111 80 105 92 C101 90 96 82 92 72 Z";
      const pivot = left ? "27 66" : "93 66";
      return `<g class="mascot-wing mascot-wing-${side}"><path d="${d}" fill="${C.dark}" transform="rotate(${left ? pose : -pose} ${pivot})"/></g>`;
    };
    return wing("l") + wing("r");
  }

  // Sprout's signature headphones: they bounce, tilt and slip with his mood.
  function phones(mood) {
    const tilt = { sad: 6, think: -7 }[mood] || 0;
    const drop = mood === "sad" ? 3 : 0;
    return `<g class="mascot-phones"><g transform="translate(0 ${drop}) rotate(${tilt} 60 40)">
      <path d="M21 52 C19 4 101 4 99 52" stroke="${C.band}" stroke-width="6.5" fill="none" stroke-linecap="round"/>
      <rect x="11" y="40" width="15" height="25" rx="7" fill="${C.cup}"/>
      <rect x="94" y="40" width="15" height="25" rx="7" fill="${C.cup}"/>
      <rect x="15" y="45" width="7" height="15" rx="3.5" fill="${C.band}"/>
      <rect x="98" y="45" width="7" height="15" rx="3.5" fill="${C.band}"/>
    </g></g>`;
  }

  const eyeWhites = (rx = 13, ry = 15) =>
    `<ellipse cx="${EYES.l}" cy="${EYES.y}" rx="${rx}" ry="${ry}" fill="${C.eye}"/>
     <ellipse cx="${EYES.r}" cy="${EYES.y}" rx="${rx}" ry="${ry}" fill="${C.eye}"/>`;
  const pupils = (dx, dy, r = 7) => [EYES.l, EYES.r].map((x) =>
    `<circle cx="${x + dx}" cy="${EYES.y + dy}" r="${r}" fill="${C.pupil}"/>
     <circle cx="${x + dx + r * 0.35}" cy="${EYES.y + dy - r * 0.4}" r="${r * 0.36}" fill="#fff"/>`).join("");
  const happyEyes = () =>
    `<path d="M35 53 Q46 39 57 53" stroke="${C.pupil}" stroke-width="5" fill="none" stroke-linecap="round"/>
     <path d="M63 53 Q74 39 85 53" stroke="${C.pupil}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  const blinkLids = () => {
    const st = "transform:scaleY(0);transform-box:fill-box;transform-origin:50% 0";
    return `<g class="mascot-lids">
      <ellipse cx="${EYES.l}" cy="${EYES.y}" rx="13.5" ry="15.5" fill="${C.body}" style="${st}"/>
      <ellipse cx="${EYES.r}" cy="${EYES.y}" rx="13.5" ry="15.5" fill="${C.body}" style="${st}"/></g>`;
  };

  function face(mood) {
    const id = `dg-eyes-${++uid}`;
    const lidClip = `<clipPath id="${id}"><ellipse cx="${EYES.l}" cy="${EYES.y}" rx="13" ry="15"/><ellipse cx="${EYES.r}" cy="${EYES.y}" rx="13" ry="15"/></clipPath>`;
    const lid = (d) => `<path d="${d}" fill="${C.body}" clip-path="url(#${id})"/>`;
    const beak = `<path d="M54 63 Q60 59 66 63 Q63 70 60 72 Q57 70 54 63 Z" fill="${C.beak}"/>`;
    const openBeak = (h) => `<path d="M54 62 Q60 58 66 62 Q60 65 54 62 Z" fill="${C.beak}"/>
      <ellipse cx="60" cy="${66 + h / 2}" rx="5" ry="${h}" fill="${C.mouth}"/>
      <path d="M55 64 Q60 61 65 64" stroke="${C.beak}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const cheeks = (o = 0.55) => `<ellipse cx="31" cy="65" rx="5.5" ry="3.2" fill="${C.cheek}" opacity="${o}"/>
      <ellipse cx="89" cy="65" rx="5.5" ry="3.2" fill="${C.cheek}" opacity="${o}"/>`;

    switch (mood) {
      case "cheer":
      case "celebrate":
        return `${happyEyes()}${cheeks(0.85)}${openBeak(mood === "celebrate" ? 5 : 4)}`;
      case "surprised":
        return `${eyeWhites(14, 17)}${pupils(0, 0, 4.5)}${cheeks(0.4)}${openBeak(6)}`;
      case "sad":
        return `${eyeWhites()}${pupils(0, 5, 6.5)}
          ${lidClip}${lid("M30 47 L60 40 L60 28 L30 28 Z")}${lid("M90 47 L60 40 L60 28 L90 28 Z")}
          ${cheeks(0.35)}${beak}
          <path d="M54 79 Q60 75 66 79" stroke="${C.dark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      case "think":
        return `${eyeWhites()}${pupils(4, -5, 6.5)}
          ${lidClip}${lid("M30 42 L60 40 L60 28 L30 28 Z")}
          ${blinkLids()}${cheeks(0.45)}${beak}`;
      default:
        return `${eyeWhites()}${pupils(1, 2)}${blinkLids()}${cheeks()}${beak}`;
    }
  }

  function svg(mood = "idle", size = 64) {
    if (mood === "happy") mood = "idle";
    const foot = (x) => [x - 5, x, x + 5].map((cx, i) =>
      `<ellipse cx="${cx}" cy="${i === 1 ? 110 : 108.5}" rx="3.6" ry="3" fill="${C.feet}"/>`).join("");
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"
        role="img" aria-label="${NAME} the owl" shape-rendering="geometricPrecision">
      ${wings(mood)}
      <path d="M60 19 C87 19 101 46 101 70 C101 94 83 108 60 108 C37 108 19 94 19 70 C19 46 33 19 60 19 Z" fill="${C.body}"/>
      <ellipse cx="60" cy="88" rx="23" ry="16" fill="${C.belly}"/>
      ${face(mood)}
      ${phones(mood)}
      ${foot(46)}${foot(74)}
    </svg>`;
  }

  const img = (size = 32) => svg("idle", size);

  // Animated mascot that reacts to the user. Returns { el, set(mood, holdMs) }.
  function create(size = 64) {
    const el = document.createElement("div");
    el.className = "mascot mascot-idle";
    el.style.setProperty("--mascot-size", size + "px");
    el.innerHTML = `<div class="mascot-shadow"></div><div class="mascot-body">${svg("idle", size)}</div><div class="mascot-fx"></div>`;
    const body = el.querySelector(".mascot-body"), fx = el.querySelector(".mascot-fx");
    let mood = "idle", timer = null;

    function sparkles(n) {
      fx.innerHTML = "";
      for (let i = 0; i < n; i++) {
        const s = document.createElement("i");
        s.className = "mascot-spark";
        const a = (-165 + (150 / (n - 1)) * i) * (Math.PI / 180);
        s.style.setProperty("--dx", Math.cos(a) * size * 0.8 + "px");
        s.style.setProperty("--dy", Math.sin(a) * size * 0.8 + "px");
        s.style.animationDelay = 0.1 + i * 0.03 + "s";
        s.style.background = ["#FFC800", "#1CB0F6", "#FF4B4B", "#58CC02", "#CE82FF"][i % 5];
        fx.append(s);
      }
    }

    // set(mood, holdMs): with holdMs, return to idle afterwards.
    function set(next, holdMs) {
      clearTimeout(timer);
      next = next === "happy" || !next ? "idle" : next;
      if (holdMs) timer = setTimeout(() => { if (mood === next) set("idle"); }, holdMs);
      body.innerHTML = svg(next, size);
      el.className = "mascot";
      void el.offsetWidth; // restart animations, even for the same mood twice in a row
      el.className = `mascot mascot-${next}`;
      fx.innerHTML = next === "sad" ? `<i class="mascot-drop"></i>` : "";
      if (next === "cheer") sparkles(7);
      if (next === "celebrate") sparkles(11);
      mood = next;
    }
    return { el, set, get mood() { return mood; } };
  }

  self.DUOOGLE_MASCOT = { NAME, svg, img, create };
})();
