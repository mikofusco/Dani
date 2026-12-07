# Duoogle

A Chrome extension concept that turns everyday Google searches into quick language lessons.
Student project: a fictional Google × Duolingo collaboration, not affiliated with either company.

![Search card](screenshots/search-card.png)

## Install (takes 1 minute)

1. Download this repository (green **Code** button → **Download ZIP**) and unzip it.
2. In Chrome, go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and choose the `duoogle` folder.
5. Search anything on Google, for example *good morning*, *photosynthesis* or *how to fix a leaking faucet*.

Pin the extension (puzzle-piece icon → pin) to open the progress popup.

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

### Progress
- Daily XP goal ring, day streak, words learned and accuracy (toolbar popup).
- Save any translation to your word list (☆ Save) and practice saved or recent words from the popup.
- Difficulty adapts as you learn more: wrong answer choices become the same kind of word as the answer.

## Customizing
- **Built-in words**: `data/vocab.js` is only an offline fallback; translation works for anything.
- **Mascot**: Sprout is drawn in SVG in `lib/mascot.js` (expressions) and animated in `lib/ui.css`.
- **Font**: Nunito (SIL Open Font License) is bundled in `fonts/`, so it works offline.
- **XP rules**: see `XP_PER_CORRECT` and `PERFECT_BONUS` in `lib/lesson-ui.js`.

## Privacy
Progress is stored locally in Chrome (`chrome.storage.local`). Search text you translate is sent to Google Translate (or MyMemory as a backup). Nothing else leaves your browser.
