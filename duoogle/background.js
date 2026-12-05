// Duoogle translation service (runs in the extension's service worker).
// 1) Google Translate's public web endpoint: any word, phrase or sentence, any language,
//    plus alternatives, romanization and example sentences.
// 2) Fallback: MyMemory free API.
const cache = new Map();
const GT = "https://translate.googleapis.com/translate_a/single";

async function google(text, tl, sl = "auto") {
  const params = new URLSearchParams({ client: "gtx", sl, tl, hl: "en", dj: "1", q: text });
  const url = `${GT}?${params}&dt=t&dt=rm&dt=bd&dt=ex`;
  const r = await fetch(url);
  if (!r.ok) throw new Error("google " + r.status);
  const d = await r.json();
  const sentences = d.sentences || [];
  const translation = sentences.map((s) => s.trans || "").join("").trim();
  const rm = sentences.find((s) => s.translit || s.src_translit) || {};
  if (!translation) throw new Error("empty");
  return {
    ok: true,
    text: translation,
    src: d.src || sl,
    translit: rm.translit || "",
    srcTranslit: rm.src_translit || "",
    dict: (d.dict || []).map((x) => ({ pos: x.pos, terms: (x.terms || []).slice(0, 5) })),
    examples: ((d.examples && d.examples.example) || []).map((e) => e.text.replace(/<\/?b>/g, "")),
    engine: "google",
  };
}

async function mymemory(text, tl, sl) {
  const from = sl && sl !== "auto" ? sl : "en";
  const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${tl}`);
  const d = await r.json();
  const t = d && d.responseData && d.responseData.translatedText;
  if (!t || d.responseStatus !== 200 || /MYMEMORY WARNING/i.test(t)) throw new Error("mymemory");
  return { ok: true, text: t, src: from, translit: "", srcTranslit: "", dict: [], examples: [], engine: "mymemory" };
}

async function translate(text, tl, sl = "auto") {
  const key = `${sl}>${tl}:${text}`;
  if (cache.has(key)) return cache.get(key);
  let res;
  try { res = await google(text, tl, sl); }
  catch {
    // One quick retry (flaky networks), then the backup translator.
    try { await new Promise((r) => setTimeout(r, 400)); res = await google(text, tl, sl); }
    catch { try { res = await mymemory(text, tl, sl); } catch { res = { ok: false }; } }
  }
  if (res.ok) cache.set(key, res);
  return res;
}

// Translate several short lines (quiz answer choices). Each is translated on its own so
// accents and punctuation stay correct; results are cached.
async function translateMany(lines, tl, sl = "en") {
  const each = await Promise.all(lines.map((l) => translate(l, tl, sl)));
  return { ok: true, items: each.map((r) => (r.ok ? r.text : "")) };
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type === "translate") { translate(msg.text, msg.tl, msg.sl).then(reply); return true; }
  if (msg.type === "translateMany") { translateMany(msg.lines, msg.tl, msg.sl).then(reply); return true; }
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: "https://www.google.com/search?q=good+morning" });
});
