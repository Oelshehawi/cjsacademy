// One-off Resend setup: defines the contact properties the quiz saves (Resend refuses a
// contact whose properties aren't defined first). Safe to run again: it only adds missing ones.
//
//   node --env-file=.env scripts/resend-setup.mjs
//
// Needs Node 22.18 or newer (it loads a .ts file directly) and a full-access RESEND_API_KEY.
import { Resend } from 'resend';
import { CONTACT_PROPERTIES } from '../app/lib/resendProperties.ts';

const key = process.env.RESEND_API_KEY;
if (!key) {
  console.error('RESEND_API_KEY is not set.');
  process.exit(1);
}
const resend = new Resend(key);

const existing = new Set();
let after;
for (;;) {
  const page = await resend.contactProperties.list({ limit: 100, ...(after ? { after } : {}) });
  if (page.error) {
    console.error(`Could not list contact properties: ${page.error.name} (${page.error.message})`);
    process.exit(1);
  }
  for (const property of page.data.data) existing.add(property.key);
  if (!page.data.has_more || !page.data.data.length) break;
  after = page.data.data.at(-1).id;
}

let failed = false;
for (const propertyKey of CONTACT_PROPERTIES) {
  if (existing.has(propertyKey)) {
    console.log(`ok       ${propertyKey}`);
    continue;
  }
  const created = await resend.contactProperties.create({ key: propertyKey, type: 'string' });
  if (created.error) {
    failed = true;
    console.error(`FAILED   ${propertyKey}: ${created.error.name} (${created.error.message})`);
  } else {
    console.log(`created  ${propertyKey}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 250)); // stay well under the rate limit
}
process.exit(failed ? 1 : 0);
