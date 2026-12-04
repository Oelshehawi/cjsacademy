// Server side of Ledge (the marketing agency's reporting tool): reads the visitor's first and
// last touch from the ledge_touch cookie and posts leads and booking clicks to Ledge. The key
// is only ever read here, from LEDGE_LEADS_KEY. A Ledge failure is logged and never changes
// what the visitor sees.
import { cookies } from 'next/headers';

const LEDGE_URL = 'https://hardy-pika-392.convex.site/leads';

const TAGS = ['utmSource', 'utmMedium', 'utmCampaign', 'utmTerm', 'utmContent', 'gclid', 'gbraid', 'wbraid'] as const;
type Tag = (typeof TAGS)[number];

export type Touch = { at: string; landingUrl: string; referrer: string | null } & Record<Tag, string | null>;
export type Touches = { firstTouch: Touch | null; lastTouch: Touch | null };

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})$/;

function isHttpUrl(value: unknown, max: number): value is string {
  if (typeof value !== 'string' || !value || value.length > max) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

// One touch from the cookie, cleaned to exactly what Ledge accepts (it refuses unknown keys
// and bad values), or null.
function cleanTouch(value: unknown): Touch | null {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.at !== 'string' || !ISO.test(raw.at) || !isHttpUrl(raw.landingUrl, 2000)) return null;
  let referrer: string | null = null;
  if (typeof raw.referrer === 'string' && raw.referrer.length <= 2000) {
    try {
      if (['https:', 'http:', 'android-app:'].includes(new URL(raw.referrer).protocol)) referrer = raw.referrer;
    } catch {
      // Not a URL: leave it out.
    }
  }
  const touch = { at: raw.at, landingUrl: raw.landingUrl, referrer } as Touch;
  for (const tag of TAGS) {
    const v = raw[tag];
    touch[tag] = typeof v === 'string' && v.trim() ? v.trim().slice(0, 300) : null;
  }
  return touch;
}

// A missing or broken cookie means no touches, not an error.
export async function readTouches(): Promise<Touches> {
  try {
    const raw = (await cookies()).get('ledge_touch')?.value;
    if (!raw) return { firstTouch: null, lastTouch: null };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = JSON.parse(decodeURIComponent(raw));
    }
    const both = (parsed ?? {}) as { first?: unknown; last?: unknown };
    return { firstTouch: cleanTouch(both.first), lastTouch: cleanTouch(both.last) };
  } catch {
    return { firstTouch: null, lastTouch: null };
  }
}

// true only for a page URL carrying ?ledge_test=1 (Ledge shows it with a Test badge).
export function isLedgeTest(pageUrl: string | null): boolean {
  if (!pageUrl) return false;
  try {
    return new URL(pageUrl).searchParams.get('ledge_test') === '1';
  } catch {
    return false;
  }
}

export const httpUrlOrNull = (value: unknown): string | null => (isHttpUrl(value, 2000) ? value : null);

export type LedgeFormLead = {
  kind: 'form';
  receivedAt: string;
  test: boolean;
  form: string;
  page: string | null;
  fields: { label: string; value: string }[];
} & Touches;

export type LedgeBookingClick = {
  kind: 'booking_click';
  receivedAt: string;
  test: boolean;
  offer: string;
  price: number | null;
  page: string | null;
} & Touches;

export async function sendToLedge(payload: LedgeFormLead | LedgeBookingClick): Promise<void> {
  const key = process.env.LEDGE_LEADS_KEY;
  if (!key) return; // not set up on this environment
  try {
    const response = await fetch(process.env.LEDGE_LEADS_URL || LEDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) console.error(`Ledge lead not sent: ${response.status}`);
  } catch (error) {
    console.error(`Ledge lead not sent: ${error instanceof Error ? error.name : 'error'}`);
  }
}
