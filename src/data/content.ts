import type { Category, Piece, Serial } from '../types';
import { conversation } from './pieces/weekend-movie.ts';
import { mystery } from './pieces/konbini.ts';
import { article } from './pieces/forgetting.ts';
import { travel } from './pieces/kyoto-cafe.ts';
import { christmas } from './pieces/christmas-morning.ts';
import { dayAfterChristmas } from './pieces/christmas-next-day.ts';
import { bigCleaningDay } from './pieces/big-cleaning-day.ts';

export { VOCAB, sentenceText } from './vocab.ts';

export const CATEGORIES: Category[] = [
  { id: 'conversation', label: 'Everyday conversations', labelJa: '会話' },
  { id: 'slice-of-life', label: 'Slice of life', labelJa: '日常' },
  { id: 'mystery', label: 'Mystery & suspense', labelJa: 'ミステリー' },
  { id: 'travel-culture', label: 'Travel & culture', labelJa: '旅と文化' },
  { id: 'articles', label: 'Interesting articles', labelJa: '読みもの' },
  { id: 'diary', label: 'Diary', labelJa: '日記' },
];

/**
 * Publishing slate (docs/story-bible.md): Yui & Ren is the daily main
 * serial; konbini chapters weekly, café biweekly, articles weekly,
 * diaries after big beats. Colours mark serials on the calendar/cards.
 */
export const SERIALS: Serial[] = [
  { id: 'yui-ren', label: 'Yui & Ren', labelJa: 'ゆいとれん', color: '#b4552d' },
  { id: 'konbini', label: 'Konbini', labelJa: 'コンビニ', color: '#2f5d62' },
  { id: 'cafe', label: 'Café', labelJa: '喫茶つき', color: '#a16207' },
  { id: 'article', label: 'Standalone & articles', labelJa: '読みもの', color: '#6d5ba8' },
];

/**
 * Library order, newest first. Each piece lives in its own file under
 * pieces/; the shared vocabulary dictionary and authoring helpers
 * (V/w/p/c/g/s) live in vocab.ts. To add a piece: create
 * pieces/<slug>.ts exporting a Piece, add any new vocabulary entries to
 * vocab.ts, then import it here and add it to PIECES.
 */
export const PIECES: Piece[] = [bigCleaningDay, dayAfterChristmas, christmas, conversation, mystery, article, travel];

export function pieceVocabIds(piece: Piece): string[] {
  const ids = new Set<string>();
  for (const sentence of piece.sentences) {
    for (const token of sentence.tokens) {
      if (token.vocabId) ids.add(token.vocabId);
    }
  }
  return [...ids];
}
