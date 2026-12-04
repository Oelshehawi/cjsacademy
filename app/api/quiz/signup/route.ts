// Quiz sign-up. Checks the submission (honeypot, rate limit, valid answers), answers with the
// signed link to the result page, and only then, after the response, saves the contact in
// Resend, sends the result email and posts the lead to Ledge. A failure in Resend or Ledge
// is logged and never blocks the result page.
import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { QUIZ_CONFIG } from '../../../quiz/config';
import { FAULTS } from '../../../quiz/drills';
import { resultEmail } from '../../../quiz/emails/result';
import { deadlineDate, formatDay, isPastDeadline } from '../../../quiz/offer';
import { QUESTIONS, answerLabel, parseAnswers } from '../../../quiz/questions';
import { isLocal, mainFault } from '../../../quiz/rules';
import { httpUrlOrNull, isLedgeTest, readTouches, sendToLedge } from '../../../lib/ledge';
import { linkSecretReady, sealQuizLink } from '../../../lib/quizToken';
import { allow, clientIp } from '../../../lib/rateLimit';
import { lookupContact, resendReady, saveContact, sendEmail } from '../../../lib/resendContacts';
import type { ContactProperties } from '../../../lib/resendContacts';
import { isForeignOrigin, isOwnHost, siteOrigin } from '../../../lib/site';

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Letters, spaces, hyphens, apostrophes and full stops only, so the name can't carry a link
// into an email sent to someone else's address.
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}' .-]{0,39}$/u;
const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

export async function POST(request: Request) {
  if (isForeignOrigin(request)) return json(403, { error: 'forbidden' });
  if (!allow(`signup:ip:${clientIp(request)}`, 8, 10 * 60_000)) return json(429, { error: 'rate_limited' });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 10_000) return json(413, { error: 'too_large' });
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return json(400, { error: 'invalid' });
    body = parsed as Record<string, unknown>;
  } catch {
    return json(400, { error: 'invalid' });
  }

  // Honeypot: a field people never see. A bot that fills it gets a normal-looking answer and
  // nothing is saved or sent.
  if (typeof body.company === 'string' && body.company.trim()) return json(200, { ok: true, resultUrl: '/quiz/result' });

  const firstName = typeof body.firstName === 'string' ? body.firstName.trim().replace(/\s+/g, ' ') : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const answers = parseAnswers(body.answers);
  if (!NAME.test(firstName)) return json(400, { error: 'invalid', field: 'firstName' });
  if (email.length > 254 || !EMAIL.test(email)) return json(400, { error: 'invalid', field: 'email' });
  if (!answers) return json(400, { error: 'invalid', field: 'answers' });
  const consent = body.consent === true;

  if (!allow(`signup:email:${email}`, 3, 60 * 60_000)) return json(429, { error: 'rate_limited' });

  if (!linkSecretReady()) {
    console.error('Quiz sign-up refused: QUIZ_LINK_SECRET is not set (32+ characters).');
    return json(503, { error: 'not_configured' });
  }

  // The offer deadline counts from the first sign-up for this email, so retaking the quiz
  // doesn't restart it. If Resend can't be asked quickly, it counts from now.
  const now = Date.now();
  const lookup = await lookupContact(email, 2500);
  const signedUpAt = lookup.state === 'found' && lookup.signedUpAt !== null && lookup.signedUpAt <= now ? lookup.signedUpAt : now;

  const token = sealQuizLink({ email, firstName, answers, signedUpAt });
  if (!token) return json(503, { error: 'not_configured' });

  const fault = mainFault(answers);
  const local = isLocal(answers);
  const deadline = deadlineDate(signedUpAt);
  const pastDeadline = isPastDeadline(signedUpAt, now);
  const touches = await readTouches();
  const origin = siteOrigin(request);

  let page = httpUrlOrNull(body.pageUrl);
  try {
    if (page && !isOwnHost(new URL(page).hostname) && new URL(page).origin !== origin) page = null;
  } catch {
    page = null;
  }

  after(async () => {
    const first = touches.firstTouch;
    let referrerHost = '';
    try {
      if (first?.referrer) referrerHost = new URL(first.referrer).hostname;
    } catch {
      // android-app:// and the like have no useful host
    }
    const properties: ContactProperties = {
      quiz_fault: fault,
      quiz_local: local ? 'yes' : 'no',
      quiz_location: answers.location,
      quiz_experience: answers.experience,
      quiz_score: answers.score,
      quiz_miss: answers.miss,
      quiz_loses: answers.loses,
      quiz_practice: answers.practice,
      quiz_goal: answers.goal,
      quiz_lesson: answers.lesson,
      ...(consent ? { quiz_consent: 'yes', quiz_consent_at: new Date(now).toISOString() } : {}),
    };
    const firstSignup: ContactProperties = {
      quiz_signup_at: new Date(signedUpAt).toISOString(),
      ...(local ? { quiz_offer_deadline: deadline } : {}),
      ...(consent ? {} : { quiz_consent: 'no' }),
      first_source: (first?.utmSource || referrerHost || 'direct').slice(0, 300),
      ...(first?.utmMedium ? { first_medium: first.utmMedium } : {}),
      ...(first?.utmCampaign ? { first_campaign: first.utmCampaign } : {}),
      ...(first ? { first_landing_url: first.landingUrl.slice(0, 500) } : {}),
      ...(first?.referrer ? { first_referrer: first.referrer.slice(0, 500) } : {}),
    };

    const sendResult = async () => {
      if (!resendReady()) return;
      if (!QUIZ_CONFIG.email.mailingAddress.trim()) {
        console.error('Result email not sent: set email.mailingAddress in app/quiz/config.ts (required in every email).');
        return;
      }
      const link = encodeURIComponent(token);
      const message = resultEmail({
        firstName,
        fault,
        local,
        locationLabel: answers.location === 'metro_other' ? 'Metro Vancouver' : answerLabel('location', answers),
        deadlineLabel: formatDay(deadline),
        pastDeadline,
        consent,
        resultUrl: `${origin}/quiz/result?t=${link}&utm_source=email&utm_medium=email&utm_campaign=quiz_result`,
        unsubscribeUrl: `${origin}/unsubscribe?t=${link}`,
      });
      // The same answers from the same address on the same day send one email, not several.
      const sameSubmission = createHash('sha256').update(`${email}|${JSON.stringify(answers)}|${new Date(now).toISOString().slice(0, 10)}`).digest('hex');
      await sendEmail({
        from: `${QUIZ_CONFIG.email.fromName} <${QUIZ_CONFIG.email.from}>`,
        to: email,
        replyTo: QUIZ_CONFIG.email.replyTo,
        ...message,
        headers: {
          'List-Unsubscribe': `<${origin}/api/unsubscribe?t=${link}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        tag: 'quiz_result',
        idempotencyKey: `quiz-result/${sameSubmission.slice(0, 40)}`,
      });
    };

    const ledgeFields = [
      { label: 'Name', value: firstName },
      { label: 'Email', value: email },
      { label: 'Email consent', value: consent ? 'Yes' : 'No' },
      { label: 'Result', value: FAULTS[fault].name },
      { label: 'Local (Metro Vancouver)', value: local ? 'Yes' : 'No' },
      ...(local ? [{ label: `$${QUIZ_CONFIG.offer.offerPrice} price held until`, value: formatDay(deadline) }] : []),
      ...QUESTIONS.map((q) => ({ label: q.label, value: answerLabel(q.id, answers) })),
    ];

    await Promise.allSettled([
      saveContact({ email, firstName, consent, properties, firstSignup, lookup }),
      sendResult(),
      sendToLedge({
        kind: 'form',
        receivedAt: new Date(now).toISOString(),
        test: isLedgeTest(page),
        form: 'swing_quiz',
        page,
        fields: ledgeFields,
        firstTouch: touches.firstTouch,
        lastTouch: touches.lastTouch,
      }),
    ]);
  });

  return json(200, { ok: true, resultUrl: `/quiz/result?t=${encodeURIComponent(token)}`, local });
}
