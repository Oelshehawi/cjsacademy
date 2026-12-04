// "Join the waitlist" on the result page: one tap, the email comes from the signed link.
// Marks the Resend contact. Unlike sign-up, this answers honestly when the save fails, so
// nobody is told they're on a list they aren't on.
import { openQuizLink } from '../../../lib/quizToken';
import { allow, clientIp } from '../../../lib/rateLimit';
import { markWaitlist } from '../../../lib/resendContacts';
import { isForeignOrigin } from '../../../lib/site';

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  if (isForeignOrigin(request)) return json(403, { error: 'forbidden' });
  if (!allow(`waitlist:ip:${clientIp(request)}`, 10, 10 * 60_000)) return json(429, { error: 'rate_limited' });
  let token: unknown;
  try {
    token = ((await request.json()) as { t?: unknown })?.t;
  } catch {
    return json(400, { error: 'invalid' });
  }
  const link = openQuizLink(token);
  if (!link) return json(400, { error: 'invalid' });
  return (await markWaitlist(link.email)) === 'ok' ? json(200, { ok: true }) : json(502, { error: 'not_saved' });
}
