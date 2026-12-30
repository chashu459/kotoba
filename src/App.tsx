import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type {
  AssistanceLevel,
  CategoryId,
  Character,
  Chunk,
  Familiarity,
  FamiliarityIconKey,
  GrammarNote,
  LearnerState,
  Piece,
  ReaderTheme,
  ColorMode,
  TapAction,
  Sentence,
  Serial,
  SerialId,
  Token,
  VocabEntry,
  WordEncounter,
} from './types';
import { ASSISTANCE_PRESETS, FAMILIARITY_LEVELS } from './types';
import { CATEGORIES, PIECES, SERIALS, VOCAB, pieceVocabIds, sentenceText } from './data/content';
import { GRAMMAR_POINTS } from './data/grammar';
import { buildExport, copyText, downloadExport, exportToMarkdown } from './lib/export';
import { conjugationOf } from './lib/conjugation';
import {
  downloadBackup,
  formatMinutes,
  loadState,
  parseBackup,
  saveState,
} from './lib/storage';
import {
  VOICE_PREVIEW_TEXT,
  resolveVoice,
  speak,
  stopSpeaking,
  subscribeVoices,
  ttsSupported,
} from './lib/tts';
import {
  DEFAULT_AUDIO_SOURCE,
  DEFAULT_VOICEVOX_SELECTION,
  playAudioFile,
  playSentenceAudio,
  preloadSentenceAudio,
  voiceIdForSentence,
  type AudioSource,
  type PlaybackController,
} from './lib/audio';
import {
  CAST_PREVIEW_SENTENCE_IDS,
  VOICEVOX_PREVIEW_SENTENCE_ID,
  VOICEVOX_VOICES,
} from './data/voicevoxVoices';
import {
  CHARACTERS,
  castForPiece,
  characterForSentence,
  voiceIdForCharacter,
  type CastVoiceOverrides,
} from './data/characters';

const audioSourceOf = (state: LearnerState): AudioSource =>
  state.audioSource ?? DEFAULT_AUDIO_SOURCE;
const voicevoxSelectionOf = (state: LearnerState): string =>
  state.voicevoxSelection ?? DEFAULT_VOICEVOX_SELECTION;
const castVoicesOf = (state: LearnerState): CastVoiceOverrides => state.castVoices ?? {};

/**
 * Is this serial on the learner's reading list (Mochi shelf)? Undefined
 * followedSerials (legacy field name; never toggled / old save) means
 * every ongoing serial is on the list; an explicit list — even empty —
 * is authoritative.
 */
const isFollowingSerial = (state: LearnerState, serial: Serial): boolean =>
  state.followedSerials
    ? state.followedSerials.includes(serial.id)
    : serial.status === 'ongoing';

/** House warm, matching --warm in styles.css. */
const MOGUMOGU_WARM = '#b4552d';

/**
 * Reader theme colour for a piece (or a sheet opened from one): follow
 * the piece's serial by default, the house warm, or a chosen serial's
 * colour everywhere. No piece + follow-serial falls back to warm.
 */
function readerThemeColor(state: LearnerState, piece?: Piece): string {
  const theme = state.readerTheme ?? 'follow-serial';
  if (theme === 'mogumogu') return MOGUMOGU_WARM;
  if (theme === 'follow-serial') {
    return (piece && SERIALS.find((s) => s.id === piece.serial)?.color) || MOGUMOGU_WARM;
  }
  return SERIALS.find((s) => s.id === theme)?.color ?? MOGUMOGU_WARM;
}

const readerThemeStyle = (
  state: LearnerState,
  piece?: Piece,
): React.CSSProperties =>
  ({ '--reader-color': readerThemeColor(state, piece) }) as React.CSSProperties;

/** Japanese voices on this device, best first; updates as voices load. */
function useJapaneseVoices(): { voices: SpeechSynthesisVoice[]; loaded: boolean } {
  const [result, setResult] = useState<{ voices: SpeechSynthesisVoice[]; loaded: boolean }>({
    voices: [],
    loaded: false,
  });
  useEffect(
    () =>
      subscribeVoices((voices, loaded) =>
        setResult((prev) =>
          prev.loaded === loaded &&
          prev.voices.length === voices.length &&
          prev.voices.every((v, i) => v.voiceURI === voices[i].voiceURI)
            ? prev
            : { voices, loaded },
        ),
      ),
    [],
  );
  return result;
}


type IconName =
  | 'help'
  | 'book'
  | 'back'
  | 'chevron-left'
  | 'chevron-right'
  | 'filter'
  | 'sort-newest'
  | 'sort-oldest'
  | 'detailed'
  | 'compact'
  | 'grid'
  | 'controls'
  | 'play'
  | 'pause'
  | 'stop'
  | 'voice'
  | 'settings';

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    help: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.7 9.2a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1.1.8-1.1 1.7" />
        <path d="M12 17h.01" />
      </>
    ),
    book: (
      <>
        <path d="M12 6.5C10.7 5.2 8.8 4.5 5.5 4.5H4v14h1.5c3.3 0 5.2.7 6.5 2 1.3-1.3 3.2-2 6.5-2H20v-14h-1.5c-3.3 0-5.2.7-6.5 2Z" />
        <path d="M12 6.5v14" />
      </>
    ),
    back: <path d="m14.5 5.5-6 6.5 6 6.5" />,
    'chevron-left': <path d="m14.5 5.5-6 6.5 6 6.5" />,
    'chevron-right': <path d="m9.5 5.5 6 6.5-6 6.5" />,
    filter: <path d="M4 5h16l-6.2 7.2V19l-3.6-2v-4.8L4 5Z" />,
    'sort-newest': (
      <>
        <path d="M5 6h9M5 10h6M5 14h3" />
        <path d="M17 5v11M13.8 12.8 17 16l3.2-3.2" />
      </>
    ),
    'sort-oldest': (
      <>
        <path d="M5 18h9M5 14h6M5 10h3" />
        <path d="M17 19V8M13.8 11.2 17 8l3.2 3.2" />
      </>
    ),
    detailed: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 9h8M8 13h8M8 17h5" />
      </>
    ),
    compact: (
      <>
        <path d="M8 6h12M8 12h12M8 18h12" />
        <path d="M4 6h.01M4 12h.01M4 18h.01" />
      </>
    ),
    grid: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="1.5" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" />
      </>
    ),
    controls: (
      <>
        <path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="10" cy="12" r="2" />
        <circle cx="18" cy="17" r="2" />
      </>
    ),
    play: <path d="M8 5.5v13l10-6.5Z" fill="currentColor" stroke="none" />,
    pause: (
      <>
        <path d="M8 5v14M16 5v14" />
      </>
    ),
    stop: <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none" />,
    voice: (
      <>
        <path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2" />
      </>
    ),
    settings: (
      <>
        <polygon points="17.9,10.0 18.1,10.9 21.1,10.8 21.1,13.2 18.1,13.1 17.9,14.0 17.5,14.8 17.1,15.5 19.3,17.6 17.6,19.3 15.5,17.1 14.8,17.5 14.0,17.9 13.1,18.1 13.2,21.1 10.8,21.1 10.9,18.1 10.0,17.9 9.2,17.5 8.5,17.1 6.4,19.3 4.7,17.6 6.9,15.5 6.5,14.8 6.1,14.0 5.9,13.1 2.9,13.2 2.9,10.8 5.9,10.9 6.1,10.0 6.5,9.2 6.9,8.5 4.7,6.4 6.4,4.7 8.5,6.9 9.2,6.5 10.0,6.1 10.9,5.9 10.8,2.9 13.2,2.9 13.1,5.9 14.0,6.1 14.8,6.5 15.5,6.9 17.6,4.7 19.3,6.4 17.1,8.5 17.5,9.2" />
        <circle cx="12" cy="12" r="3.2" />
      </>
    ),
  };
  return (
    <svg
      className="ui-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}

function HeaderActions({
  wordCount,
  onHelp,
  onWords,
  onSettings,
}: {
  wordCount: number;
  /** Omitted on home — help lives in the settings sheet there. */
  onHelp?: () => void;
  onWords: () => void;
  /** Home only: gear opening the settings sheet. */
  onSettings?: () => void;
}) {
  return (
    <span className="hero-actions">
      {onHelp && (
        <button
          type="button"
          className="icon-nav-button"
          onClick={onHelp}
          aria-label="How it works"
          title="How it works"
        >
          <Icon name="help" />
        </button>
      )}
      <button
        type="button"
        className="icon-nav-button"
        onClick={onWords}
        aria-label={wordCount > 0 ? `Words and progress (${wordCount} words)` : 'Words and progress'}
        title="Words & progress"
      >
        <Icon name="book" />
        {wordCount > 0 && (
          <span className="badge icon-nav-badge" aria-hidden="true">
            {wordCount}
          </span>
        )}
      </button>
      {onSettings && (
        <button
          type="button"
          className="icon-nav-button"
          onClick={onSettings}
          aria-label="Settings"
          title="Settings"
        >
          <Icon name="settings" />
        </button>
      )}
    </span>
  );
}

type BrowseFilter = { category?: CategoryId; serial?: SerialId };
type BrowseFilterHandler = (filter: BrowseFilter) => void;
type OpenSerialHandler = (serialId: SerialId) => void;

type View =
  | { kind: 'library' }
  | ({ kind: 'browse' } & BrowseFilter)
  | { kind: 'serial'; serialId: SerialId }
  | {
      kind: 'reader';
      pieceId: string;
      from?: 'library' | 'browse' | 'words' | 'serial';
      /** Serial page to return to when from === 'serial'. */
      serialId?: SerialId;
    }
  | { kind: 'words' };

type Sheet =
  | {
      type: 'word';
      vocabId: string;
      surface?: string;
      contextMeaning?: string;
      contextSentence?: string;
      /** Where it was tapped, for anchored grammar + conjugation context. */
      piece?: Piece;
      sentence?: Sentence;
      token?: Token;
    }
  | {
      type: 'sentence';
      piece: Piece;
      sentence: Sentence;
      index: number;
      /** Grammar pattern to scroll to/highlight (opened from the word sheet). */
      focusPattern?: string;
    }
  | { type: 'voice' }
  | { type: 'help' }
  | { type: 'settings' }
  | null;

function viewFromHash(): View {
  const hash = window.location.hash;
  const match = hash.match(/^#\/read\/(.+)$/);
  if (match && PIECES.some((p) => p.id === match[1])) return { kind: 'reader', pieceId: match[1] };
  const serialMatch = hash.match(/^#\/serial\/(.+)$/);
  if (serialMatch && SERIALS.some((s) => s.id === serialMatch[1]))
    return { kind: 'serial', serialId: serialMatch[1] as SerialId };
  if (hash === '#/words') return { kind: 'words' };
  if (hash === '#/browse' || hash.startsWith('#/browse?')) {
    const params = new URLSearchParams(hash.slice('#/browse?'.length));
    const category = params.get('category');
    const serial = params.get('serial');
    return {
      kind: 'browse',
      ...(CATEGORIES.some((c) => c.id === category)
        ? { category: category as CategoryId }
        : {}),
      ...(SERIALS.some((s) => s.id === serial) ? { serial: serial as SerialId } : {}),
    };
  }
  return { kind: 'library' };
}

function hashForView(view: View): string {
  if (view.kind === 'reader') return `#/read/${view.pieceId}`;
  if (view.kind === 'serial') return `#/serial/${view.serialId}`;
  if (view.kind === 'words') return '#/words';
  if (view.kind === 'browse') {
    const params = new URLSearchParams();
    if (view.category) params.set('category', view.category);
    if (view.serial) params.set('serial', view.serial);
    const query = params.toString();
    return query ? `#/browse?${query}` : '#/browse';
  }
  return '#/';
}

/** Tap that does not fire while scrolling: small movement, short duration.
 * The handler gets the tapped element and point (keyboard: no point), so
 * word taps can anchor the reading bubble to the exact token fragment. */
function useTap(
  onTap: (target: HTMLElement, point?: { x: number; y: number }) => void,
) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      start.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const moved = Math.hypot(e.clientX - s.x, e.clientY - s.y);
      if (moved < 12 && Date.now() - s.t < 600) {
        e.stopPropagation();
        onTap(e.currentTarget as HTMLElement, { x: e.clientX, y: e.clientY });
      }
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTap(e.currentTarget as HTMLElement);
      }
    },
  };
}

function RubyToken({ token, furigana }: { token: Token; furigana: boolean }) {
  if (!furigana || !token.ruby) return <>{token.surface}</>;
  return (
    <>
      {token.ruby.map((part, i) =>
        part.reading ? (
          <ruby key={i}>
            {part.base}
            <rt>{part.reading}</rt>
          </ruby>
        ) : (
          <span key={i}>{part.base}</span>
        ),
      )}
    </>
  );
}

function WordToken({
  token,
  furigana,
  level,
  hasNote,
  highlighted,
  onTap,
}: {
  token: Token;
  furigana: boolean;
  level?: Familiarity;
  /** Learner has a personal note on this word: show a subtle dot. */
  hasNote?: boolean;
  /** This exact occurrence has the reading bubble open. */
  highlighted?: boolean;
  onTap: (target: HTMLElement, point?: { x: number; y: number }) => void;
}) {
  const tap = useTap(onTap);
  return (
    <span
      className={`token token-word${level ? ` fam-${level}` : ''}${highlighted ? ' bubble-anchor' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${token.surface} — word details${hasNote ? ' (has your note)' : ''}`}
      {...tap}
    >
      <RubyToken token={token} furigana={furigana} />
      {hasNote && <span className="note-dot" aria-hidden="true" />}
    </span>
  );
}

export default function App() {
  const [state, setState] = useState<LearnerState>(loadState);
  const [view, setView] = useState<View>(viewFromHash);
  const [sheet, setSheet] = useState<Sheet>(() =>
    state.onboarded ? null : { type: 'help' },
  );

  const update = useCallback((fn: (prev: LearnerState) => LearnerState) => {
    setState((prev) => {
      const next = fn(prev);
      saveState(next);
      return next;
    });
  }, []);

  const navigate = useCallback((next: View) => {
    stopSpeaking();
    setSheet(null);
    setView(next);
    const hash = hashForView(next);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
  }, []);

  // Page changes start at the top. Scroll after the new view renders —
  // scrolling in navigate() races the render (and CSS smooth-scroll), so
  // the old offset survived. Reader is exempt: it restores its saved
  // position itself. Manual history restoration stops the browser from
  // re-applying offsets on back/forward.
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);
  const viewKey = JSON.stringify(view);
  useLayoutEffect(() => {
    if (view.kind !== 'reader') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey]);

  useEffect(() => {
    const onPop = () => {
      stopSpeaking();
      setSheet(null);
      setView(viewFromHash());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Colour mode: resolve auto against the system, live-switch on change.
  useEffect(() => {
    const mode = state.colorMode ?? 'auto';
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.mode =
        mode === 'dark' || (mode === 'auto' && mq.matches) ? 'dark' : 'light';
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.colorMode]);

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [sheet]);

  const openPiece = useCallback(
    (
      pieceId: string,
      from: 'library' | 'browse' | 'words' | 'serial' = 'library',
      serialId?: SerialId,
    ) => {
      update((prev) => ({
        ...prev,
        lastPieceId: pieceId,
        pieces: {
          ...prev.pieces,
          [pieceId]: {
            ...(prev.pieces[pieceId] ?? {
              progress: 0,
              scrollY: 0,
              lastSentenceIndex: 0,
              seconds: 0,
              completed: false,
            }),
            lastReadAt: Date.now(),
          },
        },
      }));
      navigate({ kind: 'reader', pieceId, from, serialId });
    },
    [navigate, update],
  );

  const recordEncounter = useCallback(
    (vocabId: string, piece: Piece, sentence: Sentence) => {
      update((prev) => {
        const existing = prev.words[vocabId];
        const seenSentences = prev.wordEncounters?.[vocabId] ?? [];
        const already =
          seenSentences.includes(sentence.id) ||
          (existing?.encounters.some(
            (e) => e.pieceId === piece.id && e.sentenceId === sentence.id,
          ) ??
            false);
        if (already && existing) return prev;
        const encounters = already
          ? (existing?.encounters ?? [])
          : [
              ...(existing?.encounters ?? []),
              {
                pieceId: piece.id,
                sentenceId: sentence.id,
                context: sentenceText(sentence),
                at: Date.now(),
              },
            ].slice(-20);
        return {
          ...prev,
          words: {
            ...prev.words,
            [vocabId]: {
              // Encountering never downgrades a marked level.
              level: existing?.level ?? 'encountered',
              encounters,
              lastSeenAt: Date.now(),
              ...(existing?.hiddenLookups
                ? { hiddenLookups: existing.hiddenLookups }
                : {}),
            },
          },
          wordEncounters: {
            ...(prev.wordEncounters ?? {}),
            [vocabId]: already ? seenSentences : [...seenSentences, sentence.id],
          },
        };
      });
    },
    [update],
  );

  const openWord = useCallback(
    (vocabId: string, piece?: Piece, sentence?: Sentence, token?: Token) => {
      if (piece && sentence) recordEncounter(vocabId, piece, sentence);
      setSheet({
        type: 'word',
        vocabId,
        surface: token?.surface,
        contextMeaning: token?.contextMeaning,
        contextSentence: sentence ? sentenceText(sentence) : undefined,
        piece,
        sentence,
        token,
      });
    },
    [recordEncounter],
  );

  const setFamiliarity = useCallback(
    (vocabId: string, level: Familiarity) => {
      update((prev) => ({
        ...prev,
        words: {
          ...prev.words,
          [vocabId]: {
            ...(prev.words[vocabId] ?? { encounters: [], lastSeenAt: Date.now() }),
            level,
            // hiddenLookups is a cumulative difficulty/verification
            // signal for export; re-marking doesn't erase it.
          },
        },
      }));
    },
    [update],
  );

  const setNote = useCallback(
    (kind: 'words' | 'sentences', id: string, note: string) => {
      update((prev) => {
        const notes = {
          words: { ...(prev.notes?.words ?? {}) },
          sentences: { ...(prev.notes?.sentences ?? {}) },
        };
        if (note.trim()) notes[kind][id] = note;
        else delete notes[kind][id];
        return { ...prev, notes };
      });
    },
    [update],
  );

  const dismissHelp = useCallback(() => {
    setSheet(null);
    update((prev) => (prev.onboarded ? prev : { ...prev, onboarded: true }));
  }, [update]);

  const restoreBackup = useCallback((next: LearnerState) => {
    saveState(next);
    setState(next);
    setSheet(null);
    setView({ kind: 'library' });
    if (window.location.hash !== '#/') window.history.pushState(null, '', '#/');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Grammar note opens: needing the explanation is the honest help
  // signal (encounters alone don't mean a pattern was noticed).
  const recordGrammarNoteOpen = useCallback(
    (pattern: string) => {
      update((prev) => ({
        ...prev,
        grammarNoteOpens: {
          ...(prev.grammarNoteOpens ?? {}),
          [pattern]: (prev.grammarNoteOpens?.[pattern] ?? 0) + 1,
        },
      }));
    },
    [update],
  );

  const setSpeechVoice = useCallback(
    (voiceURI: string | undefined) => {
      update((prev) => ({ ...prev, speechVoiceURI: voiceURI }));
    },
    [update],
  );

  const setAudioSource = useCallback(
    (audioSource: AudioSource) => {
      update((prev) => ({ ...prev, audioSource }));
    },
    [update],
  );

  const setVoicevoxSelection = useCallback(
    (voicevoxSelection: string) => {
      update((prev) => ({ ...prev, voicevoxSelection, audioSource: 'voicevox' }));
    },
    [update],
  );

  // Per-character Cast voice; stored by character id so a recurring
  // character keeps their voice in every story. Choosing the character's
  // default voice clears the override.
  const setCastVoice = useCallback(
    (character: Character, voiceId: string) => {
      update((prev) => {
        const castVoices = { ...(prev.castVoices ?? {}) };
        if (voiceId === character.defaultVoiceId) delete castVoices[character.id];
        else castVoices[character.id] = voiceId;
        return { ...prev, castVoices, audioSource: 'voicevox', voicevoxSelection: 'cast' };
      });
    },
    [update],
  );

  const resetCastVoices = useCallback(() => {
    update((prev) => ({ ...prev, castVoices: {} }));
  }, [update]);

  // Add/remove a serial on the reading list (home Mochi shelf). The
  // first toggle materializes the implicit "all ongoing" default into
  // an explicit list, so removing one serial keeps the others listed.
  const setSerialFollowed = useCallback(
    (serialId: SerialId, followed: boolean) => {
      update((prev) => {
        const current =
          prev.followedSerials ??
          SERIALS.filter((s) => s.status === 'ongoing').map((s) => s.id);
        const next = followed
          ? [...new Set([...current, serialId])]
          : current.filter((id) => id !== serialId);
        return { ...prev, followedSerials: next };
      });
    },
    [update],
  );

  const currentPiece =
    view.kind === 'reader' ? PIECES.find((p) => p.id === view.pieceId) : undefined;

  return (
    <div className="app">
      {view.kind === 'library' && (
        <Library
          state={state}
          onOpen={openPiece}
          onBrowse={() => navigate({ kind: 'browse' })}
          onBrowseFilter={(filter) => navigate({ kind: 'browse', ...filter })}
          onOpenSerial={(serialId) => navigate({ kind: 'serial', serialId })}
          onWords={() => navigate({ kind: 'words' })}
          onSettings={() => setSheet({ type: 'settings' })}
        />
      )}
      {view.kind === 'browse' && (
        <Browse
          state={state}
          initialCategory={view.category}
          initialSerial={view.serial}
          onBrowseFilter={(filter) => navigate({ kind: 'browse', ...filter })}
          onOpenSerial={(serialId) => navigate({ kind: 'serial', serialId })}
          onOpen={(pieceId) => openPiece(pieceId, 'browse')}
          onViewModeChange={(browseViewMode) =>
            update((prev) => ({ ...prev, browseViewMode }))
          }
          onBack={() => navigate({ kind: 'library' })}
          onWords={() => navigate({ kind: 'words' })}
          onHelp={() => setSheet({ type: 'help' })}
        />
      )}
      {view.kind === 'serial' && (
        <SerialPage
          key={view.serialId}
          serialId={view.serialId}
          state={state}
          onBack={() => navigate({ kind: 'library' })}
          onOpen={(pieceId) => openPiece(pieceId, 'serial', view.serialId)}
          onToggleFollow={setSerialFollowed}
          onWords={() => navigate({ kind: 'words' })}
          onHelp={() => setSheet({ type: 'help' })}
        />
      )}
      {view.kind === 'words' && (
        <WordsView
          state={state}
          onBack={() => navigate({ kind: 'library' })}
          onOpenPiece={(pieceId) => openPiece(pieceId, 'words')}
          onOpenWord={(vocabId) => openWord(vocabId)}
          onGrammarNoteOpen={recordGrammarNoteOpen}
          onHelp={() => setSheet({ type: 'help' })}
          onRestoreBackup={restoreBackup}
        />
      )}
      {view.kind === 'reader' && currentPiece && (
        <Reader
          key={currentPiece.id}
          piece={currentPiece}
          state={state}
          update={update}
          onBack={() => {
            if (view.from === 'serial' && view.serialId) {
              navigate({ kind: 'serial', serialId: view.serialId });
            } else if (view.from === 'browse' || view.from === 'words') {
              navigate({ kind: view.from });
            } else {
              navigate({ kind: 'library' });
            }
          }}
          onWords={() => navigate({ kind: 'words' })}
          onHome={() => navigate({ kind: 'library' })}
          onOpenPiece={(pieceId) => openPiece(pieceId, view.from, view.serialId)}
          onOpenWord={openWord}
          onRecordWordEncounter={recordEncounter}
          onOpenSentence={(sentence, index, focusPattern) =>
            setSheet({ type: 'sentence', piece: currentPiece, sentence, index, focusPattern })
          }
          onOpenVoice={() => setSheet({ type: 'voice' })}
        />
      )}

      {sheet?.type === 'word' && (
        <WordSheet
          sheet={sheet}
          state={state}
          onClose={() => setSheet(null)}
          onSetFamiliarity={setFamiliarity}
          onSetNote={(note) => setNote('words', sheet.vocabId, note)}
          onGrammarNoteOpen={recordGrammarNoteOpen}
          onOpenSentenceGrammar={(piece, sentence, focusPattern) =>
            setSheet({
              type: 'sentence',
              piece,
              sentence,
              index: piece.sentences.indexOf(sentence),
              focusPattern,
            })
          }
        />
      )}
      {sheet?.type === 'sentence' && (
        <SentenceSheet
          key={`${sheet.sentence.id}:${sheet.focusPattern ?? ''}`}
          sheet={sheet}
          state={state}
          onClose={() => setSheet(null)}
          onOpenWord={openWord}
          onSetNote={(note) => setNote('sentences', sheet.sentence.id, note)}
          onGrammarNoteOpen={recordGrammarNoteOpen}
        />
      )}
      {sheet?.type === 'help' && <HelpSheet onClose={dismissHelp} />}
      {sheet?.type === 'settings' && (
        <SettingsSheet
          state={state}
          update={update}
          onClose={() => setSheet(null)}
          onOpenVoice={() => setSheet({ type: 'voice' })}
          onHelp={() => setSheet({ type: 'help' })}
          onRestoreBackup={restoreBackup}
        />
      )}
      {sheet?.type === 'voice' && (
        <VoiceSheet
          state={state}
          piece={currentPiece}
          onClose={() => {
            stopSpeaking();
            setSheet(null);
          }}
          onSelectVoice={setSpeechVoice}
          onSelectAudioSource={setAudioSource}
          onSelectVoicevox={setVoicevoxSelection}
          onSetCastVoice={setCastVoice}
          onResetCastVoices={resetCastVoices}
        />
      )}
    </div>
  );
}


/* ---------------- Dates & chips ---------------- */

function parsePieceDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function dateKey(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function formatPieceDate(date: string): string {
  return parsePieceDate(date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function serialOf(piece: Piece) {
  return SERIALS.find((s) => s.id === piece.serial);
}

/**
 * Serial cover art (public/serials/<id>.webp, a binary asset uploaded
 * separately from source pushes). Hides itself when the file is missing,
 * like the mochi stickers' SVG fallback — the layout just closes up.
 */
function SerialCover({
  serial,
  className,
  eager = false,
}: {
  serial: Serial;
  className: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}${serial.cover}`}
      alt={`${serial.label} cover art`}
      loading={eager ? 'eager' : 'lazy'}
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

/** Inline style carrying a serial's theme colour to CSS. */
function serialThemeStyle(serial: Serial | undefined): React.CSSProperties {
  return serial
    ? ({ '--serial-color': serial.color } as React.CSSProperties)
    : {};
}

/** Small serial label chip: coloured dot + Japanese serial name.
 * Tapping it opens the serial's home page. `labelJa` overrides the
 * serial's name (e.g. 葵の日記, a diary inside the konbini arc). */
function SerialLabelChip({
  serial,
  labelJa,
  onOpenSerial,
}: {
  serial: Serial;
  labelJa?: string;
  /** Omit for a plain label (some rows are too small for chip taps). */
  onOpenSerial?: OpenSerialHandler;
}) {
  const text = labelJa ?? serial.labelJa;
  if (!onOpenSerial) {
    return (
      <span className="serial-chip">
        <span className="serial-dot" style={{ background: serial.color }} aria-hidden="true" />
        {text}
      </span>
    );
  }
  const label = `${serial.label} (${text}) serial page`;
  return (
    <button
      type="button"
      className="serial-chip chip-button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onOpenSerial(serial.id);
      }}
    >
      <span className="serial-dot" style={{ background: serial.color }} aria-hidden="true" />
      {text}
    </button>
  );
}

function SerialChip({
  piece,
  onOpenSerial,
}: {
  piece: Piece;
  onOpenSerial?: OpenSerialHandler;
}) {
  const serial = serialOf(piece);
  if (!serial) return null;
  return <SerialLabelChip serial={serial} onOpenSerial={onOpenSerial} />;
}

/** Category label chip shown beside the serial chip on cards/previews. */
function CategoryChip({
  piece,
  onBrowseFilter,
}: {
  piece: Piece;
  onBrowseFilter: BrowseFilterHandler;
}) {
  const cat = CATEGORIES.find((c) => c.id === piece.category);
  if (!cat) return null;
  const label = `Mochi storage: ${cat.label} (${cat.labelJa}) pieces`;
  return (
    <button
      type="button"
      className="category-chip chip-button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onBrowseFilter({ category: cat.id });
      }}
    >
      {cat.labelJa}
    </button>
  );
}

/** Consistent small reading-level label (e.g. N4-ish) shown wherever a
 * piece is listed, so difficulty is visible before opening it. */
function LevelLabel({ piece }: { piece: Piece }) {
  return (
    <span
      className="level-label"
      aria-label={`Reading level ${piece.level}`}
      title={`Reading level ${piece.level}`}
    >
      {piece.level}
    </span>
  );
}

function readStateLabel(state: LearnerState, piece: Piece): string {
  const progress = state.pieces[piece.id];
  if (progress?.completed) return 'Read ✓';
  if ((progress?.progress ?? 0) > 0.01)
    return `Started · ${Math.round((progress?.progress ?? 0) * 100)}%`;
  return 'Not started';
}

function readButtonLabel(state: LearnerState, piece: Piece, startLabel = 'Read'): string {
  const progress = state.pieces[piece.id];
  if (progress?.completed) return 'Read again';
  if ((progress?.progress ?? 0) > 0.01)
    return `Continue · ${Math.round((progress?.progress ?? 0) * 100)}%`;
  return startLabel;
}

/** Full detailed piece card (home latest + Mochi storage detailed mode). */
function PieceCard({
  piece,
  state,
  onOpen,
  onBrowseFilter,
  onOpenSerial,
  showCover = false,
}: {
  piece: Piece;
  state: LearnerState;
  onOpen: (pieceId: string) => void;
  onBrowseFilter: BrowseFilterHandler;
  onOpenSerial: OpenSerialHandler;
  /** Serial cover art across the card top (home showcase). */
  showCover?: boolean;
}) {
  const progress = state.pieces[piece.id];
  const serial = serialOf(piece);
  return (
    <article
      className={showCover ? 'piece-card piece-card-cover' : 'piece-card'}
      style={serialThemeStyle(serial)}
      onClick={() => onOpen(piece.id)}
    >
      {showCover && serial && (
        <SerialCover serial={serial} className="piece-card-cover-img" eager />
      )}
      <p className="piece-eyebrow">
        {formatPieceDate(piece.date)}
        {piece.series ? ` · ${piece.series}` : ''}{' '}
        <SerialChip piece={piece} onOpenSerial={onOpenSerial} />{' '}
        <CategoryChip piece={piece} onBrowseFilter={onBrowseFilter} />
      </p>
      <h2 className="piece-title">{piece.title}</h2>
      <p className="piece-romaji">{piece.titleRomaji}</p>
      <p className="piece-desc">{piece.description}</p>
      <p className="piece-meta">
        <LevelLabel piece={piece} /> {piece.sentences.length} sentences
      </p>
      {progress && progress.progress > 0.01 && (
        <span className="progress-track" aria-hidden="true">
          <span
            className="progress-fill"
            style={{ width: `${Math.round(progress.progress * 100)}%` }}
          />
        </span>
      )}
      <button
        type="button"
        className="primary-button"
        onClick={(event) => {
          event.stopPropagation();
          onOpen(piece.id);
        }}
      >
        {readButtonLabel(state, piece, 'Start reading')}
      </button>
    </article>
  );
}

/**
 * Piece preview popup (bottom sheet): date, serial, title, description,
 * level, read state, Read/Continue + Close. Used by weekly-agenda
 * day taps (one or several pieces) and Mochi storage compact/grid taps.
 */
function PiecePreviewSheet({
  pieces,
  state,
  eyebrow,
  onClose,
  onOpen,
  onBrowseFilter,
  onOpenSerial,
}: {
  pieces: Piece[];
  state: LearnerState;
  eyebrow: string;
  onClose: () => void;
  onOpen: (pieceId: string) => void;
  onBrowseFilter: BrowseFilterHandler;
  onOpenSerial: OpenSerialHandler;
}) {
  const browseFilter: BrowseFilterHandler = (filter) => {
    onClose();
    onBrowseFilter(filter);
  };
  const openSerial: OpenSerialHandler = (serialId) => {
    onClose();
    onOpenSerial(serialId);
  };
  return (
    <SheetShell
      title={`Preview: ${pieces.map((p) => p.title).join(', ')}`}
      onClose={onClose}
      footer={
        <div className="piece-preview-actions">
          {pieces.map((piece) => (
            <button
              key={piece.id}
              type="button"
              className="primary-button"
              style={serialThemeStyle(serialOf(piece))}
              onClick={() => {
                onClose();
                onOpen(piece.id);
              }}
            >
              {pieces.length > 1
                ? `${readButtonLabel(state, piece)} · ${piece.title}`
                : readButtonLabel(state, piece)}
            </button>
          ))}
          <button type="button" className="ghost-button" onClick={onClose}>
            Close
          </button>
        </div>
      }
    >
      <div className="piece-preview">
        <p className="sheet-eyebrow">{eyebrow}</p>
        {pieces.map((piece) => {
          const progress = state.pieces[piece.id];
          const started = (progress?.progress ?? 0) > 0.01;
          const percent = Math.round((progress?.progress ?? 0) * 100);
          return (
            <article
              key={piece.id}
              className="piece-preview-piece"
              style={serialThemeStyle(serialOf(piece))}
            >
              {serialOf(piece) && (
                <SerialCover
                  serial={serialOf(piece) as Serial}
                  className="piece-preview-cover"
                />
              )}
              <p className="piece-eyebrow">
                <SerialChip piece={piece} onOpenSerial={openSerial} />{' '}
                <CategoryChip piece={piece} onBrowseFilter={browseFilter} />
                {piece.series ? ` · ${piece.series}` : ''}
              </p>
              <h2 className="piece-title">{piece.title}</h2>
              <p className="piece-romaji">{piece.titleRomaji}</p>
              <p className="piece-desc">{piece.description}</p>
              <p className="piece-meta">
                <LevelLabel piece={piece} /> {piece.sentences.length} sentences
              </p>
              <p className="piece-preview-status">{readStateLabel(state, piece)}</p>
              {started && !progress?.completed && (
                <span className="progress-track" aria-hidden="true">
                  <span className="progress-fill" style={{ width: `${percent}%` }} />
                </span>
              )}
            </article>
          );
        })}
      </div>
    </SheetShell>
  );
}

/* ---------------- Mochi schedule (weekly agenda) ---------------- */

/**
 * もちスケジュール: the week's pieces as a vertical agenda — one row
 * per day (Sunday-first), piece title, plain serial label chip (rows
 * are too small for chip taps), and read state. Empty/future days are
 * muted. Tapping a day with pieces opens the preview popup.
 * Prev/next week navigation via arrows or side swipe (left = next
 * week, right = previous); opens on the current week, falling back
 * to the most recent piece's week so it never opens empty after a gap.
 */
function startOfWeek(d: Date): Date {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  start.setDate(start.getDate() - start.getDay());
  return start;
}

function WeeklyMochi({
  state,
  onOpen,
  onBrowseFilter,
  onOpenSerial,
}: {
  state: LearnerState;
  onOpen: (pieceId: string) => void;
  onBrowseFilter: BrowseFilterHandler;
  onOpenSerial: OpenSerialHandler;
}) {
  const today = new Date();
  const todayKey = dateKey(today);
  const byDate = new Map<string, Piece[]>();
  for (const piece of PIECES) {
    const list = byDate.get(piece.date) ?? [];
    list.push(piece);
    byDate.set(piece.date, list);
  }
  const [weekStart, setWeekStart] = useState<Date>(() => {
    const current = startOfWeek(today);
    const hasPiece = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(current);
      d.setDate(d.getDate() + i);
      return byDate.has(dateKey(d));
    }).some(Boolean);
    if (hasPiece) return current;
    const past = [...PIECES]
      .filter((piece) => piece.date <= todayKey)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return past ? startOfWeek(parsePieceDate(past.date)) : current;
  });
  const [selected, setSelected] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const periodLabel = `${days[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${days[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  const selectedPieces = selected ? (byDate.get(selected) ?? []) : [];

  // Side swipe changes week: left = next, right = previous. A
  // three-panel pager (previous / current / next week side by side)
  // follows the finger 1:1 via direct DOM transforms — no React
  // re-render per pointermove, so no jank. Release decides by
  // projected position (distance + velocity), then a spring with
  // the finger's velocity snaps to the neighbouring week or back.
  // Vertical movement is left to native scroll (touch-action: pan-y
  // in CSS, so the browser takes over and fires pointercancel). A
  // recognised swipe suppresses the click that follows pointerup so
  // it never also opens the day preview; plain taps pass through.
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const panelRefs = useRef<(HTMLOListElement | null)[]>([]);
  const offsetRef = useRef(0); // px from centre panel, + = toward previous
  const animRef = useRef<number | null>(null);
  const swipeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    horizontal: boolean | null;
    lockDx: number;
    baseOffset: number;
    samples: { x: number; t: number }[];
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const panelWidth = () => viewportRef.current?.clientWidth ?? 0;

  // Paint an offset: track transform plus viewport height eased
  // toward the panel being revealed (weeks differ in height when a
  // day holds two pieces). Past one panel, rubber-band.
  const applyOffset = (raw: number) => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    const width = panelWidth();
    if (!track || !viewport || width === 0) return;
    let x = raw;
    if (x > width) x = width + (x - width) * 0.35;
    if (x < -width) x = -width + (x + width) * 0.35;
    offsetRef.current = x;
    track.style.transform = `translate3d(calc(-100% + ${x}px), 0, 0)`;
    const centre = panelRefs.current[1]?.offsetHeight;
    const side = panelRefs.current[x < 0 ? 2 : 0]?.offsetHeight;
    if (centre && side) {
      const progress = Math.min(1, Math.abs(x) / width);
      viewport.style.height = `${centre + (side - centre) * progress}px`;
    }
  };

  const cancelAnim = () => {
    if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    animRef.current = null;
  };

  // Spring to a snap target (-width / 0 / +width) carrying the
  // release velocity, so a flick keeps its momentum into the snap.
  const settle = (target: number, velocity: number) => {
    cancelAnim();
    const finish = () => {
      applyOffset(target);
      if (target !== 0) {
        // The revealed panel becomes the centre one; the layout
        // effect below resets the offset before paint, so the swap
        // is invisible.
        const delta = target < 0 ? 1 : -1;
        setWeekStart((prev) => {
          const next = new Date(prev);
          next.setDate(next.getDate() + delta * 7);
          return next;
        });
      }
    };
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      Math.abs(offsetRef.current - target) < 0.5
    ) {
      finish();
      return;
    }
    let x = offsetRef.current;
    let v = velocity; // px/s
    let last = performance.now();
    const stiffness = 190;
    const damping = 2 * 0.95 * Math.sqrt(stiffness); // near-critical
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const sub = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / sub;
      for (let i = 0; i < sub; i++) {
        v += (-stiffness * (x - target) - damping * v) * h;
        x += v * h;
      }
      if (Math.abs(x - target) < 0.5 && Math.abs(v) < 14) {
        animRef.current = null;
        finish();
        return;
      }
      applyOffset(x);
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  };

  const nearestTarget = () => {
    const width = panelWidth();
    if (width === 0) return 0;
    if (offsetRef.current < -width / 2) return -width;
    if (offsetRef.current > width / 2) return width;
    return 0;
  };

  // Week changed (snap finished or arrow): recentre before paint.
  useLayoutEffect(() => {
    offsetRef.current = 0;
    applyOffset(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);

  useEffect(() => {
    const onResize = () => {
      if (!swipeRef.current && animRef.current === null) applyOffset(offsetRef.current);
    };
    window.addEventListener('resize', onResize);
    // Font swap can change row heights after first paint.
    document.fonts?.ready.then(onResize).catch(() => {});
    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnim();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const shiftWeekBy = (delta: number) => {
    cancelAnim();
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + delta * 7);
      return next;
    });
  };

  const onSwipePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || selected) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    suppressNextClickRef.current = false;
    if ((event.target as HTMLElement).closest('.weekly-mochi-nav')) return;
    cancelAnim(); // grabbing mid-snap takes over from where it is
    swipeRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      horizontal: null,
      lockDx: 0,
      baseOffset: offsetRef.current,
      samples: [],
    };
  };
  const onSwipePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipe.startX;
    const dy = event.clientY - swipe.startY;
    if (swipe.horizontal === null) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      swipe.horizontal = Math.abs(dx) > Math.abs(dy);
      if (!swipe.horizontal) {
        swipeRef.current = null;
        if (offsetRef.current !== 0) settle(nearestTarget(), 0);
        return;
      }
      swipe.lockDx = Math.sign(dx) * 6; // offset counts from the lock threshold
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* capture is best-effort; move/up still tracked without it */
      }
    }
    const offset = swipe.baseOffset + (dx - swipe.lockDx);
    swipe.samples.push({ x: offset, t: event.timeStamp });
    while (swipe.samples.length > 2 && event.timeStamp - swipe.samples[0].t > 120) {
      swipe.samples.shift();
    }
    applyOffset(offset);
  };
  const endSwipe = (event: React.PointerEvent<HTMLElement>, cancelled = false) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    swipeRef.current = null;
    if (!swipe.horizontal) {
      // Plain tap; if it interrupted a snap, let the snap finish.
      if (offsetRef.current !== 0) settle(nearestTarget(), 0);
      return;
    }
    suppressNextClickRef.current = true;
    if (cancelled) {
      settle(0, 0);
      return;
    }
    // Release velocity from the last ~100ms of movement; a finger
    // held still before lifting has no momentum to carry.
    let velocity = 0;
    const samples = swipe.samples;
    if (samples.length >= 2) {
      const lastSample = samples[samples.length - 1];
      const firstSample = samples[0];
      const span = lastSample.t - firstSample.t;
      if (span >= 20 && event.timeStamp - lastSample.t < 80) {
        velocity = ((lastSample.x - firstSample.x) / span) * 1000;
      }
    }
    const width = panelWidth();
    const offset = offsetRef.current;
    const projected = offset + velocity * 0.16;
    let target = 0;
    if (projected < -width * 0.32 || (velocity < -350 && offset < -18)) target = -width;
    else if (projected > width * 0.32 || (velocity > 350 && offset > 18)) target = width;
    settle(target, velocity);
  };
  const onSwipeClickCapture = (event: React.MouseEvent<HTMLElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const renderWeek = (offset: number) => {
    const start = new Date(weekStart);
    start.setDate(start.getDate() + offset * 7);
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
    return (
      <ol
        key={offset}
        ref={(el) => {
          panelRefs.current[offset + 1] = el;
        }}
        className="weekly-mochi-list"
        aria-hidden={offset !== 0 || undefined}
      >
        {weekDays.map((day) => {
      const key = dateKey(day);
      const pieces = byDate.get(key) ?? [];
      const isToday = key === todayKey;
      const weekdayJa = '日月火水木金土'[day.getDay()];
      const inner = (
        <>
          <span className="weekly-mochi-day">
            <span className="weekly-mochi-weekday-ja">{weekdayJa}</span>
            <span className="weekly-mochi-date">
              {day.getMonth() + 1}/{day.getDate()}
            </span>
            {isToday && <span className="weekly-mochi-today">Today</span>}
          </span>
          <span className="weekly-mochi-pieces">
            {pieces.length === 0 ? (
              <span className="weekly-mochi-empty">{key > todayKey ? '仕込み中 · in the oven' : '—'}</span>
            ) : (
              pieces.map((piece) => (
                <span key={piece.id} className="weekly-mochi-piece">
                  <span className="weekly-mochi-piece-title">{piece.title}</span>
                  <span className="weekly-mochi-piece-meta">
                    <SerialChip piece={piece} />
                    <LevelLabel piece={piece} />
                    <span className="weekly-mochi-state">
                      {readStateLabel(state, piece)}
                    </span>
                  </span>
                </span>
              ))
            )}
          </span>
        </>
      );
      const className = `weekly-mochi-row${isToday ? ' today' : ''}${pieces.length === 0 ? ' empty' : ''}`;
      return (
        <li key={key}>
          {pieces.length > 0 ? (
            <button
              type="button"
              tabIndex={offset === 0 ? undefined : -1}
              className={className}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${formatPieceDate(key)}: ${pieces.map((piece) => piece.title).join(', ')}`}
              onClick={() => setSelected(key)}
            >
              {inner}
            </button>
          ) : (
            <div
              className={className}
              aria-current={isToday ? 'date' : undefined}
            >
              {inner}
            </div>
          )}
        </li>
      );
    })}
      </ol>
    );
  };

  return (
    <section
      className="weekly-mochi"
      aria-label="Mochi schedule"
      onPointerDown={onSwipePointerDown}
      onPointerMove={onSwipePointerMove}
      onPointerUp={(event) => endSwipe(event)}
      onPointerCancel={(event) => endSwipe(event, true)}
      onClickCapture={onSwipeClickCapture}
    >
      <div className="weekly-mochi-head">
        <h2 className="weekly-mochi-title">
          もちスケジュール <span className="weekly-mochi-title-sub">Mochi schedule</span>
        </h2>
        <div className="weekly-mochi-nav">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous week"
            title="Previous week"
            onClick={() => shiftWeekBy(-1)}
          >
            <Icon name="chevron-left" />
          </button>
          <span className="weekly-mochi-period">{periodLabel}</span>
          <button
            type="button"
            className="icon-button"
            aria-label="Next week"
            title="Next week"
            onClick={() => shiftWeekBy(1)}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>
      <div className="weekly-mochi-viewport" ref={viewportRef}>
        <div className="weekly-mochi-track" ref={trackRef}>
          {[-1, 0, 1].map(renderWeek)}
        </div>
      </div>
      {selected && selectedPieces.length > 0 && (
        <PiecePreviewSheet
          pieces={selectedPieces}
          state={state}
          eyebrow={formatPieceDate(selected)}
          onClose={() => setSelected(null)}
          onOpen={onOpen}
          onBrowseFilter={onBrowseFilter}
          onOpenSerial={onOpenSerial}
        />
      )}
    </section>
  );
}

/** One serial row on a home shelf: cover thumb, name, progress. */
function SerialShelfRow({
  serial,
  state,
  onOpenSerial,
  muted = false,
}: {
  serial: Serial;
  state: LearnerState;
  onOpenSerial: OpenSerialHandler;
  muted?: boolean;
}) {
  const pieces = PIECES.filter((piece) => piece.serial === serial.id);
  const read = pieces.filter((piece) => state.pieces[piece.id]?.completed).length;
  const label = `${serial.label} (${serial.labelJa}) serial page — ${pieces.length} pieces, ${read} read${serial.status === 'complete' ? ', complete' : ''}`;
  return (
    <li>
      <button
        type="button"
        className={muted ? 'serial-list-row serial-list-row-muted' : 'serial-list-row'}
        style={serialThemeStyle(serial)}
        aria-label={label}
        title={label}
        onClick={() => onOpenSerial(serial.id)}
      >
        <span
          className="serial-list-thumb"
          style={{ background: serial.color }}
          aria-hidden="true"
        >
          <SerialCover serial={serial} className="serial-list-thumb-img" />
        </span>
        <span className="serial-list-main">
          <span className="serial-list-name">
            {serial.labelJa}
            <span className="serial-list-name-en">{serial.label}</span>
          </span>
          <span className="serial-list-meta">
            {serial.status === 'complete' ? '完結 · ' : ''}
            {pieces.length}{' '}
            {pieces.length === 1 ? 'piece' : 'pieces'} · {read} read
          </span>
          <span className="serial-list-progress" aria-hidden="true">
            <span
              className="serial-list-progress-fill"
              style={{
                width: `${pieces.length ? Math.round((read / pieces.length) * 100) : 0}%`,
              }}
            />
          </span>
        </span>
        <span className="serial-list-chevron" aria-hidden="true">
          <Icon name="chevron-right" />
        </span>
      </button>
    </li>
  );
}

/**
 * Home shelves under the weekly agenda. もちの棚 (Mochi shelf) holds the
 * ongoing serials on the learner's reading list (all of them, until
 * they remove one from its serial page); finished serials retire to
 * the muted 完結 Completed shelf below, shown only once one exists.
 * Unlisted ongoing serials stay reachable via chips and Mochi storage.
 */
function SerialList({
  state,
  onOpenSerial,
}: {
  state: LearnerState;
  onOpenSerial: OpenSerialHandler;
}) {
  const followed = SERIALS.filter(
    (serial) => serial.status === 'ongoing' && isFollowingSerial(state, serial),
  );
  const completed = SERIALS.filter((serial) => serial.status === 'complete');
  return (
    <>
      <section className="serial-list" aria-label="Mochi shelf">
        <h2 className="serial-list-title">
          もちの棚 <span className="serial-list-title-sub">Mochi shelf</span>
        </h2>
        {followed.length > 0 ? (
          <ol className="serial-list-rows">
            {followed.map((serial) => (
              <SerialShelfRow
                key={serial.id}
                serial={serial}
                state={state}
                onOpenSerial={onOpenSerial}
              />
            ))}
          </ol>
        ) : (
          <p className="serial-list-empty">
            Nothing on your reading list yet. Add a serial from its page —
            find them in もちの保存庫 Mochi storage below.
          </p>
        )}
      </section>
      {completed.length > 0 && (
        <section className="serial-list serial-list-completed" aria-label="Completed shelf">
          <h2 className="serial-list-title">
            完結 <span className="serial-list-title-sub">Completed shelf</span>
          </h2>
          <ol className="serial-list-rows">
            {completed.map((serial) => (
              <SerialShelfRow
                key={serial.id}
                serial={serial}
                state={state}
                onOpenSerial={onOpenSerial}
                muted
              />
            ))}
          </ol>
        </section>
      )}
    </>
  );
}

/* ---------------- Library (home) ---------------- */

function Library({
  state,
  onOpen,
  onBrowse,
  onBrowseFilter,
  onOpenSerial,
  onWords,
  onSettings,
}: {
  state: LearnerState;
  onOpen: (pieceId: string) => void;
  onBrowse: () => void;
  onBrowseFilter: BrowseFilterHandler;
  onOpenSerial: OpenSerialHandler;
  onWords: () => void;
  onSettings: () => void;
}) {
  const lastPiece = state.lastPieceId
    ? PIECES.find((p) => p.id === state.lastPieceId)
    : undefined;
  const lastProgress = lastPiece ? state.pieces[lastPiece.id] : undefined;
  const wordCount = Object.keys(state.words).length;
  // Today's piece if one is dated today, else the latest piece so far
  // (future-dated pieces only become "latest" once their day arrives,
  // unless nothing earlier exists).
  const todayKey = dateKey(new Date());
  const byDateAsc = [...PIECES].sort((a, b) => a.date.localeCompare(b.date));
  const latestPiece =
    byDateAsc.find((p) => p.date === todayKey) ??
    [...byDateAsc].reverse().find((p) => p.date < todayKey) ??
    byDateAsc[byDateAsc.length - 1];
  const latestIsToday = latestPiece?.date === todayKey;
  const todayPieces = byDateAsc.filter((p) => p.date === todayKey);
  const showcasePieces = todayPieces.length > 0 ? todayPieces : latestPiece ? [latestPiece] : [];

  return (
    <main className="page library">
      <header className="hero">
        <div className="hero-top">
          <p className="brand">
            もぐもぐ <span>Mogumogu</span>
          </p>
          <HeaderActions wordCount={wordCount} onWords={onWords} onSettings={onSettings} />
        </div>
        <h1>A mochi a day.</h1>
        <p className="hero-sub">
          Daily bite-sized Japanese stories.
        </p>
      </header>

      {showcasePieces.length > 0 && (
        <section
          className="home-latest"
          aria-label={latestIsToday ? "Today's mochi" : 'Latest piece'}
        >
          <h2 className="home-section-title">
            {latestIsToday ? (
              <>今日のもち <span className="home-section-sub">Today's mochi</span></>
            ) : (
              'Latest piece'
            )}
          </h2>
          <div className="home-showcase">
            {showcasePieces.map((piece) => (
              <PieceCard
                key={piece.id}
                piece={piece}
                state={state}
                onOpen={onOpen}
                onBrowseFilter={onBrowseFilter}
                onOpenSerial={onOpenSerial}
                showCover
              />
            ))}
          </div>
        </section>
      )}

      {lastPiece &&
        lastProgress &&
        !showcasePieces.some((piece) => piece.id === lastPiece.id) &&
        !lastProgress.completed &&
        lastProgress.progress > 0.01 && (
        <button type="button" className="continue-card" onClick={() => onOpen(lastPiece.id)}>
          <span className="continue-label">Continue reading</span>
          <span className="continue-title">{lastPiece.title}</span>
          <span className="progress-track" aria-hidden="true">
            <span
              className="progress-fill"
              style={{ width: `${Math.round(lastProgress.progress * 100)}%` }}
            />
          </span>
          <span className="continue-meta">
            {Math.round(lastProgress.progress * 100)}% · {formatMinutes(lastProgress.seconds)} so
            far
          </span>
        </button>
      )}

      <WeeklyMochi
        state={state}
        onOpen={onOpen}
        onBrowseFilter={onBrowseFilter}
        onOpenSerial={onOpenSerial}
      />

      <SerialList state={state} onOpenSerial={onOpenSerial} />

      <button
        type="button"
        className="browse-button"
        onClick={onBrowse}
        aria-label={`Mochi storage: all ${PIECES.length} pieces`}
      >
        もちの保存庫 Mochi storage · {PIECES.length}
      </button>

    </main>
  );
}

/* ---------------- Mochi storage (Browse, #/browse) ---------------- */

type BrowseViewMode = NonNullable<LearnerState['browseViewMode']>;

function Browse({
  state,
  initialCategory,
  initialSerial,
  onBrowseFilter,
  onOpenSerial,
  onOpen,
  onViewModeChange,
  onBack,
  onWords,
  onHelp,
}: {
  state: LearnerState;
  initialCategory?: CategoryId;
  initialSerial?: SerialId;
  onBrowseFilter: BrowseFilterHandler;
  onOpenSerial: OpenSerialHandler;
  onOpen: (pieceId: string) => void;
  onViewModeChange: (mode: BrowseViewMode) => void;
  onBack: () => void;
  onWords: () => void;
  onHelp: () => void;
}) {
  const [category, setCategory] = useState<string>(initialCategory ?? 'all');
  const [serial, setSerial] = useState<string>(initialSerial ?? 'all');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [preview, setPreview] = useState<Piece | null>(null);
  // A category chip tap can land here while Mochi storage is already
  // mounted (detailed cards, preview popup): adopt the incoming filter.
  // Serial chips go to the serial home page instead.
  useEffect(() => {
    setCategory(initialCategory ?? 'all');
    setSerial(initialSerial ?? 'all');
    setPreview(null);
  }, [initialCategory, initialSerial]);
  const mode = state.browseViewMode ?? 'detailed';
  const activeFilterCount = (serial === 'all' ? 0 : 1) + (category === 'all' ? 0 : 1);
  const wordCount = Object.keys(state.words).length;
  const visible = PIECES.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (serial === 'all' || p.serial === serial),
  ).sort((a, b) =>
    sort === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
  );

  return (
    <main className="page browse">
      <header className="browse-head">
        <button
          type="button"
          className="icon-button"
          onClick={onBack}
          aria-label="Back to home"
          title="Back to home"
        >
          <Icon name="back" />
        </button>
        <h1 className="browse-title">もちの保存庫 <span className="browse-title-sub">Mochi storage</span></h1>
        <HeaderActions wordCount={wordCount} onHelp={onHelp} onWords={onWords} />
      </header>

      <div className="browse-controls">
        <button
          type="button"
          className={filtersOpen ? 'browse-filter-button active' : 'browse-filter-button'}
          aria-label={
            activeFilterCount > 0 ? `Filter (${activeFilterCount} active)` : 'Filter'
          }
          aria-expanded={filtersOpen}
          aria-controls="browse-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <Icon name="filter" />
          {activeFilterCount > 0 && (
            <span className="badge browse-filter-badge" aria-hidden="true">
              {activeFilterCount}
            </span>
          )}
        </button>
        <div className="browse-mode-toggle" role="group" aria-label="Mochi storage view mode">
          {(
            [
              ['detailed', 'Detailed view'],
              ['compact', 'Compact view'],
              ['grid', 'Grid view'],
            ] as [BrowseViewMode, string][]
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={mode === value ? 'browse-mode-button active' : 'browse-mode-button'}
              aria-label={label}
              aria-pressed={mode === value}
              title={label}
              onClick={() => onViewModeChange(value)}
            >
              <Icon name={value} />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="browse-sort-button"
          aria-label={`Sort: ${sort === 'newest' ? 'newest first' : 'oldest first'}. Tap to switch.`}
          title={sort === 'newest' ? 'Newest first' : 'Oldest first'}
          onClick={() => setSort(sort === 'newest' ? 'oldest' : 'newest')}
        >
          <Icon name={sort === 'newest' ? 'sort-newest' : 'sort-oldest'} />
        </button>
      </div>

      {filtersOpen && (
        <section className="browse-filter-panel" id="browse-filters" aria-label="Filters">
          <div className="browse-filter-panel-head">
            <span>
              {activeFilterCount === 0
                ? 'No filters active'
                : `${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`}
            </span>
            <button
              type="button"
              className="browse-clear-filters"
              disabled={activeFilterCount === 0}
              onClick={() => {
                setSerial('all');
                setCategory('all');
              }}
            >
              Clear all
            </button>
          </div>
          <h2 className="browse-filter-heading">Serial</h2>
          <nav className="category-chips browse-filter-chips" aria-label="Serials">
            <button
              type="button"
              className={serial === 'all' ? 'chip active' : 'chip'}
              aria-pressed={serial === 'all'}
              onClick={() => setSerial('all')}
            >
              All serials
            </button>
            {SERIALS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={serial === s.id ? 'chip active' : 'chip'}
                aria-label={`Serial: ${s.label} (${s.labelJa})`}
                aria-pressed={serial === s.id}
                onClick={() => setSerial(s.id)}
              >
                <span className="serial-dot" style={{ background: s.color }} aria-hidden="true" />{' '}
                {s.labelJa} · {s.label}
              </button>
            ))}
          </nav>

          <h2 className="browse-filter-heading">Category</h2>
          <nav className="category-chips browse-filter-chips" aria-label="Categories">
            <button
              type="button"
              className={category === 'all' ? 'chip active' : 'chip'}
              aria-pressed={category === 'all'}
              onClick={() => setCategory('all')}
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={category === cat.id ? 'chip active' : 'chip'}
                aria-label={`Category: ${cat.label} (${cat.labelJa})`}
                aria-pressed={category === cat.id}
                onClick={() => setCategory(cat.id)}
              >
                {cat.labelJa}
              </button>
            ))}
          </nav>
        </section>
      )}

      <p className="browse-count" aria-live="polite">
        {visible.length} {visible.length === 1 ? 'piece' : 'pieces'}
      </p>

      {mode === 'detailed' && (
        <section className="piece-grid">
          {visible.map((piece) => (
            <PieceCard
              key={piece.id}
              piece={piece}
              state={state}
              onOpen={onOpen}
              onBrowseFilter={onBrowseFilter}
              onOpenSerial={onOpenSerial}
            />
          ))}
        </section>
      )}

      {mode === 'compact' && (
        <section className="browse-compact" aria-label="Pieces">
          {visible.map((piece) => (
            <div key={piece.id} className="browse-row">
              <button
                type="button"
                className="browse-row-main"
                aria-label={`Preview ${piece.title}`}
                aria-haspopup="dialog"
                onClick={() => setPreview(piece)}
              >
                <span className="browse-row-title">{piece.title}</span>
                <span className="browse-row-meta">
                  <LevelLabel piece={piece} /> {formatPieceDate(piece.date)} · {readStateLabel(state, piece)}
                </span>
              </button>
              <SerialChip piece={piece} onOpenSerial={onOpenSerial} />
            </div>
          ))}
        </section>
      )}

      {mode === 'grid' && (
        <section className="browse-grid" aria-label="Pieces">
          {visible.map((piece) => (
            <div key={piece.id} className="browse-grid-card">
              <button
                type="button"
                className="browse-grid-main"
                aria-label={`Preview ${piece.title}`}
                aria-haspopup="dialog"
                onClick={() => setPreview(piece)}
              >
                <span className="browse-grid-date">{formatPieceDate(piece.date)}</span>
                <span className="browse-grid-title">{piece.title}</span>
                <span className="browse-grid-meta">
                  <LevelLabel piece={piece} />
                </span>
                <span className="browse-grid-status">{readStateLabel(state, piece)}</span>
              </button>
              <SerialChip piece={piece} onOpenSerial={onOpenSerial} />
            </div>
          ))}
        </section>
      )}

      {visible.length === 0 && (
        <p className="empty-note">
          Nothing here yet — this shelf is waiting for its first piece. The library grows
          one good text at a time.
        </p>
      )}

      {preview && (
        <PiecePreviewSheet
          pieces={[preview]}
          state={state}
          eyebrow={formatPieceDate(preview.date)}
          onClose={() => setPreview(null)}
          onOpen={onOpen}
          onBrowseFilter={onBrowseFilter}
          onOpenSerial={onOpenSerial}
        />
      )}
    </main>
  );
}

/* ---------------- Serial home page (#/serial/<id>) ---------------- */

/**
 * A serial's home page: cover art, blurb, cast (with the voice each
 * character currently speaks in), and episodes in story order. The page
 * is themed in the serial's colour — tinted background, accent headings,
 * chips, and buttons — while body text stays ink on paper for contrast.
 */
function SerialPage({
  serialId,
  state,
  onBack,
  onOpen,
  onToggleFollow,
  onWords,
  onHelp,
}: {
  serialId: SerialId;
  state: LearnerState;
  onBack: () => void;
  onOpen: (pieceId: string) => void;
  onToggleFollow: (serialId: SerialId, followed: boolean) => void;
  onWords: () => void;
  onHelp: () => void;
}) {
  const serial = SERIALS.find((s) => s.id === serialId);
  const coverRef = useRef<HTMLDivElement>(null);
  const [pastCover, setPastCover] = useState(false);
  useEffect(() => {
    const el = coverRef.current;
    if (!el) return;
    // Show once most of the cover has scrolled away (short pages may
    // never scroll the cover fully off-screen).
    const observer = new IntersectionObserver(
      ([entry]) =>
        setPastCover(
          !entry.isIntersecting ||
            entry.boundingClientRect.bottom < window.innerHeight * 0.18,
        ),
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const episodes = useMemo(
    () =>
      PIECES.filter((piece) => piece.serial === serialId).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    [serialId],
  );
  if (!serial) return null;
  const readCount = episodes.filter(
    (piece) => state.pieces[piece.id]?.completed,
  ).length;
  const nextPiece =
    episodes.find((piece) => !state.pieces[piece.id]?.completed) ?? episodes[0];
  const nextStarted = nextPiece
    ? (state.pieces[nextPiece.id]?.progress ?? 0) > 0.01 &&
      !state.pieces[nextPiece.id]?.completed
    : false;
  // Cast across all episodes, in first-appearance order, narrator last.
  const cast: Character[] = [];
  for (const piece of episodes) {
    for (const character of castForPiece(piece)) {
      if (!cast.some((c) => c.id === character.id)) cast.push(character);
    }
  }
  cast.sort((a, b) =>
    a.id === 'narrator' ? 1 : b.id === 'narrator' ? -1 : 0,
  );
  const wordCount = Object.keys(state.words).length;
  const ctaLabel =
    readCount === episodes.length && episodes.length > 0
      ? 'Read again'
      : nextStarted || readCount > 0
        ? 'Continue'
        : 'Start reading';

  return (
    <main
      className="page serial-page"
      style={serialThemeStyle(serial)}
      aria-label={`${serial.label} serial page`}
    >
      <header className="serial-head">
        <button
          type="button"
          className="icon-button"
          onClick={onBack}
          aria-label="Back to home"
          title="Back to home"
        >
          <Icon name="back" />
        </button>
        <span className="serial-head-spacer" />
        <HeaderActions wordCount={wordCount} onHelp={onHelp} onWords={onWords} />
      </header>

      <div
        className={pastCover ? 'serial-sticky-head serial-sticky-head-visible' : 'serial-sticky-head'}
        aria-hidden={!pastCover}
      >
        <button
          type="button"
          className="icon-button"
          onClick={onBack}
          aria-label="Back to home"
          title="Back to home"
          tabIndex={pastCover ? 0 : -1}
        >
          <Icon name="back" />
        </button>
        <span className="serial-sticky-title">{serial.labelJa}</span>
        {nextPiece && (
          <button
            type="button"
            className="primary-button serial-sticky-cta"
            aria-label={`${ctaLabel}: ${nextPiece.title}`}
            tabIndex={pastCover ? 0 : -1}
            onClick={() => onOpen(nextPiece.id)}
          >
            {ctaLabel}
          </button>
        )}
      </div>

      <div ref={coverRef}>
        <SerialCover serial={serial} className="serial-cover" eager />
      </div>

      <p className="serial-eyebrow">
        <span
          className="serial-dot"
          style={{ background: serial.color }}
          aria-hidden="true"
        />{' '}
        {serial.genre}
        {serial.status === 'complete' ? ' · 完結 Complete' : ''}
      </p>
      <h1 className="serial-title">{serial.labelJa}</h1>
      <p className="serial-subtitle">{serial.label}</p>
      <p className="serial-blurb">{serial.blurb}</p>
      <p className="serial-progress" aria-live="polite">
        {episodes.length} {episodes.length === 1 ? 'piece' : 'pieces'} · {readCount}{' '}
        read
      </p>
      <span className="progress-track serial-progress-track" aria-hidden="true">
        <span
          className="progress-fill"
          style={{
            width: `${episodes.length ? Math.round((readCount / episodes.length) * 100) : 0}%`,
          }}
        />
      </span>
      <div className="serial-actions">
        {nextPiece && (
          <button
            type="button"
            className="primary-button serial-continue"
            aria-label={`${ctaLabel}: ${nextPiece.title}`}
            onClick={() => onOpen(nextPiece.id)}
          >
            {ctaLabel}
          </button>
        )}
        {serial.status === 'ongoing' &&
          (() => {
            const following = isFollowingSerial(state, serial);
            return (
              <button
                type="button"
                className={
                  following
                    ? 'serial-follow-button serial-follow-button-active'
                    : 'serial-follow-button'
                }
                aria-pressed={following}
                aria-label={
                  following
                    ? `${serial.label} is on your reading list (Mochi shelf). Tap to remove it.`
                    : `Add ${serial.label} to your reading list (Mochi shelf).`
                }
                onClick={() => onToggleFollow(serial.id, !following)}
              >
                {following ? '✓ On reading list' : '＋ Reading list'}
              </button>
            );
          })()}
      </div>

      {cast.length > 0 && (
        <section className="serial-section" aria-label="Cast">
          <h2 className="serial-section-title">Cast</h2>
          <ul className="serial-cast">
            {cast.map((character) => (
              <li key={character.id} className="serial-cast-row">
                <span className="serial-cast-name">
                  {character.name}
                  {character.nameRomaji && (
                    <span className="serial-cast-romaji">
                      {' '}
                      {character.nameRomaji}
                    </span>
                  )}
                </span>
                <span className="serial-cast-meta">
                  {character.traits.join(' · ')}
                </span>
                <span className="serial-cast-description">
                  {character.personality}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="serial-section" aria-label="Episodes">
        <h2 className="serial-section-title">Episodes</h2>
        {episodes.length === 0 ? (
          <p className="empty-note">No pieces yet — this serial is still warming up.</p>
        ) : (
          <ol className="serial-episodes">
            {episodes.map((piece, index) => {
              const progress = state.pieces[piece.id];
              const pct = Math.round((progress?.progress ?? 0) * 100);
              const status = progress?.completed
                ? 'read'
                : pct > 1
                  ? 'progress'
                  : 'new';
              return (
              <li key={piece.id} className={`serial-episode is-${status}`}>
                <button
                  type="button"
                  className="serial-episode-main"
                  aria-label={`Read ${piece.title} (${formatPieceDate(piece.date)}, ${readStateLabel(state, piece)})`}
                  onClick={() => onOpen(piece.id)}
                >
                  <span className="serial-episode-number" aria-hidden="true">
                    {status === 'read' ? '✓' : index + 1}
                  </span>
                  <span className="serial-episode-text">
                    <span className="serial-episode-title">{piece.title}</span>
                    <span className="serial-episode-meta">
                      <LevelLabel piece={piece} /> {formatPieceDate(piece.date)}
                      {piece.series ? ` · ${piece.series}` : ''}
                    </span>
                    {status === 'progress' && (
                      <span className="serial-episode-progress" aria-hidden="true">
                        <span style={{ width: `${pct}%` }} />
                      </span>
                    )}
                  </span>
                  <span className={`serial-episode-status is-${status}`}>
                    {status === 'read'
                      ? '✓ Read'
                      : status === 'progress'
                        ? `${pct}%`
                        : 'New'}
                  </span>
                </button>
              </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}

/* ---------------- Reader ---------------- */

const ASSISTANCE_LABELS: { id: AssistanceLevel; label: string; ja: string }[] = [
  { id: 'independent', label: 'Independent', ja: '自力' },
  { id: 'light', label: 'Light', ja: '少し' },
  { id: 'guided', label: 'Guided', ja: 'ガイド' },
];

type UpdateState = (fn: (prev: LearnerState) => LearnerState) => void;

/* Settings controls shared by the reader dock and the home settings
   sheet, so both surfaces edit the same persisted state. */

function AssistancePresetControl({
  state,
  update,
  onBeforeSelect,
}: {
  state: LearnerState;
  update: UpdateState;
  /** Reader passes this to capture its scroll anchor before heights change. */
  onBeforeSelect?: () => void;
}) {
  return (
    <div className="segmented assistance-segmented" role="group" aria-label="Assistance level">
      {ASSISTANCE_LABELS.map(({ id, label, ja }) => (
        <button
          key={id}
          type="button"
          className={state.assistance.level === id ? 'segment active' : 'segment'}
          aria-pressed={state.assistance.level === id}
          onClick={() => {
            onBeforeSelect?.();
            update((prev) => ({
              ...prev,
              assistance: { level: id, ...ASSISTANCE_PRESETS[id] },
            }));
          }}
        >
          <span className="segment-ja">{ja}</span>
          {label}
        </button>
      ))}
    </div>
  );
}

function AssistanceToggles({
  state,
  update,
}: {
  state: LearnerState;
  update: UpdateState;
}) {
  const settings = state.assistance;
  const toggle = (key: 'furigana' | 'romaji' | 'translation' | 'chunked') =>
    update((prev) => ({
      ...prev,
      assistance: { ...prev.assistance, [key]: !prev.assistance[key] },
    }));
  const options = [
    ['furigana', 'ふりがな'],
    ['romaji', 'Romaji'],
    ['translation', '訳'],
    ['chunked', 'Chunks'],
  ] as const;
  const chunkAutoTranslation = state.chunkAutoTranslation ?? true;
  return (
    <>
      <div className="dock-row">
        {options.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={settings[key] ? 'dock-toggle active' : 'dock-toggle'}
            aria-pressed={settings[key]}
            onClick={() => toggle(key)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="dock-row">
        <button
          type="button"
          className={chunkAutoTranslation ? 'dock-toggle active' : 'dock-toggle'}
          aria-pressed={chunkAutoTranslation}
          aria-label="Chunking a sentence also shows its translation; unchunking hides both"
          title="Chunking a sentence also shows its translation"
          onClick={() =>
            update((prev) => ({
              ...prev,
              chunkAutoTranslation: !(prev.chunkAutoTranslation ?? true),
            }))
          }
        >
          区切り＋訳 Chunks bring translation
        </button>
      </div>
    </>
  );
}

function ColorModeControl({
  state,
  update,
}: {
  state: LearnerState;
  update: UpdateState;
}) {
  return (
    <div className="segmented color-mode-segmented" role="group" aria-label="Colour mode">
      {(
        [
          ['auto', '自動 Auto'],
          ['light', '明るい Light'],
          ['dark', '暗い Dark'],
        ] as [ColorMode, string][]
      ).map(([mode, label]) => (
        <button
          key={mode}
          type="button"
          className={`segment${(state.colorMode ?? 'auto') === mode ? ' active' : ''}`}
          aria-pressed={(state.colorMode ?? 'auto') === mode}
          onClick={() => update((prev) => ({ ...prev, colorMode: mode }))}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function ReaderThemeControl({
  state,
  update,
}: {
  state: LearnerState;
  update: UpdateState;
}) {
  return (
    <label className="dock-theme">
      <span className="dock-theme-dot" aria-hidden="true" />
      <select
        className="dock-theme-select"
        aria-label="Reader theme"
        title="Reader theme"
        value={state.readerTheme ?? 'follow-serial'}
        onChange={(e) =>
          update((prev) => ({
            ...prev,
            readerTheme: e.target.value as ReaderTheme,
          }))
        }
      >
        <option value="follow-serial">Follow serial</option>
        <option value="mogumogu">Mogumogu warm</option>
        {SERIALS.map((serial) => (
          <option key={serial.id} value={serial.id}>
            {serial.labelJa} {serial.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ---------------- End-of-piece reflection quiz ----------------
 * Three questions in the おわり footer: reading and meaning as
 * self-grade reveals (word with no furigana, tap to reveal, Got it /
 * Didn't), plus the piece's authored gist question as multiple
 * choice. Reflection, not
 * assessment — instant feedback, skip anytime, no score or streak,
 * and answers change nothing in learner state. Words prefer ones
 * bubbled/looked up this session, else piece vocabulary the learner
 * hasn't marked Familiar/Mastered. */

interface ReflectionQuestion {
  kind: 'reading' | 'meaning' | 'gist';
  eyebrow: string;
  prompt: React.ReactNode;
  /** Self-grade reveal text (reading/meaning questions). */
  reveal?: string;
  /** Multiple-choice options (gist question only). */
  options?: string[];
  answerIndex?: number;
  /** Shown after answering (or in the results line when missed). */
  feedback: string;
  /** Short label for the results line, e.g. "映画館 is えいがかん". */
  missedLabel: string;
  /** Vocab id for reading/meaning questions (furigana-hide prompt). */
  entryId?: string;
}

/** Deterministic hash so option order is stable across re-renders
 * but the correct answer isn't always in the same slot. */
function quizHash(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
}

function quizShuffled<T>(items: T[], seed: string): T[] {
  const out = [...items];
  let state = quizHash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) {
    state = (state * 1103515245 + 12345) >>> 0;
    const j = state % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const HAS_KANJI = /[一-鿿]/;

/** How many times each vocab id appears in the piece (tokens, not
 * sentences). Quiz and hide-furigana dedupe by vocab id — one
 * decision applies to every occurrence — and show ×N when >1. */
function pieceVocabCounts(piece: Piece): Map<string, number> {
  const counts = new Map<string, number>();
  for (const sentence of piece.sentences)
    for (const token of sentence.tokens)
      if (token.vocabId) counts.set(token.vocabId, (counts.get(token.vocabId) ?? 0) + 1);
  return counts;
}

function buildReflectionQuiz(
  piece: Piece,
  lookedUpIds: string[],
  words: LearnerState['words'],
): ReflectionQuestion[] {
  const pieceIds = pieceVocabIds(piece);
  const counts = pieceVocabCounts(piece);
  const countBadge = (entry: VocabEntry) =>
    (counts.get(entry.id) ?? 1) > 1 ? (
      <span className="reflection-quiz-count">×{counts.get(entry.id)} in this piece</span>
    ) : null;
  const entries = pieceIds
    .map((id) => VOCAB[id])
    .filter((entry): entry is VocabEntry => Boolean(entry) && entry.kind !== 'name');
  if (entries.length === 0) return [];

  // Prefer words looked up this session (in tap order), then words not
  // yet Familiar/Mastered, then the rest. Stable within each tier.
  const lookedUp = lookedUpIds
    .map((id) => entries.find((entry) => entry.id === id))
    .filter((entry): entry is VocabEntry => Boolean(entry));
  const rest = entries.filter((entry) => !lookedUp.some((e) => e.id === entry.id));
  const shaky = rest.filter((entry) => {
    const level = words[entry.id]?.level;
    return level !== 'familiar' && level !== 'mastered';
  });
  const solid = rest.filter((entry) => !shaky.some((e) => e.id === entry.id));
  const pool = [...lookedUp, ...quizShuffled(shaky, `${piece.id}:shaky`), ...solid];

  const questions: ReflectionQuestion[] = [];

  // Reading recall: a kanji word, no furigana — recall it, reveal,
  // self-grade. The anti-cheating check.
  const readingEntry =
    pool.find((entry) => HAS_KANJI.test(entry.word)) ?? pool[0];
  if (readingEntry) {
    questions.push({
      kind: 'reading',
      eyebrow: '読み方 · Reading',
      prompt: (
        <>
          How do you read <strong lang="ja">{readingEntry.word}</strong>?{' '}
          {countBadge(readingEntry)}
        </>
      ),
      reveal: `${readingEntry.reading} (${readingEntry.romaji}) — ${readingEntry.meaning}`,
      feedback: `${readingEntry.word} is ${readingEntry.reading} (${readingEntry.romaji}) — ${readingEntry.meaning}.`,
      missedLabel: `${readingEntry.word} is ${readingEntry.reading}`,
      entryId: readingEntry.id,
    });
  }

  // Meaning recall: a different word when the piece allows it, also
  // shown with no furigana — reveal gives reading + meaning.
  const meaningEntry =
    pool.find((entry) => entry.id !== readingEntry?.id && HAS_KANJI.test(entry.word)) ??
    pool.find((entry) => entry.id !== readingEntry?.id) ??
    readingEntry;
  if (meaningEntry) {
    questions.push({
      kind: 'meaning',
      eyebrow: '意味 · Meaning',
      prompt: (
        <>
          What does <strong lang="ja">{meaningEntry.word}</strong> mean?{' '}
          {countBadge(meaningEntry)}
        </>
      ),
      reveal: `${meaningEntry.reading} (${meaningEntry.romaji}) — ${meaningEntry.meaning}`,
      feedback: `${meaningEntry.word}（${meaningEntry.reading}） — ${meaningEntry.meaning}.`,
      missedLabel: `${meaningEntry.word} means “${meaningEntry.meaning}”`,
      entryId: meaningEntry.id,
    });
  }

  // Gist: authored per piece (what actually happened).
  if (piece.quiz) {
    const options = quizShuffled(
      [...piece.quiz.options],
      `${piece.id}:gist-options`,
    );
    const correct = piece.quiz.options[piece.quiz.answerIndex];
    questions.push({
      kind: 'gist',
      eyebrow: '内容 · What happened',
      prompt: piece.quiz.question,
      options,
      answerIndex: options.indexOf(correct),
      feedback: piece.quiz.explanation ?? correct,
      missedLabel: correct,
    });
  }

  return questions;
}

function ReflectionQuiz({
  piece,
  lookedUpIds,
  words,
  onMarkFamiliar,
}: {
  piece: Piece;
  lookedUpIds: string[];
  words: LearnerState['words'];
  /** Set these vocab ids to Familiar (furigana fades for them). */
  onMarkFamiliar: (vocabIds: string[]) => void;
}) {
  // Questions build on Start, not mount: the footer mounts with the
  // reader, before any word is bubbled, and looked-up words should be
  // preferred. Once started the set is frozen for this piece (keyed by
  // piece id at the call site).
  const [questions, setQuestions] = useState<ReflectionQuestion[] | null>(null);
  const [step, setStep] = useState(0);
  // Per question: gist option index, self-grade 'got'/'missed', or
  // 'skipped'.
  const [answers, setAnswers] = useState<(number | 'got' | 'missed' | 'skipped')[]>([]);
  // Self-grade questions: answer revealed for the current step.
  const [revealed, setRevealed] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Furigana-hide prompt at the result: chip selection, dismissal, and
  // the confirmed word names (snapshotted, since confirming updates
  // familiarity and the candidates would otherwise vanish).
  const [hideSelection, setHideSelection] = useState<Set<string> | null>(null);
  const [hideDismissed, setHideDismissed] = useState(false);
  const [hideConfirmed, setHideConfirmed] = useState<string[] | null>(null);

  if (dismissed) return null;

  if (questions === null) {
    return (
      <section className="reflection-quiz" aria-label="Reflection quiz">
        <div className="reflection-quiz-head">
          <p className="reflection-quiz-title">振り返り · Quick reflection</p>
          <button
            type="button"
            className="reflection-quiz-dismiss"
            onClick={() => setDismissed(true)}
          >
            Skip quiz
          </button>
        </div>
        <p className="reflection-quiz-intro">
          Three questions: recall a reading and a meaning (reveal, then
          grade yourself), and what happened. No score — just a moment to
          notice what stuck.
        </p>
        <button
          type="button"
          className="reflection-quiz-next reflection-quiz-start"
          onClick={() => setQuestions(buildReflectionQuiz(piece, lookedUpIds, words))}
        >
          Start reflection
        </button>
      </section>
    );
  }

  if (questions.length === 0) return null;

  const done = step >= questions.length;
  const question = questions[Math.min(step, questions.length - 1)];
  const chosen = answers[step];

  const choose = (answer: number | 'got' | 'missed') => {
    if (chosen !== undefined) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[step] = answer;
      return next;
    });
  };
  const advance = () => {
    setRevealed(false);
    setStep((s) => s + 1);
  };
  const skip = () => {
    setAnswers((prev) => {
      const next = [...prev];
      next[step] = 'skipped';
      return next;
    });
    setRevealed(false);
    setStep((s) => s + 1);
  };
  const restart = () => {
    setAnswers([]);
    setStep(0);
    setRevealed(false);
    setHideSelection(null);
    setHideDismissed(false);
    setHideConfirmed(null);
  };

  const missed = questions.filter(
    (q, i) =>
      answers[i] === 'missed' ||
      (typeof answers[i] === 'number' && answers[i] !== q.answerIndex),
  );
  const answered = answers.filter(
    (a) => typeof a === 'number' || a === 'got' || a === 'missed',
  ).length;

  // Furigana-hide candidates: only the word whose reading was just
  // recalled correctly without furigana. Not looking a word up proves
  // the furigana worked, not that the kanji is known — and a correct
  // meaning answer (reading shown in the prompt) proves nothing about
  // the reading either — so no other words are offered blindly.
  const correctReadingIds = questions
    .filter(
      (q, i) => q.kind === 'reading' && q.entryId && answers[i] === 'got',
    )
    .map((q) => q.entryId as string);
  const vocabCounts = pieceVocabCounts(piece);
  const hideCandidates = [...new Set(correctReadingIds)]
    .map((id) => VOCAB[id])
    .filter(
      (entry): entry is VocabEntry =>
        Boolean(entry) &&
        entry.kind !== 'name' &&
        HAS_KANJI.test(entry.word) &&
        words[entry.id]?.level !== 'familiar' &&
        words[entry.id]?.level !== 'mastered',
    );
  const selectedHide =
    hideSelection ?? new Set(hideCandidates.map((e) => e.id));

  return (
    <section className="reflection-quiz" aria-label="Reflection quiz">
      <div className="reflection-quiz-head">
        <p className="reflection-quiz-title">振り返り · Quick reflection</p>
        {!done && (
          <button
            type="button"
            className="reflection-quiz-dismiss"
            onClick={() => setDismissed(true)}
          >
            Skip quiz
          </button>
        )}
      </div>

      {done ? (
        <div className="reflection-quiz-result">
          <p className="reflection-quiz-result-line" role="status">
            {answered === 0
              ? 'No worries — reflection skipped. The story was the point.'
              : missed.length === 0
                ? 'All of it landed. Nice reading.'
                : `Good reflection. The ones that slipped: ${missed
                    .map((q) => q.missedLabel)
                    .join(' · ')}.`}
          </p>
          {hideConfirmed ? (
            <p className="reflection-quiz-hide-done" role="status">
              Furigana will fade for {hideConfirmed.join('、')}. You can change
              familiarity anytime in the word sheet.
            </p>
          ) : (
            !hideDismissed &&
            hideCandidates.length > 0 && (
              <div className="reflection-quiz-hide">
                <p className="reflection-quiz-hide-prompt">
                  Hide furigana for this one? You graded its reading
                  "Got it" with no furigana shown — confirming marks it
                  Familiar.
                </p>
                <div className="reflection-quiz-chips">
                  {hideCandidates.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className={`reflection-quiz-chip${
                        selectedHide.has(entry.id) ? ' selected' : ''
                      }`}
                      aria-pressed={selectedHide.has(entry.id)}
                      onClick={() =>
                        setHideSelection(() => {
                          const next = new Set(selectedHide);
                          if (next.has(entry.id)) next.delete(entry.id);
                          else next.add(entry.id);
                          return next;
                        })
                      }
                    >
                      <span lang="ja">{entry.word}</span>
                      <span className="reflection-quiz-chip-reading" lang="ja">
                        {entry.reading}
                      </span>
                      {(vocabCounts.get(entry.id) ?? 1) > 1 && (
                        <span className="reflection-quiz-chip-count">
                          ×{vocabCounts.get(entry.id)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="reflection-quiz-hide-actions">
                  <button
                    type="button"
                    className="reflection-quiz-next"
                    disabled={selectedHide.size === 0}
                    onClick={() => {
                      const ids = hideCandidates
                        .filter((e) => selectedHide.has(e.id))
                        .map((e) => e.id);
                      onMarkFamiliar(ids);
                      setHideConfirmed(
                        hideCandidates
                          .filter((e) => selectedHide.has(e.id))
                          .map((e) => e.word),
                      );
                    }}
                  >
                    Hide furigana
                  </button>
                  <button
                    type="button"
                    className="reflection-quiz-skip"
                    onClick={() => setHideDismissed(true)}
                  >
                    Not now
                  </button>
                </div>
              </div>
            )
          )}
          <button type="button" className="reflection-quiz-again" onClick={restart}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="reflection-quiz-dots" aria-hidden="true">
            {questions.map((q, i) => (
              <span
                key={q.kind}
                className={`reflection-quiz-dot${i === step ? ' current' : ''}${
                  answers[i] !== undefined ? ' done' : ''
                }`}
              />
            ))}
          </div>
          <p className="reflection-quiz-eyebrow">{question.eyebrow}</p>
          <p className="reflection-quiz-prompt">{question.prompt}</p>
          {question.kind === 'gist' ? (
            <div className="reflection-quiz-options">
              {(question.options ?? []).map((option, index) => {
                const isChosen = chosen === index;
                const isCorrect = index === question.answerIndex;
                const answeredQ = chosen !== undefined;
                return (
                  <button
                    key={option}
                    type="button"
                    className={`reflection-quiz-option${
                      answeredQ && isCorrect ? ' correct' : ''
                    }${answeredQ && isChosen && !isCorrect ? ' wrong' : ''}`}
                    aria-pressed={isChosen}
                    disabled={answeredQ}
                    onClick={() => choose(index)}
                  >
                    <span>{option}</span>
                    {answeredQ && isCorrect && (
                      <span className="reflection-quiz-mark" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    {answeredQ && isChosen && !isCorrect && (
                      <span className="reflection-quiz-mark" aria-hidden="true">
                        ✕
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : !revealed ? (
            <button
              type="button"
              className="reflection-quiz-reveal"
              onClick={() => setRevealed(true)}
            >
              {question.kind === 'reading' ? 'Reveal reading' : 'Reveal meaning'}
            </button>
          ) : (
            <div className="reflection-quiz-revealed">
              <p className="reflection-quiz-reveal-text" role="status">
                {question.reveal}
              </p>
              {chosen === undefined && (
                <div className="reflection-quiz-grade">
                  <button
                    type="button"
                    className="reflection-quiz-grade-got"
                    onClick={() => choose('got')}
                  >
                    Got it
                  </button>
                  <button
                    type="button"
                    className="reflection-quiz-grade-missed"
                    onClick={() => choose('missed')}
                  >
                    Didn&rsquo;t
                  </button>
                </div>
              )}
            </div>
          )}
          {chosen !== undefined ? (
            <div className="reflection-quiz-feedback" role="status">
              <p>
                {chosen === 'got' || chosen === question.answerIndex
                  ? 'そう！ '
                  : '惜しい — '}
                {question.feedback}
              </p>
              <button
                type="button"
                className="reflection-quiz-next"
                onClick={advance}
              >
                {step === questions.length - 1 ? 'See reflection' : 'Next'}
              </button>
            </div>
          ) : (
            <button type="button" className="reflection-quiz-skip" onClick={skip}>
              Skip this one
            </button>
          )}
        </>
      )}
    </section>
  );
}

function Reader({
  piece,
  state,
  update,
  onBack,
  onWords,
  onHome,
  onOpenPiece,
  onOpenWord,
  onRecordWordEncounter,
  onOpenSentence,
  onOpenVoice,
}: {
  piece: Piece;
  state: LearnerState;
  update: (fn: (prev: LearnerState) => LearnerState) => void;
  onBack: () => void;
  onWords: () => void;
  onHome: () => void;
  onOpenPiece: (pieceId: string) => void;
  onOpenWord: (vocabId: string, piece: Piece, sentence: Sentence, token: Token) => void;
  onRecordWordEncounter: (vocabId: string, piece: Piece, sentence: Sentence) => void;
  onOpenSentence: (sentence: Sentence, index: number, focusPattern?: string) => void;
  onOpenVoice: () => void;
}) {
  const settings = state.assistance;
  const [scrollProgress, setScrollProgress] = useState(
    () => state.pieces[piece.id]?.progress ?? 0,
  );
  const [dockVisible, setDockVisible] = useState(true);
  const [dockCategory, setDockCategory] = useState<'reading' | 'sound' | 'theme' | null>(null);
  const dockCategoryRef = useRef(dockCategory);
  dockCategoryRef.current = dockCategory;
  // Per-sentence 訳 toggle: ids whose translation visibility flips against
  // the global translation setting (show when global is off, hide when on).
  const [translationOverrides, setTranslationOverrides] = useState<Set<string>>(new Set());
  // A global translation change resets the per-sentence flips, so the
  // global toggle always means what it says.
  const prevTranslationSetting = useRef(settings.translation);
  useEffect(() => {
    if (prevTranslationSetting.current !== settings.translation) {
      prevTranslationSetting.current = settings.translation;
      setTranslationOverrides(new Set());
    }
  }, [settings.translation]);
  // Per-sentence chunking (区切り): session-only, one hard sentence at a
  // time without switching the whole piece to Guided.
  const [chunkedSentences, setChunkedSentences] = useState<Set<string>>(new Set());
  // Word-tap action, cycled above the settings handle/dock and persisted:
  // bubble -> sheet -> furigana toggle. Furigana mode flips one
  // occurrence's furigana against the global/fade rule, session-only.
  const tapAction: TapAction = state.tapAction ?? 'bubble';
  const [furiganaOverrides, setFuriganaOverrides] = useState<Set<string>>(new Set());
  const [tapToast, setTapToast] = useState<{ text: string; key: number } | null>(null);
  const tapToastTimer = useRef<number | null>(null);
  const cycleTapAction = () => {
    const order: TapAction[] = ['bubble', 'sheet', 'furigana'];
    const next = order[(order.indexOf(tapAction) + 1) % order.length];
    setBubble(null);
    update((prev) => ({ ...prev, tapAction: next }));
    const label =
      next === 'bubble'
        ? '吹 Tap: Bubble 吹き出し'
        : next === 'sheet'
          ? '辞 Tap: Dictionary sheet'
          : 'あ Tap: Toggle furigana';
    setTapToast({ text: label, key: Date.now() });
    if (tapToastTimer.current) window.clearTimeout(tapToastTimer.current);
    tapToastTimer.current = window.setTimeout(() => setTapToast(null), 1600);
  };
  // Reading bubble: anchored to the exact token
  // occurrence tapped — sentence + token index identify it, anchorRect
  // is that fragment's viewport rect (午前, not the 二時 beside it).
  const [bubble, setBubble] = useState<{
    sentence: Sentence;
    token: Token;
    tokenIndex: number;
    anchorRect: { left: number; top: number; right: number; bottom: number };
  } | null>(null);
  // Words bubbled/looked up this session, in tap order — the
  // reflection quiz prefers these for its questions.
  const [lookedUpIds, setLookedUpIds] = useState<string[]>([]);
  const noteLookedUp = (vocabId: string) =>
    setLookedUpIds((prev) => (prev.includes(vocabId) ? prev : [...prev, vocabId]));
  // Tap elsewhere / scroll / resize / Escape dismisses the bubble. Word
  // taps are exempt here: they replace (or toggle off) the bubble via
  // handleWordTap on pointer-up, and the bubble itself opens the sheet.
  useEffect(() => {
    if (!bubble) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.reading-bubble, .token-word')) return;
      setBubble(null);
    };
    const dismiss = () => setBubble(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBubble(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('scroll', dismiss, { passive: true });
    window.addEventListener('resize', dismiss);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('scroll', dismiss);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('keydown', onKey);
    };
  }, [bubble]);

  const handleWordTap = (
    sentence: Sentence,
    token: Token,
    tokenIndex: number,
    anchorRect: { left: number; top: number; right: number; bottom: number },
  ) => {
    if (!token.vocabId) return;
    if (tapAction === 'furigana') {
      // Flip just this occurrence's furigana; no bubble, no sheet.
      onRecordWordEncounter(token.vocabId, piece, sentence);
      const key = `${sentence.id}:${tokenIndex}`;
      setFuriganaOverrides((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
      return;
    }
    if (bubble?.sentence.id === sentence.id && bubble.tokenIndex === tokenIndex) {
      setBubble(null);
      return;
    }
    // A bubble glance is meeting the word, same as opening its sheet.
    noteLookedUp(token.vocabId);
    onRecordWordEncounter(token.vocabId, piece, sentence);
    // Bubbling a furigana-hidden word may be curiosity, verification,
    // or a genuine refresher need. Count it silently for export; the
    // bubble's ふりがな toggle lets the learner decide what it meant.
    const level = state.words[token.vocabId]?.level;
    if (level === 'familiar' || level === 'mastered') {
      const vocabId = token.vocabId;
      update((prev) => {
        const existing = prev.words[vocabId];
        if (!existing) return prev;
        return {
          ...prev,
          words: {
            ...prev.words,
            [vocabId]: {
              ...existing,
              hiddenLookups: (existing.hiddenLookups ?? 0) + 1,
            },
          },
        };
      });
    }
    if (tapAction === 'sheet') {
      setBubble(null);
      onOpenWord(token.vocabId, piece, sentence, token);
      return;
    }
    setBubble({ sentence, token, tokenIndex, anchorRect });
  };
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const { voices, loaded: voicesLoaded } = useJapaneseVoices();
  const playToken = useRef(0);
  const controllerRef = useRef<PlaybackController | null>(null);
  const playingRef = useRef(false);
  useEffect(() => {
    playingRef.current = playingIndex !== null;
    if (playingIndex !== null) setDockVisible(true);
  }, [playingIndex]);
  const lastScrollY = useRef(0);
  const saveTimer = useRef<number | null>(null);
  const endRef = useRef<HTMLElement | null>(null);
  // While resetting, ignore scroll saves: the jump back to the top would
  // otherwise re-record the bottom position and re-complete the piece.
  const resettingRef = useRef(false);
  const [confirmReset, setConfirmReset] = useState(false);
  // Scroll anchor for assistance preset changes: sentence heights change
  // a lot between Independent/Light/Guided, so remember the topmost
  // visible sentence and its viewport offset, then restore it after the
  // new layout so the reader doesn't lose their place.
  const scrollAnchorRef = useRef<{ id: string; top: number } | null>(null);
  // Timestamp until which scroll events are our own anchor restore, not
  // the reader scrolling away — those must not collapse the dock panel.
  const suppressDockHideUntilRef = useRef(0);
  const captureScrollAnchor = () => {
    for (const sentence of piece.sentences) {
      const el = document.getElementById(`sentence-${sentence.id}`);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        scrollAnchorRef.current = { id: sentence.id, top: rect.top };
        return;
      }
    }
    scrollAnchorRef.current = null;
  };
  useLayoutEffect(() => {
    const anchor = scrollAnchorRef.current;
    if (!anchor) return;
    scrollAnchorRef.current = null;
    const el = document.getElementById(`sentence-${anchor.id}`);
    if (!el) return;
    const delta = el.getBoundingClientRect().top - anchor.top;
    if (Math.abs(delta) > 0.5) {
      suppressDockHideUntilRef.current = performance.now() + 250;
      window.scrollBy({ top: delta, behavior: 'instant' });
    }
  }, [settings.level, settings.furigana, settings.romaji, settings.translation, settings.chunked]);

  const serial = serialOf(piece);
  const serialPieces = PIECES.filter((p) => p.serial === piece.serial).sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
  const nextPiece = serialPieces[serialPieces.findIndex((p) => p.id === piece.id) + 1];
  const pieceCompleted = state.pieces[piece.id]?.completed ?? false;

  const audioSource = audioSourceOf(state);
  const voicevoxSelection = voicevoxSelectionOf(state);
  const castVoices = castVoicesOf(state);
  // Read through a ref inside playback queues so changing a character's
  // voice takes effect on the next line, even mid-passage.
  const castVoicesRef = useRef(castVoices);
  castVoicesRef.current = castVoices;
  // VOICEVOX files need no device voice; device source does.
  const audioAvailable = audioSource === 'voicevox' || (ttsSupported() && voices.length > 0);

  // Restore reading position.
  useEffect(() => {
    const saved = state.pieces[piece.id]?.scrollY ?? 0;
    const raf = requestAnimationFrame(() => window.scrollTo({ top: saved }));
    lastScrollY.current = saved;
    return () => cancelAnimationFrame(raf);
    // Only on mount for this piece.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [piece.id]);

  // Track scroll progress + persist position (throttled); dock hides on scroll down.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      setScrollProgress(progress);
      // Scrolling away (down) collapses any open dock panel and hides
      // the dock; reopening from the handle shows just the categories.
      // Distance is cumulative from the highest point reached since the
      // dock was shown (lastScrollY is that base, not the last event —
      // gradual scrolls fire many small events). Preset switches restore
      // scroll programmatically; that scroll is suppressed so comparing
      // levels keeps the panel open, and it re-bases the distance.
      if (performance.now() <= suppressDockHideUntilRef.current || y < lastScrollY.current) {
        lastScrollY.current = y;
      } else if (!playingRef.current && y > lastScrollY.current + 24 && y > 160) {
        setDockCategory(null);
        setDockVisible(false);
        lastScrollY.current = y;
      }
      // No auto-show on scroll up / reaching the top: once hidden, only
      // tapping the settings handle (always visible) reveals the dock.
      if (resettingRef.current) return;
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        update((prev) => {
          const existing = prev.pieces[piece.id];
          if (!existing) return prev;
          return {
            ...prev,
            pieces: {
              ...prev.pieces,
              [piece.id]: {
                ...existing,
                scrollY: y,
                progress: Math.max(existing.progress, progress),
                completed: existing.completed || progress > 0.92,
                lastReadAt: Date.now(),
              },
            },
          };
        });
      }, 350);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [piece.id, update]);

  // Approximate reading time while the reader is open and visible.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      update((prev) => {
        const existing = prev.pieces[piece.id];
        if (!existing) return prev;
        return {
          ...prev,
          pieces: {
            ...prev.pieces,
            [piece.id]: { ...existing, seconds: existing.seconds + 5 },
          },
        };
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [piece.id, update]);

  // Reaching the end footer marks the piece read, even if the scroll
  // ratio never quite crossed the completion threshold (short pieces,
  // tall viewports).
  useEffect(() => {
    const el = endRef.current;
    if (!el || pieceCompleted) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || resettingRef.current) return;
        update((prev) => {
          const existing = prev.pieces[piece.id];
          if (!existing || existing.completed) return prev;
          return {
            ...prev,
            pieces: {
              ...prev.pieces,
              [piece.id]: { ...existing, progress: 1, completed: true, lastReadAt: Date.now() },
            },
          };
        });
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [piece.id, pieceCompleted, update]);

  // Sentence encounters (grammar + words): distinct sentences actually
  // reached in the reader, deduped by sentence id in persisted state —
  // leaving, returning, and re-reading the same sentence never
  // recounts, while sentences in a new piece do. Exposure only:
  // reaching a sentence doesn't mean its grammar was noticed, and a
  // word read past is Encountered by default — manual marking only
  // moves words up, this never downgrades a higher familiarity.
  useEffect(() => {
    const sentenceById = new Map(piece.sentences.map((s) => [s.id, s]));
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => (entry.target as HTMLElement).dataset.sentenceId)
          .filter((id): id is string => Boolean(id));
        if (reached.length === 0) return;
        update((prev) => {
          let changed = false;
          const nextGrammar = { ...(prev.grammarEncounters ?? {}) };
          const nextWordSentences = { ...(prev.wordEncounters ?? {}) };
          let nextWords = prev.words;
          const now = Date.now();
          for (const sentenceId of reached) {
            const sentence = sentenceById.get(sentenceId);
            if (!sentence) continue;
            for (const note of sentence.grammar ?? []) {
              const existing = nextGrammar[note.pattern] ?? [];
              if (!existing.includes(sentenceId)) {
                nextGrammar[note.pattern] = [...existing, sentenceId];
                changed = true;
              }
            }
            const vocabIds = [
              ...new Set(
                sentence.tokens
                  .map((token) => token.vocabId)
                  .filter((id): id is string => Boolean(id)),
              ),
            ];
            for (const vocabId of vocabIds) {
              const seenSentences = nextWordSentences[vocabId] ?? [];
              const existing = nextWords[vocabId];
              const already =
                seenSentences.includes(sentenceId) ||
                (existing?.encounters.some((e) => e.sentenceId === sentenceId) ?? false);
              if (already && existing) continue;
              nextWordSentences[vocabId] = already
                ? seenSentences
                : [...seenSentences, sentenceId];
              if (nextWords === prev.words) nextWords = { ...prev.words };
              nextWords[vocabId] = {
                ...(existing?.hiddenLookups
                  ? { hiddenLookups: existing.hiddenLookups }
                  : {}),
                level: existing?.level ?? 'encountered',
                encounters: already
                  ? (existing?.encounters ?? [])
                  : [
                      ...(existing?.encounters ?? []),
                      {
                        pieceId: piece.id,
                        sentenceId,
                        context: sentenceText(sentence),
                        at: now,
                      },
                    ].slice(-20),
                lastSeenAt: now,
              };
              changed = true;
            }
          }
          return changed
            ? {
                ...prev,
                grammarEncounters: nextGrammar,
                wordEncounters: nextWordSentences,
                words: nextWords,
              }
            : prev;
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px -8% 0px' },
    );
    for (const sentence of piece.sentences) {
      const el = document.getElementById(`sentence-${sentence.id}`);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [piece, update]);

  const backToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const resetProgress = () => {
    setConfirmReset(false);
    resettingRef.current = true;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    update((prev) => {
      const existing = prev.pieces[piece.id];
      if (!existing) return prev;
      return {
        ...prev,
        pieces: {
          ...prev.pieces,
          [piece.id]: {
            ...existing,
            progress: 0,
            scrollY: 0,
            lastSentenceIndex: 0,
            completed: false,
          },
        },
      };
    });
    setScrollProgress(0);
    lastScrollY.current = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.setTimeout(() => {
      resettingRef.current = false;
    }, 400);
  };

  const stopPlayback = useCallback(() => {
    playToken.current += 1;
    controllerRef.current?.stop();
    controllerRef.current = null;
    stopSpeaking();
    setPlayingIndex(null);
    setPaused(false);
  }, []);

  useEffect(() => stopPlayback, [stopPlayback]);

  const playFrom = useCallback(
    (index: number) => {
      if (!audioAvailable) return;
      const token = ++playToken.current;
      controllerRef.current?.stop();
      stopSpeaking();
      setPaused(false);
      const speakAt = (i: number) => {
        if (playToken.current !== token) return;
        if (i >= piece.sentences.length) {
          controllerRef.current = null;
          setPlayingIndex(null);
          return;
        }
        setPlayingIndex(i);
        document
          .getElementById(`sentence-${piece.sentences[i].id}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        controllerRef.current = playSentenceAudio(piece.sentences[i], {
          source: audioSource,
          voicevoxSelection,
          castVoices: castVoicesRef.current,
          rate: state.speechRate,
          deviceVoiceURI: state.speechVoiceURI,
          onEnd: () => speakAt(i + 1),
        });
        // Preload the next line while this one plays, so dialogue flows
        // line to line without a fetch gap between speakers.
        const next = piece.sentences[i + 1];
        if (next) preloadSentenceAudio(next, audioSource, voicevoxSelection, castVoicesRef.current);
      };
      speakAt(index);
    },
    [audioAvailable, audioSource, voicevoxSelection, piece, state.speechRate, state.speechVoiceURI],
  );

  const playSentence = useCallback(
    (sentence: Sentence, index: number) => {
      if (!audioAvailable) return;
      const token = ++playToken.current;
      controllerRef.current?.stop();
      stopSpeaking();
      setPaused(false);
      setPlayingIndex(index);
      controllerRef.current = playSentenceAudio(sentence, {
        source: audioSource,
        voicevoxSelection,
        castVoices: castVoicesRef.current,
        rate: state.speechRate,
        deviceVoiceURI: state.speechVoiceURI,
        onEnd: () => {
          if (playToken.current === token) {
            controllerRef.current = null;
            setPlayingIndex(null);
          }
        },
      });
    },
    [audioAvailable, audioSource, voicevoxSelection, state.speechRate, state.speechVoiceURI],
  );

  const cycleRate = () => {
    const rates = [0.7, 0.85, 1];
    const next = rates[(rates.indexOf(state.speechRate) + 1) % rates.length] ?? 0.85;
    update((prev) => ({ ...prev, speechRate: next }));
  };

  const toggleInSet = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    key: string,
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Per-sentence 区切り: with chunkAutoTranslation on (default),
  // chunking also shows that sentence's translation (English in the
  // chunks) and unchunking hides both. Translation visibility is
  // global XOR override, so forcing it on/off means setting the
  // override to match/mismatch the global setting. Setting off:
  // the two toggles stay independent.
  const toggleSentenceChunks = (sentenceId: string) => {
    const chunking = !chunkedSentences.has(sentenceId);
    toggleInSet(setChunkedSentences, sentenceId);
    if (!(state.chunkAutoTranslation ?? true)) return;
    setTranslationOverrides((prev) => {
      const next = new Set(prev);
      const overrideFor = (show: boolean) => show !== settings.translation;
      if (overrideFor(chunking)) next.add(sentenceId);
      else next.delete(sentenceId);
      return next;
    });
  };

  return (
    <main className="page reader reader-themed" style={readerThemeStyle(state, piece)}>
      <header className="reader-header">
        <button
          type="button"
          className="icon-button"
          onClick={onBack}
          aria-label="Back to library"
          title="Back to library"
        >
          <Icon name="back" />
        </button>
        <div className="reader-header-title">
          <p className="reader-title-ja">{piece.title}</p>
          <p className="reader-title-meta">
            {piece.series ? `${piece.series} · ` : ''}
            {Math.round(scrollProgress * 100)}% read
          </p>
        </div>
        <button
          type="button"
          className="icon-nav-button"
          onClick={onWords}
          aria-label="Words and progress"
          title="Words & progress"
        >
          <Icon name="book" />
        </button>
        <span className="reader-progress" aria-hidden="true">
          <span style={{ width: `${scrollProgress * 100}%` }} />
        </span>
      </header>

      <article className="reading-column">
        <h1 className="reading-title">{piece.title}</h1>
        <p className="reading-subtitle">{piece.titleRomaji}</p>
        <p className="reading-intro">{piece.description}</p>
        <p className="reading-cast">
          登場人物 · Cast: {castForPiece(piece).map((c) => c.name).join(' · ')}
          <span className="reading-cast-hint"> — voices in voice settings</span>
        </p>
        {audioSource === 'device' && ttsSupported() && voicesLoaded && voices.length === 0 && (
          <div className="audio-note">
            <p>
              No Japanese voice was found on this device, so device-voice playback is
              unavailable here. VOICEVOX voices in voice settings work without one.
            </p>
            <VoiceDownloadGuidance />
            <button type="button" className="audio-note-button" onClick={onOpenVoice}>
              Voice settings
            </button>
          </div>
        )}
        {audioSource === 'device' && !ttsSupported() && (
          <p className="audio-note">
            This browser does not support speech playback. VOICEVOX voices in voice
            settings still work; reading works fully without audio either way.
          </p>
        )}

        {piece.sentences.map((sentence, index) => {
          const showTranslation =
            settings.translation !== translationOverrides.has(sentence.id);
          const sentenceChunked = settings.chunked || chunkedSentences.has(sentence.id);
          return (
            <section
              key={sentence.id}
              id={`sentence-${sentence.id}`}
              data-sentence-id={sentence.id}
              className={`sentence-block${playingIndex === index ? ' playing' : ''}`}
            >
              {sentence.speaker && <p className="speaker">{sentence.speaker}</p>}
              <SentenceText
                sentence={sentence}
                furigana={settings.furigana}
                chunked={sentenceChunked}
                showChunkRomaji={settings.romaji}
                showChunkMeaning={showTranslation}
                state={state}
                highlightedTokenIndex={
                  bubble?.sentence.id === sentence.id ? bubble.tokenIndex : undefined
                }
                furiganaOverrides={furiganaOverrides}
                onOpenWord={(token, tokenIndex, anchorRect) =>
                  handleWordTap(sentence, token, tokenIndex, anchorRect)
                }
              />
              {settings.romaji && !sentenceChunked && (
                <p className="sentence-romaji">{sentence.romaji}</p>
              )}
              {/* Chunked sentences move romaji (when the Romaji toggle is
                  on) and, when translation is on for that sentence, English
                  into the chunks, so neither full-sentence line duplicates
                  them underneath. */}
              {showTranslation && !sentenceChunked && (
                <p className="sentence-translation">{sentence.translation}</p>
              )}
              <div className="sentence-actions">
                <button
                  type="button"
                  className={`sentence-action translation-icon${showTranslation ? ' active' : ''}`}
                  aria-pressed={showTranslation}
                  aria-label="Translation"
                  title="Translation"
                  onClick={() => toggleInSet(setTranslationOverrides, sentence.id)}
                >
                  <ruby aria-hidden="true">
                    訳<rt>やく</rt>
                  </ruby>
                </button>
                {!settings.chunked && (
                  <button
                    type="button"
                    className={`sentence-action${chunkedSentences.has(sentence.id) ? ' active' : ''}`}
                    aria-pressed={chunkedSentences.has(sentence.id)}
                    aria-label="Chunk this sentence into phrases"
                    onClick={() => toggleSentenceChunks(sentence.id)}
                  >
                    区切り Chunks
                  </button>
                )}
                <button
                  type="button"
                  className="sentence-action"
                  onClick={() => onOpenSentence(sentence, index)}
                  aria-label={
                    state.notes?.sentences[sentence.id]
                      ? 'Explain this sentence (has your note)'
                      : undefined
                  }
                >
                  解説 Explain
                  {state.notes?.sentences[sentence.id] && (
                    <span className="note-dot" aria-hidden="true" />
                  )}
                </button>
                <span className="sentence-listen">
                  <ListenIconButton
                    label="Listen to this sentence"
                    disabled={!audioAvailable}
                    playing={playingIndex === index}
                    onClick={() =>
                      playingIndex === index ? stopPlayback() : playSentence(sentence, index)
                    }
                  />
                </span>
              </div>
            </section>
          );
        })}

        <footer className="reading-end" ref={endRef}>
          <p className="reading-end-mark">— おわり —</p>
          <ReflectionQuiz
            key={piece.id}
            piece={piece}
            lookedUpIds={lookedUpIds}
            words={state.words}
            onMarkFamiliar={(vocabIds) =>
              update((prev) => {
                const nextWords = { ...prev.words };
                for (const vocabId of vocabIds) {
                  const existing = nextWords[vocabId];
                  // Seed an encounter context if the word was never
                  // recorded (jumped straight to the footer), so a
                  // Familiar word still shows where it was met.
                  const firstSentence = piece.sentences.find((sentence) =>
                    sentence.tokens.some((token) => token.vocabId === vocabId),
                  );
                  nextWords[vocabId] = {
                    level: 'familiar',
                    encounters:
                      existing && existing.encounters.length > 0
                        ? existing.encounters
                        : firstSentence
                          ? [
                              {
                                pieceId: piece.id,
                                sentenceId: firstSentence.id,
                                context: sentenceText(firstSentence),
                                at: Date.now(),
                              },
                            ]
                          : [],
                    lastSeenAt: existing?.lastSeenAt ?? Date.now(),
                  };
                }
                return { ...prev, words: nextWords };
              })
            }
          />
          {nextPiece ? (
            <button
              type="button"
              className="primary-button reading-end-next"
              onClick={() => onOpenPiece(nextPiece.id)}
            >
              <span className="reading-end-next-label">
                次の話 · Next in {serial?.labelJa ?? 'this serial'}
              </span>
              <span className="reading-end-next-title">{nextPiece.title}</span>
            </button>
          ) : (
            <>
              <p className="reading-end-coming">次の話は仕込み中 · Next piece is in the oven</p>
              <button type="button" className="primary-button" onClick={onHome}>
                Back home
              </button>
            </>
          )}
          <button type="button" className="ghost-button" onClick={onWords}>
            See words &amp; progress
          </button>
          <div className="reading-end-row">
            <button type="button" className="ghost-button" onClick={backToTop}>
              ↑ Back to top
            </button>
            <button type="button" className="ghost-button" onClick={onBack}>
              Back to library
            </button>
          </div>
          <button type="button" className="reading-end-reset" onClick={() => setConfirmReset(true)}>
            Reset reading progress for this piece
          </button>
        </footer>
      </article>

      {confirmReset && (
        <ConfirmDialog
          title={`Reset reading progress for 「${piece.title}」?`}
          body="Only this piece's progress, read state, and scroll position are cleared — word familiarity, encounters, notes, and grammar counts are kept."
          confirmLabel="Reset progress"
          onCancel={() => setConfirmReset(false)}
          onConfirm={resetProgress}
        />
      )}

      {bubble && (
        <ReadingBubble
          key={`${bubble.sentence.id}:${bubble.tokenIndex}`}
          token={bubble.token}
          grammarNotes={grammarForToken(bubble.sentence, bubble.token)}
          anchorRect={bubble.anchorRect}
          level={
            bubble.token.vocabId
              ? state.words[bubble.token.vocabId]?.level
              : undefined
          }
          onOpen={() => {
            const { sentence, token } = bubble;
            setBubble(null);
            if (token.vocabId) onOpenWord(token.vocabId, piece, sentence, token);
          }}
          onOpenGrammar={(pattern) => {
            const { sentence } = bubble;
            setBubble(null);
            onOpenSentence(sentence, piece.sentences.indexOf(sentence), pattern);
          }}
          onToggleFurigana={(furiganaOn) => {
            const vocabId = bubble.token.vocabId;
            if (!vocabId) return;
            // The bubble toggle is the familiarity fade, directly:
            // furigana on = Recognized, off = Familiar. The reader
            // re-renders from state, so the word updates immediately
            // while the bubble stays open. hiddenLookups is preserved
            // as a silent export signal.
            update((prev) => {
              const existing = prev.words[vocabId];
              return {
                ...prev,
                words: {
                  ...prev.words,
                  [vocabId]: {
                    ...(existing ?? { encounters: [], lastSeenAt: Date.now() }),
                    level: furiganaOn ? 'recognized' : 'familiar',
                  },
                },
              };
            });
          }}
        />
      )}

      {tapToast && (
        <div key={tapToast.key} className="tap-action-toast" role="status" aria-live="polite">
          {tapToast.text}
        </div>
      )}
      {!dockVisible && (
        <button
          type="button"
          className="tap-action-cycle floating"
          onClick={cycleTapAction}
          aria-label={`Word tap action: ${tapAction}. Tap to cycle: bubble, dictionary sheet, toggle furigana`}
          title="Word tap action"
        >
          <span lang="ja" aria-hidden="true">
            {tapAction === 'bubble' ? '吹' : tapAction === 'sheet' ? '辞' : 'あ'}
          </span>
        </button>
      )}
      {!dockVisible && (
        <button
          type="button"
          className="dock-handle"
          onClick={() => { lastScrollY.current = window.scrollY; setDockCategory(null); setDockVisible(true); }}
          aria-label="Show reading controls"
          title="Reading controls"
        >
          <Icon name="controls" size={22} />
        </button>
      )}
      <div className={`dock${dockVisible ? '' : ' dock-hidden'}`}>
        <button
          key="tap-action"
          type="button"
          className="tap-action-cycle in-dock"
          onClick={cycleTapAction}
          aria-label={`Word tap action: ${tapAction}. Tap to cycle: bubble, dictionary sheet, toggle furigana`}
          title="Word tap action"
        >
          <span lang="ja" aria-hidden="true">
            {tapAction === 'bubble' ? '吹' : tapAction === 'sheet' ? '辞' : 'あ'}
          </span>
        </button>
        <div className="dock-categories" role="group" aria-label="Reading settings">
          <button
            key="reading"
            type="button"
            className={dockCategory === 'reading' ? 'dock-category active' : 'dock-category'}
            aria-expanded={dockCategory === 'reading'}
            aria-controls="dock-panel-reading"
            onClick={() => { lastScrollY.current = window.scrollY; setDockCategory(dockCategory === 'reading' ? null : 'reading'); }}
          >
            <span className="dock-category-ja">読み方</span> Reading
          </button>
          <button
            key="sound"
            type="button"
            className={dockCategory === 'sound' ? 'dock-category active' : 'dock-category'}
            aria-expanded={dockCategory === 'sound'}
            aria-controls="dock-panel-sound"
            onClick={() => { lastScrollY.current = window.scrollY; setDockCategory(dockCategory === 'sound' ? null : 'sound'); }}
          >
            <span className="dock-category-ja">音</span> Sound
          </button>
          <button
            key="theme"
            type="button"
            className={dockCategory === 'theme' ? 'dock-category active' : 'dock-category'}
            aria-expanded={dockCategory === 'theme'}
            aria-controls="dock-panel-theme"
            onClick={() => { lastScrollY.current = window.scrollY; setDockCategory(dockCategory === 'theme' ? null : 'theme'); }}
          >
            <span className="dock-category-ja">色</span> Theme
          </button>
        </div>
        {dockCategory === 'reading' && (
          <div className="dock-panel" id="dock-panel-reading">
            <AssistanceToggles state={state} update={update} />
            <AssistancePresetControl
              state={state}
              update={update}
              onBeforeSelect={captureScrollAnchor}
            />
          </div>
        )}
        {dockCategory === 'sound' && (
          <div className="dock-panel" id="dock-panel-sound">
            <div className="dock-row">
            {playingIndex === null ? (
              <button
                type="button"
                className="dock-toggle play"
                disabled={!audioAvailable}
                aria-label="Play whole passage"
                title={audioAvailable ? 'Play whole passage' : 'No Japanese voice available'}
                onClick={() => playFrom(0)}
              >
                <Icon name="play" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="dock-toggle play"
                  aria-label={paused ? 'Resume playback' : 'Pause playback'}
                  title={paused ? 'Resume' : 'Pause'}
                  onClick={() => {
                    if (paused) {
                      controllerRef.current?.resume();
                      setPaused(false);
                    } else {
                      controllerRef.current?.pause();
                      setPaused(true);
                    }
                  }}
                >
                  <Icon name={paused ? 'play' : 'pause'} />
                </button>
                <button
                  type="button"
                  className="dock-toggle"
                  onClick={stopPlayback}
                  aria-label="Stop playback"
                  title="Stop"
                >
                  <Icon name="stop" />
                </button>
              </>
            )}
            <button
              type="button"
              className="dock-toggle"
              onClick={cycleRate}
              aria-label="Playback speed"
              title="Playback speed"
            >
              Speed {state.speechRate}×
            </button>
            <button
              type="button"
              className="dock-toggle"
              onClick={onOpenVoice}
              aria-label="Choose Japanese voice"
              title="Choose Japanese voice"
            >
              <Icon name="voice" /> Voice settings
            </button>
            </div>
          </div>
        )}
        {dockCategory === 'theme' && (
          <div className="dock-panel" id="dock-panel-theme">
            <ColorModeControl state={state} update={update} />
            <div className="dock-row">
              <ReaderThemeControl state={state} update={update} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

/**
 * Character range of a grammar note's anchor phrase in the sentence text,
 * or null when unanchored/not found. Anchors are exact substrings.
 */
function anchorRange(sentence: Sentence, note: GrammarNote): [number, number] | null {
  if (!note.anchor) return null;
  const text = sentenceText(sentence);
  const at = text.indexOf(note.anchor);
  return at === -1 ? null : [at, at + note.anchor.length];
}

/**
 * Grammar notes anchored on a given token of a sentence. An anchor is a
 * phrase and may span several tokens (あるはずだ = ある + はず + だ);
 * the note attaches to the last vocabulary token the anchor overlaps —
 * the head morpheme the construction hangs on (はず for 〜はずだ, 前
 * for 〜前に, 中 for 写真の中では) — so it shows in that word's sheet
 * only, not duplicated on every word in the phrase. Anchors overlapping
 * no vocabulary token surface in the sentence sheet only.
 */
function grammarForToken(sentence: Sentence, token: Token): GrammarNote[] {
  let pos = 0;
  const ranges = sentence.tokens.map((t) => {
    const range: [number, number] = [pos, pos + t.surface.length];
    pos += t.surface.length;
    return { token: t, range };
  });
  let tapped = ranges.find((r) => r.token === token);
  if (!tapped) {
    // Token object not from this sentence (defensive): first surface match.
    tapped = ranges.find((r) => r.token.surface === token.surface);
    if (!tapped) return [];
  }
  return (sentence.grammar ?? []).filter((note) => {
    const anchor = anchorRange(sentence, note);
    if (!anchor) return false;
    const head = ranges
      .filter(
        (r) => r.token.vocabId && anchor[0] < r.range[1] && r.range[0] < anchor[1],
      )
      .at(-1);
    return head === tapped;
  });
}

/**
 * One-line gloss for a grammar note in the reading bubble: the
 * specific instance (what the phrase means in this sentence). The
 * general pattern rule lives one tap away in the sentence sheet,
 * where instance and rule show in that order.
 */
function grammarGloss(note: GrammarNote): string {
  return note.instance;
}

/**
 * The form a grammar pattern actually takes in this sentence, when it
 * differs from the dictionary-form pattern name: 〜がする met as
 * 香りがした shows 〜がする（がした）, so the inflected する is visible
 * instead of looking like a different construction. Derived from the
 * note's anchor surface: strip the pattern to its core (〜, sense tags,
 * [slot] placeholders, ／・alternatives, (ら) expansion), and when the
 * anchor doesn't already end with that core, take the anchor tail from
 * the longest core prefix it contains （がする → が… in がした; する's
 * stem changes す→し, so one shared character can be enough).
 * Discontinuous patterns (〜しか〜ない) and placeholder patterns
 * ([plain-form verb] + noun) get no derived form — the anchor beside
 * the pattern in the sheets carries those.
 */
function grammarActualForm(note: GrammarNote): string | null {
  const anchor = note.anchor?.replace(/[？?]$/, '');
  if (!anchor || note.pattern.slice(1).includes('〜')) return null;
  const cores: string[] = [];
  for (const alt of note.pattern.split(/[／・]/)) {
    const core = alt
      .replace(/^〜/, '')
      .replace(/[？?]$/, '')
      .replace(/\s*\([^)]*\)$/, '')
      .replace(/\[[^\]]*\]/g, '')
      .trim();
    if (!core || /[A-Za-z+]/.test(core)) continue;
    if (core.includes('(ら)')) {
      cores.push(core.replace('(ら)', 'ら'), core.replace('(ら)', ''));
    } else {
      cores.push(core);
    }
  }
  if (cores.length === 0 || cores.some((core) => anchor.endsWith(core))) {
    return null;
  }
  let best: { prefix: number; actual: string } | null = null;
  for (const core of cores) {
    if (core.length < 2) continue;
    for (let len = core.length; len >= 1; len--) {
      const prefix = core.slice(0, len);
      // Last occurrence: the construction sits at the anchor's tail,
      // not on a matching character inside the lexical material.
      const at = anchor.lastIndexOf(prefix);
      if (at === -1) continue;
      const actual = anchor.slice(at);
      if (actual.length < 2 || actual.length > core.length + 4) break;
      if (!best || len > best.prefix) best = { prefix: len, actual };
      break;
    }
  }
  return best?.actual ?? null;
}

/** Pattern name plus its actual form here, e.g. 〜がする（がした）. */
function grammarPatternLabel(note: GrammarNote): string {
  const actual = grammarActualForm(note);
  return actual ? `${note.pattern}（${actual}）` : note.pattern;
}

/**
 * Reading bubble: a small bubble anchored to the exact token
 * tapped — reading + short meaning at a glance, tap for the full word
 * sheet, a compact ふりがな toggle for the familiarity fade, and —
 * when grammar anchors on this word — a 文 gloss line under the
 * meaning that opens the sentence sheet at that note. The
 * bubble opens below the word by default (above only near the bottom
 * of the viewport), is clamped to the viewport edges, and the caret
 * offsets to keep pointing at the word (午前, not the 二時 beside it).
 */
function ReadingBubble({
  token,
  grammarNotes,
  anchorRect,
  level,
  onOpen,
  onOpenGrammar,
  onToggleFurigana,
}: {
  token: Token;
  /** Grammar anchored on this exact token occurrence (usually 0 or 1). */
  grammarNotes: GrammarNote[];
  anchorRect: { left: number; top: number; right: number; bottom: number };
  level?: Familiarity;
  onOpen: () => void;
  /** Open the sentence sheet at this grammar note. */
  onOpenGrammar: (pattern: string) => void;
  /** Set the familiarity fade directly: on = Recognized, off = Familiar. */
  onToggleFurigana: (furiganaOn: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    caretLeft: number;
    placement: 'above' | 'below';
  } | null>(null);
  const entry = token.vocabId ? VOCAB[token.vocabId] : undefined;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // offsetWidth/Height, not the rect: the entrance animation's
    // transform would shrink the measured size and break edge clamping.
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const margin = 12;
    const gap = 10;
    // Toggling furigana changes the anchored word's height and shifts
    // the sentence, so re-measure that exact occurrence (the fragment
    // nearest the original tap centre, for wrapped tokens) instead of
    // trusting the rect captured when the bubble opened.
    const originalCenter = (anchorRect.left + anchorRect.right) / 2;
    const anchorEl = document.querySelector('.token-word.bubble-anchor');
    const fragments = anchorEl ? [...anchorEl.getClientRects()] : [];
    const liveRect =
      fragments.sort(
        (a, b) =>
          Math.abs((a.left + a.right) / 2 - originalCenter) -
          Math.abs((b.left + b.right) / 2 - originalCenter),
      )[0] ?? anchorRect;
    const anchorCenter = (liveRect.left + liveRect.right) / 2;
    const left = Math.min(
      Math.max(anchorCenter - width / 2, margin),
      Math.max(margin, window.innerWidth - width - margin),
    );
    // Below the tapped word by default, so the bubble never covers
    // the line being read; flip above only when it would not fit
    // between the word and the bottom of the viewport.
    const fitsBelow =
      liveRect.bottom + gap + height + margin <= window.innerHeight;
    const fitsAbove = liveRect.top >= height + gap + margin;
    const placement = fitsBelow
      ? 'below'
      : fitsAbove
        ? 'above'
        : // Neither side fits whole (very tall bubble): take the
          // roomier side and clamp into the viewport below.
          window.innerHeight - liveRect.bottom >= liveRect.top
          ? 'below'
          : 'above';
    const rawTop =
      placement === 'above' ? liveRect.top - height - gap : liveRect.bottom + gap;
    const top = Math.min(
      Math.max(rawTop, margin),
      Math.max(margin, window.innerHeight - height - margin),
    );
    const caretLeft = Math.min(Math.max(anchorCenter - left, 18), width - 18);
    setPos({ left, top, caretLeft, placement });
    // Level flips move the anchored word; reposition against it.
  }, [anchorRect, level]);

  if (!entry) return null;
  const reading = token.reading ?? entry.reading;
  const romaji = token.romaji ?? entry.romaji;
  const meaning = token.contextMeaning ?? entry.meaning;
  // Only when the met surface differs from the dictionary form
  // (笑っていた → 笑う); dictionary-form words and nouns stay as-is.
  const conjugation = conjugationOf(token.surface, entry);
  // The toggle reflects the familiarity fade itself: Familiar and
  // Mastered words have furigana off; Encountered/Recognized (or a
  // word with no mark yet) have it on.
  const furiganaOn = level !== 'familiar' && level !== 'mastered';
  return (
    <div
      ref={ref}
      className={`reading-bubble${pos ? ` bubble-${pos.placement}` : ''}`}
      style={
        pos
          ? { left: pos.left, top: pos.top }
          : { left: 0, top: 0, visibility: 'hidden' }
      }
    >
      <button
        type="button"
        className="reading-bubble-open"
        aria-label={`${token.surface} — ${reading}, ${meaning}${conjugation ? `. ${conjugation.dictionaryForm}, ${conjugation.form}` : ''}. Tap for word details`}
        onClick={onOpen}
      >
        <span className="reading-bubble-main">
          <span className="reading-bubble-reading">{reading}</span>
          {romaji && <span className="reading-bubble-romaji">{romaji}</span>}
          {conjugation && (
            <span className="reading-bubble-conjugation">
              <span className="reading-bubble-derivation">
                {conjugation.dictionaryForm}
                <span className="reading-bubble-dict-reading">
                  （{entry.reading}）
                </span>
                <span className="reading-bubble-arrow"> → </span>
                {conjugation.ending ? (
                  <>
                    {conjugation.stem}
                    <span className="reading-bubble-ending">
                      +{conjugation.ending}
                    </span>
                  </>
                ) : (
                  token.surface
                )}
              </span>
              <span className="reading-bubble-form">{conjugation.form}</span>
            </span>
          )}
          <span className="reading-bubble-meaning">{meaning}</span>
        </span>
        <span className="reading-bubble-more" aria-hidden="true">
          ›
        </span>
      </button>
      {grammarNotes.map((note) => (
        <button
          key={note.pattern}
          type="button"
          className="reading-bubble-grammar"
          aria-label={`Grammar ${grammarPatternLabel(note)}: ${grammarGloss(note)}. Tap for the full grammar note`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onOpenGrammar(note.pattern);
          }}
        >
          <span className="reading-bubble-grammar-mark" lang="ja" aria-hidden="true">
            文
          </span>
          <span className="reading-bubble-grammar-text">
            <strong lang="ja">{grammarPatternLabel(note)}</strong> {grammarGloss(note)}
          </span>
          <span className="reading-bubble-grammar-more" aria-hidden="true">
            ›
          </span>
        </button>
      ))}
      <button
        type="button"
        role="switch"
        aria-checked={furiganaOn}
        aria-label={`ふりがな Furigana for ${token.surface}: ${furiganaOn ? 'on (Recognized)' : 'off (Familiar)'}. Tap to turn ${furiganaOn ? 'off and mark Familiar' : 'on and mark Recognized'}`}
        className={`reading-bubble-furigana-toggle${furiganaOn ? ' on' : ' off'}`}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onToggleFurigana(!furiganaOn);
        }}
      >
        <span className="reading-bubble-a" lang="ja" aria-hidden="true">
          あ
        </span>
      </button>
      {pos && (
        <span
          className="reading-bubble-caret"
          style={{ left: pos.caretLeft }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

function SentenceText({
  sentence,
  furigana,
  chunked = false,
  showChunkRomaji = false,
  showChunkMeaning = false,
  state,
  highlightedTokenIndex,
  furiganaOverrides,
  onOpenWord,
}: {
  sentence: Sentence;
  furigana: boolean;
  /**
   * Guided/chunked view: phrases flow inline as wrapped groups instead
   * of one row per chunk. Romaji sits under each chunk only when the
   * Romaji toggle is on; English joins it only when translation is on
   * for this sentence. Words stay tappable inside their chunk; the sentence
   * sheet opens only via the 解説 Explain button, never by tapping
   * the sentence/chunk background.
   */
  chunked?: boolean;
  showChunkRomaji?: boolean;
  showChunkMeaning?: boolean;
  state: LearnerState;
  /** Token occurrence with the reading bubble open, if in this sentence. */
  highlightedTokenIndex?: number;
  /**
   * Occurrences (`sentenceId:tokenIndex`) whose furigana flips against
   * the global/fade rule — the furigana tap action, session-only.
   */
  furiganaOverrides?: Set<string>;
  onOpenWord: (
    token: Token,
    tokenIndex: number,
    anchorRect: { left: number; top: number; right: number; bottom: number },
  ) => void;
}) {

  const renderToken = (token: Token, key: string, tokenIndex: number) =>
    token.vocabId ? (
      <WordToken
        key={key}
        token={token}
        furigana={(() => {
          const base =
            furigana &&
            !(
              state.words[token.vocabId]?.level === 'familiar' ||
              state.words[token.vocabId]?.level === 'mastered'
            );
          return furiganaOverrides?.has(`${sentence.id}:${tokenIndex}`)
            ? !base
            : base;
        })()}
        level={state.words[token.vocabId]?.level}
        hasNote={Boolean(state.notes?.words[token.vocabId])}
        highlighted={highlightedTokenIndex === tokenIndex}
        onTap={(target, point) => {
          // Anchor to the exact fragment tapped: a token can wrap across
          // lines, and its union rect would point the bubble's caret at
          // the wrong place (between 午前 and 二時, say). Pick the client
          // rect containing the tap point; keyboard uses the first.
          const rects = [...target.getClientRects()];
          const rect =
            (point &&
              rects.find(
                (r) =>
                  point.x >= r.left - 2 &&
                  point.x <= r.right + 2 &&
                  point.y >= r.top - 2 &&
                  point.y <= r.bottom + 2,
              )) ||
            rects[0] ||
            target.getBoundingClientRect();
          onOpenWord(token, tokenIndex, {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
          });
        }}
      />
    ) : (
      <span key={key} className="token">
        <RubyToken token={token} furigana={furigana} />
      </span>
    );

  if (!chunked) {
    return (
      <p className="sentence-text">
        {sentence.tokens.map((token, i) => renderToken(token, String(i), i))}
      </p>
    );
  }

  // Partition tokens into chunks by character offset. Chunk boundaries
  // can fall inside a plain token (particles/punctuation spans like
  // "、れんはゆいの"), so plain tokens are split at the boundary;
  // vocabulary tokens never straddle one in the authored content.
  const groups: { chunk: Chunk; tokens: { token: Token; tokenIndex: number }[] }[] =
    sentence.chunks.map(
    (chunk) => ({ chunk, tokens: [] }),
  );
  const boundaries: number[] = [];
  let chunkEnd = 0;
  for (const chunk of sentence.chunks) {
    chunkEnd += chunk.jp.length;
    boundaries.push(chunkEnd);
  }
  let pos = 0;
  for (const [tokenIndex, token] of sentence.tokens.entries()) {
    let rest = token.surface;
    let restStart = pos;
    pos += token.surface.length;
    while (rest.length > 0) {
      const groupIndex = boundaries.findIndex((end) => restStart < end);
      const index = groupIndex === -1 ? groups.length - 1 : groupIndex;
      const room = boundaries[index] - restStart;
      const take = room > 0 ? Math.min(rest.length, room) : rest.length;
      const piece = rest.slice(0, take);
      groups[index].tokens.push({
        token:
          piece === token.surface ? token : { ...token, surface: piece, ruby: undefined },
        tokenIndex,
      });
      rest = rest.slice(take);
      restStart += take;
    }
  }

  return (
    <p className="sentence-text chunked">
      {groups.map(({ chunk, tokens }, i) => (
        <span key={i} className="inline-chunk">
          <span className="inline-chunk-jp" lang="ja">
            {tokens.map(({ token, tokenIndex }, j) =>
              renderToken(token, `${i}-${j}`, tokenIndex),
            )}
          </span>
          {(showChunkRomaji || showChunkMeaning) && (
            <span className="inline-chunk-meta">
              {showChunkRomaji && (
                <span className="inline-chunk-romaji">{chunk.romaji}</span>
              )}
              {showChunkMeaning && (
                <span className="inline-chunk-meaning">{chunk.meaning}</span>
              )}
            </span>
          )}
        </span>
      ))}
    </p>
  );
}

/* ---------------- Bottom sheets ---------------- */

let bodyScrollLockCount = 0;
let lockedScrollY = 0;
let bodyStylesBeforeScrollLock: {
  overflow: string;
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  paddingRight: string;
} | null = null;

/**
 * Lock the page behind a modal sheet. `overflow: hidden` alone is not
 * reliable for touch scrolling on iOS, so pin the body at the current
 * scroll offset and restore that exact offset when the last sheet closes.
 * Reference-counted so overlapping sheets cannot unlock the page early.
 */
function useBodyScrollLock() {
  useEffect(() => {
    const body = document.body;
    if (bodyScrollLockCount === 0) {
      lockedScrollY = window.scrollY;
      bodyStylesBeforeScrollLock = {
        overflow: body.style.overflow,
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        width: body.style.width,
        paddingRight: body.style.paddingRight,
      };
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = 'hidden';
      body.style.position = 'fixed';
      body.style.top = `-${lockedScrollY}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
      if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    }
    bodyScrollLockCount += 1;

    return () => {
      bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);
      if (bodyScrollLockCount > 0 || !bodyStylesBeforeScrollLock) return;
      const previous = bodyStylesBeforeScrollLock;
      bodyStylesBeforeScrollLock = null;
      body.style.overflow = previous.overflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.paddingRight = previous.paddingRight;
      // The page uses smooth scrolling; restoring must be instant or the
      // browser animates back toward the locked position from the top.
      window.scrollTo({ top: lockedScrollY, behavior: 'instant' });
    };
  }, []);
}

/**
 * In-app confirmation dialog. Native window.confirm can be permanently
 * suppressed by the browser ("prevent this page from creating additional
 * dialogs" / hide overlay), which silently blocks actions like resetting
 * reading progress — so confirmations render in the page instead.
 */
function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="confirm-backdrop" onClick={onCancel}>
      <div
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="confirm-title">{title}</h2>
        <p className="confirm-body">{body}</p>
        <div className="confirm-actions">
          <button
            type="button"
            ref={cancelRef}
            className="ghost-button confirm-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="primary-button confirm-confirm"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function SheetShell({
  title,
  onClose,
  header,
  headerActions,
  footer,
  themeStyle,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Reader theme vars (--reader-color) for sheets opened from a piece. */
  themeStyle?: React.CSSProperties;
  /** Optional sticky header (e.g. the phrase in the sentence sheet). */
  header?: React.ReactNode;
  /** Optional icon buttons shown in line with the close button. */
  headerActions?: React.ReactNode;
  /** Optional sticky footer pinned to the bottom of the sheet. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useBodyScrollLock();
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  } | null>(null);

  const endDrag = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = Math.max(0, event.clientY - drag.startY);
    dragRef.current = null;
    setDragging(false);
    setDragY(0);
    if (!cancelled && (distance >= 90 || (distance >= 32 && drag.velocityY >= 0.55))) {
      onClose();
    }
  };

  const dragHandlers = {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (
        (event.target as HTMLElement).closest(
          'button, a, input, textarea, select, [role="button"]',
        )
      ) {
        return;
      }
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        startY: event.clientY,
        lastY: event.clientY,
        lastTime: event.timeStamp,
        velocityY: 0,
      };
      setDragging(true);
      setDragY(0);
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const elapsed = Math.max(1, event.timeStamp - drag.lastTime);
      drag.velocityY = (event.clientY - drag.lastY) / elapsed;
      drag.lastY = event.clientY;
      drag.lastTime = event.timeStamp;
      setDragY(Math.max(0, event.clientY - drag.startY));
    },
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => endDrag(event),
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => endDrag(event, true),
  };

  const dragHandle = (
    <div className="sheet-drag-handle" aria-hidden="true" {...dragHandlers}>
      <div className="sheet-handle" />
    </div>
  );

  const closeButton = (
    <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">
      ×
    </button>
  );
  const actions = (
    <div className="sheet-header-actions">
      {headerActions}
      {closeButton}
    </div>
  );
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className={themeStyle ? 'sheet reader-themed' : 'sheet'}
        style={{
          ...themeStyle,
          transform: dragY ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? 'none' : 'transform 0.18s ease',
        }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        {header ? (
          <div className="sheet-sticky-header" {...dragHandlers}>
            {dragHandle}
            {actions}
            {header}
          </div>
        ) : (
          <>
            {dragHandle}
            {actions}
          </>
        )}
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-sticky-footer">{footer}</div>}
      </div>
    </div>
  );
}

/**
 * Interlinear chunk list for the sentence sheet's detailed breakdown:
 * Japanese first, then romaji and the English meaning directly beneath —
 * always visible, no tap-to-reveal. The reader's Guided view renders the
 * same chunks inline instead (see SentenceText).
 */
function ChunkList({ chunks, showRomaji }: { chunks: Chunk[]; showRomaji: boolean }) {
  return (
    <ol className="chunk-list" aria-label="Sentence in chunks">
      {chunks.map((chunk, i) => (
        <li key={i} className="chunk-item">
          <span className="chunk-jp" lang="ja">{chunk.jp}</span>
          <span className="chunk-meta">
            {showRomaji && <span className="chunk-romaji">{chunk.romaji}</span>}
            <span className="chunk-meaning">{chunk.meaning}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Custom SVG faces for the familiarity levels — the strained / thinking /
 * whistling / cool idea drawn in the app palette (warm-soft face, ink line,
 * accent/warm details) so they render identically everywhere instead of
 * depending on the platform emoji font. */
function FamiliarityIcon({ icon, size = 34 }: { icon: FamiliarityIconKey; size?: number }) {
  return (
    <svg
      className="familiarity-icon"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <circle className="fam-face" cx="16" cy="16" r="11.5" />
      {icon === 'strained' && (
        <>
          {/* angled brows, tight >< eyes, wavy mouth, sweat drop */}
          <path className="fam-line" d="M8.5 10.5 13 12.2" />
          <path className="fam-line" d="M23.5 10.5 19 12.2" />
          <path className="fam-line" d="M9 14.8 12.6 16.3 9 17.8" />
          <path className="fam-line" d="M23 14.8 19.4 16.3 23 17.8" />
          <path className="fam-line" d="M11 23q2.5-2.2 5 0t5 0" />
          <path
            className="fam-fill-accent"
            d="M26.8 2.2c0 0 2.6 3.6 2.6 5.7a2.6 2.6 0 1 1-5.2 0c0-2.1 2.6-5.7 2.6-5.7Z"
          />
        </>
      )}
      {icon === 'thinking' && (
        <>
          {/* one raised brow, eyes glancing up, hand at the chin */}
          <path className="fam-line" d="M8.5 10.2q2.6-1.7 5.2-.6" />
          <path className="fam-line" d="M18.6 11.2q2.4-.9 4.8.1" />
          <circle className="fam-fill-ink" cx="12.2" cy="13.6" r="1.45" />
          <circle className="fam-fill-ink" cx="21.2" cy="13.6" r="1.45" />
          <path className="fam-line" d="M12.4 21.8q2.4 1 4.8 0" />
          <circle className="fam-fist" cx="24.2" cy="25.2" r="3.3" />
          <path className="fam-line" d="M22.2 23.6q2 1.4 4.2.4" />
        </>
      )}
      {icon === 'whistling' && (
        <>
          {/* closed content eyes, o mouth, music note, warm cheeks */}
          <path className="fam-line" d="M8.4 14.2q3.1-3.1 6.2 0" />
          <path className="fam-line" d="M17.4 14.2q3.1-3.1 6.2 0" />
          <ellipse className="fam-cheek" cx="9.2" cy="19.2" rx="2.1" ry="1.3" />
          <ellipse className="fam-cheek" cx="22.8" cy="19.2" rx="2.1" ry="1.3" />
          <circle className="fam-line" cx="16" cy="21.6" r="2.15" />
          <path className="fam-line fam-note" d="M28.4 1.8v8.2" />
          <path className="fam-line fam-note" d="M28.4 1.8q3.2 1 3 4.4" />
          <ellipse
            className="fam-fill-accent"
            cx="26.2"
            cy="10.8"
            rx="2.25"
            ry="1.6"
            transform="rotate(-18 26.2 10.8)"
          />
        </>
      )}
      {icon === 'cool' && (
        <>
          {/* sunglasses with shine, confident smirk */}
          <path className="fam-line" d="M4.6 12.4h3.2M27.4 12.4h-3.2" />
          <rect className="fam-fill-ink" x="7" y="10.8" width="8.2" height="6.2" rx="2.6" />
          <rect className="fam-fill-ink" x="16.8" y="10.8" width="8.2" height="6.2" rx="2.6" />
          <path className="fam-line" d="M15.2 13q.8-.9 1.6 0" />
          <path className="fam-shine" d="M9.2 15.8l2.6-3.8M19 15.8l2.6-3.8" />
          <path className="fam-line" d="M11.8 21.8q5 3 8.8-.8" />
        </>
      )}
    </svg>
  );
}

/** Icon-only speaker button, sized and shaped like the sheet close button. */

/** Mochi sticker for a familiarity level, with the custom SVG face as
 * fallback while the binary sticker files are not yet uploaded to the
 * repo (they cannot ride along with source pushes). */
function FamiliaritySticker({
  level,
  size = 40,
}: {
  level: (typeof FAMILIARITY_LEVELS)[number];
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <FamiliarityIcon icon={level.icon} size={size} />;
  return (
    <img
      className="familiarity-sticker"
      src={`${import.meta.env.BASE_URL}${level.sticker}`}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

function ListenIconButton({
  label,
  disabled,
  playing,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  playing?: boolean;
  onClick: () => void;
}) {
  const effectiveLabel = playing ? label.replace(/^Listen( to)?/, 'Stop') : label;
  return (
    <button
      type="button"
      className={`sheet-icon-button listen-icon-button${playing ? ' playing' : ''}`}
      disabled={disabled}
      aria-label={effectiveLabel}
      aria-pressed={playing ? true : undefined}
      title={disabled ? 'No Japanese voice available on this device' : effectiveLabel}
      onClick={onClick}
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {playing ? (
          <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
        ) : (
          <>
            <path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" stroke="none" />
            <path d="M14.5 9.5a3.5 3.5 0 0 1 0 5" />
            <path d="M17 7a7 7 0 0 1 0 10" />
          </>
        )}
      </svg>
    </button>
  );
}

/**
 * Surface forms worth highlighting for a vocab entry, longest first:
 * the form as met in this sentence, dictionary form, the entry word,
 * common する conjugations, then the stem (見る → 見) as a fallback so
 * inflected occurrences in examples still get marked.
 */
function highlightCandidates(entry: VocabEntry, surface?: string): string[] {
  const forms: string[] = [];
  const add = (form?: string) => {
    if (form && !forms.includes(form)) forms.push(form);
  };
  add(surface);
  add(entry.dictionaryForm);
  add(entry.word);
  if (entry.word.endsWith('する')) {
    const base = entry.word.slice(0, -2);
    for (const ending of ['している', 'していた', 'しました', 'しない', 'しよう', 'した', 'して', 'します', 'する']) {
      add(base + ending);
    }
    add(base);
  } else if (
    entry.word.length > 1 &&
    /(verb|adjective)/.test(entry.partOfSpeech)
  ) {
    add(entry.word.slice(0, -1));
  }
  return forms.sort((a, b) => b.length - a.length);
}

/** Plain text with the longest matching candidate form highlighted. */
function HighlightedText({ text, candidates }: { text: string; candidates: string[] }) {
  const match = candidates.find((candidate) => candidate && text.includes(candidate));
  if (!match) return <>{text}</>;
  const parts = text.split(match);
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && <mark className="word-highlight">{match}</mark>}
        </span>
      ))}
    </>
  );
}

/**
 * Encounter sentence with the met word highlighted. Prefer the actual
 * annotated sentence so the exact token surface (e.g. 予約した for
 * 予約する) is marked; fall back to string matching for stale records.
 */
function EncounterContext({
  encounter,
  entry,
  candidates,
}: {
  encounter: WordEncounter;
  entry: VocabEntry;
  candidates: string[];
}) {
  const piece = PIECES.find((p) => p.id === encounter.pieceId);
  const sentence = piece?.sentences.find((s) => s.id === encounter.sentenceId);
  if (sentence && sentence.tokens.some((t) => t.vocabId === entry.id)) {
    return (
      <>
        {sentence.tokens.map((token, i) =>
          token.vocabId === entry.id ? (
            <mark key={i} className="word-highlight">
              {token.surface}
            </mark>
          ) : (
            <span key={i}>{token.surface}</span>
          ),
        )}
      </>
    );
  }
  return <HighlightedText text={encounter.context} candidates={candidates} />;
}

type UsagePart =
  | { kind: 'pattern'; pattern: string; gloss: string }
  | { kind: 'note'; text: string };

/**
 * Light presentation-only parse of usage text: segments of the form
 * "pattern = gloss" (separated by ';' or '. ') become pattern rows,
 * everything else stays as prose notes. Content is preserved verbatim.
 */
function parseUsage(usage: string): UsagePart[] {
  const parts: UsagePart[] = [];
  for (const rawSegment of usage.split(/(?<=[.;])\s+/)) {
    const segment = rawSegment.replace(/[.;]\s*$/, '').trim();
    if (!segment) continue;
    const eq = segment.indexOf(' = ');
    if (eq === -1) {
      parts.push({ kind: 'note', text: segment });
      continue;
    }
    let pattern = segment.slice(0, eq).trim();
    const gloss = segment.slice(eq + 3).trim();
    // "Softer than stating a fact: 〜気がする = …" — prose lead-in, then pattern.
    const colon = pattern.lastIndexOf(': ');
    if (colon !== -1) {
      const lead = pattern.slice(0, colon).trim();
      const rest = pattern.slice(colon + 2).trim();
      if (lead && lead !== 'Pattern' && /[〜\u3040-\u30ff\u4e00-\u9fff[]/.test(rest)) {
        parts.push({ kind: 'note', text: lead });
        pattern = rest;
      } else if (lead === 'Pattern') {
        pattern = rest;
      }
    }
    if (pattern.length > 64) {
      parts.push({ kind: 'note', text: segment });
    } else {
      parts.push({ kind: 'pattern', pattern, gloss });
    }
  }
  return parts;
}

function UsageText({ usage }: { usage: string }) {
  const parts = parseUsage(usage);
  if (!parts.some((part) => part.kind === 'pattern')) {
    return <p>{usage}</p>;
  }
  return (
    <div className="usage-list">
      {parts.map((part, i) =>
        part.kind === 'pattern' ? (
          <div key={i} className="usage-pattern-row">
            <span className="usage-pattern">{part.pattern}</span>
            <span className="usage-gloss">{part.gloss}</span>
          </div>
        ) : (
          <p key={i} className="usage-note">
            {part.text}
          </p>
        ),
      )}
    </div>
  );
}


/**
 * Personal note editor (word or sentence). Autosaves as you type
 * (debounced) and on blur; emptying the box deletes the note. Local
 * state is the source of truth while typing so the caret never fights
 * a parent re-render.
 */
function NoteEditor({
  initialNote,
  placeholder,
  onSave,
}: {
  initialNote?: string;
  placeholder: string;
  onSave: (note: string) => void;
}) {
  const [value, setValue] = useState(initialNote ?? '');
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | null>(null);
  const save = useCallback(
    (note: string) => {
      onSave(note);
      setSaved(true);
    },
    [onSave],
  );
  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );
  return (
    <div className="sheet-section note-section">
      <h3>
        My note{' '}
        {saved && value.trim() && (
          <span className="note-saved" role="status">
            saved
          </span>
        )}
      </h3>
      <textarea
        className="note-textarea"
        value={value}
        placeholder={placeholder}
        rows={3}
        aria-label="My note"
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          setSaved(false);
          if (timer.current) window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => save(next), 500);
        }}
        onBlur={() => {
          if (timer.current) window.clearTimeout(timer.current);
          save(value);
        }}
      />
      <p className="note-hint">
        Saved on this device and included in your exports and backup.
      </p>
    </div>
  );
}

/** First-run welcome + permanent "How it works" help. Same sheet both
 * ways; dismissing it marks onboarding done. */
function HelpSheet({ onClose }: { onClose: () => void }) {
  return (
    <SheetShell title="How Mogumogu works" onClose={onClose}>
      <div className="help-sheet">
        <p className="sheet-eyebrow">もぐもぐ · Mogumogu</p>
        <h2 className="help-title">A mochi a day.</h2>
        <p>
          Short original stories, conversations, and articles — a new piece most days,
          following recurring characters. Ten quiet minutes is enough. No account:
          your progress lives on this device.
        </p>

        <div className="sheet-section">
          <h3>今日のもち &amp; serials</h3>
          <p>
            The home screen's もちスケジュール (Mochi schedule) shows the
            week's pieces day by day — tap a day to preview its piece,
            or swipe sideways to change week.
            ゆいとれん follows two friends through ordinary days,
            午前二時のコンビニ is a quiet mystery at a convenience store,
            喫茶つき visits a small Kyoto café, and 読みもの holds
            articles and one-off pieces. Diary pieces appear now and
            then, after big moments. Tap a serial's
            chip to open its home page — cover, cast, and episodes in order.
            The もちの棚 (Mochi shelf) on home holds the serials on your
            reading list; add or remove one from its home page.
            Read today's, or start
            from the beginning and catch up — each piece stands on its own.
          </p>
        </div>

        <div className="sheet-section">
          <h3>Assistance that fades</h3>
          <p>
            The dock at the bottom of a piece has three settings — 読み方 Reading, 音 Sound, and 色 Theme. Reading switches between <strong>Independent</strong>{' '}
            (Japanese only), <strong>Light</strong> (furigana over kanji), and{' '}
            <strong>Guided</strong> (the sentence in inline phrase chunks, with
            romaji and meaning underneath — each follows its own toggle).
            Furigana, romaji, translation,
            and chunks also toggle individually, any time, mid-read. Use as much
            help as you need today; turn it down as reading gets easier.
            The reader's colours follow the piece's serial by default —
            change that under 色 Theme in the dock, where you can also pick light, dark, or follow your system （自動 Auto).
            The gear in the home header （設定 Settings) has the same
            theme and reading controls, plus voice, export, and backup.
          </p>
        </div>

        <div className="sheet-section">
          <h3>Tap anything</h3>
          <p>
            Tap an underlined <strong>word</strong> for its reading, meaning, how it's
            used, and grammar anchored on it. A tap shows a
            吹き出し Bubble — reading and meaning anchored to the word;
            tap the bubble for the full dictionary sheet. The round button
            beside the reading controls cycles what a word tap does:
            吹 Bubble, 辞 dictionary sheet directly, or あ toggle that
            word's furigana. When grammar
            anchors on the word, the bubble also shows a 文 gloss line —
            the pattern plus the form it takes here in brackets when
            that differs (〜がする（がした）) — tap it to open the
            sentence sheet at that grammar note. Its small
            ふりがな toggle is the familiarity fade for that word:
            on = Recognized, off = Familiar, applied immediately.
            <strong>解説 Explain</strong> under a sentence
            opens its sheet: the translation, a chunk-by-chunk breakdown, grammar
            notes, and occasionally a side note explaining why that sentence works
            the way it does. One hard sentence? <strong>区切り Chunks</strong> under it
            breaks just that sentence into phrases, without switching the whole
            piece to Guided — romaji sits under each phrase when the Romaji
            toggle is on, and English joins it when translation is on.
            Chunking a sentence brings its translation with it (unchunking
            hides both) unless you turn that off under 読み方 Reading. The <strong>訳（やく）</strong> button toggles
            the English translation for just that sentence, against the global setting. Both sheets have a{' '}
            <strong>My note</strong> box for your own words — a small dot marks words and
            sentences you've noted.
          </p>
        </div>

        <div className="sheet-section">
          <h3>How well do you know this word?</h3>
          <p>
            The four mochi in the word sheet's footer are your familiarity scale —
            sweating (just met it), thinking (figuring it out), whistling (got it,
            instantly), sunglasses (could use it yourself). Judge by the weaker of
            meaning and reading. Words in sentences you read are saved as
            Encountered automatically, tapped or not — marking only ever moves a
            word up. Familiar words lose their furigana, so the page gets
            cleaner as you improve. The ? box explains each level.
          </p>
          <div className="help-mochi-row" aria-hidden="true">
            {FAMILIARITY_LEVELS.map((level) => (
              <span key={level.id} className="help-mochi">
                <FamiliaritySticker level={level} size={44} />
                <span>{level.label}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="sheet-section">
          <h3>振り返り · Quick reflection</h3>
          <p>
            At the おわり footer, an optional three-question reflection:
            recall a reading and a meaning (word shown with no furigana —
            tap to reveal, then grade yourself Got it / Didn't), plus a
            multiple-choice question on what happened. Words you tapped are
            preferred. No score, no streak — skip any question, or the
            whole thing. If you grade the reading Got it, it offers
            to hide that word's furigana; confirming marks it Familiar.
            The other way too: the bubble's ふりがな toggle brings a
            Familiar word's furigana back (Recognized) whenever a
            glance turns out to be more than curiosity or verification.
          </p>
        </div>

        <div className="sheet-section">
          <h3>Listen</h3>
          <p>
            Every sentence has a listen button, and ▶ under 音 Sound in the dock plays the whole piece.
            Dialogue is cast — each character keeps their own voice across stories, with
            a calm narrator for narration. Change voices and speed in the voice settings.
          </p>
        </div>

        <div className="sheet-section">
          <h3>Words, progress &amp; backup</h3>
          <p>
            Words &amp; progress collects every word you've met, grammar encounter counts,
            and your notes. Export the wordlist to get new pieces calibrated to what
            you know, and download a backup file there too — restoring it on another
            device or browser brings everything with you.
          </p>
        </div>

        <button type="button" className="primary-button help-start" onClick={onClose}>
          Start reading
        </button>
      </div>
    </SheetShell>
  );
}

function WordSheet({
  sheet,
  state,
  onClose,
  onSetFamiliarity,
  onSetNote,
  onGrammarNoteOpen,
  onOpenSentenceGrammar,
}: {
  sheet: Extract<Sheet, { type: 'word' }>;
  state: LearnerState;
  onClose: () => void;
  onSetFamiliarity: (vocabId: string, level: Familiarity) => void;
  onSetNote: (note: string) => void;
  onGrammarNoteOpen: (pattern: string) => void;
  onOpenSentenceGrammar: (piece: Piece, sentence: Sentence, focusPattern: string) => void;
}) {
  const entry = VOCAB[sheet.vocabId];
  const { voices } = useJapaneseVoices();
  const voiceReady = voices.length > 0;
  const [playing, setPlaying] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  // Level explicitly picked in this sheet session. Opening a word
  // auto-records it as Encountered, so the caption keeps asking the
  // question until the user actually picks (or the word already has a
  // higher level from before).
  const [pickedLevel, setPickedLevel] = useState<Familiarity | null>(null);
  if (!entry) return null;
  const progress = state.words[entry.id];
  const dictionaryForm = entry.dictionaryForm ?? entry.word;
  const showDictionaryForm = sheet.surface && sheet.surface !== dictionaryForm;
  const candidates = highlightCandidates(entry, sheet.surface);
  const conjugation = sheet.surface ? conjugationOf(sheet.surface, entry) : null;
  const anchoredGrammar =
    sheet.sentence && sheet.token ? grammarForToken(sheet.sentence, sheet.token) : [];
  // Anchored notes are shown expanded here, so viewing them counts as
  // opening each note — once per word-sheet opening, not per render.
  const countedGrammarRef = useRef<string | null>(null);
  const anchoredPatterns = anchoredGrammar.map((note) => note.pattern).join('|');
  useEffect(() => {
    if (!anchoredPatterns) return;
    const key = `${sheet.vocabId}:${sheet.sentence?.id ?? ''}:${anchoredPatterns}`;
    if (countedGrammarRef.current === key) return;
    countedGrammarRef.current = key;
    for (const pattern of anchoredPatterns.split('|')) onGrammarNoteOpen(pattern);
  }, [anchoredPatterns, onGrammarNoteOpen, sheet.sentence?.id, sheet.vocabId]);

  return (
    <SheetShell
      themeStyle={readerThemeStyle(state, sheet.piece)}
      title={entry.word}
      onClose={onClose}
      headerActions={
        <ListenIconButton
          label="Listen"
          disabled={!ttsSupported() || !voiceReady}
          playing={playing}
          onClick={() => {
            if (playing) {
              stopSpeaking();
              setPlaying(false);
              return;
            }
            speak(entry.word, {
              rate: state.speechRate,
              voiceURI: state.speechVoiceURI,
              onStart: () => setPlaying(true),
              onEnd: () => setPlaying(false),
            });
          }}
        />
      }
      header={
        <div className="word-header">
          <div className="word-header-main">
            <p className="word-surface">{entry.word}</p>
            <p className="word-header-sub">
              <span className="word-reading">
                {entry.reading} · {entry.romaji}
              </span>
              <span className="word-header-sep" aria-hidden="true"> — </span>
              <span className="word-meaning">{entry.meaning}</span>
            </p>
          </div>
        </div>
      }
      footer={
        <div className="familiarity-footer">
          {guideOpen && (
            <div className="familiarity-footer-guide">
              <FamiliarityGuideContent />
            </div>
          )}
          <div className="familiarity-caption-row">
            <p className="familiarity-caption" aria-live="polite">
              {(() => {
                const shownId =
                  pickedLevel ??
                  (progress?.level && progress.level !== 'encountered'
                    ? progress.level
                    : null);
                const selected = FAMILIARITY_LEVELS.find(
                  (level) => level.id === shownId,
                );
                return selected
                  ? `${selected.label} — ${selected.shortHint}`
                  : 'How well do you know this word?';
              })()}
            </p>
          </div>
          <div className="familiarity-footer-row">
            <div
              className="familiarity-grid"
              role="group"
              aria-label="How well do you know this word?"
            >
              {FAMILIARITY_LEVELS.map((level) => {
                const { id, label, hint } = level;
                return (
                <button
                  key={id}
                  type="button"
                  className={`familiarity-option${progress?.level === id ? ' active' : ''}`}
                  aria-pressed={progress?.level === id}
                  aria-label={`${label} — ${hint}`}
                  title={`${label} — ${hint}`}
                  onClick={() => {
                    setPickedLevel(id);
                    onSetFamiliarity(entry.id, id);
                  }}
                >
                  <FamiliaritySticker level={level} size={40} />
                </button>
                );
              })}
              <button
                type="button"
                className="familiarity-guide-toggle"
                aria-expanded={guideOpen}
                aria-label="Which level should I pick?"
                title="Which level should I pick?"
                onClick={() => setGuideOpen((open) => !open)}
              >
                ?
              </button>
            </div>
          </div>
        </div>
      }
    >
      <p className="word-meta">
        <span className="meta-chip">{entry.partOfSpeech}</span>
        {entry.kind && <span className="meta-chip kind-chip">{entry.kind}</span>}
        {showDictionaryForm && (
          <span className="meta-chip">
            {sheet.surface} → dictionary form {dictionaryForm}
          </span>
        )}
      </p>

      {conjugation && sheet.surface && (
        <p className="conjugation-row">
          <span className="conjugation-label">Form</span>
          <span className="conjugation-form">{conjugation.form}</span>
          <span className="conjugation-split">
            {conjugation.ending ? (
              <>
                {conjugation.stem}
                <span className="conjugation-ending">+{conjugation.ending}</span>
              </>
            ) : (
              sheet.surface
            )}{' '}
            → {conjugation.dictionaryForm}
          </span>
        </p>
      )}

      {sheet.contextMeaning && (
        <div className="sheet-section highlight">
          <h3>In this sentence</h3>
          <p>{sheet.contextMeaning}</p>
          {sheet.contextSentence && (
            <p className="context-sentence">
              <HighlightedText text={sheet.contextSentence} candidates={candidates} />
            </p>
          )}
        </div>
      )}

      <div className="sheet-section">
        <h3>How it is used</h3>
        <UsageText usage={entry.usage} />
      </div>

      {entry.examples && entry.examples.length > 0 && (
        <div className="sheet-section">
          <h3>Example</h3>
          {entry.examples.map((example, i) => (
            <div key={i} className="example">
              <p className="example-jp">
                <HighlightedText text={example.jp} candidates={candidates} />
              </p>
              <p className="example-en">{example.en}</p>
            </div>
          ))}
        </div>
      )}

      {progress && progress.encounters.length > 0 && (
        <div className="sheet-section">
          <h3>Where you have met it</h3>
          <ul className="encounter-list">
            {[...progress.encounters].reverse().slice(0, 4).map((encounter, i) => {
              const piece = PIECES.find((p) => p.id === encounter.pieceId);
              return (
                <li key={i}>
                  <span className="encounter-context">
                    <EncounterContext
                      encounter={encounter}
                      entry={entry}
                      candidates={candidates}
                    />
                  </span>
                  {piece && <span className="encounter-piece">{piece.title}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <NoteEditor
        key={entry.id}
        initialNote={state.notes?.words[entry.id]}
        placeholder="e.g. how you'll remember it, or what still confuses you…"
        onSave={onSetNote}
      />
      {anchoredGrammar.length > 0 && (
        <div className="sheet-section">
          <h3>Grammar here</h3>
          {anchoredGrammar.map((note, i) => (
            <div key={i} className="grammar-note">
              <p className="grammar-pattern">
                {grammarPatternLabel(note)}
                {note.anchor && <span className="grammar-anchor"> · {note.anchor}</span>}
              </p>
              <p className="grammar-instance">{note.instance}</p>
              <p>{note.explanation}</p>
              {sheet.piece && sheet.sentence && (
                <button
                  type="button"
                  className="grammar-open-sentence"
                  onClick={() =>
                    onOpenSentenceGrammar(sheet.piece!, sheet.sentence!, note.pattern)
                  }
                >
                  Open in sentence
                </button>
              )}
              <GrammarCounts state={state} pattern={note.pattern} />
            </div>
          ))}
        </div>
      )}

    </SheetShell>
  );
}

/** Small honest counts for one grammar pattern: exposure + help. */
function GrammarCounts({ state, pattern }: { state: LearnerState; pattern: string }) {
  const encounters = state.grammarEncounters?.[pattern]?.length ?? 0;
  const noteOpens = state.grammarNoteOpens?.[pattern] ?? 0;
  return (
    <p className="grammar-counts">
      Seen in {encounters} {encounters === 1 ? 'sentence' : 'sentences'} · note
      opened {noteOpens}×
    </p>
  );
}

function SentenceSheet({
  sheet,
  state,
  onClose,
  onOpenWord,
  onSetNote,
  onGrammarNoteOpen,
}: {
  sheet: Extract<Sheet, { type: 'sentence' }>;
  state: LearnerState;
  onClose: () => void;
  onOpenWord: (vocabId: string, piece: Piece, sentence: Sentence, token: Token) => void;
  onSetNote: (note: string) => void;
  onGrammarNoteOpen: (pattern: string) => void;
}) {
  const { piece, sentence } = sheet;
  const { voices } = useJapaneseVoices();
  const audioSource = audioSourceOf(state);
  const voiceReady = audioSource === 'voicevox' || voices.length > 0;
  const sheetController = useRef<PlaybackController | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => sheetController.current?.stop(), []);
  const vocabTokens = sentence.tokens.filter((t) => t.vocabId);
  // Grammar notes in reading order (by where their anchor falls in the
  // sentence), collapsed into an accordion so a note-heavy sentence
  // stays scannable. First note open; a focused pattern opens instead.
  const sortedGrammar = [...(sentence.grammar ?? [])].sort((a, b) => {
    const ra = anchorRange(sentence, a);
    const rb = anchorRange(sentence, b);
    return (ra?.[0] ?? Number.MAX_SAFE_INTEGER) - (rb?.[0] ?? Number.MAX_SAFE_INTEGER);
  });
  const [openGrammar, setOpenGrammar] = useState<string | null>(
    sheet.focusPattern ?? sortedGrammar[0]?.pattern ?? null,
  );
  const focusRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (sheet.focusPattern && focusRef.current) {
      focusRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [sheet.focusPattern]);
  // The initially open note (first, or the focused pattern) counts as
  // opened once for this sheet; expanding another note counts too.
  const countedInitialGrammarRef = useRef(false);
  useEffect(() => {
    if (countedInitialGrammarRef.current) return;
    countedInitialGrammarRef.current = true;
    const initial = sheet.focusPattern ?? sortedGrammar[0]?.pattern;
    if (initial) onGrammarNoteOpen(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SheetShell
      themeStyle={readerThemeStyle(state, piece)}
      title="Sentence explanation"
      onClose={onClose}
      headerActions={
        <ListenIconButton
          label="Listen to this sentence"
          disabled={!voiceReady}
          playing={playing}
          onClick={() => {
            if (playing) {
              sheetController.current?.stop();
              sheetController.current = null;
              stopSpeaking();
              setPlaying(false);
              return;
            }
            sheetController.current?.stop();
            stopSpeaking();
            setPlaying(true);
            sheetController.current = playSentenceAudio(sentence, {
              source: audioSource,
              voicevoxSelection: voicevoxSelectionOf(state),
              castVoices: castVoicesOf(state),
              rate: state.speechRate,
              deviceVoiceURI: state.speechVoiceURI,
              onEnd: () => setPlaying(false),
            });
          }}
        />
      }
      header={
        <>
          <p className="sheet-eyebrow">Sentence {sheet.index + 1} · {piece.title}</p>
          <p className="sheet-sentence">
            {sentence.tokens.map((token, i) => (
              <span key={i}>
                <RubyToken token={token} furigana />
              </span>
            ))}
          </p>
        </>
      }
    >
      <p className="sentence-romaji">{sentence.romaji}</p>
      <p className="sheet-translation">{sentence.translation}</p>

      <div className="sheet-section">
        <h3>Chunk by chunk</h3>
        <ChunkList chunks={sentence.chunks} showRomaji />
      </div>

      {vocabTokens.length > 0 && (
        <div className="sheet-section">
          <h3>Vocabulary in this sentence</h3>
          <div className="vocab-chips">
            {vocabTokens.map((token, i) => {
              const entry = VOCAB[token.vocabId as string];
              if (!entry) return null;
              return (
                <button
                  key={i}
                  type="button"
                  className="vocab-chip"
                  onClick={() => onOpenWord(entry.id, piece, sentence, token)}
                >
                  <span className="vocab-chip-word">{token.surface}</span>
                  <span className="vocab-chip-meaning">
                    {token.contextMeaning ?? entry.meaning}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sortedGrammar.length > 0 && (
        <div className="sheet-section">
          <h3>Grammar notes · {sortedGrammar.length}</h3>
          {sortedGrammar.map((note) => {
            const open = openGrammar === note.pattern;
            return (
              <div
                key={note.pattern}
                ref={note.pattern === sheet.focusPattern ? focusRef : undefined}
                className={`grammar-note grammar-accordion-item${open ? ' open' : ''}${
                  note.pattern === sheet.focusPattern ? ' focused' : ''
                }`}
              >
                <button
                  type="button"
                  className="grammar-accordion-toggle"
                  aria-expanded={open}
                  onClick={() => {
                    if (!open) onGrammarNoteOpen(note.pattern);
                    setOpenGrammar(open ? null : note.pattern);
                  }}
                >
                  <span className="grammar-pattern">{grammarPatternLabel(note)}</span>
                  {note.anchor && (
                    <span className="grammar-accordion-anchor">{note.anchor}</span>
                  )}
                  <span className="grammar-accordion-chevron" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </span>
                </button>
                {open && (
                  <div className="grammar-accordion-body">
                    {note.anchor && (
                      <p className="grammar-context">
                        <HighlightedText
                          text={sentenceText(sentence)}
                          candidates={[note.anchor]}
                        />
                      </p>
                    )}
                    <p className="grammar-instance">{note.instance}</p>
                    <p>{note.explanation}</p>
                    <GrammarCounts state={state} pattern={note.pattern} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {sentence.sideNote && (
        <div className="sheet-section side-note">
          <h3>Side note</h3>
          <p>{sentence.sideNote}</p>
        </div>
      )}

      <NoteEditor
        key={sentence.id}
        initialNote={state.notes?.sentences[sentence.id]}
        placeholder="Your take on this sentence — a question, a pattern you noticed…"
        onSave={onSetNote}
      />
    </SheetShell>
  );
}

/* ---------------- Voice picker ---------------- */

/** Where to get a better Japanese voice than the compact OS default. */
function VoiceDownloadGuidance() {
  return (
    <p className="voice-guidance">
      Better voices are a free OS download — iPhone/iPad: Settings → Accessibility →
      Spoken Content → Voices → Japanese, and download Kyoko Enhanced or Otoya
      Enhanced (the non-Siri Enhanced/Premium voices); Mac: System Settings →
      Accessibility → Spoken Content → Manage Voices. Note: Siri voices are not
      exposed to web apps, so they won't appear here even after downloading —
      Enhanced/Premium Kyoko or Otoya are the ones browsers can use.
    </p>
  );
}

/** Raw browser-exposed Japanese voices, for debugging missing downloads. */
function DeviceVoiceDiagnostic({ voices }: { voices: SpeechSynthesisVoice[] }) {
  return (
    <details className="voice-diagnostic">
      <summary>
        Browser exposes {voices.length} Japanese voice{voices.length === 1 ? '' : 's'} (details)
      </summary>
      {voices.length === 0 ? (
        <p>None — getVoices() returned no ja-* voices.</p>
      ) : (
        <ul>
          {voices.map((voice) => (
            <li key={voice.voiceURI}>
              {voice.name} · {voice.lang} · {voice.localService ? 'local' : 'remote'} ·{' '}
              <code>{voice.voiceURI}</code>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

function VoiceSheet({
  state,
  piece,
  onClose,
  onSelectVoice,
  onSelectAudioSource,
  onSelectVoicevox,
  onSetCastVoice,
  onResetCastVoices,
}: {
  state: LearnerState;
  /** Story being read; its cast is what Cast mode configures. */
  piece?: Piece;
  onClose: () => void;
  onSelectVoice: (voiceURI: string | undefined) => void;
  onSelectAudioSource: (source: AudioSource) => void;
  onSelectVoicevox: (selection: string) => void;
  onSetCastVoice: (character: Character, voiceId: string) => void;
  onResetCastVoices: () => void;
}) {
  const { voices, loaded } = useJapaneseVoices();
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [expandedCharacterId, setExpandedCharacterId] = useState<string | null>(null);
  const previewController = useRef<PlaybackController | null>(null);
  const selected = resolveVoice(state.speechVoiceURI, voices);
  const autoPick = voices[0];
  const source = audioSourceOf(state);
  const voicevoxSelection = voicevoxSelectionOf(state);
  const castVoices = castVoicesOf(state);
  const cast = piece ? castForPiece(piece) : CHARACTERS;
  const hasCastOverrides = Object.keys(castVoices).length > 0;

  useEffect(
    () => () => {
      previewController.current?.stop();
      stopSpeaking();
    },
    [],
  );

  const stopPreview = () => {
    previewController.current?.stop();
    previewController.current = null;
    stopSpeaking();
    setPreviewing(null);
  };

  const previewDevice = (voice: SpeechSynthesisVoice) => {
    stopPreview();
    setPreviewing(`device:${voice.voiceURI}`);
    speak(VOICE_PREVIEW_TEXT, {
      rate: state.speechRate,
      voice,
      onEnd: () =>
        setPreviewing((current) =>
          current === `device:${voice.voiceURI}` ? null : current,
        ),
    });
  };

  const previewVoicevox = (selection: string) => {
    stopPreview();
    setPreviewing(`voicevox:${selection}`);
    if (selection === 'cast') {
      // ゆい -> れん: hear the conversation, not just one voice. Uses the
      // learner's configured voices for those characters.
      const [first, second] = CAST_PREVIEW_SENTENCE_IDS;
      const firstSentence = { id: first, speaker: 'ゆい' } as Sentence;
      const secondSentence = { id: second, speaker: 'れん' } as Sentence;
      previewController.current = playAudioFile(
        voiceIdForSentence('cast', firstSentence, castVoices),
        first,
        state.speechRate,
        () => {
          previewController.current = playAudioFile(
            voiceIdForSentence('cast', secondSentence, castVoices),
            second,
            state.speechRate,
            () => setPreviewing(null),
          );
        },
      );
    } else {
      previewController.current = playAudioFile(
        selection,
        VOICEVOX_PREVIEW_SENTENCE_ID,
        state.speechRate,
        () => setPreviewing(null),
      );
    }
  };

  /** A line this character actually speaks (this story first), for previews. */
  const sampleSentenceIdFor = (character: Character): string => {
    const pools = piece ? [piece, ...PIECES.filter((p) => p.id !== piece.id)] : PIECES;
    for (const pool of pools) {
      const line = pool.sentences.find(
        (sentence) => characterForSentence(sentence).id === character.id,
      );
      if (line) return line.id;
    }
    return VOICEVOX_PREVIEW_SENTENCE_ID;
  };

  const previewCastVoice = (character: Character, voiceId: string) => {
    stopPreview();
    const key = `cast:${character.id}:${voiceId}`;
    setPreviewing(key);
    previewController.current = playAudioFile(
      voiceId,
      sampleSentenceIdFor(character),
      state.speechRate,
      () => setPreviewing((current) => (current === key ? null : current)),
    );
  };

  const voiceName = (voiceId: string) =>
    VOICEVOX_VOICES.find((v) => v.id === voiceId)?.name ?? voiceId;
  const castSummary = cast
    .map((character) => `${character.name} ${voiceName(voiceIdForCharacter(character, castVoices))}`)
    .join(' · ');

  return (
    <SheetShell
      themeStyle={readerThemeStyle(state, piece)}
      title="Japanese voice"
      onClose={onClose}
    >
      <p className="sheet-eyebrow">声 · Audio</p>
      <h2 className="voice-sheet-title">Japanese voice</h2>

      <div className="segmented voice-source-toggle" role="group" aria-label="Audio source">
        <button
          type="button"
          className={source === 'voicevox' ? 'segment active' : 'segment'}
          aria-pressed={source === 'voicevox'}
          onClick={() => onSelectAudioSource('voicevox')}
        >
          VOICEVOX
        </button>
        <button
          type="button"
          className={source === 'device' ? 'segment active' : 'segment'}
          aria-pressed={source === 'device'}
          onClick={() => onSelectAudioSource('device')}
        >
          Device voices
        </button>
      </div>

      {source === 'voicevox' && (
        <>
          <p className="voice-hint">
            Pre-generated voices — same on every device, no download needed. Tap ▶ to
            preview, tap a row to use it. If a line has no recording, your device voice
            fills in automatically.
          </p>
          <div className="voice-list" role="radiogroup" aria-label="VOICEVOX voices">
            <div className={`voice-row${voicevoxSelection === 'cast' ? ' selected' : ''}`}>
              <button
                type="button"
                className="voice-select"
                role="radio"
                aria-checked={voicevoxSelection === 'cast'}
                onClick={() => onSelectVoicevox('cast')}
              >
                <span className="voice-name">
                  Cast — characters talk to each other
                  {voicevoxSelection === 'cast' && (
                    <span className="voice-check" aria-hidden="true"> ✓</span>
                  )}
                </span>
                <span className="voice-meta">{castSummary}</span>
              </button>
              <button
                type="button"
                className="voice-preview"
                aria-label="Preview Cast mode conversation"
                onClick={() => previewVoicevox('cast')}
              >
                {previewing === 'voicevox:cast' ? '♪' : '▶'}
              </button>
            </div>
          </div>

          {voicevoxSelection === 'cast' && (
            <section className="cast-config" aria-label="Cast voices">
              <h3 className="cast-config-title">
                登場人物 · Cast{piece ? ` — ${piece.title}` : ''}
              </h3>
              <p className="voice-hint">
                Tap a character to choose their voice. Choices are saved per character,
                so recurring characters keep their voice in other stories too.
              </p>
              <div className="voice-list">
                {cast.map((character) => {
                  const currentVoiceId = voiceIdForCharacter(character, castVoices);
                  const isCustom = castVoices[character.id] !== undefined;
                  const expanded = expandedCharacterId === character.id;
                  return (
                    <div
                      key={character.id}
                      className="cast-character"
                      data-character-id={character.id}
                    >
                      <button
                        type="button"
                        className="cast-character-row"
                        aria-expanded={expanded}
                        aria-label={`${character.name} voice: ${voiceName(currentVoiceId)}. Tap to change.`}
                        onClick={() =>
                          setExpandedCharacterId(expanded ? null : character.id)
                        }
                      >
                        <span className="cast-character-main">
                          <span className="voice-name">
                            {character.name}
                            {character.nameRomaji && (
                              <span className="cast-character-romaji">
                                {' '}
                                {character.nameRomaji}
                              </span>
                            )}
                          </span>
                          <span className="voice-meta">{character.description}</span>
                          <span className="cast-traits">
                            {character.traits.map((trait) => (
                              <span key={trait} className="cast-trait">{trait}</span>
                            ))}
                          </span>
                        </span>
                        <span className="cast-character-voice">
                          {voiceName(currentVoiceId)}
                          <span className="cast-character-tag">
                            {isCustom ? 'Custom' : 'Default'}
                          </span>
                          <span aria-hidden="true">{expanded ? ' ▾' : ' ▸'}</span>
                        </span>
                      </button>
                      {expanded && (
                        <div
                          className="cast-voice-options"
                          role="radiogroup"
                          aria-label={`Voice for ${character.name}`}
                        >
                          <p className="cast-personality">{character.personality}</p>
                          {VOICEVOX_VOICES.map((voice) => {
                            const isCurrent = voice.id === currentVoiceId;
                            const previewKey = `cast:${character.id}:${voice.id}`;
                            return (
                              <div
                                key={voice.id}
                                className={`cast-voice-option${isCurrent ? ' selected' : ''}`}
                              >
                                <button
                                  type="button"
                                  className="cast-voice-select"
                                  role="radio"
                                  aria-checked={isCurrent}
                                  aria-label={`Set ${character.name} voice to ${voice.name}`}
                                  data-voice-id={voice.id}
                                  onClick={() => onSetCastVoice(character, voice.id)}
                                >
                                  <span className="voice-name">
                                    {voice.name}
                                    {isCurrent && (
                                      <span className="voice-check" aria-hidden="true"> ✓</span>
                                    )}
                                  </span>
                                  <span className="voice-meta">
                                    {voice.vibe}
                                    {voice.id === character.defaultVoiceId && ' · Default'}
                                  </span>
                                  {voice.isNarrator && (
                                    <span className="narrator-badge">Narrator voice</span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="voice-preview cast-voice-preview"
                                  aria-label={`Preview ${character.name} in ${voice.name}`}
                                  onClick={() => previewCastVoice(character, voice.id)}
                                >
                                  {previewing === previewKey ? '♪' : '▶'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {hasCastOverrides && (
                <button
                  type="button"
                  className="ghost-button voice-auto"
                  onClick={onResetCastVoices}
                >
                  Reset cast to defaults
                </button>
              )}
            </section>
          )}

          <h3 className="cast-config-title voice-single-title">
            Or one voice for everything
          </h3>
          <div className="voice-list" role="radiogroup" aria-label="Single VOICEVOX voice">
            {VOICEVOX_VOICES.map((voice) => {
              const isSelected = voicevoxSelection === voice.id;
              return (
                <div key={voice.id} className={`voice-row${isSelected ? ' selected' : ''}`}>
                  <button
                    type="button"
                    className="voice-select"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => onSelectVoicevox(voice.id)}
                  >
                    <span className="voice-name">
                      {voice.name}
                      {isSelected && <span className="voice-check" aria-hidden="true"> ✓</span>}
                    </span>
                    <span className="voice-meta">{voice.vibe}</span>
                    {voice.isNarrator && (
                      <span className="narrator-badge">Narrator voice</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="voice-preview"
                    aria-label={`Preview ${voice.name}`}
                    onClick={() => previewVoicevox(voice.id)}
                  >
                    {previewing === `voicevox:${voice.id}` ? '♪' : '▶'}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="voice-credits">
            {VOICEVOX_VOICES.map((v) => v.credit).join(' · ')}
          </p>
        </>
      )}

      {source === 'device' && (
        <>
          {!ttsSupported() && (
            <p className="audio-note">
              This browser does not support speech playback. VOICEVOX voices above still
              work; reading works fully without audio either way.
            </p>
          )}

          {ttsSupported() && !loaded && voices.length === 0 && (
            <p className="voice-hint">Looking for Japanese voices on this device…</p>
          )}

          {ttsSupported() && loaded && voices.length === 0 && (
            <>
              <p className="audio-note">
                No Japanese voice was found on this device. VOICEVOX voices above work
                without one.
              </p>
              <VoiceDownloadGuidance />
              <DeviceVoiceDiagnostic voices={voices} />
            </>
          )}

          {voices.length > 0 && (
            <>
              <p className="voice-hint">
                Tap ▶ to hear 「{VOICE_PREVIEW_TEXT}」, tap a voice to use it for listening.
                {voices.length === 1 &&
                  ' This browser exposes only one Japanese voice — a downloaded Enhanced Kyoko/Otoya voice usually sounds much better (Siri voices don’t appear in web apps).'}
              </p>
              <div className="voice-list" role="radiogroup" aria-label="Japanese voices">
                {voices.map((voice) => {
                  const isSelected = selected?.voiceURI === voice.voiceURI;
                  const isSaved = state.speechVoiceURI === voice.voiceURI;
                  return (
                    <div
                      key={voice.voiceURI}
                      className={`voice-row${isSelected ? ' selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="voice-select"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => onSelectVoice(voice.voiceURI)}
                      >
                        <span className="voice-name">
                          {voice.name}
                          {isSelected && <span className="voice-check" aria-hidden="true"> ✓</span>}
                        </span>
                        <span className="voice-meta">
                          {voice.lang} · {voice.localService ? 'On device' : 'Online'}
                          {voice === autoPick && ' · Best available'}
                          {isSelected && !isSaved && ' · Auto-picked'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="voice-preview"
                        aria-label={`Preview ${voice.name}`}
                        onClick={() => previewDevice(voice)}
                      >
                        {previewing === `device:${voice.voiceURI}` ? '♪' : '▶'}
                      </button>
                    </div>
                  );
                })}
              </div>
              {state.speechVoiceURI && (
                <button
                  type="button"
                  className="ghost-button voice-auto"
                  onClick={() => onSelectVoice(undefined)}
                >
                  Use best available automatically
                </button>
              )}
              <VoiceDownloadGuidance />
              <DeviceVoiceDiagnostic voices={voices} />
            </>
          )}
        </>
      )}
    </SheetShell>
  );
}


/** Plain-language guide to the familiarity levels, shared by the word
 * sheet and Words & progress. The rule of thumb: judge by the weaker of
 * meaning and reading; context-only understanding is Encountered. */
function FamiliarityGuideContent() {
  return (
    <>
      <p className="familiarity-guide-rule">
        Judge by the weaker of meaning and reading. Context-only understanding = Encountered;
        meaning yes but pronunciation shaky = Recognized.
      </p>
      <dl>
        {FAMILIARITY_LEVELS.map((level) => {
          const { id, label, hint, definition } = level;
          return (
          <div key={id} className="familiarity-guide-row">
            <dt>
              <FamiliaritySticker level={level} size={28} />{' '}
              {label} <span className="familiarity-guide-hint">— {hint}</span>
            </dt>
            <dd>{definition}</dd>
          </div>
          );
        })}
      </dl>
    </>
  );
}

function FamiliarityGuide() {
  return (
    <details className="familiarity-guide">
      <summary>Which level should I pick?</summary>
      <FamiliarityGuideContent />
    </details>
  );
}

/* ---------------- Words & progress ---------------- */

/* ---------------- Home settings ---------------- */

/** Wordlist export buttons + status; shared by settings and Words. */
function ExportControls({ state }: { state: LearnerState }) {
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  return (
    <>
      <div className="export-buttons">
        <button
          type="button"
          className="export-button"
          onClick={() => {
            downloadExport(buildExport(state));
            setExportStatus('JSON downloaded — attach it in chat.');
          }}
        >
          Download JSON
        </button>
        <button
          type="button"
          className="export-button"
          onClick={async () => {
            const ok = await copyText(exportToMarkdown(buildExport(state)));
            setExportStatus(
              ok ? 'Markdown copied — paste it into chat.' : 'Copy failed — use Download JSON.',
            );
          }}
        >
          Copy markdown
        </button>
      </div>
      {exportStatus && (
        <p className="export-status" role="status">
          {exportStatus}
        </p>
      )}
    </>
  );
}

/** Backup download + restore-from-file; shared by settings and Words. */
function BackupControls({
  state,
  onRestoreBackup,
}: {
  state: LearnerState;
  onRestoreBackup: (state: LearnerState) => void;
}) {
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    restored: LearnerState;
    wordCount: number;
    noteCount: number;
  } | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const importBackupFile = async (file: File) => {
    const restored = parseBackup(await file.text());
    if (!restored) {
      setBackupStatus('That file is not a Mogumogu backup — nothing was changed.');
      return;
    }
    const wordCount = Object.keys(restored.words).length;
    const noteCount =
      Object.keys(restored.notes?.words ?? {}).length +
      Object.keys(restored.notes?.sentences ?? {}).length;
    setPendingRestore({ restored, wordCount, noteCount });
  };

  return (
    <>
      <div className="export-buttons">
        <button
          type="button"
          className="export-button"
          onClick={() => {
            downloadBackup(state);
            setBackupStatus('Backup downloaded — keep it somewhere safe.');
          }}
        >
          Download backup
        </button>
        <button
          type="button"
          className="export-button secondary"
          onClick={() => backupInputRef.current?.click()}
        >
          Restore from file…
        </button>
        <input
          ref={backupInputRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          aria-label="Choose a Mogumogu backup file to restore"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void importBackupFile(file);
          }}
        />
      </div>
      {backupStatus && (
        <p className="export-status" role="status">
          {backupStatus}
        </p>
      )}
      {pendingRestore && (
        <ConfirmDialog
          title="Restore this backup?"
          body={`It replaces everything on this device (${pendingRestore.wordCount} words, ${pendingRestore.noteCount} notes, reading progress, settings). This cannot be undone — download a backup of the current state first if unsure.`}
          confirmLabel="Restore backup"
          onCancel={() => {
            setPendingRestore(null);
            setBackupStatus('Restore cancelled — nothing was changed.');
          }}
          onConfirm={() => {
            const { restored } = pendingRestore;
            setPendingRestore(null);
            onRestoreBackup(restored);
          }}
        />
      )}
    </>
  );
}

/**
 * Settings from the home gear: the same theme/reading controls as the
 * reader dock, plus voice, export, backup, and help — so nothing
 * requires opening a piece first.
 */
function SettingsSheet({
  state,
  update,
  onClose,
  onOpenVoice,
  onHelp,
  onRestoreBackup,
}: {
  state: LearnerState;
  update: UpdateState;
  onClose: () => void;
  onOpenVoice: () => void;
  onHelp: () => void;
  onRestoreBackup: (state: LearnerState) => void;
}) {
  return (
    <SheetShell
      title="Settings"
      onClose={onClose}
      themeStyle={readerThemeStyle(state)}
    >
      <div className="settings-sheet">
        <p className="sheet-eyebrow">もぐもぐ · Mogumogu</p>
        <h2 className="help-title">設定 Settings</h2>

        <div className="sheet-section settings-section">
          <h3>色 Theme</h3>
          <ColorModeControl state={state} update={update} />
          <div className="settings-row">
            <span className="settings-row-label">Reader colour</span>
            <ReaderThemeControl state={state} update={update} />
          </div>
          <p className="settings-note">
            Follow serial tints each piece with its serial's colour; pin
            Mogumogu warm or one serial to use it everywhere.
          </p>
        </div>

        <div className="sheet-section settings-section">
          <h3>読み方 Reading</h3>
          <AssistanceToggles state={state} update={update} />
          <AssistancePresetControl state={state} update={update} />
          <p className="settings-note">
            Your default assistance — still changeable mid-read from the
            dock. Familiar words always lose their furigana. Tapping a
            word shows a 吹き出し Bubble (reading + meaning; tap it for
            the dictionary sheet).
          </p>
        </div>

        <div className="sheet-section settings-section">
          <h3>音 Sound</h3>
          <button type="button" className="settings-link-button" onClick={onOpenVoice}>
            <Icon name="voice" /> Voice settings
            <span className="settings-link-chevron" aria-hidden="true">
              <Icon name="chevron-right" size={18} />
            </span>
          </button>
          <p className="settings-note">
            Cast voices per character, a single VOICEVOX voice, or your
            device voice.
          </p>
        </div>

        <div className="sheet-section settings-section">
          <h3>Export wordlist</h3>
          <p className="settings-note settings-note-first">
            Send this to Muse to get new pieces calibrated to what you
            actually know.
          </p>
          <ExportControls state={state} />
        </div>

        <div className="sheet-section settings-section">
          <h3>Backup &amp; restore</h3>
          <p className="settings-note settings-note-first">
            Progress lives only in this browser — no account. A backup
            carries everything to another device; restoring replaces
            everything here.
          </p>
          <BackupControls state={state} onRestoreBackup={onRestoreBackup} />
        </div>

        <div className="sheet-section settings-section">
          <h3>Help</h3>
          <button type="button" className="settings-link-button" onClick={onHelp}>
            <Icon name="help" /> How Mogumogu works
            <span className="settings-link-chevron" aria-hidden="true">
              <Icon name="chevron-right" size={18} />
            </span>
          </button>
        </div>
      </div>
    </SheetShell>
  );
}

function WordsView({
  state,
  onBack,
  onOpenPiece,
  onOpenWord,
  onGrammarNoteOpen,
  onHelp,
  onRestoreBackup,
}: {
  state: LearnerState;
  onBack: () => void;
  onOpenPiece: (pieceId: string) => void;
  onOpenWord: (vocabId: string) => void;
  onGrammarNoteOpen: (pattern: string) => void;
  onHelp: () => void;
  onRestoreBackup: (state: LearnerState) => void;
}) {
  const [filter, setFilter] = useState<Familiarity | 'all'>('all');
  const grammarSummary = useMemo(
    () => ({
      encountered: GRAMMAR_POINTS.filter(
        (point) => (state.grammarEncounters?.[point.id]?.length ?? 0) > 0,
      ).length,
      encounters: GRAMMAR_POINTS.reduce(
        (sum, point) => sum + (state.grammarEncounters?.[point.id]?.length ?? 0),
        0,
      ),
      noteOpens: GRAMMAR_POINTS.reduce(
        (sum, point) => sum + (state.grammarNoteOpens?.[point.id] ?? 0),
        0,
      ),
    }),
    [state.grammarEncounters, state.grammarNoteOpens],
  );
  const wordEntries = useMemo(
    () =>
      Object.entries(state.words)
        .filter(([id]) => VOCAB[id])
        .sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt),
    [state.words],
  );
  const counts = useMemo(() => {
    const result: Record<Familiarity, number> = {
      encountered: 0,
      recognized: 0,
      familiar: 0,
      mastered: 0,
    };
    for (const [, progress] of wordEntries) result[progress.level] += 1;
    return result;
  }, [wordEntries]);
  const totalSeconds = Object.values(state.pieces).reduce((sum, p) => sum + p.seconds, 0);
  const recentPieces = PIECES.filter((p) => state.pieces[p.id]).sort(
    (a, b) => (state.pieces[b.id]?.lastReadAt ?? 0) - (state.pieces[a.id]?.lastReadAt ?? 0),
  );
  const visibleWords =
    filter === 'all' ? wordEntries : wordEntries.filter(([, p]) => p.level === filter);

  return (
    <main className="page words-page">
      <header className="simple-header">
        <button
          type="button"
          className="icon-button"
          onClick={onBack}
          aria-label="Back to library"
          title="Back to library"
        >
          <Icon name="back" />
        </button>
        <h1>Words &amp; progress</h1>
        <button
          type="button"
          className="icon-nav-button"
          onClick={onHelp}
          aria-label="How it works"
          title="How it works"
        >
          <Icon name="help" />
        </button>
      </header>

      <section className="stat-row" aria-label="Reading summary">
        <div className="stat">
          <span className="stat-value">{formatMinutes(totalSeconds)}</span>
          <span className="stat-label">reading time</span>
        </div>
        <div className="stat">
          <span className="stat-value">{wordEntries.length}</span>
          <span className="stat-label">words met</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {Object.values(state.pieces).filter((p) => p.completed).length}/{PIECES.length}
          </span>
          <span className="stat-label">pieces finished</span>
        </div>
      </section>

      <section className="familiarity-summary" aria-label="Familiarity breakdown">
        {FAMILIARITY_LEVELS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`summary-chip fam-${id}${filter === id ? ' active' : ''}`}
            onClick={() => setFilter(filter === id ? 'all' : id)}
            aria-pressed={filter === id}
          >
            {label} · {counts[id]}
          </button>
        ))}
      </section>
      <FamiliarityGuide />

      <section className="words-section export-section">
        <h2>Export wordlist</h2>
        <p className="export-note">
          Send this to Muse to get new stories and articles calibrated to what you
          actually know — words by familiarity, grammar by encounter counts, slang flagged.
        </p>
        <ExportControls state={state} />
      </section>

      <section className="words-section export-section">
        <h2>Backup &amp; restore</h2>
        <p className="export-note">
          Your progress lives only in this browser — no account. Download a backup to
          keep it safe or move to another device: familiarity, grammar counts, your
          notes, reading position, settings, and cast voices, all in one file.
          Restoring replaces everything on this device.
        </p>
        <BackupControls state={state} onRestoreBackup={onRestoreBackup} />
      </section>

      {recentPieces.length > 0 && (
        <section className="words-section">
          <h2>Recently read</h2>
          {recentPieces.map((piece) => {
            const progress = state.pieces[piece.id];
            return (
              <button
                key={piece.id}
                type="button"
                className="recent-row"
                onClick={() => onOpenPiece(piece.id)}
              >
                <span className="recent-title">{piece.title}</span>
                <span className="recent-meta">
                  {progress.completed
                    ? 'Finished'
                    : `${Math.round(progress.progress * 100)}% read`}{' '}
                  · {formatMinutes(progress.seconds)}
                </span>
              </button>
            );
          })}
        </section>
      )}

      <section className="words-section">
        <h2>{filter === 'all' ? 'Words you have met' : `Words: ${filter}`}</h2>
        {visibleWords.length === 0 ? (
          <p className="empty-note">
            No words here yet. Open a piece and start reading — words in the sentences you
            reach are saved here as Encountered, with the sentence you met them in.
          </p>
        ) : (
          <div className="word-list">
            {visibleWords.map(([vocabId, progress]) => {
              const entry = VOCAB[vocabId];
              const lastEncounter = progress.encounters[progress.encounters.length - 1];
              return (
                <button
                  key={vocabId}
                  type="button"
                  className="word-row"
                  onClick={() => onOpenWord(vocabId)}
                >
                  <span className="word-row-main">
                    <span className="word-row-word">{entry.word}</span>
                    <span className="word-row-reading">
                      {entry.reading} · {entry.romaji} · seen in{' '}
                      {state.wordEncounters?.[vocabId]?.length ?? progress.encounters.length}{' '}
                      {(state.wordEncounters?.[vocabId]?.length ?? progress.encounters.length) ===
                      1
                        ? 'sentence'
                        : 'sentences'}
                    </span>
                    <span className="word-row-meaning">{entry.meaning}</span>
                    {lastEncounter && (
                      <span className="word-row-context">“{lastEncounter.context}”</span>
                    )}
                  </span>
                  {state.notes?.words[vocabId] && (
                    <span className="note-dot" aria-label="Has your note" role="img" />
                  )}
                  <span className={`level-pill fam-${progress.level}`}>{progress.level}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="words-section">
        <h2>
          Grammar ({grammarSummary.encountered}/{GRAMMAR_POINTS.length} encountered ·{' '}
          {grammarSummary.encounters} sentence encounters · {grammarSummary.noteOpens}{' '}
          note opens)
        </h2>
        <p className="export-note">
          Patterns from the pieces you read, counted honestly: sentences you've
          reached containing each pattern, and how often you've opened its note.
          Encountering a pattern doesn't mean you noticed it — the counts go in
          the export as exposure and help signals, not mastery.
        </p>
        <div className="grammar-list">
          {GRAMMAR_POINTS.map((point) => {
            const encounters = state.grammarEncounters?.[point.id]?.length ?? 0;
            const noteOpens = state.grammarNoteOpens?.[point.id] ?? 0;
            return (
              <details
                key={point.id}
                className="grammar-row"
                onToggle={(e) => {
                  if (e.currentTarget.open) onGrammarNoteOpen(point.id);
                }}
              >
                <summary>
                  <span className="grammar-row-pattern">{point.pattern}</span>
                  {point.casual && <span className="meta-chip kind-chip">casual</span>}
                  <span className="grammar-row-counts">
                    {encounters} seen · {noteOpens} opened
                  </span>
                </summary>
                <p className="grammar-row-explanation">{point.explanation}</p>
                {point.examples[0] && (
                  <p className="grammar-row-example">
                    <HighlightedText
                      text={point.examples[0].sentence}
                      candidates={point.examples[0].anchor ? [point.examples[0].anchor] : []}
                    />
                    <span className="grammar-row-example-en">
                      {point.examples[0].translation} · {point.examples[0].pieceTitle}
                    </span>
                  </p>
                )}
                <GrammarCounts state={state} pattern={point.id} />
              </details>
            );
          })}
        </div>
      </section>
    </main>
  );
}
