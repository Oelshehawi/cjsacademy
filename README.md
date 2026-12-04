# ⛳ CJS Academy — Elevate Your Golf Game

**CJS Academy** is a clean, modern landing page for a professional golf academy, designed to showcase services and make booking lessons simple and intuitive.

---

## 🎯 What the Site Offers

- **Overview of Services**  
  Highlighting lesson types, coaching programs, and training options.

- **Easy Booking Options**  
  Visitors can book sessions directly through the site—private lessons, group classes, or specialty clinics.

- **Responsive Design**  
  Optimized for both desktop and mobile viewing to ensure a smooth user experience.

- **Modern Aesthetic**  
  Built with clean visuals and focused calls-to-action to convert visitors into students.

---

## 🛠 Built With

- **Next.js** — Fast, SEO-friendly React framework  
- **Tailwind CSS** — For sleek, responsive UI  
- **Booking Integration** — (e.g., Calendly, custom backend, or third-party form)  

---

## 🏌️ Swing quiz funnel (`/quiz`)

A 2-minute quiz that gives a golfer one of six results (slice, hook, topping it, hitting it fat,
short game, fundamentals), its drill and a practice plan, in exchange for an email. Metro Vancouver golfers then see the first-lesson offer; everyone else
can join the online swing review waitlist.

**Launch switch:** `QUIZ_LIVE` in `next.config.ts`. While it is `false`, the bio links (`/ig`,
`/tt`, `/yt`, `/fb`) still go to the home page and `/quiz` is reachable only by its link, so it
can be deployed and tested first. Set it to `true` to send bio traffic to the quiz.

**Files you edit**

| What | Where |
|---|---|
| Prices, monthly cap, deadline days, first-lesson video, email sender, mailing address | `app/quiz/config.ts` |
| Each result's explanation, drill steps and **video link** (YouTube Shorts link preferred: plays are counted; Instagram links embed but can't be counted) | `app/quiz/drills.ts` |
| The questions | `app/quiz/questions.ts` (add options at the end only) |
| How answers become a result | `app/quiz/rules.ts` |
| The result email's wording | `app/quiz/emails/result.ts` |
| Privacy text | `app/privacy/page.tsx` |

**How it works**

- Sign-up (`app/api/quiz/signup`) answers with a signed link to `/quiz/result`. The link holds the
  name, email, answers and sign-up time, encrypted. Nothing is stored on the site.
- The offer price holds until the end of the 7th day after the first sign-up (Vancouver time).
  The page reads that date from the link and shows the regular price afterwards.
- After the response, the contact is saved in Resend (answers and first-visit source as contact
  properties), the result email is sent, and the lead is posted to Ledge. Any of these can fail
  without affecting the result page.
- The email consent box is optional. Unticked: one result email, contact saved as unsubscribed.
- `/unsubscribe` marks the Resend contact unsubscribed.
- Book buttons across the site report the chosen offer to Ledge (`app/api/ledge/booking-click`).

**Environment variables** (server only; set in Vercel and in `.env` locally)

| Name | For |
|---|---|
| `QUIZ_LINK_SECRET` | Signs the result links. 32+ random characters. Changing it breaks links already sent. |
| `RESEND_API_KEY` | Resend, full access (contacts and sending). Without it nothing is saved or sent. |
| `RESEND_SEGMENT_ID` | The Resend segment (list) the quiz's contacts go into, apart from other sites' contacts in the same account. `scripts/resend-setup.mjs` creates it and prints the ID. Without it contacts are saved with no segment. |
| `LEDGE_LEADS_KEY` | Ledge leads. Without it nothing is posted to Ledge. |
| `LEDGE_LEADS_URL` | Optional: a different Ledge address (for a test Ledge). |

**Scripts**

```bash
node --env-file=.env scripts/resend-setup.mjs     # define the contact properties and the segment in Resend (once, and after adding a property)
node --env-file=.env scripts/ledge-test-lead.mjs  # send a test lead and booking click to Ledge (204 = stored)
```
