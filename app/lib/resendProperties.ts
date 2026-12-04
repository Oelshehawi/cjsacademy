// The custom properties the quiz saves on each Resend contact. Resend refuses a contact whose
// properties aren't defined in the account first, so after adding a key here run:
//   node --env-file=.env scripts/resend-setup.mjs
// Keep this file free of imports: the setup script loads it directly.
export const CONTACT_PROPERTIES = [
  // The result and the answers (option ids from app/quiz/questions.ts).
  'quiz_fault',
  'quiz_local', // "yes" (Metro Vancouver) or "no"
  'quiz_location',
  'quiz_experience',
  'quiz_score',
  'quiz_miss',
  'quiz_loses',
  'quiz_practice',
  'quiz_goal',
  'quiz_lesson',
  // First sign-up time (ISO). Follow-up emails and the offer deadline count from here.
  'quiz_signup_at',
  'quiz_offer_deadline', // locals only, e.g. "2026-12-10"
  // Whether they ticked the email consent box, and when.
  'quiz_consent', // "yes" or "no"
  'quiz_consent_at',
  'quiz_waitlist', // "yes" once they join the online swing review waitlist
  // Where their first visit came from.
  'first_source',
  'first_medium',
  'first_campaign',
  'first_landing_url',
  'first_referrer',
] as const;

export type ContactProperty = (typeof CONTACT_PROPERTIES)[number];
