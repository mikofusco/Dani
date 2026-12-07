// Duoogle translation service (runs in the extension's service worker).
// 1) Google Translate's public web endpoint: any word, phrase or sentence, any language,
//    plus alternatives, romanization and example sentences.
// 2) Fallback: MyMemory free API.
if (typeof importScripts === "function" && !self.DUOOGLE_SYNC) importScripts("lib/store.js", "lib/sync.js");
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
  pullNow();
});

// ---------- One profile on every device ----------
// Local changes are pushed to storage.sync (debounced); changes from other devices are merged in.
const ST = self.DUOOGLE_STORE, SYNC = self.DUOOGLE_SYNC;
let pushTimer = null, applying = 0;
async function deviceId() {
  const d = await chrome.storage.local.get("duoogleDevice");
  if (d.duoogleDevice) return d.duoogleDevice;
  const id = Math.random().toString(36).slice(2, 10);
  await chrome.storage.local.set({ duoogleDevice: id });
  return id;
}
async function writeLocal(state) {
  applying = Date.now();
  await chrome.storage.local.set({ [ST.KEY]: state });
}
async function pullNow() {
  try {
    const remote = await SYNC.pull();
    if (!remote) return pushSoon();
    const local = (await chrome.storage.local.get(ST.KEY))[ST.KEY];
    if (!local) return writeLocal(ST.normalize(remote.state));
    const merged = SYNC.merge(local, remote.state);
    if (SYNC.fingerprint(merged) !== SYNC.fingerprint(local)) await writeLocal(merged);
    if (SYNC.fingerprint(merged) !== SYNC.fingerprint(remote.state)) pushSoon();
  } catch (e) { console.warn("Duoogle sync pull", e); }
}
async function pushNow() {
  try {
    const local = (await chrome.storage.local.get(ST.KEY))[ST.KEY];
    if (!local) return;
    const remote = await SYNC.pull();
    const merged = remote ? SYNC.merge(local, remote.state) : ST.normalize(local);
    if (SYNC.fingerprint(merged) !== SYNC.fingerprint(local)) await writeLocal(merged);
    if (!remote || SYNC.fingerprint(merged) !== SYNC.fingerprint(remote.state)) await SYNC.push(merged, await deviceId());
  } catch (e) { console.warn("Duoogle sync push", e); }
}
function pushSoon() { clearTimeout(pushTimer); pushTimer = setTimeout(pushNow, 3000); }

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area === "local" && changes[ST.KEY]) {
    if (Date.now() - applying < 500) return; // our own merge
    pushSoon();
  }
  if (area === "sync" && changes.dgs_meta) {
    const meta = changes.dgs_meta.newValue;
    if (meta && meta.device !== (await deviceId())) pullNow();
  }
});
chrome.runtime.onStartup.addListener(pullNow);
