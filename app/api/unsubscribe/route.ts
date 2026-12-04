// Unsubscribe: marks the Resend contact unsubscribed. Used by the button on /unsubscribe and
// by mail apps' one-click unsubscribe (the List-Unsubscribe-Post header), which POSTs here
// with no Origin. The signed link is the proof of who is asking.
import { openQuizLink } from '../../lib/quizToken';
import { allow, clientIp } from '../../lib/rateLimit';
import { markUnsubscribed } from '../../lib/resendContacts';

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  if (!allow(`unsubscribe:ip:${clientIp(request)}`, 30, 10 * 60_000)) return json(429, { error: 'rate_limited' });
  const link = openQuizLink(new URL(request.url).searchParams.get('t'));
  if (!link) return json(400, { error: 'invalid' });
  return (await markUnsubscribed(link.email)) === 'ok' ? json(200, { ok: true }) : json(502, { error: 'not_saved' });
}

// Opening the link itself changes nothing (mail scanners open links); it shows the page with
// the Unsubscribe button.
export function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('t');
  return Response.redirect(new URL(`/unsubscribe${token ? `?t=${encodeURIComponent(token)}` : ''}`, url), 302);
}
