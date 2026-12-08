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

Pin the extension (puzzle-piece icon → pin) to open the popup (Learn · Vocabulary · Settings). Right-click it → **Options** for the full settings page.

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
pick a phone) and reload the page. Duoogle switches to the floating Bongo button and bottom sheet automatically.

## Meet Bongo (first-time introduction)

The first time you install Duoogle, a short, skippable introduction opens. The story: Duo got tired of waiting for you
to finish your lessons, so he sent Bongo the gorilla to try something different.

1. **Welcome**: "Hey! So... Duo sent me." Bongo waves, gets confused about your skipped lessons, shrugs about Duo and ends on a thumbs-up.
2. **Search**: an animated demo types a search and the Duoogle panel slides in.
3. **Highlight**: a word gets highlighted and the Translate button pops up, in Search, Docs, Maps and other websites (tap to switch).
4. **Learn**: a real mini-quiz (multiple choice, fill in the blank, pronunciation). Bongo celebrates right answers and is *playfully* unimpressed by wrong ones.
5. **Your languages**: the language you speak, the one to learn (18 options), and Beginner / Intermediate / Advanced.
6. **Customize**: quiz frequency, question types, theme, where Duoogle appears, mascot animations, XP and streak notices, daily reminder.
7. **"Alright, we're officially a team."** **Let's go!** opens a Google search so you can try it right away.

Every choice is saved immediately. **Skip intro** works on any screen (Bongo has a comment about that). Close the tab halfway and it
picks up where you left off. It's shown once per browser account (sync remembers it on your other devices), and
**Settings → Replay Bongo's introduction** brings it back. Until you finish or dismiss it, the popup offers it in a small banner,
and the panel mentions it once.

| Welcome | Mini-quiz | Phone |
|---|---|---|
| ![](screenshots/intro-welcome.png) | ![](screenshots/intro-learn.png) | <img src="screenshots/intro-phone.png" width="200"> |

Bongo's personality carries into the rest of Duoogle: quiz reactions ("Correct. See? No app required." / "Oof. I won't tell Duo."),
saving words ("right next to my bananas"), streak reminders ("Your streak is getting nervous"), achievements ("Don't let it go to your head")
and round summaries. New expressions: wave, confused, shrug, point, thumbs-up and unimpressed.

![More expressions](screenshots/mascot-more.png)

## Simple by default

Every translation shows just the essentials: **the selected text, the translation, pronunciation with 🔊, one example and ☆ Save**
(🐢 slow audio and ⧉ copy are small icons next to Save). Everything else is one tap away in collapsible sections:
**More examples**, **Related vocabulary** (or *Useful words* for sentences), **Grammar** (part of speech, other meanings,
French adjective forms) and **Practice** (the 15-format question card and a 20-second lesson). Sections load only when opened.

Three tabs everywhere (panel, phone sheet and toolbar popup):

| Learn | Vocabulary | Settings |
|---|---|---|
| Translations, sections above, quizzes | XP ring, streak, words learned, accuracy, level · saved words · recent words · achievements · **Practice saved words** | Six categories, saved instantly with a "✓ Saved" note |

The header is one slim row: small Bongo, language, today's XP and streak, close. Bongo appears small and reacts now and
then; messages show in a slim line that disappears after a few seconds.

![Settings page](screenshots/settings.png)

| Dark theme, panel on the right, only Multiple choice | Phone: ⚙ Settings in the bottom sheet |
|---|---|
| ![](screenshots/search-dark.png) | <img src="screenshots/phone-settings.png" width="260"> |

## Settings

Open them from the **Settings** tab, the ⚙ on phones, or the full page (popup ⚙ / extension **Options**): a left menu on
desktop, a stacked list on phones. Every option has a short description; **Reset all settings to default** is at the bottom of the menu.

| Category | Options |
|---|---|
| 🌐 Language | Language you're learning · your own language (meanings of words already in the learning language are shown in it) · pronunciation accent (Spain/Mexico Spanish, France/Canada French, Brazil/Portugal Portuguese, Mandarin/Taiwan, Germany/Austria, Netherlands/Belgium, Arabic regions) · automatic language detection · always use my learning language |
| 🎯 Learning | Difficulty Auto/Beginner/Intermediate/Advanced · mini-quiz every search / occasionally (every 3rd) / when I ask · open quizzes automatically · questions per session (1–10, with a summary at the end) · daily goal · **pick any of the 15 question types** (at least one stays on) · examples / related vocabulary / grammar on or off |
| 🎨 Appearance | Light / Dark / System · Compact / Standard / Expanded (all sections open) · mascot animations · floating button and tab · panel on the left or right · open automatically or when I ask |
| 🧭 Where it works | On/off for Google Search, Docs, Maps and other websites, each with a style: Search side panel or icon only · Docs small pop-up or side panel · Maps dropdown or full side panel · other sites floating icon or open the panel on highlight |
| 🏆 Rewards & reminders | Learning reminders (a dot on the toolbar icon until today's goal is reached) · streak reminders · XP notifications · achievement celebrations · mascot celebrates correct answers · sound effects |
| 🔒 Privacy & data | What is stored and where · save my learning activity · sync across devices · view saved words · clear history · delete saved words · reset progress · remove the synced copy. Deleting, resetting and clearing always ask first. |

Settings sync between devices like the rest of your profile. Window size, panel width and open/closed state stay per device.

## Works on every screen

| | Desktop | Tablet | Phone |
|---|---|---|---|
| Panel | Side panel (left or right), slides open, **drag the edge to resize**, collapses to a Bongo tab | Narrower overlay panel | Floating Bongo → **preview sheet** (translation, pronunciation, example, Save) → **expanded sheet** (sections and tabs); ⚙ opens Settings |
| Open / close | Bongo tab, highlight text, or **Alt+Shift+D** | Same, with larger touch targets | Tap Bongo; drag the sheet's handle up/down; ✕ minimizes to Bongo and keeps your word on its badge |
| Remembers | Open/closed and width per site | Same | Preview or minimized |
| Sideways phone | | | The sheet becomes a side sheet so the page stays visible |

One set of components (`lib/shell.js` for the frame, `lib/learn-view.js` for the content) is used everywhere; only the
layout changes. Sizes use flexible widths and `clamp()` typography. Panels scroll on their own without scrolling the page,
and keys typed in Duoogle never trigger the website's shortcuts. Everything works with the keyboard: Tab, Esc to close,
arrow keys on the resize handle.

### Where it works
- **Google Search**: the panel opens beside the results and pushes them over (desktop) so nothing is covered. It translates your search, or any words you tap or highlight.
- **Google Docs**: highlight text for the small pop-up, then **More** opens the full panel on the left. On phones, a Bongo button below your selection opens the bottom sheet. Duoogle **never edits your document**. Copy puts the translation on your clipboard only when you press it.
- **Google Maps**: a Bongo tab on the right edge opens a dropdown panel that leaves the search box, place panel, zoom and account buttons visible. It lists what Maps shows as text (place name, category, address, description, reviews, directions) to translate with one tap. It also has travel phrases and a travel quiz. On phones the Bongo button sits on the left edge, away from Maps' own buttons. *Street names drawn on the map picture itself are images, so they can't be read.*
- **Any other website**: select text and a Bongo **Translate** button appears. Nothing is shown before that. Turn it off, or have the panel open directly, in Settings › Where it works.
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
- Change the language in the panel header, the popup or Settings.

Translations come from Google Translate's public web endpoint, with MyMemory and then Chrome's built-in on-device translator as backups. No API key or account needed.

### Google Docs: highlight to translate
Open any Google Doc (new or existing) and highlight a word, phrase or sentence. A compact Duoogle card appears in the
margin beside the page, so it doesn't cover your text, with Bongo looking curious:

- **The original text and its translation**, a pronunciation guide and an example sentence.
- **🔊 Listen**, **☆ Save** (Bongo cheers), **🎯 Practice** (a quick quiz; Bongo celebrates when you finish) and **➕ More** (other meanings and extra examples).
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
  - Submit for instant feedback: Bongo cheers or droops, with a sound. A wrong answer lets you try again (half XP).
    After two misses Bongo shows the answer. Answers earn **+10 XP** (+15 at level 3).
- **20-second lesson**: pick the translation, a listening question ("What does … mean?"), then fill in the blank or matching pairs.
  Wrong answer choices are everyday words translated live into your language, matched to what you searched (word, phrase or sentence).
- **Bongo the gorilla**, Duoogle's mascot, drawn from the project's character sheet, reacts to everything you do.
  He has dark navy fur, a slate-gray face and chest, big round eyes, a little hair tuft, gray hands and orange toes.

  | Moment | Pose | Animation |
  |---|---|---|
  | Waiting | Standing, smiling | Breathing, blinking, arms sway, tuft wiggles |
  | Translating | Curious: one brow up, looking up | Head tilt, scratches with one arm |
  | Translation revealed | Surprised: wide eyes, "O" mouth, arms out | Quick pop, tuft springs up |
  | Correct answer | Waving, open smile | Jump, waving arm, sparkles |
  | Wrong answer | Droopy brows, small frown | Head lowers, sweat drop |
  | Lesson complete / XP / daily goal | Both arms up, big smile | Double hop, arm pumps, big sparkle burst |
  | Word saved | Eating a banana, eyes closed | Munching |

  ![Bongo's expressions](screenshots/mascot-expressions.png)

### Sounds
Original sound effects, generated in the browser (no audio files): a bright rising chime for correct answers,
a soft low "bonk" for wrong ones, a tick for each matched pair and a short fanfare when you finish a lesson or hit your daily goal.
Turn them off in Settings › Rewards & reminders.

### Progress, achievements and sync
- **One learning profile on every device**: language, saved words, recent translations, quiz history, XP, streak,
  level and achievements sync through your browser account (`chrome.storage.sync`; Chrome's sync between computers,
  Firefox Sync between Firefox on desktop and Android). Progress from two devices is merged, not overwritten,
  and a word you delete on one device stays deleted on the others.
- **11 achievements** (first word, 3- and 7-day streaks, 100/500 XP, try 10 question types, use Duoogle in Search + Docs + Maps…), celebrated by Bongo.
- Daily XP goal ring, day streak, words learned and accuracy (Vocabulary tab).
- Save any translation to your word list (☆ Save) and practice saved or recent words from the Vocabulary tab: each question uses a different word.
- Difficulty adapts as you learn more: wrong answer choices become the same kind of word as the answer.

## Customizing
- **Built-in words**: `data/vocab.js` is only an offline fallback; translation works for anything.
- **Mascot**: Bongo is drawn in SVG in `lib/mascot.js` (expressions) and animated in `lib/ui.css`. His lines live in `onboarding/onboarding.js` (intro) and `lib/questions.js` (quiz reactions).
- **Font**: Nunito (SIL Open Font License) is bundled in `fonts/`, so it works offline.
- **XP rules**: see `XP_PER_CORRECT` and `PERFECT_BONUS` in `lib/lesson-ui.js`.

## Privacy
Duoogle stores your settings, saved words, recent translations, quiz results, XP, streak and achievements in your browser,
and (if sync is on) in your browser account's sync storage. There is no Duoogle server. Turn off **Save my learning activity**
to stop keeping recent translations and per-word results, or **Sync** to keep everything on one device.
Text you choose to translate is sent to Google Translate (or MyMemory as a backup). Nothing else leaves your browser.

Because Duoogle offers translation on any website, the browser warns that it can "read and change data on all websites".
On sites other than Google it does nothing until you select text, never reads password fields, and never changes the page.
