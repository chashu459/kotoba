import type { Familiarity, LearnerState } from '../types.ts';
import { PIECES, VOCAB, sentenceText } from '../data/content.ts';
import { GRAMMAR_POINTS } from '../data/grammar.ts';

/**
 * Wordlist export, designed to be handed to an AI (e.g. Muse) to
 * generate new reading content calibrated to what the learner knows:
 * words grouped by familiarity, grammar by encounter/note-open counts, slang/expressions
 * flagged. JSON for attaching as a file, markdown for pasting into chat.
 */

export interface ExportedWord {
  word: string;
  reading: string;
  romaji: string;
  meaning: string;
  partOfSpeech: string;
  kind?: 'slang' | 'expression' | 'name';
  familiarity: Familiarity;
  /**
   * Distinct sentences containing this word that the learner has
   * actually reached (reading past counts; tapping isn't required).
   * For Encountered words this is exposure, not evidence of noticing.
   */
  encounters: number;
  /**
   * Bubble lookups while Familiar/Mastered (furigana hidden).
   * Curiosity, verification, or a refresher need — a difficulty
   * signal, not proof the word is unknown.
   */
  hiddenLookups: number;
  firstSeen?: string;
  lastSeen?: string;
  exampleSentence?: string;
  /** Learner's own note on this word, if any. */
  note?: string;
}

export interface ExportedSentenceNote {
  pieceTitle: string;
  sentence: string;
  translation: string;
  note: string;
}

export interface ExportedGrammar {
  pattern: string;
  explanation: string;
  casual?: boolean;
  /**
   * Distinct sentences containing this pattern that the learner has
   * actually reached. Exposure only — encountering a pattern does not
   * mean they noticed or know it.
   */
  encounters: number;
  /** Times the learner opened this pattern's grammar note. */
  noteOpens: number;
  /** Appears in a piece the learner has started reading (or has
   * actually reached a sentence containing it). */
  seenInReadPiece: boolean;
  example: string;
  exampleTranslation: string;
}

export interface MogumoguExport {
  exportedAt: string;
  app: 'mogumogu';
  version: 1;
  summary: {
    totalWords: number;
    byFamiliarity: Record<Familiarity, number>;
    /** Distinct word-in-sentence encounters across all words. */
    wordEncounters: number;
    /** Bubble lookups of furigana-hidden (Familiar/Mastered) words. */
    hiddenWordLookups: number;
    totalGrammarPoints: number;
    grammarEncountered: number;
    grammarEncounters: number;
    grammarNoteOpens: number;
    readingTimeSeconds: number;
    piecesFinished: number;
    piecesStarted: { title: string; progress: number; completed: boolean }[];
  };
  words: ExportedWord[];
  grammar: ExportedGrammar[];
  /** Learner's own sentence notes. */
  sentenceNotes: ExportedSentenceNote[];
}

const FAMILIARITY_ORDER: Familiarity[] = ['mastered', 'familiar', 'recognized', 'encountered'];
export function buildExport(state: LearnerState): MogumoguExport {
  const words: ExportedWord[] = Object.entries(state.words)
    .filter(([id]) => VOCAB[id])
    .map(([id, progress]) => {
      const entry = VOCAB[id];
      const times = progress.encounters.map((e) => e.at);
      const last = progress.encounters[progress.encounters.length - 1];
      return {
        word: entry.word,
        reading: entry.reading,
        romaji: entry.romaji,
        meaning: entry.meaning,
        partOfSpeech: entry.partOfSpeech,
        kind: entry.kind,
        familiarity: progress.level,
        encounters: state.wordEncounters?.[id]?.length ?? progress.encounters.length,
        hiddenLookups: progress.hiddenLookups ?? 0,
        firstSeen: times.length ? new Date(Math.min(...times)).toISOString() : undefined,
        lastSeen: progress.lastSeenAt
          ? new Date(progress.lastSeenAt).toISOString()
          : undefined,
        exampleSentence: last?.context,
        note: state.notes?.words[id],
      };
    })
    .sort(
      (a, b) =>
        FAMILIARITY_ORDER.indexOf(a.familiarity) -
          FAMILIARITY_ORDER.indexOf(b.familiarity) || b.encounters - a.encounters,
    );

  const byFamiliarity: Record<Familiarity, number> = {
    encountered: 0,
    recognized: 0,
    familiar: 0,
    mastered: 0,
  };
  for (const word of words) byFamiliarity[word.familiarity] += 1;

  const readPieceIds = new Set(
    Object.entries(state.pieces)
      .filter(([, p]) => p.progress > 0.01 || p.completed)
      .map(([id]) => id),
  );
  const grammar: ExportedGrammar[] = GRAMMAR_POINTS.map((point) => ({
    pattern: point.pattern,
    explanation: point.explanation,
    casual: point.casual,
    encounters: state.grammarEncounters?.[point.id]?.length ?? 0,
    noteOpens: state.grammarNoteOpens?.[point.id] ?? 0,
    seenInReadPiece:
      (state.grammarEncounters?.[point.id]?.length ?? 0) > 0 ||
      point.examples.some((e) => readPieceIds.has(e.pieceId)),
    example: point.examples[0]?.sentence ?? '',
    exampleTranslation: point.examples[0]?.translation ?? '',
  })).sort(
    (a, b) =>
      b.encounters - a.encounters ||
      b.noteOpens - a.noteOpens ||
      a.pattern.localeCompare(b.pattern),
  );

  const piecesStarted = PIECES.filter((p) => state.pieces[p.id]).map((p) => ({
    title: p.title,
    progress: Math.round((state.pieces[p.id]?.progress ?? 0) * 100) / 100,
    completed: state.pieces[p.id]?.completed ?? false,
  }));

  const sentenceNotes: ExportedSentenceNote[] = [];
  for (const piece of PIECES) {
    for (const sentence of piece.sentences) {
      const note = state.notes?.sentences[sentence.id];
      if (note) {
        sentenceNotes.push({
          pieceTitle: piece.title,
          sentence: sentenceText(sentence),
          translation: sentence.translation,
          note,
        });
      }
    }
  }

  return {
    exportedAt: new Date().toISOString(),
    app: 'mogumogu',
    version: 1,
    summary: {
      totalWords: words.length,
      byFamiliarity,
      wordEncounters: words.reduce((sum, w) => sum + w.encounters, 0),
      hiddenWordLookups: words.reduce((sum, w) => sum + w.hiddenLookups, 0),
      totalGrammarPoints: grammar.length,
      grammarEncountered: grammar.filter((g) => g.encounters > 0).length,
      grammarEncounters: grammar.reduce((sum, g) => sum + g.encounters, 0),
      grammarNoteOpens: grammar.reduce((sum, g) => sum + g.noteOpens, 0),
      readingTimeSeconds: Object.values(state.pieces).reduce((sum, p) => sum + p.seconds, 0),
      piecesFinished: piecesStarted.filter((p) => p.completed).length,
      piecesStarted,
    },
    words,
    grammar,
    sentenceNotes,
  };
}

export function exportToMarkdown(data: MogumoguExport): string {
  const { summary } = data;
  const lines: string[] = [
    `# Mogumogu wordlist (${data.exportedAt.slice(0, 10)})`,
    '',
    `${summary.totalWords} words met · ${summary.piecesFinished} pieces finished · ` +
      `grammar: ${summary.grammarEncountered}/${summary.totalGrammarPoints} patterns encountered ` +
      `(${summary.grammarEncounters} sentence encounters, ${summary.grammarNoteOpens} note opens)`,
    '',
    'Familiarity = recognition while reading (judged by weaker of meaning/reading). ' +
      'Encountered includes every word in sentences the learner has read past, tapped or not — ' +
      'exposure, not evidence they noticed or know it; higher levels are manually marked. ' +
      'Generate content mostly from Familiar/Mastered, recycle Recognized, introduce few Encountered/new. ' +
      'Grammar counts are exposure/help signals, not mastery: encounters = distinct sentences reached ' +
      'containing the pattern (may not have been noticed), note opens = times its explanation was opened. ' +
      'hiddenLookups = bubble lookups while a word was Familiar/Mastered (furigana hidden); ' +
      'that can be curiosity or verification, but repeated lookups suggest the fade may be premature.',
  ];

  for (const level of FAMILIARITY_ORDER) {
    const group = data.words.filter((w) => w.familiarity === level);
    lines.push('', `## Words — ${level} (${group.length})`, '');
    if (group.length === 0) lines.push('(none)');
    for (const w of group) {
      const tag = w.kind ? ` [${w.kind}]` : '';
      const hidden =
        w.hiddenLookups > 0
          ? ` — looked up while furigana hidden ${w.hiddenLookups}×`
          : '';
      lines.push(`- ${w.word}（${w.reading}）= ${w.meaning}${tag}${hidden}`);
      if (w.note) lines.push(`  - My note: ${w.note}`);
    }
  }

  const encounteredGrammar = data.grammar.filter((g) => g.encounters > 0 || g.noteOpens > 0);
  const unseenGrammar = data.grammar.filter((g) => g.encounters === 0 && g.noteOpens === 0);
  lines.push('', `## Grammar — encountered (${encounteredGrammar.length})`, '');
  if (encounteredGrammar.length === 0) lines.push('(none)');
  for (const g of encounteredGrammar) {
    lines.push(
      `- ${g.pattern}${g.casual ? ' [casual]' : ''} — seen in ${g.encounters} ` +
        `${g.encounters === 1 ? 'sentence' : 'sentences'}, note opened ${g.noteOpens}× — ${g.explanation}`,
    );
  }
  lines.push('', `## Grammar — not yet encountered (${unseenGrammar.length})`, '');
  // Compact: patterns only, these exist in the app but haven't been reached.
  lines.push(unseenGrammar.length ? unseenGrammar.map((g) => g.pattern).join('、') : '(none)');

  if (data.sentenceNotes.length > 0) {
    lines.push('', `## My sentence notes (${data.sentenceNotes.length})`, '');
    for (const n of data.sentenceNotes) {
      lines.push(`- 「${n.sentence}」(${n.pieceTitle}) — ${n.note}`);
    }
  }

  return lines.join('\n');
}

export function downloadExport(data: MogumoguExport): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mogumogu-wordlist-${data.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoke after the browser has had a chance to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Clipboard with a textarea fallback for older/mobile browsers. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
