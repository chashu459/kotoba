/**
 * Mogumogu data model.
 *
 * Content is manually annotated for the MVP, but the shapes below are the
 * contract a real Japanese language pipeline would produce:
 *   - tokenization / readings  <- Sudachi or MeCab (morphological analysis)
 *   - dictionary entries       <- JMdict
 *   - chunk boundaries         <- bunsetsu segmentation from the analyzer
 * Swapping manual annotation for that pipeline means generating `Piece`
 * objects from it; the UI and learner-progress model do not change.
 */

/**
 * Category is format only — how the piece is written, not its topic or
 * genre. Topic/strand lives in the serial.
 */
export type CategoryId = 'conversation' | 'story' | 'article' | 'diary';

/**
 * Which ongoing strand a piece belongs to (see docs/story-bible.md
 * publishing slate). Diary pieces belong to their arc's serial; 日記 is
 * their category, not a serial. 'article' is the standalone lane:
 * articles and narrator one-offs with no plot cargo.
 */
export type SerialId = 'yui-ren' | 'konbini' | 'cafe' | 'article';

export type SerialStatus = 'ongoing' | 'complete';

export interface Serial {
  id: SerialId;
  /**
   * 'ongoing' serials can be put on the reading list (home Mochi shelf);
   * 'complete' ones move to the 完結 Completed shelf below it.
   */
  status: SerialStatus;
  label: string;
  labelJa: string;
  /** Chip colour for this serial; also themes its serial home page. */
  color: string;
  /** Reader-facing genre eyebrow on the serial home page, e.g. "会話 · Conversation". */
  genre: string;
  /** Spoiler-free blurb for the serial home page. */
  blurb: string;
  /**
   * Cover art under public/serials/ (binary asset, uploaded separately
   * from source pushes). If the file is missing the UI hides the image.
   */
  cover: string;
}

export interface Category {
  id: CategoryId;
  label: string;
  labelJa: string;
}

/** One furigana segment: a base string and, for kanji, its reading. */
export interface RubyPart {
  base: string;
  reading?: string;
}

/**
 * A token as it appears in a sentence. Tokens concatenate (in order) to the
 * full sentence text. A token may link to a vocabulary entry; particles and
 * punctuation are plain tokens with no `vocabId`.
 */
export interface Token {
  /** Surface form exactly as printed, e.g. "行った". */
  surface: string;
  /** Full hiragana reading of the surface form, e.g. "いった". */
  reading?: string;
  /** Romaji for this token, e.g. "itta". */
  romaji?: string;
  /** Furigana segments; omit for kana-only tokens. */
  ruby?: RubyPart[];
  /** Links to a `VocabEntry.id` when this token is tappable vocabulary. */
  vocabId?: string;
  /**
   * What the word means *in this sentence*, when that differs from (or is
   * narrower than) the dictionary meaning. A word is not assumed to mean the
   * same thing in every context.
   */
  contextMeaning?: string;
}

export interface VocabExample {
  jp: string;
  en: string;
}

export interface VocabEntry {
  id: string;
  /** Dictionary headword as usually written, e.g. "行く". */
  word: string;
  reading: string;
  romaji: string;
  /** Core English meaning(s). */
  meaning: string;
  /** Dictionary form when the encountered form differs, e.g. 行った → 行く. */
  dictionaryForm?: string;
  partOfSpeech: string;
  /**
   * Set only for clear cases: 'slang' = casual/colloquial usage (spoken
   * intensifiers, abbreviations), 'expression' = multi-word set phrase
   * whose meaning isn't just the sum of its parts. Shown as a tag in the
   * word sheet and included in the wordlist export.
   */
  kind?: 'slang' | 'expression' | 'name';
  /** Short, learner-friendly note on how the word is actually used. */
  usage: string;
  examples?: VocabExample[];
}

/** A meaningful grammatical/semantic chunk (bunsetsu-like), never arbitrary. */
export interface Chunk {
  jp: string;
  romaji: string;
  meaning: string;
}

export interface GrammarNote {
  pattern: string;
  /**
   * Short plain instance, no jargon. Mechanism first, colon, instance where natural: "so I have heard: it changes". Bubble gloss + sheets.
   */
  instance: string;
  /**
   * General pattern rule second: the reusable construction, contrasts
   * and family — shared across every instance of the pattern, so the
   * tracker connects them. Same pattern = same point.
   */
  explanation: string;
  /**
   * Exact phrase in the sentence this note attaches to, e.g. "写真の中では"
   * for 〜では. The word sheet surfaces the note on the last vocabulary
   * token the phrase overlaps (its head morpheme — はず for あるはずだ),
   * and the sentence sheet highlights the anchor in context.
   * Optional:
   * unanchored notes still appear in the sentence sheet and tracker.
   */
  anchor?: string;
}

/**
 * A unique grammar point derived from the per-sentence GrammarNotes in
 * the content (see src/data/grammar.ts). `id` is the pattern itself —
 * patterns are the stable, human-meaningful key, and learner progress is
 * stored against them.
 */
export interface GrammarPoint {
  id: string;
  pattern: string;
  explanation: string;
  /** Casual/spoken register (contractions, spoken topic markers…). */
  casual?: boolean;
  examples: {
    pieceId: string;
    pieceTitle: string;
    sentenceId: string;
    sentence: string;
    translation: string;
    /** Anchored phrase within `sentence`, when the note has one. */
    anchor?: string;
  }[];
}

export interface Sentence {
  id: string;
  /** Speaker name as printed for conversations, e.g. "ゆい". */
  speaker?: string;
  /**
   * Character registry id (src/data/characters.ts) for who speaks this
   * line. Optional: when omitted, `speaker` is resolved through the
   * registry, and lines with no speaker are narration.
   */
  characterId?: string;
  tokens: Token[];
  /** Full-sentence romaji. */
  romaji: string;
  /** Natural English translation. */
  translation: string;
  chunks: Chunk[];
  grammar?: GrammarNote[];
  /**
   * Side note for the learner: sentence-specific explanation of why this
   * sentence works this way — what to notice, nuance/ambiguity, why the
   * translation reads as it does. Not author commentary. Use sparingly —
   * only where it genuinely helps; most sentences have none.
   */
  sideNote?: string;
}

/**
 * A character who can speak in pieces. Characters are recurring: the same
 * `id` reused in a later piece is the same person, and the learner's
 * configured Cast voice follows the id across stories.
 */
export interface Character {
  /** Stable id, e.g. "aoi". Never reuse an id for a different person. */
  id: string;
  /** Display name as printed, e.g. "葵" (or "語り手" for narration). */
  name: string;
  nameRomaji?: string;
  /** Short role description shown in the cast settings. */
  description: string;
  /** Personality traits, e.g. ["bright", "spontaneous"] — fits the default voice. */
  traits: string[];
  /** Short reader-facing character description: habits, likes, relationships, no spoilers. */
  personality: string;
  /** VOICEVOX voice id used in Cast mode unless the learner changes it. */
  defaultVoiceId: string;
  /** Printed `Sentence.speaker` labels that resolve to this character. */
  speakerLabels?: string[];
}

/**
 * Authored end-of-piece gist question: what happened in this piece.
 * Exactly three options; `answerIndex` points at the correct one.
 * The other two reflection questions (reading + meaning recall) are
 * generated from the piece's vocabulary, so only the gist — which
 * needs a human who knows the story — is authored per piece.
 */
export interface PieceQuiz {
  question: string;
  options: [string, string, string];
  answerIndex: 0 | 1 | 2;
  /** One line shown after answering, right or wrong. */
  explanation?: string;
}

export interface Piece {
  id: string;
  /** Publication/story date, YYYY-MM-DD. Shown in the weekly agenda
   * and on piece cards. Several pieces may share a date (daily main serial
   * plus that day's weekly/diary extra). */
  date: string;
  /** Ongoing strand this piece belongs to; drives serial chip colour. */
  serial: SerialId;
  title: string;
  titleRomaji: string;
  description: string;
  category: CategoryId;
  /** Rough level label shown in the library, e.g. "N4-ish". */
  level: string;
  /** Series label for serialized stories, e.g. "連載 · 第1話". */
  series?: string;
  /**
   * This story's cast: character ids from the registry, in display order
   * (include "narrator" when the piece has narration). Declaring the cast
   * lets a recurring character belong to a story before they speak. When
   * omitted, the cast is derived from the sentences' speakers.
   */
  cast?: string[];
  /** Authored gist question for the end-of-piece reflection quiz. */
  quiz?: PieceQuiz;
  sentences: Sentence[];
}

/* ---------------- Learner progress (persisted in localStorage) ---------------- */

/**
 * Reading familiarity — how well the learner recognizes the word *while
 * reading*. Deliberately not flashcard/SRS states; recall-and-use is a
 * separate skill this MVP does not track.
 */
export type Familiarity = 'encountered' | 'recognized' | 'familiar' | 'mastered';

/** Custom SVG face for each level (see FamiliarityIcon in App.tsx) —
 * drawn in-app rather than emoji so the artwork matches the palette and
 * renders identically on every platform. */
export type FamiliarityIconKey = 'strained' | 'thinking' | 'whistling' | 'cool';

export const FAMILIARITY_LEVELS: {
  id: Familiarity;
  label: string;
  icon: FamiliarityIconKey;
  /** Mochi sticker artwork under public/stickers/ (binary asset, uploaded
   * separately from source pushes). If the file is missing the UI falls
   * back to the custom SVG face for `icon`. */
  sticker: string;
  hint: string;
  /** One-line feedback shown in the word-sheet footer after picking. */
  shortHint: string;
  definition: string;
}[] = [
  {
    id: 'encountered',
    sticker: 'stickers/familiarity-encountered.png',
    label: 'Encountered',
    icon: 'strained',
    hint: 'New word — just met it',
    shortHint: 'new word — just met it',
    definition:
      'Seen it, but the meaning only comes from context or guessing — or you don’t really know it yet.',
  },
  {
    id: 'recognized',
    sticker: 'stickers/familiarity-recognized.png',
    label: 'Recognized',
    icon: 'thinking',
    hint: 'Figuring it out — give me a sec',
    shortHint: 'figuring it out — give me a sec',
    definition:
      'You know what it means when you see it, but the reading/pronunciation or recall is shaky.',
  },
  {
    id: 'familiar',
    sticker: 'stickers/familiarity-familiar.png',
    label: 'Familiar',
    icon: 'whistling',
    hint: 'Got it — instant, no interruption',
    shortHint: 'got it — instant, no interruption',
    definition:
      'Meaning and reading both come quickly, without needing the sentence to figure it out. Recognizing a compound as a whole word counts — this is per word, not per kanji. Furigana fades for Familiar words (toggle in reading controls).',
  },
  {
    id: 'mastered',
    sticker: 'stickers/familiarity-mastered.png',
    label: 'Mastered',
    icon: 'cool',
    hint: 'Can use it myself',
    shortHint: 'can use it myself',
    definition:
      'You could read it aloud and use it yourself without thinking. Furigana fades for Mastered words too.',
  },
];

export interface WordEncounter {
  pieceId: string;
  sentenceId: string;
  /** The sentence text where the word was met, preserved as context. */
  context: string;
  at: number;
}

export interface WordProgress {
  level: Familiarity;
  encounters: WordEncounter[];
  lastSeenAt: number;
  /** Cumulative bubble lookups while Familiar/Mastered (furigana
   * hidden). A glance may be curiosity, verification, or a genuine
   * refresher need, so it never changes the level by itself; it is
   * kept silently as a difficulty/verification signal for export. */
  hiddenLookups?: number;
}

export interface PieceProgress {
  /** 0..1 furthest scroll progress through the piece. */
  progress: number;
  /** Scroll offset to restore when reopening. */
  scrollY: number;
  /** Index of the last sentence the learner interacted with / reached. */
  lastSentenceIndex: number;
  lastReadAt: number;
  /** Approximate seconds spent reading this piece. */
  seconds: number;
  completed: boolean;
}

export type AssistanceLevel = 'independent' | 'light' | 'guided';

/**
 * Reader colour theme: follow the piece's serial colour (default), the
 * house Mogumogu warm, or one serial's colour everywhere.
 */
export type ReaderTheme = 'follow-serial' | 'mogumogu' | SerialId;

/** Colour mode: follow the system (default), or pin light/dark. */
export type ColorMode = 'auto' | 'light' | 'dark';

/**
 * What tapping a word does, cycled by the button beside the reader
 * settings handle: 'bubble' (reading bubble, tap it for the sheet),
 * 'sheet' (dictionary sheet directly), 'furigana' (toggle that
 * occurrence's furigana inline, session-only).
 */
export type TapAction = 'bubble' | 'sheet' | 'furigana';

export interface AssistanceSettings {
  level: AssistanceLevel;
  furigana: boolean;
  romaji: boolean;
  translation: boolean;
  chunked: boolean;
}

export interface LearnerState {
  version: 1;
  assistance: AssistanceSettings;
  /** Playback rate multiplier for TTS (1 = normal, 0.75 = slower). */
  speechRate: number;
  /**
   * Chosen Japanese TTS voice (SpeechSynthesisVoice.voiceURI). Undefined =
   * auto-pick the best-sounding Japanese voice on this device. Voice URIs
   * are device/browser-specific, so a saved choice that doesn't exist here
   * falls back to the auto-pick.
   */
  speechVoiceURI?: string;
  /**
   * Sentence/passage audio source: pre-generated VOICEVOX files (default)
   * or device text-to-speech. VOICEVOX falls back to device TTS per
   * sentence when a file is missing or fails.
   */
  audioSource?: 'voicevox' | 'device';
  /**
   * VOICEVOX selection: 'cast' (default — distinct voice per character,
   * calm narration voice) or a single voice id from VOICEVOX_VOICES.
   */
  voicevoxSelection?: string;
  /**
   * Learner-configured Cast voices: character id -> VOICEVOX voice id.
   * Stored per character (not per piece), so a recurring character keeps
   * their voice in every story. Missing entry = the character's default.
   */
  castVoices?: Record<string, string>;
  pieces: Record<string, PieceProgress>;
  words: Record<string, WordProgress>;
  /**
   * Word exposure, keyed by vocab id: distinct sentence ids containing
   * the word that the learner has actually reached in the reader.
   * Reading past a word records it as Encountered by default (manual
   * marking only ever moves a word up; this never downgrades a higher
   * familiarity). Deduped by sentence id like grammarEncounters, so
   * leaving, returning, and re-reading never recount — and the count
   * stays true even though WordProgress.encounters keeps only the
   * most recent encounter contexts for display.
   */
  wordEncounters?: Record<string, string[]>;
  /** Personal notes, keyed by vocab id / sentence id. Local to this
   * device unless exported in a backup; empty notes are removed. */
  notes?: {
    words: Record<string, string>;
    sentences: Record<string, string>;
  };
  /** First-run welcome dismissed. Absent on pre-onboarding saves, which
   * loadState treats as already onboarded. */
  onboarded?: boolean;
  /**
   * Guided became the inline chunked view. Absent on older saves, whose
   * assistance settings normalizeState migrates once (old Guided gains
   * chunks; chunks already on becomes Guided) before setting this, so a
   * later deliberate Chunks-off choice in Guided is preserved.
   */
  guidedChunksMigrated?: boolean;
  /** Mochi storage view layout: full cards, compact rows, or a two-column grid. */
  browseViewMode?: 'detailed' | 'compact' | 'grid';
  /**
   * Serials on the learner's reading list (home Mochi shelf). Field
   * name is legacy (pre-rename "following"); kept to avoid migration.
   * Undefined = every ongoing serial is listed (the default, and how
   * old saves behave). The first explicit reading-list toggle
   * materializes the list; from then on it is authoritative,
   * including when empty (nothing listed).
   */
  followedSerials?: SerialId[];
  /** Reader colour theme. Undefined = 'follow-serial'. */
  readerTheme?: ReaderTheme;
  /** Light/dark mode. Undefined = 'auto' (system). */
  colorMode?: ColorMode;
  /** Word-tap action. Undefined = 'bubble'. */
  tapAction?: TapAction;
  /**
   * Per-sentence 区切り chunking also turns that sentence's
   * translation on (chunk English shows), and unchunking turns both
   * off. Undefined = on; off makes the two toggles independent.
   */
  chunkAutoTranslation?: boolean;
  /**
   * Grammar exposure, keyed by pattern (GrammarPoint.id): distinct
   * sentence ids the learner has actually reached in the reader.
   * Encountering a pattern is not evidence of noticing or knowing it,
   * so this is an honest exposure count, not a level. Deduped by
   * sentence id — leaving, returning, and re-reading never recount.
   */
  grammarEncounters?: Record<string, string[]>;
  /**
   * How many times each grammar note has been opened (expanded in a
   * sentence sheet, shown in a word sheet, or opened in Words &
   * progress). Needing the note is the honest help signal.
   */
  grammarNoteOpens?: Record<string, number>;
  /** Most recently opened piece, for "continue reading". */
  lastPieceId?: string;
}

export const ASSISTANCE_PRESETS: Record<AssistanceLevel, Omit<AssistanceSettings, 'level'>> = {
  // Japanese only; help is one tap away but nothing is shown automatically.
  independent: { furigana: false, romaji: false, translation: false, chunked: false },
  // Furigana on kanji; translation and chunks on demand.
  light: { furigana: true, romaji: false, translation: false, chunked: false },
  // The chunked view: phrases flow inline, each carrying its romaji and
  // English meaning underneath. Toggles can still peel layers away.
  guided: { furigana: true, romaji: true, translation: true, chunked: true },
};
