// Everything about the quiz offer that might change lives here: prices, the monthly cap, the
// deadline, the first-lesson video and the email sender.
// Nothing on the page counts spots or invents a timer: the cap is the academy's real limit
// and the deadline is read from the signed link each person gets.
export const QUIZ_CONFIG = {
  offer: {
    // Must match the offer name in Ledge (Settings → What counts as a lead).
    name: 'First Lesson Assessment',
    minutes: 60,
    offerPrice: 99,
    regularPrice: 170,
    // What a booking after the deadline is counted as in Ledge.
    regularOfferName: 'Game Essentials Lesson',
    // Intro lessons each month. null hides the line.
    monthlyCap: 10 as number | null,
    // The offer price holds until the end of this many days after sign-up (Vancouver time).
    deadlineDays: 7,
    includes: [
      'Your swing filmed and explained',
      'The two things to fix first',
      'A written practice plan to take home',
    ],
  },

  // "What your first lesson looks like". Empty = the video slot is hidden.
  // An .mp4 link or a YouTube link plays with one tap and counts as video_play.
  firstLessonVideoUrl: '' as string,

  email: {
    fromName: 'CJS Golf Academy',
    from: 'hello@cjsgolfacademy.ca',
    replyTo: 'cjsgolfacademy@gmail.com',
    signature: 'Josh & Christine',
    // Required by Canada's anti-spam law in every email. While this is empty the result
    // email is NOT sent (the reason is logged).
    mailingAddress: 'CJS Golf Academy, c/o Savage Creek Golf Course, 7388 No. 6 Road, Richmond, BC V6W 1E1' as string,
  },

  businessName: 'CJS Golf Academy',
  siteUrl: 'https://www.cjsgolfacademy.ca',
  timeZone: 'America/Vancouver',
} as const;
