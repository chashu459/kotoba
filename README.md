# Mogumogu （もぐもぐ)

**A mochi a day. Daily bite-sized Japanese stories.**

A mobile-first web app for improving Japanese reading fluency and vocabulary
through interesting, contextual content. (Formerly Kotoba; the GitHub repo
keeps its old name for now.) Reading comes first: assistance
(furigana, romaji, translation, chunked sentences, explanations) is always one
tap away, and designed to fade as you improve.

Built for a learner who knows hiragana/katakana, recognizes spoken Japanese
from anime, and wants to bridge the gap to reading independently. No accounts,
no flashcards/SRS, no gamification, no AI API key — it works fully offline
after load, and progress lives in your browser.

## Run it

```bash
npm install
npm run dev      # development server (add -- --host to open it on your phone)
npm run build    # typecheck + production build into dist/
npm run preview  # serve the production build
```

Requires Node 18+. There is no backend; `dist/` is a static site you can host
anywhere.

## What's inside

**Library** — seven original, manually annotated pieces. Category is
format only — Conversation / Story / Article / Diary; topic and strand
live in the serial:

| Piece | Category | Notes |
|---|---|---|
| 大掃除の日 | Conversation | Yui and Ren: cake first, then the year-end big clean |
| クリスマスの次の日 | Conversation | Yui and Ren, leftover cake, and the year-end deep clean |
| 十二月二十五日の朝 | Story | A quiet Christmas morning; snow, a friend's message, Christmas in Japan |
| 週末、映画でもどう？ | Conversation | Friends making weekend plans; casual speech patterns |
| 午前二時のコンビニ (第1話) | Story | Night-shift clerk Aoi and the 2 a.m. regular — chapter one of a recurring story |
| なぜ、人は忘れるのか | Article | Why forgetting is a feature; retrieval practice, applied to vocabulary |
| 路地の奥の喫茶店 | Story | A Kyoto alley café and unplanned time |

Pieces publish on a multi-serial slate (see the publishing slate in
[`docs/story-bible.md`](docs/story-bible.md)): ゆい＆れん daily as the
main streak piece, 午前二時のコンビニ chapters weekly, 喫茶つき every
other week, a standalone/article weekly, and diary pieces after big
beats — roughly 9–10 a week, one required per day, the rest optional
depth. Home leads with today's piece (今日のもち, or the latest piece,
labelled as such), then continue-reading when it is a different
in-progress piece, then もちスケジュール (Mochi schedule): the
week's pieces as a vertical agenda (one row per day with title,
serial label, and read state; today highlighted; prev/next week;
tap a day for a preview popup), then もちの棚 (Mochi shelf): the ongoing
serials on the learner's reading list (all of them by default; add or
remove from a serial's home page), one row each with cover thumbnail and
read progress, tapping through to its home page. Finished serials
(`status: 'complete'` in `src/data/content.ts`) retire to a muted
完結 Completed shelf below it, shown only once one exists. **もちの保存庫 (Mochi storage)** (`#/browse`) holds the full
library with serial/category filters behind a funnel-icon Filter button
(collapsed by default, active-count badge, clear-all; category chips
show Japanese only — 会話/物語/記事/日記 — and tapping a category
chip on a card or preview opens Mochi storage filtered
by it, e.g. `#/browse?category=conversation`), newest/oldest
sort, and
Detailed/Compact/Grid layouts (persisted). Each serial also has a
**home page** (`#/serial/<id>`, tap its chip on any card or preview):
cover art, a spoiler-free blurb, the cast with each character's traits
and a short description, episodes in story order with read states, a
Start/Continue button for the first unread piece, and a
＋ Reading list / ✓ On reading list toggle for the Mochi shelf
(ongoing serials only). The page is themed in
the serial's colour (tinted background, accent headings/chips/buttons);
the 今日のもち showcase card carries its serial's cover and accent too,
and preview popups open with the cover. Cover art lives in
`public/serials/<serial>.webp` (binary assets uploaded separately from
source pushes, like the mochi stickers — a missing cover simply hides).

95 sentences, 242 vocabulary entries, vocabulary deliberately recurring across
pieces （見る, 一緒, 話, 予定, 静か, 少しずつ…) so words are met again in new
contexts.

**Reading screen** (the core, designed for narrow portrait phones first):

- Three assistance levels, switchable mid-read from the bottom dock:
  **Independent** (Japanese only), **Light** (furigana), **Guided**
  (the chunked view: inline phrase chunks with furigana, romaji, and
  meaning). Individual toggles for furigana, romaji,
  translation, and chunks sit next to them, so any preset can be
  customized mid-read. Chunked sentences (Guided, or 区切り on one
  sentence) carry romaji under each chunk only when the Romaji toggle
  is on; English appears in the chunks only when translation is on for
  that sentence, replacing the
  full-sentence romaji/translation lines. Romaji is a transitional
  aid you can keep as long as it helps. The reader's colours follow the
  piece's serial by default (accents, dock, progress, sheets, a subtle
  background tint); the dock's 色 Theme picker can pin Mogumogu warm or any
  one serial's colour instead (persisted). The same panel has light/dark mode: 自動 Auto follows the system, or pin 明るい Light / 暗い Dark (persisted).
  All of it — theme, reading defaults, voice, wordlist export,
  backup/restore, help — is also in **設定 Settings**, the gear in the
  home header, so nothing requires opening a piece first.
- **Tap a word** → a 吹き出し Bubble (no direct-to-sheet): a small bubble
  anchored to the exact word tapped (caret tracks it even when the
  bubble clamps to a screen edge) with reading, romaji, and short
  meaning; tapping the bubble opens the full dictionary sheet (side
  panel on desktop), tapping elsewhere or scrolling dismisses it. The
  bubble also has a compact ふりがな toggle — the familiarity fade for
  that word (on = Recognized, off = Familiar), applied immediately
  while the bubble stays open.
  The sheet has: reading, romaji,
  meaning, dictionary form, part of speech, a **conjugation breakdown**
  when the met form is inflected (form name + stem/ending split, e.g.
  予約し+た → 予約する, 笑って+いた → 笑う), grammar notes anchored on
  that word, meaning *in this sentence*, general usage note, example
  sentence, and where you've met it before. Mark
  familiarity in the sheet's sticky footer, captioned "How well do you
  know this word?" (the caption becomes the picked level, e.g. "Familiar
  — got it — instant, no interruption") — four mochi stickers
  (sweating Encountered — new word, just met it / thinking
  Recognized — figuring it out / whistling Familiar — got it /
  sunglasses Mastered, in `public/stickers/`; a ? box as the fifth in
  the same row opens the guide mapping them to
  the level names; custom SVG faces are the fallback if a sticker file
  is missing), always visible
  while the sheet scrolls — which is
  reading recognition, not flashcard state. Underlines fade as familiarity
  grows. Judge by the weaker of meaning and reading: context-only
  understanding is Encountered; meaning yes but pronunciation shaky is
  Recognized; meaning and reading both coming quickly (a compound
  recognized as a whole word counts — per word, not per kanji) is
  Familiar; being able to read it aloud and use it yourself is Mastered.
  The same guide is in the word sheet and Words & progress. In
  Light/Guided, furigana always fades for Familiar/Mastered words —
  tapping the word still shows its reading. Romaji is
  sentence/chunk-level, so it does not fade per word.
- **解説 Explain** under a sentence → sheet with furigana, romaji, natural
  translation, chunk-by-chunk breakdown, vocabulary list, and concise
  grammar notes. Close and keep reading.
- **Chunked reading** (the Guided preset, or the Chunks toggle in any
  preset): sentences split at grammatical boundaries into small phrase
  chunks (bunsetsu-ish meaning units, usually ~4–9 characters; a noun
  phrase is kept whole with its head noun, so it can run longer) that flow
  **inline** as wrapped groups — Japanese phrase on top, its romaji and
  English meaning directly beneath (each following its toggle), subtle
  alternating tint so boundaries stay visible. Words remain tappable
  inside their chunk; the sentence sheet (解説 Explain only — tapping
  the sentence/chunk background does nothing) keeps the detailed
  chunk-by-chunk row list.
- **Audio**: play a sentence or the whole passage (current sentence
  highlights, next line preloaded so dialogue flows without gaps),
  pause/stop, 0.7×/0.85×/1× speed. Two sources, toggled in the 声 voice
  sheet and persisted:
  - **VOICEVOX (default)** — pre-generated recordings of every sentence in
    eight voices, so audio is identical on every device and needs no OS
    voice download. 四国めたん is the **designated narrator voice**
    (labeled "Narrator voice" in the selector): calm and observant, she
    reads narration and articles by default, distinct from the character
    voices — though she can still be cast for a character. The other
    voices: ずんだもん (bright), 冥鳴ひまり (calm/mature), 玄野武宏 (reserved
    male), 雀松朱司 (adult male), 雨晴はう (soft), 波音リツ (strong/cool),
    九州そら (gentle/warm) — each with a personality/vibe label in
    the selector to help match voice to character. **Cast mode** (the default selection) gives each
    character a consistent distinct voice so dialogue sounds like a
    conversation, while narration/articles stay in one calm voice:

    | Character | Default voice |
    |---|---|
    | 語り手 (narration / articles) | 四国めたん |
    | ゆい (weekend conversation) | ずんだもん |
    | れん (weekend conversation) | 玄野武宏 |
    | 葵 (konbini mystery) | 雨晴はう |
    | 男 (konbini mystery) | 玄野武宏 |
    | 店主 (Kyoto café) | 雀松朱司 |

    Each story has a cast (shown at the top of the reader), and in Cast
    mode the 声 sheet lists that story's cast: tap a character to give them
    any of the eight voices, with ▶ preview of a line they actually speak.
    Choices are saved per character, not per story — a recurring character
    keeps their voice wherever they appear — and "Reset cast to defaults"
    undoes them all. Since every sentence is recorded in every voice,
    remapping a character needs no new audio and takes effect on the next
    line played. Any single voice can also be chosen for everything. If a line has no
    recording or a file fails to play, that sentence automatically falls
    back to the device voice and the passage continues.
  - **Device voices** — browser `speechSynthesis`; the picker lists every
    Japanese voice the browser exposes with tap-to-preview, and with no
    saved choice the app auto-prefers Enhanced/Premium/neural voices over the
    compact OS default. On iOS, download Kyoko Enhanced or Otoya Enhanced
    (Settings → Accessibility → Spoken Content → Voices → Japanese): Siri
    voices are not exposed to web apps and won't appear in the picker. The
    Device voices section has an expandable diagnostic listing the raw
    Japanese voices the browser exposes (name/lang/voiceURI). Word-sheet playback always uses the device voice
    (single words are not pre-generated).
- Taps are distinguished from scrolls (small movement, short duration), touch
  targets are ≥44px, and the control dock hides while scrolling down so it
  doesn't permanently eat the screen — a small handle brings it back.

**Words & progress** — lightweight on purpose: reading time, words met,
pieces finished, familiarity breakdown, recently read, and every word you've
met with the sentence you met it in and how many distinct sentences you've
seen it in. Words are Encountered by default: every vocabulary word in a
sentence you actually reach in the reader is recorded (deduped by sentence
id, like grammar encounters, so leaving/returning/re-reading never
recounts), tapped or not. Manual marking only moves a word up —
encountering never downgrades Recognized/Familiar/Mastered. No streaks, no
dashboard bloat.

**Reflection quiz** — the おわり footer offers an optional 振り返り:
three questions, one at a time: reading and meaning are self-grade
reveals (word shown with no furigana, tap to reveal, Got it / Didn't),
and an authored what-happened gist question in each piece's `quiz`
field stays multiple choice. Words bubbled/looked up this session are
preferred, else piece vocabulary not yet Familiar/Mastered. No score
or streak, skip any question or the whole quiz, and answers alone
change nothing. At the result, only the word whose reading was
self-graded Got it is
offered, pre-selected, for hiding its furigana — confirming marks it
Familiar. Not looking a word up only proves the furigana worked, so
other words are never offered blindly. Conversely, the bubble's
ふりがな toggle can bring a Familiar word's furigana back
(Recognized) at any time. Bubble lookups of furigana-hidden words
are counted silently (`hiddenLookups`, included in the wordlist
export) as a difficulty/verification signal — a glance may be mere
curiosity, so nothing ever downgrades automatically.

**Sharing & onboarding** — no accounts, no comments board: each reader's
progress lives in their own browser. A first-run "How it works" sheet
explains the daily serials and weekly agenda, assistance levels, tapping words and
sentences, the mochi familiarity footer, cast-voice listening, and export;
it reopens any time from **How it works** in the library or Words &
progress. Existing saves from before onboarding aren't greeted with it.

**Personal notes** — word and sentence sheets each have a **My note** box:
your own mnemonic, question, or explanation, autosaved as you type. A
small dot marks noted words/sentences in the reader and word list. Notes
are included in the wordlist export (JSON + markdown) and in backups, so
questions can travel with the export when asking for new pieces.

**Side notes** — some sentences carry a `sideNote`: a learner-facing
explanation in the sentence sheet of why *this* sentence works the way
it does — what to notice, nuance or ambiguity, why the translation reads
as it does (why the に in 誰にでもある, why 翌日には means "by", what a
trailing けど is doing). Not author commentary. Sparingly — most
sentences have none.

**Grammar & slang tracking** — yes, tracked, but lightly. The grammar
registry is derived from the per-sentence grammar notes (same pattern =
same point, examples collected), so adding a note to a sentence adds it to
the tracker with no second list to maintain. There are no manual grammar
levels — encountering a pattern doesn't mean you noticed it, so the app
keeps honest counts instead: **encounters** (distinct sentences containing
the pattern that you've actually reached in the reader, deduped by
sentence id, so leaving/returning/re-reading never recounts) and **note
opens** (how often you've expanded its explanation). Counts show in
sentence/word sheets and the Grammar section in Words & progress.
Grammar notes are **anchored** to the exact phrase they explain
(`anchor` on the note): the note attaches to the last vocabulary word
the phrase overlaps — its head morpheme (はず for あるはずだ, 前 for
試験の前に) — so tapping that word shows the note in
the word sheet ("Grammar here"), from where it can open the sentence
sheet scrolled to the note with the anchor highlighted in context. The
reader itself stays marker-free. Every grammar note is **specific
first, general second**: `g(pattern, instance, explanation, anchor)`
where `instance` is a short, plain line for *this* sentence — no
grammar jargon (no "subject", "clause", "stem"), just how it works in
plain words. Where it reads naturally, lead with the mechanism, then
the instance after a colon ("so I have heard: it changes",
"location: specifically on the sign"); don't force that shape when a
plain line lands better (smells are "done" in Japanese). This is the
bubble gloss and the first line in sheets and `explanation` is the general pattern rule
(sensory things "happen" with する: 香りがする, 音がする, 味がする),
shared across instances so the same pattern name connects them in the
tracker. Neither half alone: instance-only doesn't transfer,
general-only doesn't land. A grammar note must add usage, nuance,
or contrast beyond naming the form — the word sheet's conjugation
breakdown already identifies forms (past, potential negative, passive…),
so a note that only restates that is omitted; notes on verb forms lead
with what the form *does* (inability vs prohibition, affectedness,
invitation vs intention). Casual/spoken patterns
（〜って, 〜ちゃった, 〜んだけど, 〜かも…) are tagged `casual`. Slang and set
expressions in the vocabulary are tagged the same way, clear cases only
（気になる・身につく = expression; すごく・コンビニ・レジ = slang/colloquial):
the tag shows in the word sheet and in the export.

**Wordlist export** — in Words & progress: **Download JSON**
(`mogumogu-wordlist-YYYY-MM-DD.json`) or **Copy markdown** for pasting into
chat. The intended workflow: export → send to Muse → get new stories and
articles generated calibrated to your current knowledge (mostly
Familiar/Mastered words, Recognized recycled, grammar calibrated from
encounter/note-open counts, a few
new items introduced). JSON shape:

```jsonc
{
  "exportedAt": "2026-12-26T…", "app": "mogumogu", "version": 1,
  "summary": { "totalWords": 42, "byFamiliarity": {…}, "wordEncounters": 87,
               "totalGrammarPoints": 113, "grammarEncountered": 20,
               "grammarEncounters": 45, "grammarNoteOpens": 12,
               "readingTimeSeconds": 1234, "piecesFinished": 2,
               "piecesStarted": [{ "title": "…", "progress": 0.5, "completed": false }] },
  "words":   [{ "word": "映画館", "reading": "えいがかん", "romaji": "eigakan",
                "meaning": "movie theater; cinema", "partOfSpeech": "noun",
                "kind": "slang|expression (only when tagged)",
                "familiarity": "familiar", "encounters": 3,
                "firstSeen": "…", "lastSeen": "…", "exampleSentence": "…" }],
  "grammar": [{ "pattern": "〜ちゃった", "explanation": "…", "casual": true,
                "encounters": 4, "noteOpens": 2,
                "seenInReadPiece": true,
                "example": "…", "exampleTranslation": "…" }]
}
```

Words are sorted by familiarity (Mastered first), then encounter count
(distinct sentences reached containing the word — Encountered is exposure
from reading past, not evidence of noticing; higher levels are manually
marked); grammar by encounter count, then note opens. Not-yet-encountered grammar
is included so the generator knows what patterns exist in the app but you
haven't reached — `seenInReadPiece` says whether it appeared in something
you've started. Grammar counts are exposure/help signals, not mastery.
The markdown version groups words by familiarity as
`word（reading）= meaning` lines (slang tagged), lists encountered grammar
with counts and explanations, and compresses not-yet-encountered grammar
to a pattern list.

**Persistence** — `localStorage` only (key `kotoba-learner-v1`, deliberately
kept from before the rename so existing progress survives it): assistance level and toggles, speech
rate, audio source, VOICEVOX selection, per-character cast voices and chosen device voice, per-piece scroll position/progress/reading time, word familiarity with
encounter contexts and per-word reached-sentence ids, grammar encounter/note-open counts, personal notes, onboarding state.
Refreshing mid-piece returns you to the same sentence
(hash routes: `#/read/<piece-id>`, `#/words`).

**Backup & restore** — in 設定 Settings (home gear) and Words & progress: **Download backup** saves the
full state (familiarity, grammar counts, notes, reading position,
settings, cast voices) as `mogumogu-backup-YYYY-MM-DD.json` (backups
from before the rename, `kotoba-backup-*.json`, still restore fine);
**Restore from file…** validates the file, asks for confirmation (it
replaces everything on the device), and restores it — the way to move
between phone/computer or survive a cleared browser, no account needed.

## Architecture

```
src/
  types.ts          Data model + learner-progress model (the contracts)
  data/content.ts   Library index: piece order, categories, re-exports
  data/pieces/      One file per piece (manually annotated)
  data/vocab.ts     Shared vocabulary dictionary + authoring helpers
  lib/storage.ts    localStorage load/save, state validation, backup/restore
  lib/tts.ts        speechSynthesis wrapper: device-voice ranking + playback
  lib/audio.ts      VOICEVOX/device source routing, cast resolution, fallback, preload
  data/characters.ts      Character registry: recurring characters + default voices
  data/voicevoxVoices.ts  VOICEVOX voices and credit lines
  data/audioManifest.ts   Generated list of pre-generated audio files
  data/audioHashes.json   Generated content hashes for stale-audio detection
  App.tsx           Library, Reader, bottom sheets, Words & progress
  styles.css        Mobile-first CSS; tablet/desktop enhancements at the end
```

Stack: TypeScript + React + Vite. No backend, no auth, no external APIs.

### Audio generation

Sentence audio lives in `public/audio/<voiceId>/<sentenceId>.mp3`
(95 sentences × 8 voices when complete — the newest piece falls back to
device voice until its audio is generated; mono 96 kbps, silence-trimmed with an 80 ms
fade-out and 200 ms trailing pad so endings don't stop suddenly,
generated at VOICEVOX speedScale 0.92 with intonationScale 0.8 /
pitchScale -0.02 for a gentler delivery; the app's 0.85× setting plays
them at as-generated pace). Per-voice overrides in
`src/data/voicevoxVoices.ts`: 九州そら speedScale 1.35 (she speaks ~60%
slower than the cast), 波音リツ intonationScale 0.65 (extra-gentle,
taming her vibrato/static edge). To regenerate after editing content, start a local
[VOICEVOX ENGINE](https://voicevox.hiroshiba.jp/) and run:

```bash
./run --host 127.0.0.1 --port 50021   # in the VOICEVOX ENGINE directory
npm run generate-audio                # only missing/changed files; --force redoes all
npm run generate-audio -- --dry-run   # print the plan; no engine, nothing written
```

The script reads sentence ids/text directly from `src/data/content.ts`
(Node ≥ 22.18, ffmpeg required) and rewrites `src/data/audioManifest.ts`,
which is how the app knows which recordings exist without probing. Note
the data layer uses explicit `.ts` import extensions so Node's type
stripping can load it directly (`allowImportingTsExtensions` in
tsconfig).

**Stale-audio detection:** `src/data/audioHashes.json` records a content
hash per (sentence, voice) covering the sentence text, speaker id,
speed/intonation/pitch scales, the ffmpeg pipeline, and a
settings-version constant in the script. A recording is regenerated
only when its file is missing or its hash no longer matches — so
editing a sentence's text (same id) regenerates exactly that sentence
in every voice, and a settings change regenerates only the voices it
affects. `--force` still redoes everything; `--voices a,b` limits the
run and preserves other voices' hashes. Recordings that predate hash
tracking have no recorded hash: on the first run they are assumed to
already match the current text/settings, their hashes are seeded, and
the files are skipped rather than regenerated (if that assumption is
ever wrong for a file, delete the MP3 or use `--force`). MP3s whose
voice or sentence id no longer exists (orphans, e.g. the kept 東北ずん子
folder) are reported but never deleted.

In CI, `.github/workflows/generate-audio.yml` does this automatically:
pushing changes under `src/data/**` (a new/edited piece or vocab), the
generation script, or package files runs the pinned VOICEVOX ENGINE
0.26.2 Docker image, generates any missing or changed MP3s (per the
hash check above), and commits them plus the manifest and hashes back
to `main` as github-actions[bot]. It can also be run
manually from the Actions tab, with a `force` input to regenerate
everything. So the normal flow for new content is: push the piece, wait
for the bot commit, pull. Until the bot commit lands, new lines fall
back to the device voice.

Voice credits (also in the app's voice sheet):
VOICEVOX:四国めたん · VOICEVOX:ずんだもん · VOICEVOX:冥鳴ひまり ·
VOICEVOX:玄野武宏(CV:ガロ) · VOICEVOX:雀松朱司 · VOICEVOX:雨晴はう ·
VOICEVOX:波音リツ · VOICEVOX:九州そら. All eight are credit-only
under the official VOICEVOX VVM terms. 春日部つむぎ was sampled but
excluded: her terms prohibit secondary redistribution of generated
audio, which committing MP3s to a public repo would be. 東北ずん子 and
東北きりたん were tried and dropped on listening preference. 青山龍星 / もち子さん / 後鬼 were passed over for
prior-confirmation clauses.

### Adding a piece

Before writing a new piece, check [`docs/story-bible.md`](docs/story-bible.md)
— cast, timeline, arc beats, and the dated plans ledger (promises made
in earlier pieces must happen on schedule). Update it after publishing.

Each piece is one file in `src/data/pieces/<slug>.ts` exporting a
`Piece` (copy an existing piece as a template). New vocabulary entries
go in the shared dictionary in `src/data/vocab.ts` — ids must be unique
and stable, since learner progress is keyed by them; reuse existing ids
for recurring words. Then import the piece in `src/data/content.ts` and
add it to `PIECES` (library order, newest first). Set the piece's
`date` (`YYYY-MM-DD`, its story/publication day) and `serial`
(`'yui-ren' | 'konbini' | 'cafe' | 'article'` — diary pieces take their
arc's serial; see the publishing slate in the story bible) and
`category` as format only (`'conversation' | 'story' | 'article' |
'diary'`) — together they drive the weekly-agenda rows, the serial
chip on the piece card, and the library serial filter.
Several pieces may share a date. Sentence ids must be
unique across all pieces — they name the audio files. Pushing triggers
the audio workflow above, which generates and commits the recordings.

Annotation conventions for new pieces:

- **Chunks are bunsetsu-ish meaning units**: roughly one bunsetsu-ish
  phrase per chunk (~4–9 characters), but a complete noun phrase is kept
  whole with its head noun — relative clause + head
  （自動ドアが開く音で), の-chains + head （小さな町の映画館が舞台の話で),
  adjective + noun — even when that runs longer; splitting before the
  head forces the reader to assemble the phrase backwards. Hinge
  conjunctions （けれど, でも, ところが) stay separate where they turn the
  sentence. Chunk Japanese must
  concatenate back to the exact sentence text, with romaji and English
  per chunk so the inline Guided view reads well.
- **Grammar notes anchor to a phrase**: short plain instance first,
  general rule second — `g('〜らしい', 'so I have heard: it changes', '…general rule…', '変わるらしい')`.
  Mechanism first, colon, instance where natural; don't force it.
  Keep the instance under ~65 characters, plain words, no jargon.
  with the exact sentence substring as the last argument, so the word
  sheet and sentence sheet can attach the note to its
  context. In the word sheet the note surfaces on the last vocabulary
  word the anchor overlaps (the head morpheme), so end anchors on that
  word where you can. Cover particle combinations and constructions a learner would
  stumble on （では, には, ても, たら, てしまう…), not just headline
  patterns; reuse the same pattern string so the tracker groups examples.
- **Side notes are for the learner, and rare**: pass a `sideNote` as the
  last argument to `s(...)` (after grammar and speaker) only where a
  sentence-specific explanation genuinely helps — why this sentence works
  this way, what to notice, nuance/ambiguity, why the translation reads
  as it does. Learner-facing explanatory voice, never author commentary
  or subtext-as-author; point to the grammar point for the general rule.
  Never forced onto every sentence — a handful per piece at most.
- **Usage is general, context is specific**: a vocab entry's `usage` is
  dictionary-level — patterns and nuance reusable in future pieces. What
  the word means *in one sentence* goes in that token's
  `contextMeaning`, never baked into `usage` as "here, …".

### Commit messages

Bracket-tag conventional commits: `[story]` new/edited pieces,
`[feat]` / `[fix]` / `[ui]` app changes, `[audio]` voices, manifest,
and generation, `[docs]` / `[refactor]` / `[chore]` the rest.
Example: `[story] Add クリスマスの次の日`.

### Characters and cast

Characters live in a registry (`src/data/characters.ts`): a stable id
(`aoi`), display name （葵）, a short role description, and a default
VOICEVOX voice. Each piece declares its cast as character ids
(`Piece.cast`, in display order; include `narrator` when the piece has
narration), and sentences name their speaker with the printed `speaker`
label — or `characterId` directly — which resolves through the registry;
lines with no speaker are the narrator. Characters are recurring by
design: reuse the same character id in a new piece's cast and tag their
lines, and it's the same person, including the learner's configured voice
for them (stored in `localStorage` by character id). To add a character:
add a registry entry, include the id in the piece's `cast`, tag their
lines. Existing pieces never need to change, and a character can be in a
story's cast before they speak. If a piece omits `cast`, it's derived from
its sentences' speakers.

Each character also has a **personality** — traits plus a one-line
summary — chosen to fit their default voice, shown in the cast settings
so choosing a voice feels like casting. Treat it as a writing guide:
recurring characters should stay in character in future pieces, and new
characters should get a personality that matches the voice they'll speak
with. (Existing dialogue is not rewritten to fit; personalities describe
who these characters are going forward.)

| Character | Traits | Personality |
|---|---|---|
| 語り手 (narrator) | calm, observant, dry warmth | A quiet observer who notices small details and lets scenes breathe. |
| ゆい | bright, energetic, spontaneous | The friend who makes the plans: upbeat, quick to suggest something fun. |
| れん | easygoing, dry, unhurried | Goes along with Yui's energy, answers in fewer words, lands the quiet joke. |
| 葵 | composed, observant, night owl | Watchful on the night shift; notices patterns in people before saying anything. |
| 男 | reserved, quiet, routine-bound | Same time, same pudding, few words — what he doesn't say carries the weight. |
| 店主 | warm, unhurried, welcoming | Remembers your order and makes a small room feel like yours. |

### Data model

`Piece → Sentence → Token`, where tokens concatenate to the printed sentence.
A token may carry furigana segments (`ruby`), a reading, romaji, a link to a
`VocabEntry`, and a `contextMeaning` when the word means something specific
in that sentence (a word is never assumed to mean the same thing everywhere).
Sentences also carry full romaji, a natural translation, grammatical `chunks`
with meanings, and optional grammar notes with an `anchor` phrase. The word
sheet derives its conjugation breakdown from the met surface form
(`src/lib/conjugation.ts`, ending rules — no per-token form data).

## Limitations (honest ones)

- **Annotation is manual.** Furigana, segmentation, dictionary forms, and
  chunk boundaries for the seven pieces were authored by hand, not produced by
  a morphological analyzer. That keeps the MVP reliable without an LLM, but
  new content is slow to add. The data model is deliberately shaped like the
  output of Sudachi/MeCab (tokenization, readings, bunsetsu chunks) + JMdict
  (dictionary entries), so a real pipeline can generate `Piece` objects later
  without UI changes. Until then, only annotated words are tappable.
- **Pre-generated audio covers sentences, not words.** VOICEVOX recordings
  exist for every sentence in four voices; word-sheet playback and any
  sentence missing a recording fall back to device `speechSynthesis`, whose
  quality varies by OS/browser (the stock compact voice is noticeably
  robotic — an Enhanced Kyoko/Otoya download is the biggest upgrade there;
  Siri voices aren't exposed to web apps). New
  content needs a `npm run generate-audio` run before its lines have
  recordings; until then they play in the device voice.
- **Progress is per-browser.** `localStorage` means no sync across devices,
  and clearing site data clears progress. Export/import would be a sensible
  next step before any account system.
- **Familiarity is self-reported reading recognition.** It does not measure
  recall or ability to use a word — that distinction is intentional, and
  flashcards are explicitly out of scope.
- Reading time is approximate (counted while the reader is open and visible).

## Future direction (not in this MVP)

Serialized chapters reusing vocabulary, repeated-exposure tracking across
pieces, a Sudachi/JMdict content pipeline, Chinese→Japanese kanji-transfer
notes, and — with properly licensed material — anime scene lessons. Writing,
roleplay, and speech practice stay out until reading is solid.
