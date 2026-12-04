// Which hosts are this site, for origin checks and for building links in emails.
import { QUIZ_CONFIG } from '../quiz/config';

const OWN_DOMAIN = 'cjsgolfacademy.ca';

export function isOwnHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === OWN_DOMAIN || host.endsWith(`.${OWN_DOMAIN}`);
}

function requestHost(request: Request): string {
  return (request.headers.get('x-forwarded-host') || request.headers.get('host') || '').split(',')[0].trim().toLowerCase();
}

// A browser request from another site has an Origin that isn't ours. No Origin (a server, a
// mail app's one-click unsubscribe) is allowed here; routes that need more check it themselves.
export function isForeignOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const url = new URL(origin);
    return !(isOwnHost(url.hostname) || url.host.toLowerCase() === requestHost(request));
  } catch {
    return true;
  }
}

// Where links in emails point: the site the person signed up on (production, a Vercel
// preview or localhost), else the production address.
export function siteOrigin(request: Request): string {
  const host = requestHost(request);
  const name = host.split(':')[0];
  if (isOwnHost(name) || name.endsWith('.vercel.app')) return `https://${host}`;
  if (name === 'localhost' || name === '127.0.0.1') return `http://${host}`;
  return QUIZ_CONFIG.siteUrl;
}
