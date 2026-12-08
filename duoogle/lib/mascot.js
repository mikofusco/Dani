// Bongo: Duoogle's gorilla mascot, drawn from the project's character sheet.
// Flat vector art (crisp at any size). Moods:
//   idle (standing, smiling) · think (curious, one brow up) · surprised · cheer (waving)
//   sad (droopy) · celebrate (both arms up) · snack (eating a banana, eyes closed: used when saving words)
//   wave (hello) · confused (scratching his head) · shrug · point (at the thing he's explaining)
//   thumbs (thumbs-up, with a wink) · meh (playfully unimpressed: "I won't tell Duo")
(function () {
  const NAME = "Bongo";
  const C = {
    fur: "#2F3A4C", furDark: "#263041", face: "#6B7C93", faceDark: "#56667D",
    eye: "#FFFFFF", pupil: "#1B2230", tongue: "#F06A6A", toes: "#F5A623",
    banana: "#FFD23F", bananaDark: "#E0A800", stem: "#7A5230",
  };
  const EYES = { l: 47, r: 73, y: 42 };
  const SHOULDER = { l: [34, 64], r: [86, 64] };
  let uid = 0;

  // Arm angles per mood (degrees, around the shoulder). Positive raises the left arm outward/up.
  const POSE = {
    idle: [0, 0], think: [0, 0], surprised: [25, 25], cheer: [0, 140],
    sad: [-8, -8], celebrate: [140, 140], snack: [-40, -40],
    wave: [0, 140], confused: [0, 122], shrug: [38, 38], point: [0, 120], thumbs: [0, 140], meh: [-14, -14],
  };

  function arm(side, angle) {
    const left = side === "l";
    const [px, py] = SHOULDER[side];
    // Long gorilla arm hanging by the side, with a gray hand and three knuckles.
    const a = left
      ? `<path d="M38 60 C27 63 18 79 18 94 C21 98 28 98 31 94 C31 84 34 76 41 70 Z" fill="${C.fur}" stroke="${C.furDark}" stroke-width="1.2" stroke-linejoin="round"/>
         <ellipse cx="24.5" cy="97" rx="7.2" ry="5.4" fill="${C.face}"/>
         <circle cx="19.5" cy="100.5" r="2.6" fill="${C.face}"/><circle cx="24.5" cy="102" r="2.6" fill="${C.face}"/><circle cx="29.5" cy="100.5" r="2.6" fill="${C.face}"/>`
      : `<path d="M82 60 C93 63 102 79 102 94 C99 98 92 98 89 94 C89 84 86 76 79 70 Z" fill="${C.fur}" stroke="${C.furDark}" stroke-width="1.2" stroke-linejoin="round"/>
         <ellipse cx="95.5" cy="97" rx="7.2" ry="5.4" fill="${C.face}"/>
         <circle cx="90.5" cy="100.5" r="2.6" fill="${C.face}"/><circle cx="95.5" cy="102" r="2.6" fill="${C.face}"/><circle cx="100.5" cy="100.5" r="2.6" fill="${C.face}"/>`;
    return `<g class="mascot-arm mascot-arm-${side}"><g transform="rotate(${left ? angle : -angle} ${px} ${py})">${a}</g></g>`;
  }

  const eyeWhites = (r = 10.5) =>
    `<circle cx="${EYES.l}" cy="${EYES.y}" r="${r}" fill="${C.eye}"/><circle cx="${EYES.r}" cy="${EYES.y}" r="${r}" fill="${C.eye}"/>`;
  const pupils = (dx, dy, r = 6) => [EYES.l, EYES.r].map((x) =>
    `<circle cx="${x + dx}" cy="${EYES.y + dy}" r="${r}" fill="${C.pupil}"/>
     <circle cx="${x + dx + r * 0.4}" cy="${EYES.y + dy - r * 0.42}" r="${r * 0.36}" fill="#fff"/>`).join("");
  const closedEyes = () =>
    `<path d="M40 44 Q47 36 54 44" stroke="${C.pupil}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
     <path d="M66 44 Q73 36 80 44" stroke="${C.pupil}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const blinkLids = () => {
    const st = "transform:scaleY(0);transform-box:fill-box;transform-origin:50% 0";
    return `<g class="mascot-lids">
      <ellipse cx="${EYES.l}" cy="${EYES.y}" rx="11" ry="11" fill="${C.face}" style="${st}"/>
      <ellipse cx="${EYES.r}" cy="${EYES.y}" rx="11" ry="11" fill="${C.face}" style="${st}"/></g>`;
  };
  const nose = `<path d="M54.5 51 Q60 46.5 65.5 51 Q65.5 55.5 60 55.5 Q54.5 55.5 54.5 51 Z" fill="${C.faceDark}"/>
    <ellipse cx="57.6" cy="52.6" rx="1.7" ry="1.3" fill="${C.fur}"/><ellipse cx="62.4" cy="52.6" rx="1.7" ry="1.3" fill="${C.fur}"/>`;
  const smile = `<path d="M52 60 Q60 66.5 68 60" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const openMouth = (h = 10) => `<path d="M51 59 Q60 57.5 69 59 Q67 ${59 + h} 60 ${59 + h} Q53 ${59 + h} 51 59 Z" fill="${C.fur}"/>
    <path d="M54.5 ${57 + h * 0.85} Q60 ${53 + h * 0.85} 65.5 ${57 + h * 0.85} Q63 ${59 + h} 60 ${59 + h} Q57 ${59 + h} 54.5 ${57 + h * 0.85} Z" fill="${C.tongue}"/>`;

  function face(mood) {
    const id = `dg-eyes-${++uid}`;
    const clip = `<clipPath id="${id}"><circle cx="${EYES.l}" cy="${EYES.y}" r="10.5"/><circle cx="${EYES.r}" cy="${EYES.y}" r="10.5"/></clipPath>`;
    const lid = (d) => `<path d="${d}" fill="${C.face}" clip-path="url(#${id})"/>`;
    const halfLids = (y = 40) => `${clip}${lid(`M34 ${y} Q47 ${y - 3} 60 ${y} L60 26 L34 26 Z`)}${lid(`M60 ${y} Q73 ${y - 3} 86 ${y} L86 26 L60 26 Z`)}`;
    switch (mood) {
      case "wave":
        return `${eyeWhites()}${pupils(1, 1)}${blinkLids()}${nose}${openMouth(6)}`;
      case "confused":
        return `${eyeWhites()}${pupils(-2.5, -3, 5.6)}
          <path d="M37 27 Q45 21 53 25" stroke="${C.fur}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path d="M67 29 L81 30" stroke="${C.fur}" stroke-width="2.6" stroke-linecap="round"/>
          ${nose}<path d="M52 62 Q56 59 60 62 Q64 65 68 62" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case "shrug":
        return `${eyeWhites()}${pupils(0, 1, 5.6)}${halfLids(37)}
          <path d="M38 26 Q46 21 54 25" stroke="${C.fur}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path d="M66 25 Q74 21 82 26" stroke="${C.fur}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          ${nose}<path d="M53 62 Q60 63.5 67 60.5" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case "point":
        return `${eyeWhites()}${pupils(4, 0, 5.8)}${blinkLids()}${nose}${smile}`;
      case "thumbs":
        return `<circle cx="${EYES.r}" cy="${EYES.y}" r="10.5" fill="${C.eye}"/>
          <circle cx="${EYES.r + 1}" cy="${EYES.y + 1}" r="6" fill="${C.pupil}"/><circle cx="${EYES.r + 3.4}" cy="${EYES.y - 1.5}" r="2.2" fill="#fff"/>
          <path d="M40 44 Q47 38 54 44" stroke="${C.pupil}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
          ${nose}${openMouth(8)}`;
      case "meh":
        return `${eyeWhites()}${pupils(0, 2.5, 5.6)}${halfLids(41)}
          <path d="M39 31 L54 30" stroke="${C.fur}" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M66 29 Q74 25 81 28" stroke="${C.fur}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          ${nose}<path d="M53 62.5 L64 62.5 Q67 62.5 68 60.5" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case "cheer":
      case "celebrate":
        return `${eyeWhites()}${pupils(0, 1)}${nose}${openMouth(mood === "celebrate" ? 11 : 9)}`;
      case "snack":
        return `${closedEyes()}${nose}
          <path d="M54 61 Q57 64 60 61.5 Q63 64 66 61" stroke="${C.fur}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
          <ellipse cx="68" cy="59" rx="3.2" ry="2.4" fill="${C.faceDark}" opacity=".7"/>`;
      case "surprised":
        return `${eyeWhites(11.5)}${pupils(0, 0, 4.4)}${nose}
          <ellipse cx="60" cy="63.5" rx="4.6" ry="5.6" fill="${C.fur}"/><ellipse cx="60" cy="66.4" rx="2.8" ry="1.8" fill="${C.tongue}"/>`;
      case "sad":
        return `${eyeWhites()}${pupils(0, 4, 5.6)}${clip}
          ${lid("M34 40 L60 31 L60 28 L34 28 Z")}${lid("M86 40 L60 31 L60 28 L86 28 Z")}
          <path d="M39 30 L53 26.5" stroke="${C.fur}" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M81 30 L67 26.5" stroke="${C.fur}" stroke-width="2.6" stroke-linecap="round"/>
          ${nose}<path d="M53 64.5 Q60 59.5 67 64.5" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case "think":
        return `${eyeWhites()}${pupils(3, -3.5, 5.6)}
          <path d="M66 27.5 Q73 22.5 80 27" stroke="${C.fur}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          ${blinkLids()}${nose}<path d="M55 62 Q60 60.2 66 61.4" stroke="${C.fur}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      default:
        return `${eyeWhites()}${pupils(1, 1.5)}${blinkLids()}${nose}${smile}`;
    }
  }

  const banana = `<g class="mascot-banana">
      <path d="M54 97 C51 88 55 79 63 75 C62 80 61.5 86 62.5 92 C60.5 95.5 57.5 97.5 54 97 Z" fill="${C.banana}" stroke="${C.bananaDark}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M62.5 75.5 L65 72" stroke="${C.stem}" stroke-width="2.6" stroke-linecap="round"/></g>`;

  function svg(mood = "idle", size = 64) {
    if (mood === "happy") mood = "idle";
    const [al, ar] = POSE[mood] || POSE.idle;
    const toes = (x) => [x - 6, x - 2, x + 2, x + 6].map((cx) => `<circle cx="${cx}" cy="109.5" r="2.6" fill="${C.toes}"/>`).join("");
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"
        role="img" aria-label="${NAME} the gorilla" shape-rendering="geometricPrecision">
      <ellipse cx="47" cy="104" rx="10" ry="6.5" fill="${C.fur}"/>${toes(47)}
      <ellipse cx="73" cy="104" rx="10" ry="6.5" fill="${C.fur}"/>${toes(73)}
      <path d="M35 62 C28 74 30 96 41 105 L79 105 C90 96 92 74 85 62 C77 56 43 56 35 62 Z" fill="${C.fur}"/>
      <path d="M60 71 C70 68 79 73 79 83 C79 93 70 99 60 99 C50 99 41 93 41 83 C41 73 50 68 60 71 Z" fill="${C.face}"/>
      <g class="mascot-head">
        <circle cx="29.5" cy="45" r="7.5" fill="${C.face}"/><circle cx="29.5" cy="45" r="3.8" fill="${C.faceDark}"/>
        <circle cx="90.5" cy="45" r="7.5" fill="${C.face}"/><circle cx="90.5" cy="45" r="3.8" fill="${C.faceDark}"/>
        <path d="M60 11 C80 11 90 26 90 43 C90 59 78 69 60 69 C42 69 30 59 30 43 C30 26 40 11 60 11 Z" fill="${C.fur}"/>
        <path class="mascot-tuft" d="M50 15 Q53 6 58 12 Q61 3 66 11 Q72 6 72 15 Q61 10 50 15 Z" fill="${C.fur}"/>
        <circle cx="${EYES.l}" cy="${EYES.y}" r="13.5" fill="${C.face}"/>
        <circle cx="${EYES.r}" cy="${EYES.y}" r="13.5" fill="${C.face}"/>
        <ellipse cx="60" cy="57" rx="18" ry="12" fill="${C.face}"/>
        ${face(mood)}
      </g>
      ${arm("l", al)}${arm("r", ar)}
      ${mood === "snack" ? banana : ""}
      ${mood === "thumbs" ? `<g class="mascot-thumb"><rect x="96.5" y="20" width="6" height="12" rx="3" fill="${C.face}" stroke="${C.faceDark}" stroke-width="1"/></g>` : ""}
      ${mood === "point" ? `<g class="mascot-finger"><rect x="108.8" y="30.8" width="12" height="5.4" rx="2.7" fill="${C.face}" stroke="${C.faceDark}" stroke-width="1" transform="rotate(-46 114.8 33.5)"/></g>` : ""}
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
      fx.innerHTML = next === "sad" ? `<i class="mascot-drop"></i>` : next === "confused" ? `<i class="mascot-q">?</i>` : "";
      if (next === "cheer" || next === "snack") sparkles(7);
      if (next === "celebrate") sparkles(11);
      mood = next;
    }
    return { el, set, get mood() { return mood; } };
  }

  self.DUOOGLE_MASCOT = { NAME, svg, img, create };
})();
