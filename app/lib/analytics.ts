// Google Analytics 4. Tracking is off unless NEXT_PUBLIC_GA_ID is set (e.g. G-XXXXXXXXXX).
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type Coach = 'josh' | 'christine';
type Funnel = 'swing_quiz';

// Event names are what GA4 shows. Mark booking_click and signup as key events in GA4
// (Admin → Events) so they count as conversions. Both coaches book on Google Calendar in a
// new tab, so a finished booking can't be seen from the site.
//
// The funnel events (funnel_view → quiz_start → quiz_complete → signup → offer_view →
// video_play → booking_click) use the same names on every site the agency runs.
type AnalyticsEvent =
  | { name: 'booking_click'; params: { coach: Coach; source: 'pricing' | 'coach_page' | 'quiz_offer'; package?: string } }
  | { name: 'email_click'; params: { source: string } }
  | { name: 'funnel_view'; params: { funnel: Funnel } }
  | { name: 'quiz_start'; params: { funnel: Funnel } }
  | { name: 'quiz_complete'; params: { funnel: Funnel } }
  // An email was captured. `local` = Metro Vancouver; `consent` = ticked the email box.
  | { name: 'signup'; params: { funnel: Funnel; local: boolean; consent: boolean } }
  | { name: 'offer_view'; params: { funnel: Funnel; offer: 'first_lesson' | 'first_lesson_regular_price' | 'online_waitlist' | 'online_review' } }
  | { name: 'video_play'; params: { video: 'first_lesson' | 'drill' } }
  | { name: 'waitlist_join'; params: { funnel: Funnel } }
  // Online Swing Review: Buy opened the payment link (mark it a key event in GA4), and
  // the clips were sent after paying.
  | { name: 'buy_click'; params: { offer: 'online_review'; source: 'online_review_page' | 'quiz_result' | 'home' | 'programs' | 'upload_done' } }
  | { name: 'review_submitted'; params: { offer: 'online_review'; from_quiz: boolean } };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// gtag loads after the page becomes interactive, so an event fired on page load (funnel_view)
// can arrive first. Those wait here, for up to 10 seconds, and are sent once gtag is ready.
const waiting: AnalyticsEvent[] = [];
let timer: ReturnType<typeof setInterval> | null = null;

function flush(startedAt: number) {
  if (window.gtag) for (const event of waiting.splice(0)) window.gtag('event', event.name, event.params);
  if (timer && (!waiting.length || Date.now() - startedAt > 10_000)) {
    clearInterval(timer);
    timer = null;
    waiting.length = 0;
  }
}

export function trackEvent(event: AnalyticsEvent) {
  if (typeof window === 'undefined' || !GA_ID) return;
  if (window.gtag) {
    window.gtag('event', event.name, event.params);
    return;
  }
  waiting.push(event);
  if (!timer) {
    const startedAt = Date.now();
    timer = setInterval(() => flush(startedAt), 250);
  }
}
