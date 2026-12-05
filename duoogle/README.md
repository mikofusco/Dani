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
- Change the language right on the card or in the popup.

Translations come from Google Translate's public web endpoint, with MyMemory as a backup. No API key or account needed.

### Practice
- **Quick check** right under every translation: pick the correct translation, earn 5 XP.
- **20-second lesson**: pick the translation, a listening question ("What does … mean?"), then fill in the blank or matching pairs.
  Wrong answer choices are everyday words translated live into your language, matched to what you searched (word, phrase or sentence).
- **Sprout the owl**, Duoogle's original mascot, reacts to everything you do. He's an egg-shaped green owl
  wearing blue headphones, with big round eyes, rosy cheeks, small wings and three-toed orange feet.
  He's drawn as a vector graphic, so he stays sharp at any size.

  | Moment | Expression | Animation |
  |---|---|---|
  | Waiting | Neutral | Breathing, blinking, headphones bob, wings rest |
  | Translating | Curious: one eyelid lowered, looking up | Head tilt, headphones tilt as he listens |
  | Translation revealed | Surprised: wide eyes, open beak | Quick pop, headphones jump up |
  | Correct answer | Happy: smiling eyes, rosy cheeks | Jump, wing flaps, headphones bounce, sparkles |
  | Wrong answer | Disappointed: droopy eyelids, small frown | Head lowers, headphones slip, sweat drop |
  | Lesson complete / XP / daily goal | Excited: wings straight up | Double hop, fast flaps, big sparkle burst |

  ![Sprout's expressions](screenshots/sprout-expressions.png)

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
