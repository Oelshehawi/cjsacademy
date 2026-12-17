'use client';

import { trackEvent } from '../lib/analytics';
import { sendBookingClick } from '../lib/ledgeBooking';
import { ONLINE_REVIEW, PREFILL_KEY } from './config';
import type { ReviewPrefill } from './config';

type Source = 'online_review_page' | 'quiz_result' | 'home' | 'programs';

// Opens the payment link in the same tab (the payment page sends them back to the upload page).
// Counts the click in GA4 (buy_click) and in Ledge (a booking click for the offer at its
// price), and, from a quiz result, remembers who they are so the upload page is filled in.
export default function BuyButton({ source, prefill, className, children }: { source: Source; prefill?: ReviewPrefill; className?: string; children: React.ReactNode }) {
  const onClick = () => {
    if (prefill) {
      try {
        window.localStorage.setItem(PREFILL_KEY, JSON.stringify(prefill));
      } catch {
        // storage blocked: they type their details on the upload page
      }
    }
    trackEvent({ name: 'buy_click', params: { offer: 'online_review', source } });
    sendBookingClick(ONLINE_REVIEW.name);
  };

  return (
    <a
      href={ONLINE_REVIEW.paymentUrl}
      onClick={onClick}
      className={
        className ??
        'block w-full rounded-xl bg-emerald-500 px-6 py-4 text-center text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700'
      }
    >
      {children}
    </a>
  );
}
