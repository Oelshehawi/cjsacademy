import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { openQuizLink } from '../../lib/quizToken';
import { QUIZ_CONFIG } from '../../quiz/config';
import { mainFault } from '../../quiz/rules';
import Wordmark from '../../quiz/Wordmark';
import { onlineReviewLive } from '../config';
import type { ReviewPrefill } from '../config';
import UploadForm from './UploadForm';

export const metadata: Metadata = {
  title: 'Upload your swing | CJS Golf Academy',
  robots: { index: false, follow: false },
};

// Where the payment page sends the golfer after paying. Works with no query string. The
// provider's ids (Stripe's session_id, Square's orderId…) are kept and sent to the coaches;
// a signed quiz link (?t=) fills
// in their details, and so does the quiz result they pressed Buy on (saved in the browser).
const IGNORED = /^(t|utm_.*|gclid|gbraid|wbraid|fbclid|ledge_test)$/;

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (!onlineReviewLive()) notFound();
  const params = await searchParams;

  const token = typeof params.t === 'string' ? params.t : '';
  const link = openQuizLink(token);
  const prefill: ReviewPrefill | null = link ? { firstName: link.firstName, email: link.email, fault: mainFault(link.answers), token } : null;

  const square: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (IGNORED.test(key) || typeof value !== 'string' || !value) continue;
    if (Object.keys(square).length < 8) square[key.slice(0, 40)] = value.slice(0, 120);
  }

  return (
    <main className='relative min-h-dvh overflow-x-hidden bg-gray-950 text-white'>
      <div aria-hidden className='pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.18),rgba(0,0,0,0)_70%)]' />
      <div className='relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-5'>
        <header className='flex h-10 items-center'>
          <Wordmark />
        </header>
        <UploadForm prefill={prefill} square={square} />
        <footer className='mt-8 text-center text-xs leading-relaxed text-white/45'>
          {QUIZ_CONFIG.businessName}
          {QUIZ_CONFIG.email.mailingAddress ? `, ${QUIZ_CONFIG.email.mailingAddress}` : ''} ·{' '}
          <Link href='/privacy' target='_blank' className='underline underline-offset-2 hover:text-white/70'>
            Privacy
          </Link>
        </footer>
      </div>
    </main>
  );
}
