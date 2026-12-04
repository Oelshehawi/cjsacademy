// The offer deadline. It counts from the sign-up time carried in the signed link: the price
// holds until the end of the day, Vancouver time, `deadlineDays` after sign-up.
import { QUIZ_CONFIG } from './config';

// "2026-12-03" for that moment in the academy's time zone.
export function localDate(ms: number, timeZone: string = QUIZ_CONFIG.timeZone): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ms));
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

// The last day the offer price holds, as "2026-12-10".
export function deadlineDate(signedUpAt: number): string {
  return addDays(localDate(signedUpAt), QUIZ_CONFIG.offer.deadlineDays);
}

export function isPastDeadline(signedUpAt: number, now: number): boolean {
  return localDate(now) > deadlineDate(signedUpAt);
}

// "Thursday, December 10"
export function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export const money = (amount: number) => `$${amount.toLocaleString('en-CA')}`;
