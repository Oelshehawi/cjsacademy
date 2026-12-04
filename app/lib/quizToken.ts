// The signed link. Each sign-up gets a token that carries their name, email, answers and
// sign-up time, encrypted and tamper-proof (AES-256-GCM with QUIZ_LINK_SECRET). The result
// page reads the sign-up time from it to decide whether the offer price still holds, and the
// unsubscribe page reads the email. Nothing is stored on the site. Server only.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { decodeAnswers, encodeAnswers } from '../quiz/questions';
import type { Answers } from '../quiz/questions';

export type QuizLink = {
  email: string;
  firstName: string;
  answers: Answers;
  // When they first signed up (ms). The offer deadline counts from here.
  signedUpAt: number;
};

type Stored = { v: 1; e: string; n: string; a: number[]; t: number };

function secretKey(): Buffer | null {
  const secret = process.env.QUIZ_LINK_SECRET;
  if (!secret || secret.length < 32) return null;
  return createHash('sha256').update(secret).digest();
}

export const linkSecretReady = () => secretKey() !== null;

export function sealQuizLink(link: QuizLink): string | null {
  const key = secretKey();
  if (!key) return null;
  const stored: Stored = { v: 1, e: link.email, n: link.firstName, a: encodeAnswers(link.answers), t: link.signedUpAt };
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(stored), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}

// null for anything missing, altered or made with another secret.
export function openQuizLink(token: unknown): QuizLink | null {
  const key = secretKey();
  if (!key || typeof token !== 'string' || token.length < 40 || token.length > 2000) return null;
  try {
    const raw = Buffer.from(token, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const text = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    const stored = JSON.parse(text) as Partial<Stored>;
    const answers = decodeAnswers(stored.a);
    if (stored.v !== 1 || typeof stored.e !== 'string' || typeof stored.n !== 'string' || typeof stored.t !== 'number' || !answers) return null;
    return { email: stored.e, firstName: stored.n, answers, signedUpAt: stored.t };
  } catch {
    return null;
  }
}
