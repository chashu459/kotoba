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
   * 'ongoing' serials can be followed onto the home Mochi shelf;
   * 'complete' ones move to the 完結 Completed shelf below it.
   */
  status: SerialStatus;
  label: string;
  labelJa: string;
  /** Chip colour for this serial; also themes its serial home page. */
  color: string;
  /** Publishing cadence shown on the serial home page, e.g. "Daily". */
  cadence: string;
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

/**
 * Grammar knowledge, deliberately simpler than word familiarity: three
 * levels, no "encountered" — a pattern is either not marked yet, being
 * learned, familiar in reading, or mastered (could use it yourself).
 */
export type GrammarLevel = 'learning' | 'familiar' | 'mastered';

export const GRAMMAR_LEVELS: { id: GrammarLevel; label: string; hint: string }[] = [
  { id: 'learning', label: 'Learning', hint: 'Still need the note to parse it' },
  { id: 'familiar', label: 'Familiar', hint: 'Recognize it while reading' },
  { id: 'mastered', label: 'Mastered', hint: 'Could use it yourself' },
];

export interface GrammarProgress {
  level: GrammarLevel;
  updatedAt: number;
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
  /** One-line personality summary; a writing/casting guide for future pieces. */
  personality: string;
  /** VOICEVOX voice id used in Cast mode unless the learner changes it. */
  defaultVoiceId: string;
  /** Printed `Sentence.speaker` labels that resolve to this character. */
  speakerLabels?: string[];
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
  estimatedMinutes: number;
  /** Series label for serialized stories, e.g. "連載 · 第1話". */
  series?: string;
  /**
   * This story's cast: character ids from the registry, in display order
   * (include "narrator" when the piece has narration). Declaring the cast
   * lets a recurring character belong to a story before they speak. When
   * omitted, the cast is derived from the sentences' speakers.
   */
  cast?: string[];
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
  /**
   * Hide furigana for words marked Familiar/Mastered in Light/Guided, so
   * known words stop carrying training wheels. Default on (undefined =
   * on); tapping the word still shows its reading in the sheet.
   */
  hideFamiliarFurigana?: boolean;
  pieces: Record<string, PieceProgress>;
  words: Record<string, WordProgress>;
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
   * Serials the learner follows onto the home Mochi shelf.
   * Undefined = follow every ongoing serial (the default, and how
   * pre-following saves behave). The first explicit Follow/Following
   * toggle materializes the list; from then on it is authoritative,
   * including when empty (followed nothing).
   */
  followedSerials?: SerialId[];
  /** Reader colour theme. Undefined = 'follow-serial'. */
  readerTheme?: ReaderTheme;
  /** Grammar progress keyed by pattern (GrammarPoint.id). Unmarked = absent. */
  grammar?: Record<string, GrammarProgress>;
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
