// How answers become one of the six results. Plain rules, no AI, checked in this order:
//   1. New golfer (playing under a year, or has never kept score)  → fundamentals
//   2. Loses most shots in the short game or putting               → short game
//   3. Most common miss is a slice, hook, top or fat shot          → that miss
//   4. "Inconsistent"                                              → fundamentals
import type { Answers } from './questions';

export type Fault = 'slice' | 'hook' | 'top' | 'fat' | 'short_game' | 'fundamentals';
export const FAULT_IDS: readonly Fault[] = ['slice', 'hook', 'top', 'fat', 'short_game', 'fundamentals'];

export function mainFault(answers: Answers): Fault {
  if (answers.experience === 'under_1' || answers.score === 'never') return 'fundamentals';
  if (answers.loses === 'short_game' || answers.loses === 'putting') return 'short_game';
  switch (answers.miss) {
    case 'slice':
    case 'hook':
    case 'top':
    case 'fat':
      return answers.miss;
    default:
      return 'fundamentals';
  }
}

// From the typical score: picks which practice plan they see.
export type Level = 'building' | 'improving' | 'scoring';

export function level(answers: Answers): Level {
  if (answers.score === '80s' || answers.score === 'under_80') return 'scoring';
  if (answers.score === '90s') return 'improving';
  return 'building';
}

// Metro Vancouver answers get the first-lesson offer; everyone else the online waitlist.
const LOCAL = new Set(['richmond', 'vancouver', 'burnaby', 'surrey_delta', 'metro_other']);

export function isLocal(answers: Answers): boolean {
  return LOCAL.has(answers.location);
}
