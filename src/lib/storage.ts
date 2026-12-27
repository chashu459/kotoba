import type {
  AssistanceLevel,
  Familiarity,
  LearnerState,
  ReaderTheme,
  ColorMode,
  TapAction,
  SerialId,
} from '../types.ts';
import { ASSISTANCE_PRESETS } from '../types.ts';

// Deliberately unchanged by the Kotoba → Mogumogu rename: changing the
// key would orphan every existing reader's saved progress.
const KEY = 'kotoba-learner-v1';

export const defaultState: LearnerState = {
  version: 1,
  assistance: { level: 'light', ...ASSISTANCE_PRESETS.light },
  speechRate: 0.85,
  audioSource: 'voicevox',
  voicevoxSelection: 'cast',
  castVoices: {},
  pieces: {},
  words: {},
  wordEncounters: {},
  grammarEncounters: {},
  grammarNoteOpens: {},
  notes: { words: {}, sentences: {} },
  onboarded: false,
  guidedChunksMigrated: true,
  browseViewMode: 'detailed',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asStringRecord = (value: unknown): Record<string, string> => {
  if (!isRecord(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'string' && entry.trim()) result[key] = entry;
  }
  return result;
};

const FAMILIARITIES: Familiarity[] = ['encountered', 'recognized', 'familiar', 'mastered'];
const ASSISTANCE_LEVELS: AssistanceLevel[] = ['independent', 'light', 'guided'];
const SERIAL_IDS: SerialId[] = ['yui-ren', 'konbini', 'cafe', 'article'];
const READER_THEMES: ReaderTheme[] = ['follow-serial', 'mogumogu', ...SERIAL_IDS];
const COLOR_MODES: ColorMode[] = ['auto', 'light', 'dark'];
const TAP_ACTIONS: TapAction[] = ['bubble', 'sheet', 'furigana'];

/**
 * Validate + normalize an untrusted learner-state object (localStorage or
 * an imported backup file). Returns null when it isn't recognizably a
 * Mogumogu v1 state; individual malformed entries are dropped rather than
 * rejecting the whole file, so a backup from a slightly different app
 * version still restores what it can.
 */
export function normalizeState(
  input: unknown,
  options: { assumeOnboarded?: boolean } = {},
): LearnerState | null {
  if (!isRecord(input) || input.version !== 1) return null;

  const rawAssistance = isRecord(input.assistance) ? input.assistance : {};
  const level = ASSISTANCE_LEVELS.includes(rawAssistance.level as AssistanceLevel)
    ? (rawAssistance.level as AssistanceLevel)
    : 'light';
  const bool = (value: unknown, fallback: boolean) =>
    typeof value === 'boolean' ? value : fallback;

  const pieces: LearnerState['pieces'] = {};
  if (isRecord(input.pieces)) {
    for (const [id, raw] of Object.entries(input.pieces)) {
      if (!isRecord(raw)) continue;
      pieces[id] = {
        progress: Math.min(1, Math.max(0, asNumber(raw.progress))),
        scrollY: Math.max(0, asNumber(raw.scrollY)),
        lastSentenceIndex: Math.max(0, Math.floor(asNumber(raw.lastSentenceIndex))),
        lastReadAt: asNumber(raw.lastReadAt),
        seconds: Math.max(0, asNumber(raw.seconds)),
        completed: raw.completed === true,
      };
    }
  }

  const words: LearnerState['words'] = {};
  if (isRecord(input.words)) {
    for (const [id, raw] of Object.entries(input.words)) {
      if (!isRecord(raw) || !FAMILIARITIES.includes(raw.level as Familiarity)) continue;
      const encounters = Array.isArray(raw.encounters)
        ? raw.encounters
            .filter(isRecord)
            .filter(
              (e) =>
                typeof e.pieceId === 'string' &&
                typeof e.sentenceId === 'string' &&
                typeof e.context === 'string',
            )
            .map((e) => ({
              pieceId: e.pieceId as string,
              sentenceId: e.sentenceId as string,
              context: e.context as string,
              at: asNumber(e.at),
            }))
            .slice(-20)
        : [];
      words[id] = {
        level: raw.level as Familiarity,
        encounters,
        lastSeenAt: asNumber(raw.lastSeenAt),
        ...(typeof raw.hiddenLookups === 'number' && raw.hiddenLookups > 0
          ? { hiddenLookups: Math.floor(raw.hiddenLookups) }
          : {}),
      };
    }
  }

  // Word exposure registry (distinct reached sentence ids per word).
  // Older saves have none: seed it from the encounter contexts they do
  // have, so dedupe and export counts carry over. Stored ids merge in.
  const wordEncounters: NonNullable<LearnerState['wordEncounters']> = {};
  if (isRecord(input.wordEncounters)) {
    for (const [vocabId, raw] of Object.entries(input.wordEncounters)) {
      if (!Array.isArray(raw)) continue;
      const ids = [...new Set(raw.filter((id): id is string => typeof id === 'string' && id.length > 0))];
      if (ids.length > 0) wordEncounters[vocabId] = ids;
    }
  }
  for (const [vocabId, progress] of Object.entries(words)) {
    const merged = [
      ...new Set([
        ...(wordEncounters[vocabId] ?? []),
        ...progress.encounters.map((e) => e.sentenceId),
      ]),
    ];
    if (merged.length > 0) wordEncounters[vocabId] = merged;
  }

  // Grammar counts. The old manual `grammar` levels are deliberately
  // ignored/dropped: exposure + note opens replace self-rating.
  const grammarEncounters: NonNullable<LearnerState['grammarEncounters']> = {};
  if (isRecord(input.grammarEncounters)) {
    for (const [pattern, raw] of Object.entries(input.grammarEncounters)) {
      if (!Array.isArray(raw)) continue;
      const ids = [...new Set(raw.filter((id): id is string => typeof id === 'string' && id.length > 0))];
      if (ids.length > 0) grammarEncounters[pattern] = ids;
    }
  }
  const grammarNoteOpens: NonNullable<LearnerState['grammarNoteOpens']> = {};
  if (isRecord(input.grammarNoteOpens)) {
    for (const [pattern, raw] of Object.entries(input.grammarNoteOpens)) {
      const count = Math.floor(asNumber(raw));
      if (count > 0) grammarNoteOpens[pattern] = count;
    }
  }

  const rawNotes = isRecord(input.notes) ? input.notes : {};

  // One-time migration: Guided used to mean romaji + translation with
  // chunks as a separate row list; now Guided *is* the inline chunked
  // view. Old Guided saves gain chunks, and saves that already had
  // chunks on (under any preset) become Guided — other toggles are
  // preserved either way. The marker stops this from re-firing, so
  // deliberately turning Chunks off inside Guided afterwards sticks.
  const migrated = input.guidedChunksMigrated === true;
  const savedChunked = bool(rawAssistance.chunked, ASSISTANCE_PRESETS[level].chunked);
  const assistanceLevel: AssistanceLevel =
    !migrated && savedChunked ? 'guided' : level;
  const chunked = !migrated && level === 'guided' ? true : savedChunked;

  return {
    version: 1,
    assistance: {
      level: assistanceLevel,
      furigana: bool(rawAssistance.furigana, ASSISTANCE_PRESETS[level].furigana),
      romaji: bool(rawAssistance.romaji, ASSISTANCE_PRESETS[level].romaji),
      translation: bool(rawAssistance.translation, ASSISTANCE_PRESETS[level].translation),
      chunked,
    },
    guidedChunksMigrated: true,
    browseViewMode:
      input.browseViewMode === 'compact' || input.browseViewMode === 'grid'
        ? input.browseViewMode
        : 'detailed',
    // Absent (old saves/backups) stays undefined = all ongoing listed.
    // A present list is authoritative even when empty; unknown ids drop.
    followedSerials: Array.isArray(input.followedSerials)
      ? [...new Set(input.followedSerials.filter(
          (id): id is SerialId => SERIAL_IDS.includes(id as SerialId),
        ))]
      : undefined,
    readerTheme: READER_THEMES.includes(input.readerTheme as ReaderTheme)
      ? (input.readerTheme as ReaderTheme)
      : undefined,
    colorMode: COLOR_MODES.includes(input.colorMode as ColorMode)
      ? (input.colorMode as ColorMode)
      : undefined,
    // Tap action; legacy tapMode from the old settings toggle maps
    // straight across ('bubble'/'furigana'/'sheet' meant the same).
    tapAction: TAP_ACTIONS.includes(input.tapAction as TapAction)
      ? (input.tapAction as TapAction)
      : TAP_ACTIONS.includes(input.tapMode as TapAction)
        ? (input.tapMode as TapAction)
        : undefined,
    chunkAutoTranslation:
      typeof input.chunkAutoTranslation === 'boolean'
        ? input.chunkAutoTranslation
        : undefined,
    speechRate: [0.7, 0.85, 1].includes(input.speechRate as number)
      ? (input.speechRate as number)
      : 0.85,
    speechVoiceURI:
      typeof input.speechVoiceURI === 'string' ? input.speechVoiceURI : undefined,
    audioSource: input.audioSource === 'device' ? 'device' : 'voicevox',
    voicevoxSelection:
      typeof input.voicevoxSelection === 'string' ? input.voicevoxSelection : 'cast',
    castVoices: asStringRecord(input.castVoices),
    pieces,
    words,
    wordEncounters,
    grammarEncounters,
    grammarNoteOpens,
    notes: {
      words: asStringRecord(rawNotes.words),
      sentences: asStringRecord(rawNotes.sentences),
    },
    onboarded:
      typeof input.onboarded === 'boolean'
        ? input.onboarded
        : (options.assumeOnboarded ?? false),
    lastPieceId: typeof input.lastPieceId === 'string' ? input.lastPieceId : undefined,
  };
}

export function loadState(): LearnerState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    // A save that predates onboarding belongs to an existing reader —
    // don't greet them with the welcome sheet.
    const parsed: unknown = JSON.parse(raw);
    const normalized =
      normalizeState(parsed, { assumeOnboarded: true }) ?? defaultState;
    // Persist one-time migrations (e.g. Guided gaining inline chunks) so
    // later saves and backups carry the migrated settings, not the old.
    // A legacy calendarView (removed month view) and legacy grammar
    // levels (replaced by encounter/note-open counts) are likewise dropped
    // from the stored save; normalizeState ignores it either way, so
    // old saves and backups load unchanged.
    if (
      isRecord(parsed) &&
      (parsed.guidedChunksMigrated !== true || 'calendarView' in parsed || 'grammar' in parsed)
    ) {
      saveState(normalized);
    }
    return normalized;
  } catch {
    return defaultState;
  }
}

export function saveState(state: LearnerState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full/blocked: reading still works, progress just won't persist.
  }
}

/* ---------------- Backup / restore ----------------
 * Full-state JSON file, for moving progress between devices/browsers or
 * keeping a copy safe from a cleared localStorage. No account needed. */

export interface MogumoguBackup {
  app: 'mogumogu-backup';
  version: 1;
  exportedAt: string;
  state: LearnerState;
}

export function buildBackup(state: LearnerState): MogumoguBackup {
  return {
    app: 'mogumogu-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    state,
  };
}

export function downloadBackup(state: LearnerState): void {
  const backup = buildBackup(state);
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mogumogu-backup-${backup.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Parse a backup file's text. Accepts the wrapped backup format and,
 * defensively, a bare learner-state object. Null = not a Mogumogu
 * backup. Backups exported before the rename (`app: 'kotoba-backup'`)
 * are still accepted. */
export function parseBackup(text: string): LearnerState | null {
  try {
    const parsed: unknown = JSON.parse(text);
    if (isRecord(parsed) && (parsed.app === 'mogumogu-backup' || parsed.app === 'kotoba-backup')) {
      if (parsed.version !== 1) return null;
      return normalizeState(parsed.state, { assumeOnboarded: true });
    }
    return normalizeState(parsed, { assumeOnboarded: true });
  } catch {
    return null;
  }
}

export function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}
