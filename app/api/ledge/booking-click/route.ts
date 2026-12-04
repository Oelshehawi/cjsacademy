// A Book button opened a booking page: tells Ledge which offer it was, at the offer's list
// price (from the map in the code, never from the browser), with how the visitor arrived.
// Always answers 204 straight away; the send to Ledge happens after the response.
import { after } from 'next/server';
import { httpUrlOrNull, isLedgeTest, readTouches, sendToLedge } from '../../../lib/ledge';
import { LEDGE_OFFERS } from '../../../lib/ledgeOffers';
import { allow, clientIp } from '../../../lib/rateLimit';
import { isForeignOrigin, isOwnHost, siteOrigin } from '../../../lib/site';

const noContent = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  if (isForeignOrigin(request)) return new Response(null, { status: 403 });
  if (!allow(`booking:ip:${clientIp(request)}`, 30, 10 * 60_000)) return noContent();

  let offer: unknown;
  let page: string | null = null;
  try {
    const text = await request.text();
    if (text.length > 5000) return noContent();
    const body = JSON.parse(text) as { offer?: unknown; page?: unknown };
    offer = body?.offer;
    page = httpUrlOrNull(body?.page);
    if (page && !isOwnHost(new URL(page).hostname) && new URL(page).origin !== siteOrigin(request)) page = null;
  } catch {
    return noContent();
  }
  if (typeof offer !== 'string' || !Object.hasOwn(LEDGE_OFFERS, offer)) return noContent();

  const name = offer;
  const touches = await readTouches();
  after(() =>
    sendToLedge({
      kind: 'booking_click',
      receivedAt: new Date().toISOString(),
      test: isLedgeTest(page),
      offer: name,
      price: LEDGE_OFFERS[name],
      page,
      firstTouch: touches.firstTouch,
      lastTouch: touches.lastTouch,
    }),
  );
  return noContent();
}
