// Posts one test form lead and one test booking click straight to Ledge, to check the key and
// the address. Both carry "test": true, so Ledge shows them with a Test badge and leaves them
// out of its reports.
//
//   node --env-file=.env scripts/ledge-test-lead.mjs
//
// (or with LEDGE_LEADS_KEY exported in the shell). 204 means Ledge stored it.
const key = process.env.LEDGE_LEADS_KEY;
if (!key) {
  console.error('LEDGE_LEADS_KEY is not set.');
  process.exit(1);
}
const url = process.env.LEDGE_LEADS_URL || 'https://hardy-pika-392.convex.site/leads';

const now = new Date().toISOString();
const shared = {
  receivedAt: now,
  test: true,
  page: 'https://cjsgolfacademy.ca/?ledge_test=1',
  firstTouch: {
    at: now,
    landingUrl: 'https://cjsgolfacademy.ca/?utm_source=google&utm_medium=organic&utm_campaign=gbp',
    referrer: null,
    utmSource: 'google',
    utmMedium: 'organic',
    utmCampaign: 'gbp',
    utmTerm: null,
    utmContent: null,
    gclid: null,
    gbraid: null,
    wbraid: null,
  },
  lastTouch: null,
};

const payloads = [
  {
    kind: 'form',
    ...shared,
    form: 'ledge_test',
    fields: [
      { label: 'Name', value: 'Ledge test' },
      { label: 'Message', value: 'Test lead from scripts/ledge-test-lead.mjs' },
    ],
  },
  { kind: 'booking_click', ...shared, offer: 'Game Essentials Lesson', price: 170 },
];

let failed = false;
for (const payload of payloads) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    console.log(`${payload.kind}: ${response.status}${response.ok ? '' : ` ${await response.text()}`}`);
    if (response.status !== 204) failed = true;
  } catch (error) {
    failed = true;
    console.log(`${payload.kind}: failed (${error instanceof Error ? error.name : 'error'})`);
  }
}
process.exit(failed ? 1 : 0);
