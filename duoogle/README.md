# Duoogle

A Chrome extension concept that turns everyday Google searches into quick language lessons.
Student project: a fictional Google × Duolingo collaboration, not affiliated with either company.

![Search card](screenshots/search-card.png)

## Install (takes 1 minute)

1. Download this repository (green **Code** button → **Download ZIP**) and unzip it.
2. In Chrome, go to `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and choose the `duoogle` folder.
5. Search anything on Google, for example *apple pie recipe* or *weather in Paris*.

Pin the extension (puzzle-piece icon → pin) to open the progress popup.

## Features

| Feature | Where it lives |
|---|---|
| **Smart search card**: translation, pronunciation guide, listen button, example sentence, grammar note, related vocabulary | `content/content.js` |
| **Mini lessons (~20 s)**: multiple choice, fill in the blank, matching pairs | `lib/lesson-ui.js`, `lib/engine.js` |
| **Hoot the owl** (original character): introduces words, gives hints, jumps with sparkles on correct answers, frowns and droops on wrong ones, breathes and blinks while idle | `lib/mascot.js`, `lib/ui.css` |
| **Daily progress**: XP goal ring, streak, words learned, accuracy | `lib/store.js`, `popup/` |
| **Personalized**: 5 languages, difficulty that adapts to your level, saved word list, practice of missed words | `lib/store.js`, `lib/engine.js` |

### How it picks a word
1. It looks for words from the built-in vocabulary in your search (about 50 words in Spanish, French, German, Italian and Portuguese, plus synonyms like *laptop → computer*). Searching a foreign word such as *manzana* also works.
2. Otherwise, it translates short searches (3 words or fewer) with the free MyMemory API. No key is needed.
3. Otherwise, it shows a "word of the moment" at your level.

### Adaptive difficulty
- Your level (1–3) goes up as you learn more words: 8 words for level 2, 20 for level 3.
- At higher levels, wrong answer choices come from the same topic, so they're harder to tell apart.
- Lessons favor words you've gotten wrong before.

## Customizing
- **Add words**: add entries to `data/vocab.js`.
- **Mascot**: Hoot is drawn in SVG in `lib/mascot.js` (expressions) and animated in `lib/ui.css`.
- **Font**: Nunito (SIL Open Font License) is bundled in `fonts/`, so it works offline.
- **XP rules**: see `XP_PER_CORRECT` and `PERFECT_BONUS` in `lib/lesson-ui.js`.

## Privacy
Progress is stored locally in Chrome (`chrome.storage.local`). The only network request is the MyMemory translation fallback for words not in the built-in list.
