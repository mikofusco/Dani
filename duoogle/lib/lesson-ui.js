// Interactive mini-lesson renderer, shared by the search card and the popup.
(function () {
  const E = () => self.DUOOGLE_ENGINE;
  const CHEERS = ["Nice! 🎉", "Woohoo! Correct!", "You're on fire! 🔥", "Nailed it!", "Brilliant!", "Wow, look at you go!"];
  const XP_PER_CORRECT = 5, PERFECT_BONUS = 5;

  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function speak(text, lang) {
    if (!("speechSynthesis" in self)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = E().LANGS[lang].tts;
    const v = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-").startsWith(u.lang.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  /**
   * opts: { lesson, lang, owl(mood, text), onAnswer(card, correct), onDone({ correct, total, xp }), onExit() }
   */
  function run(root, opts) {
    const { lesson, lang } = opts;
    const qs = lesson.questions;
    let i = 0, correctCount = 0;
    root.innerHTML = "";
    const wrap = el("div", "dg-lesson");
    const top = el("div", "dg-lesson-top");
    const quit = el("button", "dg-icon-btn", "✕");
    quit.title = "Quit lesson";
    quit.onclick = () => opts.onExit && opts.onExit();
    const bar = el("div", "dg-bar");
    const fill = el("div", "dg-bar-fill");
    bar.append(fill);
    top.append(quit, bar);
    const body = el("div", "dg-q");
    const foot = el("div", "dg-foot");
    wrap.append(top, body, foot);
    root.append(wrap);

    const setProgress = () => { fill.style.width = `${(i / qs.length) * 100}%`; };

    function footer({ state, text, btn, onClick, disabled }) {
      foot.className = `dg-foot ${state || ""}`;
      foot.innerHTML = "";
      if (text) foot.append(el("div", "dg-foot-msg", text));
      const b = el("button", `dg-btn ${state === "wrong" ? "dg-btn-red" : ""}`, btn);
      b.disabled = !!disabled;
      b.onclick = onClick;
      foot.append(b);
      return b;
    }

    const SND = self.DUOOGLE_SOUND;
    function resolve(correct, q, answerLabel) {
      if (correct) correctCount++;
      if (SND) SND.play(correct ? "correct" : "wrong");
      opts.onAnswer && opts.onAnswer(q.focus, correct);
      if (correct) {
        opts.owl("cheer", E().pick(CHEERS));
        speak(q.type === "fill" && q.focus.example ? q.focus.example : q.focus.word, lang);
      } else {
        opts.owl("meh", `Almost! Tip: it sounds like “${q.focus.pron || q.focus.word}”.`);
      }
      footer({
        state: correct ? "right" : "wrong",
        text: correct ? "Correct!" : `Correct answer: <b>${esc(answerLabel)}</b>`,
        btn: "Continue",
        onClick: () => { i++; next(); },
      });
    }

    function choiceQ(q) {
      const title = el("div", "dg-q-title", esc(q.prompt));
      if (q.audio) {
        const sp = el("button", "dg-speak dg-speak-sm", "🔊");
        sp.title = "Listen";
        sp.onclick = () => speak(q.audio, lang);
        title.prepend(sp);
        setTimeout(() => speak(q.audio, lang), 150);
      }
      body.append(title);
      if (q.type === "fill") {
        const s = el("div", "dg-sentence", `${esc(q.parts.before)}<span class="dg-blank">&nbsp;</span>${esc(q.parts.after)}`);
        body.append(s, el("div", "dg-hint", `“${esc(q.hint)}”`));
      }
      const grid = el("div", `dg-options ${q.type === "fill" ? "dg-options-row" : ""}`);
      let chosen = null;
      const check = footer({ btn: "Check", disabled: true, onClick: () => {
        grid.querySelectorAll("button").forEach((b) => (b.disabled = true));
        const right = q.options.find((o) => o.correct);
        chosen.btn.classList.add(chosen.opt.correct ? "is-right" : "is-wrong");
        if (q.type === "fill") body.querySelector(".dg-blank").textContent = right.label;
        resolve(chosen.opt.correct, q, right.label);
      } });
      q.options.forEach((opt, n) => {
        const b = el("button", "dg-option", `<span class="dg-key">${n + 1}</span>${esc(opt.label)}`);
        b.onclick = () => {
          grid.querySelectorAll(".dg-option").forEach((x) => x.classList.remove("is-selected"));
          b.classList.add("is-selected");
          chosen = { btn: b, opt };
          check.disabled = false;
          if (q.type !== "reverse") speak(opt.label, lang);
          if (q.type === "fill") body.querySelector(".dg-blank").textContent = opt.label;
        };
        grid.append(b);
      });
      body.append(grid);
    }

    function matchQ(q) {
      body.append(el("div", "dg-q-title", esc(q.prompt)));
      const grid = el("div", "dg-match");
      const left = el("div", "dg-col"), right = el("div", "dg-col");
      let sel = null, mistakes = 0, done = 0;
      const mk = (c, side, label) => {
        const b = el("button", "dg-option dg-tile", esc(label));
        b.onclick = () => {
          if (b.disabled) return;
          if (side === "t") speak(c.word, lang);
          if (!sel || sel.side === side) {
            if (sel) sel.b.classList.remove("is-selected");
            sel = { b, c, side };
            b.classList.add("is-selected");
            return;
          }
          if (sel.c.en === c.en) {
            [sel.b, b].forEach((x) => { x.classList.remove("is-selected"); x.classList.add("is-right"); x.disabled = true; });
            done++;
            if (SND && done < q.pairs.length) SND.play("tick");
            if (done === q.pairs.length) resolve(mistakes === 0, q, "all pairs");
          } else {
            mistakes++;
            if (SND) SND.play("wrong");
            [sel.b, b].forEach((x) => { x.classList.add("is-wrong"); setTimeout(() => x.classList.remove("is-wrong", "is-selected"), 450); });
            opts.owl("think", "Hmm, not that pair. Try again!");
          }
          sel = null;
        };
        return b;
      };
      E().shuffle(q.pairs).forEach((c) => left.append(mk(c, "e", c.en)));
      E().shuffle(q.pairs).forEach((c) => right.append(mk(c, "t", c.word)));
      grid.append(left, right);
      body.append(grid);
      footer({ btn: "Check", disabled: true });
    }

    function finish() {
      const perfect = correctCount === qs.length;
      const xp = correctCount * XP_PER_CORRECT + (perfect ? PERFECT_BONUS : 0);
      setProgress();
      body.innerHTML = "";
      const done = el("div", "dg-done");
      done.innerHTML = `
        <div class="dg-done-title">${perfect ? "Perfect lesson!" : "Lesson complete!"}</div>
        <div class="dg-done-stats">
          <div class="dg-stat dg-stat-xp"><b>+${xp}</b><span>XP</span></div>
          <div class="dg-stat"><b>${correctCount}/${qs.length}</b><span>correct</span></div>
        </div>`;
      body.append(done);
      confetti(wrap);
      if (SND) setTimeout(() => SND.play("celebrate"), 650);
      opts.owl("celebrate", perfect ? `Flawless! +${xp} XP. You're a natural! 🎧` : `Great practice! +${xp} XP. Every word counts.`);
      footer({ state: "right", btn: "Done", onClick: () => opts.onExit && opts.onExit() });
      opts.onDone && opts.onDone({ correct: correctCount, total: qs.length, xp });
    }

    function next() {
      setProgress();
      body.innerHTML = "";
      if (i >= qs.length) return finish();
      const q = qs[i];
      if (q.type === "match") matchQ(q); else choiceQ(q);
      opts.owl("happy", i === 0 ? "Quick lesson, about 20 seconds. You've got this!"
        : q.type === "match" ? "Last one, match them up!"
        : q.type === "reverse" ? "Listen closely. What does it mean?" : "Pick the word that fits.");
    }
    next();
  }

  function confetti(host) {
    const colors = ["#58CC02", "#1CB0F6", "#FFC800", "#FF4B4B", "#CE82FF"];
    const layer = el("div", "dg-confetti");
    for (let n = 0; n < 24; n++) {
      const p = el("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colors[n % colors.length];
      p.style.animationDelay = Math.random() * 0.3 + "s";
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      layer.append(p);
    }
    host.append(layer);
    setTimeout(() => layer.remove(), 1600);
  }

  self.DUOOGLE_LESSON = { run, speak, esc, el };
})();
