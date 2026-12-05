// Fallback translation for words that aren't in the built-in vocabulary.
// Uses the free MyMemory API (no key needed). Results are cached.
const cache = new Map();

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== "translate") return;
  const key = `${msg.lang}:${msg.text.toLowerCase()}`;
  if (cache.has(key)) { reply(cache.get(key)); return; }
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(msg.text)}&langpair=en|${msg.lang}`;
  fetch(url)
    .then((r) => r.json())
    .then((d) => {
      const text = d && d.responseData && d.responseData.translatedText;
      const ok = !!text && d.responseStatus === 200 && text.toLowerCase() !== msg.text.toLowerCase() && !/MYMEMORY WARNING/i.test(text);
      const res = { ok, text };
      cache.set(key, res);
      reply(res);
    })
    .catch(() => reply({ ok: false }));
  return true; // async reply
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: "https://www.google.com/search?q=apple" });
});
