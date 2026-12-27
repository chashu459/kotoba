import type { VocabEntry } from '../types';

/**
 * Heuristic conjugation breakdown for the word sheet: given the surface
 * form as met in a sentence and its dictionary entry, name the form and
 * split stem + ending where a common ending makes that derivable.
 * Deliberately rule-based over endings (no per-token form data to keep in
 * sync); anything unrecognized falls back to a generic "inflected form"
 * rather than guessing wrong.
 */
export interface Conjugation {
  /** e.g. "past", "te-form", "progressive past （〜ていた）" */
  form: string;
  /** Stem part of the surface, e.g. 予約し in 予約した. */
  stem: string;
  /** Ending part of the surface, e.g. た in 予約した. Empty if unsplit. */
  ending: string;
  dictionaryForm: string;
}

interface Rule {
  suffix: string;
  form: string;
  /** Chars of the suffix shown as the ending (default: whole suffix). */
  split?: number;
  /** Only apply when the entry looks like this kind of word. */
  pos?: RegExp;
}

const VERB = /verb/;
const ADJ = /adjective/;

// Ordered longest/most-specific first.
const RULES: Rule[] = [
  { suffix: 'しておく', split: 2, form: 'te-form + おく (do in advance)', pos: VERB },
  { suffix: 'ておく', split: 2, form: 'te-form + おく (do in advance)', pos: VERB },
  { suffix: 'てほしい', form: 'te-form + ほしい (want someone to ~)', pos: VERB },
  { suffix: 'てくれた', form: 'te-form + くれた (did ~ for me, past)', pos: VERB },
  { suffix: 'てくれる', form: 'te-form + くれる (does ~ for me)', pos: VERB },
  { suffix: 'てください', form: 'te-form + ください (please ~)', pos: VERB },
  { suffix: 'てもいい', form: '〜てもいい (may / it is okay to ~)', pos: VERB },
  { suffix: 'ても', form: 'te-form + も (even if ~)', pos: VERB },
  { suffix: 'ていい', form: '〜ていい (may / it is okay to ~)', pos: VERB },
  { suffix: 'てあった', split: 3, form: '〜てあった (was left done, past)', pos: VERB },
  { suffix: 'てある', split: 2, form: '〜てある (left in a done state)', pos: VERB },
  { suffix: 'ていた', split: 2, form: 'progressive past (〜ていた, was ~ing)', pos: VERB },
  { suffix: 'でいた', split: 2, form: 'progressive past (〜でいた, was ~ing)', pos: VERB },
  { suffix: 'ている', split: 2, form: 'progressive / state (〜ている)', pos: VERB },
  { suffix: 'でいる', split: 2, form: 'progressive / state (〜でいる)', pos: VERB },
  { suffix: 'てた', split: 1, form: 'progressive past, casual (〜てた)', pos: VERB },
  { suffix: 'てる', split: 1, form: 'progressive / state, casual (〜てる)', pos: VERB },
  { suffix: 'でる', split: 1, form: 'progressive / state, casual (〜でる)', pos: VERB },
  { suffix: 'ちゃった', form: '〜ちゃった (ended up ~ing, casual てしまった)', pos: VERB },
  { suffix: 'てしまった', form: '〜てしまった (ended up ~ing)', pos: VERB },
  { suffix: 'てしまう', form: '〜てしまう (end up ~ing)', pos: VERB },
  { suffix: 'ちゃう', form: '〜ちゃう (end up ~ing, casual)', pos: VERB },
  { suffix: 'ていく', form: '〜ていく (go on ~ing / change away)', pos: VERB },
  { suffix: 'てくる', form: '〜てくる (come to ~ / change toward now)', pos: VERB },
  { suffix: 'てほしい', form: 'te-form + ほしい (want someone to ~)', pos: VERB },
  { suffix: 'たかった', form: '〜たかった (wanted to ~)', pos: VERB },
  { suffix: 'たくない', form: '〜たくない (do not want to ~)', pos: VERB },
  { suffix: 'たい', form: '〜たい (want to ~)', pos: VERB },
  { suffix: 'なかった', form: 'negative past (〜なかった)', pos: /verb|adjective/ },
  { suffix: 'くなかった', form: 'negative past (〜くなかった)', pos: ADJ },
  { suffix: 'くない', form: 'negative (〜くない)', pos: ADJ },
  { suffix: 'かった', form: 'past (〜かった)', pos: ADJ },
  { suffix: 'くなる', form: '〜くなる (become ~)', pos: ADJ },
  { suffix: 'くする', form: '〜くする (make ~)', pos: ADJ },
  { suffix: 'くしていた', form: '〜くしていた (was making ~)', pos: ADJ },
  { suffix: 'られない', form: 'passive/potential negative (〜られない)', pos: VERB },
  { suffix: 'れない', form: 'passive/potential negative (〜れない)', pos: VERB },
  { suffix: 'せない', form: 'potential negative (〜せない, cannot ~)', pos: VERB },
  { suffix: 'けない', form: 'potential negative (cannot ~)', pos: VERB },
  { suffix: 'られた', form: 'passive/spontaneous past (〜られた)', pos: VERB },
  { suffix: 'かれた', form: 'passive past (〜かれた, was ~ed)', pos: VERB },
  { suffix: 'されて', form: 'passive te-form (〜されて)', pos: VERB },
  { suffix: 'かれて', form: 'passive te-form (〜かれて, being ~ed)', pos: VERB },
  { suffix: 'られる', form: 'passive/potential (〜られる)', pos: VERB },
  { suffix: 'させる', form: 'causative (〜させる, make/let ~)', pos: VERB },
  { suffix: 'ないで', form: '〜ないで (without ~ing)', pos: VERB },
  { suffix: 'ずに', form: '〜ずに (without ~ing)', pos: VERB },
  { suffix: 'ました', form: 'polite past (〜ました)', pos: VERB },
  { suffix: 'ません', form: 'polite negative (〜ません)', pos: VERB },
  { suffix: 'ます', form: 'polite (〜ます)', pos: VERB },
  { suffix: 'でしょう', form: '〜でしょう (probably / polite)', pos: /verb|adjective|noun/ },
  { suffix: 'だった', form: 'past copula (〜だった, was ~)', pos: /adjective|noun|expression/ },
  { suffix: 'たら', form: 'conditional (〜たら, when/if ~)', pos: /verb|adjective/ },
  { suffix: 'れば', form: 'conditional (〜れば, if ~)', pos: VERB },
  { suffix: 'なら', form: 'conditional (〜なら, if it is ~)', pos: /verb|adjective|noun/ },
  { suffix: 'しよう', form: 'volitional (〜しよう, let’s ~)', pos: VERB },
  { suffix: 'そう', form: 'volitional stem (〜そう, let’s / try to ~)', pos: VERB },
  { suffix: 'こう', form: 'volitional (〜こう, let’s ~)', pos: VERB },
  { suffix: 'ない', form: 'negative (〜ない)', pos: VERB },
  { suffix: 'った', form: 'past (〜った)', pos: VERB },
  { suffix: 'んだ', form: 'past (〜んだ)', pos: VERB },
  { suffix: 'いた', form: 'past (〜いた)', pos: VERB },
  { suffix: 'いだ', form: 'past (〜いだ)', pos: VERB },
  { suffix: 'した', form: 'past (〜した)', pos: VERB },
  { suffix: 'た', form: 'past (〜た)', pos: VERB },
  { suffix: 'って', form: 'te-form (〜って)', pos: VERB },
  { suffix: 'んで', form: 'te-form (〜んで)', pos: VERB },
  { suffix: 'いて', form: 'te-form (〜いて)', pos: VERB },
  { suffix: 'いで', form: 'te-form (〜いで)', pos: VERB },
  { suffix: 'して', form: 'te-form (〜して)', pos: VERB },
  { suffix: 'て', form: 'te-form (〜て)', pos: VERB },
  { suffix: 'で', form: 'conjunctive (〜で, and / being ~)', pos: /adjective|noun/ },
  { suffix: 'く', form: 'adverbial (〜く)', pos: ADJ },
  { suffix: 'に', form: 'adverbial (〜に)', pos: ADJ },
  { suffix: 'な', form: 'attributive (〜な + noun)', pos: ADJ },
];

/**
 * Breakdown for a met surface form, or null when the surface is already
 * the dictionary form of a non-inflecting word (nothing to explain).
 */
export function conjugationOf(surface: string, entry: VocabEntry): Conjugation | null {
  const dictionaryForm = entry.dictionaryForm ?? entry.word;
  const inflecting = /verb|adjective/.test(entry.partOfSpeech);
  if (surface === dictionaryForm) {
    return inflecting
      ? { form: 'dictionary form', stem: surface, ending: '', dictionaryForm }
      : null;
  }
  // する-verbs: split noun base from the する conjugation explicitly.
  if (dictionaryForm.endsWith('する') && surface.startsWith(dictionaryForm.slice(0, -2))) {
    const base = dictionaryForm.slice(0, -2);
    const rest = surface.slice(base.length);
    const suruForms: Record<string, string> = {
      した: 'past (した is the past of する)',
      して: 'te-form (して is the te-form of する)',
      しておく: 'te-form + おく (do in advance)',
      している: 'progressive / state (している)',
      していた: 'progressive past (していた)',
      しよう: 'volitional (しよう, let’s ~)',
      しない: 'negative (しない)',
      します: 'polite (します)',
      しました: 'polite past (しました)',
    };
    if (suruForms[rest]) {
      const split = rest === 'しておく' ? 2 : rest.startsWith('してい') ? 2 : 1;
      return {
        form: suruForms[rest],
        stem: surface.slice(0, surface.length - split),
        ending: surface.slice(surface.length - split),
        dictionaryForm,
      };
    }
  }
  for (const rule of RULES) {
    if (rule.pos && !rule.pos.test(entry.partOfSpeech)) continue;
    if (surface.length > rule.suffix.length && surface.endsWith(rule.suffix)) {
      const split = rule.split ?? rule.suffix.length;
      return {
        form: rule.form,
        stem: surface.slice(0, surface.length - split),
        ending: surface.slice(surface.length - split),
        dictionaryForm,
      };
    }
  }
  return { form: 'inflected form', stem: surface, ending: '', dictionaryForm };
}
