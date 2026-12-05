// Hoot: Duoogle's original owl guide.
// To use a different mascot, change NAME and/or return your own <img> or SVG from svg().
(function () {
  const NAME = "Hoot";

  function eyes(mood) {
    if (mood === "cheer") {
      // Happy closed eyes behind the glasses.
      return `
        <path d="M36 50 q8 -9 16 0" stroke="#2B2B2B" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M68 50 q8 -9 16 0" stroke="#2B2B2B" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
    const dx = mood === "think" ? 3 : 0, dy = mood === "think" ? -3 : mood === "sad" ? 3 : 1;
    const brows = mood === "sad"
      ? `<path d="M34 32 l14 5" stroke="#2F7A00" stroke-width="4" stroke-linecap="round"/>
         <path d="M86 32 l-14 5" stroke="#2F7A00" stroke-width="4" stroke-linecap="round"/>`
      : "";
    return `${brows}
      <circle cx="${44 + dx}" cy="${48 + dy}" r="6.5" fill="#2B2B2B"/>
      <circle cx="${76 + dx}" cy="${48 + dy}" r="6.5" fill="#2B2B2B"/>
      <circle cx="${46 + dx}" cy="${46 + dy}" r="2.2" fill="#fff"/>
      <circle cx="${78 + dx}" cy="${46 + dy}" r="2.2" fill="#fff"/>`;
  }

  function wings(mood) {
    if (mood === "cheer") {
      return `
        <path d="M22 62 q-16 -14 -10 -34 q14 10 18 30 z" fill="#3E9A00"/>
        <path d="M98 62 q16 -14 10 -34 q-14 10 -18 30 z" fill="#3E9A00"/>`;
    }
    if (mood === "think") {
      // Right wing scratching chin.
      return `
        <ellipse cx="20" cy="74" rx="8" ry="18" fill="#3E9A00"/>
        <path d="M98 70 q-10 2 -28 -2 q4 -8 14 -8 q12 0 14 10 z" fill="#3E9A00"/>`;
    }
    return `
      <ellipse cx="20" cy="74" rx="8" ry="18" fill="#3E9A00"/>
      <ellipse cx="100" cy="74" rx="8" ry="18" fill="#3E9A00"/>`;
  }

  function svg(mood = "happy", size = 64) {
    return `<svg class="hoot hoot-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120"
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${NAME} the owl">
      <path d="M30 26 L24 6 L46 20 Z" fill="#3E9A00"/>
      <path d="M90 26 L96 6 L74 20 Z" fill="#3E9A00"/>
      ${wings(mood)}
      <rect x="22" y="14" width="76" height="94" rx="36" fill="#58CC02"/>
      <ellipse cx="60" cy="84" rx="26" ry="20" fill="#D7FFB8"/>
      <path d="M44 80 q4 4 8 0 M56 80 q4 4 8 0 M68 80 q4 4 8 0 M50 90 q4 4 8 0 M62 90 q4 4 8 0"
        stroke="#89E219" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="48" r="15" fill="#fff"/>
      <circle cx="76" cy="48" r="15" fill="#fff"/>
      ${eyes(mood)}
      <!-- round glasses: Hoot's signature -->
      <circle cx="44" cy="48" r="16.5" fill="none" stroke="#1CB0F6" stroke-width="3.5"/>
      <circle cx="76" cy="48" r="16.5" fill="none" stroke="#1CB0F6" stroke-width="3.5"/>
      <path d="M58 46 q2 -3 4 0" stroke="#1CB0F6" stroke-width="3.5" fill="none"/>
      <path d="M54 64 h12 l-6 8 z" fill="#FF9600" stroke="#FF9600" stroke-width="3" stroke-linejoin="round"/>
      ${mood === "cheer" ? '<path d="M56 72 q4 4 8 0" stroke="#E07B00" stroke-width="2" fill="none"/>' : ""}
      <ellipse cx="48" cy="108" rx="8" ry="4" fill="#FF9600"/>
      <ellipse cx="72" cy="108" rx="8" ry="4" fill="#FF9600"/>
    </svg>`;
  }

  self.DUOOGLE_MASCOT = { NAME, svg };
})();
