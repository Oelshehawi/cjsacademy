'use client';

import { useEffect } from 'react';

// Remembers how a visitor first and last arrived (landing page, external referrer, utm tags
// and ad click IDs) in a first-party cookie named ledge_touch, kept for 90 days. The server
// reads it when someone signs up or opens a booking page, so the agency's reports (Ledge)
// can show which reel, post or search brought them. Renders nothing.

const OWN_DOMAIN = 'cjsgolfacademy.ca';
const TAGS = [
  ['utm_source', 'utmSource'],
  ['utm_medium', 'utmMedium'],
  ['utm_campaign', 'utmCampaign'],
  ['utm_term', 'utmTerm'],
  ['utm_content', 'utmContent'],
  ['gclid', 'gclid'],
  ['gbraid', 'gbraid'],
  ['wbraid', 'wbraid'],
] as const;

type Touch = { at: string; landingUrl: string; referrer: string | null } & Record<(typeof TAGS)[number][1], string | null>;

function externalReferrer(): string | null {
  const referrer = document.referrer;
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    if (url.protocol === 'android-app:') return referrer.slice(0, 1000);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    const own = host === OWN_DOMAIN || host.endsWith(`.${OWN_DOMAIN}`) || host === window.location.hostname;
    return own ? null : referrer.slice(0, 1000);
  } catch {
    return null;
  }
}

export default function LeadTouch() {
  useEffect(() => {
    try {
      const landing = new URL(window.location.href);
      // The quiz's signed link is not part of how someone arrived.
      landing.searchParams.delete('t');
      const touch = { at: new Date().toISOString(), landingUrl: landing.toString().slice(0, 1000), referrer: externalReferrer() } as Touch;
      let tagged = false;
      for (const [param, key] of TAGS) {
        const value = landing.searchParams.get(param)?.slice(0, 300) || null;
        touch[key] = value;
        if (value) tagged = true;
      }

      let saved: { first?: Touch; last?: Touch } = {};
      const cookie = document.cookie.split('; ').find((row) => row.startsWith('ledge_touch='));
      if (cookie) {
        try {
          saved = JSON.parse(decodeURIComponent(cookie.slice('ledge_touch='.length))) ?? {};
        } catch {
          saved = {};
        }
      }

      // "first" is set once. "last" moves only when this landing says where it came from.
      const first = saved.first ?? touch;
      const last = !saved.last || tagged || touch.referrer ? touch : saved.last;
      const value = encodeURIComponent(JSON.stringify({ first, last }));
      document.cookie = `ledge_touch=${value}; path=/; max-age=${90 * 86_400}; SameSite=Lax; Secure`;
    } catch {
      // Cookies blocked or similar: the site works the same without it.
    }
  }, []);

  return null;
}
