# Duoogle

A browser extension concept that turns everyday browsing into quick language lessons:
Google Search, Google Docs, Google Maps and any other website, on desktop, tablet and phone.
Student project: a fictional Google × Duolingo collaboration, not affiliated with either company.

![Duoogle on desktop and phone](screenshots/search-panel.png)

## Install

### Desktop (Chrome, Edge, Brave…)
1. Download `duoogle.zip` and unzip it (or download this repository and use the `duoogle` folder).
2. Go to `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and choose the `duoogle` folder.
5. Search anything on Google, for example *good morning* or *beautiful in French*.

Pin the extension (puzzle-piece icon → pin) to open the progress popup.

### Phones and tablets
Chrome for Android and Safari on iPhone/iPad **don't run extensions**, so Duoogle can't work there.
The mobile build is for **Firefox for Android**, which does run extensions:

1. Build the packages: `python3 duoogle/tools/build.py` makes `duoogle-firefox.zip`.
2. Firefox for Android only installs signed add-ons. Sign the zip for free as an *unlisted* add-on at
   addons.mozilla.org (Developer Hub → Submit a New Add-on → "On your own"). You get back an `.xpi` file.
3. On the phone: Firefox → Settings → About Firefox → tap the logo 5 times to enable the debug menu →
   Settings → **Install add-on from file** → choose the `.xpi`.
4. Firefox asks for website access in its add-on permissions: allow Duoogle on all sites.

To try the mobile design without a phone, use Chrome's **device toolbar** (DevTools → Ctrl+Shift+M / ⌘⇧M →
pick a phone) and reload the page. Duoogle switches to the floating Sprout button and bottom sheet automatically.

## Works on every screen

| | Desktop | Tablet | Phone |
|---|---|---|---|
| Panel | Side panel (left), slides open, **drag the edge to resize**, collapses to a Sprout tab | Narrower overlay panel | Floating Sprout → **preview sheet** (translation, pronunciation, example) → **expanded sheet** (quiz, vocabulary, progress) |
| Open / close | Sprout tab, highlight text, or **Alt+Shift+D** | Same, with larger touch targets | Tap Sprout; drag the sheet's handle up/down; ✕ minimizes to Sprout and keeps your word on its badge |
| Remembers | Open/closed and width per site | Same | Preview or minimized |
| Sideways phone | | | The sheet becomes a side sheet so the page stays visible |

One set of components (`lib/shell.js` for the frame, `lib/learn-view.js` for the content) is used everywhere; only the
layout changes. Sizes use flexible widths and `clamp()` typography. Panels scroll on their own without scrolling the page,
and keys typed in Duoogle never trigger the website's shortcuts. Everything works with the keyboard: Tab, Esc to close,
arrow keys on the resize handle.

### Where it works
- **Google Search**: the panel opens beside the results and pushes them over (desktop) so nothing is covered. It translates your search, or any words you tap or highlight.
- **Google Docs**: highlight text for the small pop-up, then **More** opens the full panel on the left. On phones, a Sprout button below your selection opens the bottom sheet. Duoogle **never edits your document**. Copy puts the translation on your clipboard only when you press it.
- **Google Maps**: a Sprout tab on the right edge opens a dropdown panel that leaves the search box, place panel, zoom and account buttons visible. It lists what Maps shows as text (place name, category, address, description, reviews, directions) to translate with one tap. It also has travel phrases and a travel quiz. On phones the Sprout button sits on the left edge, away from Maps' own buttons. *Street names drawn on the map picture itself are images, so they can't be read.*
- **Any other website**: select text and a Sprout **Translate** button appears. Nothing is shown before that, and you can switch it off in the popup.
- **Pages where extensions can't run** (browser settings, extension stores, PDFs in some browsers): use the **Translate anything** box in the toolbar popup.

![Maps panel](screenshots/maps-panel.png)

## Features

### Translate anything you search
- Works with **any** word, phrase or full sentence typed into Google, in 18 languages:
  Spanish, French, German, Italian, Portuguese, Japanese, Korean, Chinese, Russian, Arabic, Hindi,
  Dutch, Swedish, Turkish, Polish, Greek, Hebrew and Vietnamese.
- The card shows the original text, the translation, a pronunciation guide and a 🔊 button that reads it aloud.
  Latin-alphabet languages get a "sounds like" respelling; Japanese, Chinese and others get the romanized spelling.
- It also shows other meanings, the part of speech (noun, verb…) and a short example sentence in both languages.
- **Pick part of your search:** tap one word to translate just that word, or tap two words to translate the phrase between them.
- **Full sentences** are translated as a whole, plus a list of the most useful individual words in them.
- **Highlight any text** on the results page and click **🎧 Translate**.
- If you search something already in the language you're learning (e.g. *mariposa*), it shows the English meaning.
- **Understands how people search:** *define serendipity*, *what does ubiquitous mean*, *serendipity meaning*,
  *how do you say cat in French*, *translate hello to German*, *butterfly in Japanese* and *Spanish word for library*
  all pick out the word you mean, and use the language you name for that search.
  Search operators like `site:` or `-word` are ignored.
- Words that are the same in both languages (like *pizza*) are labeled as such.
- Change the language right on the card or in the popup.

Translations come from Google Translate's public web endpoint, with MyMemory and then Chrome's built-in on-device translator as backups. No API key or account needed.

### Google Docs: highlight to translate
Open any Google Doc (new or existing) and highlight a word, phrase or sentence. A compact Duoogle card appears in the
margin beside the page, so it doesn't cover your text, with Sprout looking curious:

- **The original text and its translation**, a pronunciation guide and an example sentence.
- **🔊 Listen**, **☆ Save** (Sprout cheers), **🎯 Practice** (a quick quiz; Sprout celebrates when you finish) and **➕ More** (other meanings and extra examples).
- Your highlight stays in place, typing and editing work as normal, and clicking anywhere else or pressing Esc closes the card.
- Language, saved words, XP and streaks are shared with the Google Search card and the popup.

![Docs card](screenshots/docs-card.png)

**How it reads your highlight.** Google Docs draws documents on a canvas, so highlighted text usually isn't
available to extensions directly. Duoogle tries, in order:
1. Text present in the page: older Docs layouts and Docs' accessibility mode. This translates automatically.
2. Docs' hidden text-input area, if it holds the selection. This also translates automatically.
3. Otherwise a small **Translate** button appears beside your highlight. Clicking it asks Docs to copy the
   selection (exactly like pressing Ctrl+C) and translates it. Your clipboard will then contain that text.

Pressing **Ctrl+C / ⌘C** on any highlight also translates it.

### Practice
- **Quick challenge** under every translation (and every word you pick or highlight): one question in one of
  **15 formats**, chosen at random: translation (type it), reverse translation, multiple choice, fill in the blank,
  sentence meaning, word matching, pronunciation, listen and identify, spelling, synonym, opposite meaning,
  word usage, grammar (correct form), real-life scenario, and related vocabulary.
  - Formats are shuffled, never the same twice in a row, and recent ones are avoided for the rest of the session.
  - Press **↻** for a different question. Identical questions never repeat.
  - If a format doesn't suit the word (e.g. no known opposite, a non-Latin script for spelling), another is picked.
  - Difficulty follows your level: 3 options at level 1 with letter hints; 4 options, typed answers and no hints later.
  - Submit for instant feedback: Sprout cheers or droops, with a sound. A wrong answer lets you try again (half XP).
    After two misses Sprout shows the answer. Answers earn **+10 XP** (+15 at level 3).
- **20-second lesson**: pick the translation, a listening question ("What does … mean?"), then fill in the blank or matching pairs.
  Wrong answer choices are everyday words translated live into your language, matched to what you searched (word, phrase or sentence).
- **Sprout the owl**, Duoogle's original mascot, reacts to everything you do. He's an egg-shaped green owl
  wearing black headphones, with big round eyes, small wings and three-toed orange feet.
  He's drawn as a vector graphic, so he stays sharp at any size.

  | Moment | Expression | Animation |
  |---|---|---|
  | Waiting | Neutral | Breathing, blinking, headphones bob, wings rest |
  | Translating | Curious: one eyelid lowered, looking up | Head tilt, headphones tilt as he listens |
  | Translation revealed | Surprised: wide eyes, open beak | Quick pop, headphones jump up |
  | Correct answer | Happy: smiling eyes, open beak | Jump, wing flaps, headphones bounce, sparkles |
  | Wrong answer | Disappointed: droopy eyelids, small frown | Head lowers, headphones slip, sweat drop |
  | Lesson complete / XP / daily goal | Excited: wings straight up | Double hop, fast flaps, big sparkle burst |

  ![Sprout's expressions](screenshots/sprout-expressions.png)

### Sounds
Original sound effects, generated in the browser (no audio files): a bright rising chime for correct answers,
a soft low "bonk" for wrong ones, a tick for each matched pair and a short fanfare when you finish a lesson or hit your daily goal.
Turn them off with the 🔔 button on the card or in the popup.

### Progress, achievements and sync
- **One learning profile on every device**: language, saved words, recent translations, quiz history, XP, streak,
  level and achievements sync through your browser account (`chrome.storage.sync`; Chrome's sync between computers,
  Firefox Sync between Firefox on desktop and Android). Progress from two devices is merged, not overwritten,
  and a word you delete on one device stays deleted on the others.
- **11 achievements** (first word, 3- and 7-day streaks, 100/500 XP, try 10 question types, use Duoogle in Search + Docs + Maps…), celebrated by Sprout.
- Daily XP goal ring, day streak, words learned and accuracy (toolbar popup).
- Save any translation to your word list (☆ Save) and practice saved or recent words from the popup.
- Difficulty adapts as you learn more: wrong answer choices become the same kind of word as the answer.

## Customizing
- **Built-in words**: `data/vocab.js` is only an offline fallback; translation works for anything.
- **Mascot**: Sprout is drawn in SVG in `lib/mascot.js` (expressions) and animated in `lib/ui.css`.
- **Font**: Nunito (SIL Open Font License) is bundled in `fonts/`, so it works offline.
- **XP rules**: see `XP_PER_CORRECT` and `PERFECT_BONUS` in `lib/lesson-ui.js`.

## Privacy
Progress is stored in your browser and synced by your browser account's own sync (no Duoogle server).
Text you choose to translate is sent to Google Translate (or MyMemory as a backup). Nothing else leaves your browser.

Because Duoogle offers translation on any website, the browser warns that it can "read and change data on all websites".
On sites other than Google it does nothing until you select text, never reads password fields, and never changes the page.
