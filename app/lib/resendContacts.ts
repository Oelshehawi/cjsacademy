// Resend, server only: the quiz's contacts (answers, local or not, first-touch source stored
// as contact properties) and its emails. Every function catches its own failures and logs
// them without personal details, so a Resend problem never changes what the visitor sees.
//
// How Resend behaves (checked against the live API on Dec 3, 2026):
// - creating a contact whose email already exists overwrites it, INCLUDING `unsubscribed`,
//   so an existing contact is always updated instead;
// - updating `properties` changes the keys sent and keeps the rest.
//
// The Resend account also holds other sites' contacts (one list, one contact per email
// address). A segment is a named group inside it: the quiz's contacts go into the segment in
// RESEND_SEGMENT_ID, so they can be listed and emailed apart from the others. `unsubscribed`
// is still one flag per address for the whole account.
import { Resend } from 'resend';
import type { ContactProperty } from './resendProperties';

export type ContactProperties = Partial<Record<ContactProperty, string>>;

// 'unknown' = Resend couldn't be asked (not set up, down, or too slow).
export type ContactLookup =
  | { state: 'found'; signedUpAt: number | null }
  | { state: 'missing' }
  | { state: 'unknown' };

let cached: Resend | null = null;
function client(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  cached ??= new Resend(key);
  return cached;
}

export const resendReady = () => client() !== null;

const describe = (error: unknown) =>
  typeof error === 'object' && error !== null && 'name' in error ? String((error as { name: unknown }).name) : 'error';

export async function lookupContact(email: string, timeoutMs: number): Promise<ContactLookup> {
  const resend = client();
  if (!resend) return { state: 'unknown' };
  try {
    const { data, error } = await resend.contacts.get({ email }, { signal: AbortSignal.timeout(timeoutMs) });
    if (error) return error.name === 'not_found' ? { state: 'missing' } : { state: 'unknown' };
    const saved = data.properties?.quiz_signup_at?.value;
    const at = typeof saved === 'string' ? Date.parse(saved) : NaN;
    return { state: 'found', signedUpAt: Number.isFinite(at) ? at : null };
  } catch {
    return { state: 'unknown' };
  }
}

// Adds the contact, or updates it when it already exists. `consent` is the email consent box:
// ticked subscribes them (again, if they had unsubscribed: it is fresh consent); unticked
// saves a new contact as unsubscribed and leaves an existing contact's choice alone.
// `firstSignup` properties (sign-up time, first-touch source) are only written the first
// time, so a retake never moves them.
export async function saveContact(input: {
  email: string;
  firstName: string;
  consent: boolean;
  properties: ContactProperties;
  firstSignup: ContactProperties;
  lookup: ContactLookup;
}): Promise<void> {
  const resend = client();
  if (!resend) return;
  const { email, firstName, consent } = input;
  const segmentId = process.env.RESEND_SEGMENT_ID;
  try {
    const lookup = input.lookup.state === 'unknown' ? await lookupContact(email, 5000) : input.lookup;
    const signal = () => AbortSignal.timeout(8000);
    if (lookup.state === 'found') {
      const properties = lookup.signedUpAt === null ? { ...input.firstSignup, ...input.properties } : input.properties;
      const { error } = await resend.contacts.update(
        { email, firstName, properties, ...(consent ? { unsubscribed: false } : {}) },
        { signal: signal() },
      );
      if (error) console.error(`Resend contact not updated: ${error.name}`);
      // They may be in the account from another site: make sure they are in the quiz's segment.
      if (segmentId) {
        const added = await resend.contacts.segments.add({ email, segmentId }, { signal: signal() });
        if (added.error) console.error(`Resend contact not added to the segment: ${added.error.name}`);
      }
      return;
    }
    const contact = { email, firstName, unsubscribed: !consent, ...(segmentId ? { segments: [{ id: segmentId }] } : {}) };
    const properties = { ...input.firstSignup, ...input.properties };
    const { error } = await resend.contacts.create({ ...contact, properties }, { signal: signal() });
    if (!error) return;
    console.error(`Resend contact not created: ${error.name}`);
    if (error.name === 'validation_error') {
      // Most likely a property that isn't defined in Resend yet (scripts/resend-setup.mjs).
      // Keep the contact anyway, without the properties.
      const retry = await resend.contacts.create(contact, { signal: signal() });
      if (retry.error) console.error(`Resend contact not created without properties: ${retry.error.name}`);
    }
  } catch (error) {
    console.error(`Resend contact not saved: ${describe(error)}`);
  }
}

// 'ok' when Resend accepted it. Callers that can't lose the email (the online review's
// email to the coaches) check it; the rest ignore it.
export async function sendEmail(input: {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
  tag: string;
  idempotencyKey: string;
}): Promise<Saved> {
  const resend = client();
  if (!resend) return 'failed';
  try {
    const { error } = await resend.emails.send(
      {
        from: input.from,
        to: input.to,
        replyTo: input.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
        headers: input.headers,
        tags: [{ name: 'email', value: input.tag }],
      },
      { idempotencyKey: input.idempotencyKey, signal: AbortSignal.timeout(8000) },
    );
    if (error) console.error(`Resend email not sent: ${error.name}`);
    return error ? 'failed' : 'ok';
  } catch (error) {
    console.error(`Resend email not sent: ${describe(error)}`);
    return 'failed';
  }
}

// For the two buttons that must tell the person honestly whether it worked.
export type Saved = 'ok' | 'failed';

export async function markWaitlist(email: string): Promise<Saved> {
  const resend = client();
  if (!resend) return 'failed';
  try {
    const update = () => resend.contacts.update({ email, properties: { quiz_waitlist: 'yes' } }, { signal: AbortSignal.timeout(8000) });
    let { error } = await update();
    if (error?.name === 'not_found') {
      // Tapped within a second of signing up: the contact is still being saved. Try once more.
      await new Promise((resolve) => setTimeout(resolve, 2000));
      ({ error } = await update());
    }
    if (error) console.error(`Resend waitlist not saved: ${error.name}`);
    return error ? 'failed' : 'ok';
  } catch (error) {
    console.error(`Resend waitlist not saved: ${describe(error)}`);
    return 'failed';
  }
}

// A contact Resend doesn't have can't be emailed by it, so that counts as unsubscribed.
export async function markUnsubscribed(email: string): Promise<Saved> {
  const resend = client();
  if (!resend) return 'failed';
  try {
    const { error } = await resend.contacts.update({ email, unsubscribed: true }, { signal: AbortSignal.timeout(8000) });
    if (!error || error.name === 'not_found') return 'ok';
    console.error(`Resend unsubscribe not saved: ${error.name}`);
    return 'failed';
  } catch (error) {
    console.error(`Resend unsubscribe not saved: ${describe(error)}`);
    return 'failed';
  }
}
