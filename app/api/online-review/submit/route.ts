// Online Swing Review: the golfer's details and their two uploaded clips. The email to the
// coaches is the one thing that can't be lost, so it is sent before answering and a failure
// is reported to the golfer (their clips stay uploaded, so they just press Send again). The
// golfer's confirmation and the Ledge lead go after the response, like the quiz's.
import { createHash } from 'node:crypto';
import { head } from '@vercel/blob';
import { after } from 'next/server';
import { CLIP_ANGLES, CLIP_LABELS, ONLINE_REVIEW, onlineReviewLive, payAfterUpload } from '../../../online-review/config';
import type { ClipAngle } from '../../../online-review/config';
import { coachEmail, confirmationEmail } from '../../../online-review/emails';
import type { ReviewRequest } from '../../../online-review/emails';
import { QUIZ_CONFIG } from '../../../quiz/config';
import { FAULTS } from '../../../quiz/drills';
import { FAULT_IDS, mainFault } from '../../../quiz/rules';
import type { Fault } from '../../../quiz/rules';
import { httpUrlOrNull, isLedgeTest, readTouches, sendToLedge } from '../../../lib/ledge';
import { openQuizLink } from '../../../lib/quizToken';
import { allow, clientIp } from '../../../lib/rateLimit';
import { resendReady, sendEmail } from '../../../lib/resendContacts';
import { isForeignOrigin, isOwnHost, siteOrigin } from '../../../lib/site';

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Letters, spaces, hyphens, apostrophes and full stops only (as the quiz), so the name can't
// carry a link into the confirmation email.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]{0,59}$/u;
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
const SQUARE_KEY = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
const SQUARE_VALUE = /^[A-Za-z0-9_.:-]{1,120}$/;

// A clip link must be a file this site uploaded to its own Blob store.
function clipPath(value: unknown, angle: ClipAngle): string | null {
  if (typeof value !== 'string' || value.length > 500) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.public.blob.vercel-storage.com')) return null;
    return url.pathname.startsWith(`/online-review/${angle}`) ? value : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!onlineReviewLive()) return json(404, { error: 'not_found' });
  if (isForeignOrigin(request)) return json(403, { error: 'forbidden' });
  if (!allow(`review-submit:ip:${clientIp(request)}`, 6, 10 * 60_000)) return json(429, { error: 'rate_limited' });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 20_000) return json(413, { error: 'too_large' });
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return json(400, { error: 'invalid' });
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: 'invalid' });
  }

  // Honeypot, as on the quiz.
  if (typeof body.company === 'string' && body.company.trim()) return json(200, { ok: true });

  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const handedness = body.handedness === 'left' || body.handedness === 'right' ? body.handedness : null;
  const wantsToFix = typeof body.wantsToFix === 'string' ? body.wantsToFix.trim().slice(0, 1000) : '';
  if (!NAME.test(name)) return json(400, { error: 'invalid', field: 'name' });
  if (email.length > 254 || !EMAIL.test(email)) return json(400, { error: 'invalid', field: 'email' });
  if (!handedness) return json(400, { error: 'invalid', field: 'handedness' });

  // The quiz result: from the signed quiz link when there is one (it can't be altered),
  // otherwise what they picked.
  const link = openQuizLink(body.t);
  const picked = typeof body.quizResult === 'string' && (FAULT_IDS as readonly string[]).includes(body.quizResult) ? (body.quizResult as Fault) : null;
  const fault: Fault | null = link ? mainFault(link.answers) : picked;
  const quizResult = fault ? FAULTS[fault].name : 'Not taken';

  const clipUrls = body.clips as Record<string, unknown> | undefined;
  const urls = CLIP_ANGLES.map((angle) => clipPath(clipUrls?.[angle], angle));
  if (urls.some((url) => !url)) return json(400, { error: 'invalid', field: 'clips' });

  const squareIds: string[] = [];
  if (typeof body.square === 'object' && body.square !== null) {
    for (const [key, value] of Object.entries(body.square as Record<string, unknown>).slice(0, 8)) {
      if (SQUARE_KEY.test(key) && typeof value === 'string' && SQUARE_VALUE.test(value)) squareIds.push(`${key} ${value}`);
    }
  }

  if (!allow(`review-submit:email:${email}`, 4, 60 * 60_000)) return json(429, { error: 'rate_limited' });
  if (!resendReady() || !QUIZ_CONFIG.email.mailingAddress.trim()) {
    console.error('Online review not sent: RESEND_API_KEY or the mailing address is missing.');
    return json(503, { error: 'not_configured' });
  }

  // Check each clip really is in the store, and is a video.
  const clips: ReviewRequest['clips'] = [];
  try {
    for (const [index, angle] of CLIP_ANGLES.entries()) {
      const blob = await head(urls[index]!);
      if (!blob.contentType.startsWith('video/')) return json(400, { error: 'invalid', field: 'clips' });
      clips.push({ label: CLIP_LABELS[angle], url: blob.url, megabytes: Math.max(1, Math.round(blob.size / 1024 / 1024)) });
    }
  } catch (error) {
    console.error(`Online review clip not found: ${error instanceof Error ? error.name : 'error'}`);
    return json(400, { error: 'invalid', field: 'clips' });
  }

  const now = Date.now();
  const review: ReviewRequest = { name, email, handedness, quizResult, fromQuiz: Boolean(link), wantsToFix, clips, squareIds, submittedAt: now };
  // Pressing Send twice for the same clips sends each email once.
  const sameRequest = createHash('sha256').update(`${email}|${clips.map((clip) => clip.url).join('|')}`).digest('hex').slice(0, 40);
  const from = `${QUIZ_CONFIG.email.fromName} <${QUIZ_CONFIG.email.from}>`;

  // Outside production (Vercel previews, local), the coaches' copy goes to
  // ONLINE_REVIEW_COACH_INBOX when it is set, marked [TEST], so test runs don't reach them.
  const production = process.env.VERCEL_ENV === 'production';
  const coachInbox = (!production && process.env.ONLINE_REVIEW_COACH_INBOX?.trim()) || QUIZ_CONFIG.email.replyTo;
  const forCoaches = coachEmail(review);
  const toCoaches = await sendEmail({
    from,
    to: coachInbox,
    replyTo: email,
    ...forCoaches,
    subject: production ? forCoaches.subject : `[TEST] ${forCoaches.subject}`,
    headers: {},
    tag: 'online_review_coach',
    idempotencyKey: `online-review-coach/${sameRequest}`,
  });
  if (toCoaches !== 'ok') return json(502, { error: 'not_sent' });

  const touches = await readTouches();
  const origin = siteOrigin(request);
  let page = httpUrlOrNull(body.pageUrl);
  try {
    if (page && !isOwnHost(new URL(page).hostname) && new URL(page).origin !== origin) page = null;
  } catch {
    page = null;
  }

  after(async () => {
    await Promise.allSettled([
      sendEmail({
        from,
        to: email,
        replyTo: QUIZ_CONFIG.email.replyTo,
        ...confirmationEmail(review),
        headers: {},
        tag: 'online_review_confirmation',
        idempotencyKey: `online-review-confirmation/${sameRequest}`,
      }),
      // The clips stay out of Ledge: it gets the request, not the videos.
      sendToLedge({
        kind: 'form',
        receivedAt: new Date(now).toISOString(),
        test: isLedgeTest(page),
        form: 'online_review',
        page,
        fields: [
          { label: 'Offer', value: ONLINE_REVIEW.name },
          { label: 'Price', value: `$${ONLINE_REVIEW.price} ${ONLINE_REVIEW.currency}` },
          { label: 'Payment', value: payAfterUpload() ? `Not yet: pays after upload (${ONLINE_REVIEW.paymentProvider})` : `Paid first (${ONLINE_REVIEW.paymentProvider})` },
          { label: 'Name', value: name },
          { label: 'Email', value: email },
          { label: 'Handedness', value: handedness === 'left' ? 'Left' : 'Right' },
          { label: 'Quiz result', value: quizResult },
          ...(wantsToFix ? [{ label: 'Wants to fix', value: wantsToFix }] : []),
          ...(squareIds.length ? [{ label: `${ONLINE_REVIEW.paymentProvider} ids`, value: squareIds.join(', ') }] : []),
        ],
        firstTouch: touches.firstTouch,
        lastTouch: touches.lastTouch,
      }),
    ]);
  });

  return json(200, { ok: true });
}
