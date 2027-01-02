import type { Category, Piece, Serial } from '../types';
import { weekendMovie } from './pieces/weekend-movie.ts';
import { konbini } from './pieces/konbini.ts';
import { forgetting } from './pieces/forgetting.ts';
import { kyotoCafe } from './pieces/kyoto-cafe.ts';
import { christmas } from './pieces/christmas-morning.ts';
import { dayAfterChristmas } from './pieces/christmas-next-day.ts';
import { bigCleaningDay } from './pieces/big-cleaning-day.ts';
import { yearEndShopping } from './pieces/year-end-shopping.ts';
import { yearEndList } from './pieces/year-end-list.ts';
import { konbini2 } from './pieces/konbini-2.ts';
import { shigotoosame } from './pieces/shigotoosame.ts';
import { aoiDiary } from './pieces/aoi-diary.ts';
import { oomisokaNight } from './pieces/oomisoka-night.ts';
import { hatsumodeMorning } from './pieces/hatsumode-morning.ts';
import { yoteiNoNaiHi } from './pieces/yotei-no-nai-hi.ts';
import { yuiDiary } from './pieces/yui-diary.ts';

export { VOCAB, sentenceText } from './vocab.ts';

// Format only: Conversation / Story / Article / Diary.
export const CATEGORIES: Category[] = [
  { id: 'conversation', label: 'Conversation', labelJa: '会話' },
  { id: 'story', label: 'Story', labelJa: '物語' },
  { id: 'article', label: 'Article', labelJa: '記事' },
  { id: 'diary', label: 'Diary', labelJa: '日記' },
];

/**
 * Publishing slate (docs/story-bible.md): Yui & Ren is the daily main
 * serial; konbini chapters weekly, café biweekly, articles weekly,
 * diaries after big beats. Colours mark serials on chips/cards.
 */
export const SERIALS: Serial[] = [
  {
    id: 'yui-ren',
    status: 'ongoing',
    label: 'Yui & Ren',
    labelJa: 'ゆいとれん',
    genre: '会話 · Conversation',
    color: '#b4552d',
    blurb:
      'Two friends, one small plan at a time. Short conversations about ordinary days — movies, leftover cake, year-end cleaning — and the things that are easier to show than to say.',
    cover: 'serials/yui-ren.webp',
  },
  {
    id: 'konbini',
    status: 'ongoing',
    label: 'Konbini',
    labelJa: 'コンビニ',
    genre: '物語 · Story',
    color: '#2f5d62',
    blurb:
      'Every night at 2 a.m., the same man buys the same pudding and leaves without a word. Aoi, working the night shift, has started to notice the pattern — and to wonder about the person inside it.',
    cover: 'serials/konbini.webp',
  },
  {
    id: 'cafe',
    status: 'ongoing',
    label: 'Café',
    labelJa: '喫茶つき',
    genre: '物語 · Story',
    color: '#a16207',
    blurb:
      'A tiny café at the end of a Kyoto alley, found by following the smell of coffee. Slow, sensory pieces about regulars, seasonal menus, and the luxury of unplanned time.',
    cover: 'serials/cafe.webp',
  },
  {
    id: 'article',
    status: 'ongoing',
    label: 'Standalone & articles',
    labelJa: '読みもの',
    genre: '記事 · Articles & standalones',
    color: '#6d5ba8',
    blurb:
      'Articles and one-off pieces with no plot to keep up with: how memory works, a quiet Christmas morning, and other small subjects worth ten minutes. Start anywhere.',
    cover: 'serials/article.webp',
  },
];

/**
 * Library order, newest first. Each piece lives in its own file under
 * pieces/; the shared vocabulary dictionary and authoring helpers
 * (V/w/p/c/g/s) live in vocab.ts. To add a piece: create
 * pieces/<slug>.ts exporting a Piece, add any new vocabulary entries to
 * vocab.ts, then import it here and add it to PIECES.
 */
export const PIECES: Piece[] = [yoteiNoNaiHi, yuiDiary, hatsumodeMorning, oomisokaNight, shigotoosame, aoiDiary, yearEndList, konbini2, yearEndShopping, bigCleaningDay, dayAfterChristmas, christmas, weekendMovie, konbini, forgetting, kyotoCafe];

export function pieceVocabIds(piece: Piece): string[] {
  const ids = new Set<string>();
  for (const sentence of piece.sentences) {
    for (const token of sentence.tokens) {
      if (token.vocabId) ids.add(token.vocabId);
    }
  }
  return [...ids];
}
