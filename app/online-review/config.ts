import { QUIZ_CONFIG } from '../quiz/config';

// The Online Swing Review: everything about the offer that might change lives here.
//
// LAUNCH SWITCH: `checkout`.
// - 'off': the sales page and the upload page are 404s, the home and programs cards are hidden,
//   and golfers outside Metro Vancouver keep the quiz's waitlist.
// - 'pay_after': Buy opens the upload page; the golfer pays after sending their clips. With a
//   `paymentUrl` (a Wave, Stripe or Square payment link, no redirect needed) the confirmation
//   screen and email have a Pay button. Without one, the coaches email a $59 invoice (Wave:
//   "Pay now" by card) and start the review once it's paid.
// - 'pay_first': Buy opens `paymentUrl`, which must send the buyer back to the upload page:
//   - Stripe Payment Link → After payment → "Don't show confirmation page" → redirect to
//     https://www.cjsgolfacademy.ca/online-review/upload?session_id={CHECKOUT_SESSION_ID}
//   - Square payment link → "Redirect to a website after checkout" →
//     https://www.cjsgolfacademy.ca/online-review/upload
//   Whatever ids the provider adds to that address go to the coaches with the upload.
const CHECKOUT = 'off' as 'off' | 'pay_after' | 'pay_first';
const TURNAROUND_HOURS = 48;

export const ONLINE_REVIEW = {
  // Must match the offer name in Ledge (Settings → What counts as a lead).
  name: 'Online Swing Review',
  price: 59,
  currency: 'CAD',
  turnaroundHours: TURNAROUND_HOURS,
  // Roughly how long the coach's voice-over video is.
  videoMinutes: 5,
  checkout: CHECKOUT,
  paymentUrl: '' as string,
  // Named on the pages, in the privacy page and in the emails.
  paymentProvider: 'Wave' as 'Wave' | 'Stripe' | 'Square',
  // pay_after without a payment link: when the golfer is told the invoice will arrive.
  invoiceWithin: 'within 24 hours',

  includes: [
    'A video of your swing with a coach talking you through it, about 5 minutes',
    'The two things to fix first, and why they matter',
    'Two drills to fix them, step by step',
    CHECKOUT === 'pay_after' ? `Back in your inbox within ${TURNAROUND_HOURS} hours of payment` : `Back in your inbox within ${TURNAROUND_HOURS} hours`,
  ],

  clips: {
    // Per clip. A 20-second clip filmed at 1080p is about 20–40 MB; 4K or slow motion is
    // several times that.
    maxMegabytes: 150,
    // Deleted automatically this many days after upload (Vercel Blob `ttlDays`). The privacy
    // page says the same.
    keepDays: 30,
  },
} as const;

export const payAfterUpload = () => ONLINE_REVIEW.checkout === 'pay_after';

export const onlineReviewLive = () =>
  ONLINE_REVIEW.checkout === 'pay_after' || (ONLINE_REVIEW.checkout === 'pay_first' && ONLINE_REVIEW.paymentUrl.trim() !== '');

// Where Buy goes: the payment page first, or straight to the upload page.
export const buyHref = () => (payAfterUpload() ? '/online-review/upload' : ONLINE_REVIEW.paymentUrl);

// The line under each Buy button.
export const checkoutNote = () =>
  payAfterUpload()
    ? `Upload your clips first, then pay by card through ${ONLINE_REVIEW.paymentProvider}.`
    : `Secure checkout with ${ONLINE_REVIEW.paymentProvider}. You'll upload your clips straight after.`;

export const CLIP_ANGLES = ['face-on', 'down-the-line'] as const;
export type ClipAngle = (typeof CLIP_ANGLES)[number];

export const CLIP_LABELS: Record<ClipAngle, string> = {
  'face-on': 'Face-on',
  'down-the-line': 'Down-the-line',
};

// File extensions accepted for clips, and the content type each is uploaded as when the
// browser doesn't say (some Android browsers leave it empty).
export const CLIP_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  avi: 'video/x-msvideo',
};

// The quiz result's prefill, saved in the browser when someone presses Buy on their result
// page, so the upload page can fill in their details.
export const PREFILL_KEY = 'cjs_online_review_prefill';
export type ReviewPrefill = { firstName: string; email: string; fault: string; token: string };

// When the video is due, "Thursday, December 17 at 2:30 p.m.", in the academy's time zone.
export function dueLabel(submittedAt: number): string {
  const due = new Date(submittedAt + ONLINE_REVIEW.turnaroundHours * 3_600_000);
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: QUIZ_CONFIG.timeZone, weekday: 'long', month: 'long', day: 'numeric' }).format(due);
  const time = new Intl.DateTimeFormat('en-CA', { timeZone: QUIZ_CONFIG.timeZone, hour: 'numeric', minute: '2-digit' }).format(due);
  return `${day} at ${time}`;
}
