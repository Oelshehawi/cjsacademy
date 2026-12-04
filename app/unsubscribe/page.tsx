import type { Metadata } from 'next';
import { openQuizLink } from '../lib/quizToken';
import { QUIZ_CONFIG } from '../quiz/config';
import Wordmark from '../quiz/Wordmark';
import UnsubscribeButton from './UnsubscribeButton';

export const metadata: Metadata = {
  title: 'Unsubscribe | CJS Golf Academy',
  robots: { index: false, follow: false },
};

// "sam@example.com" → "s•••@example.com"
function mask(email: string) {
  const [name, domain] = email.split('@');
  return `${name.slice(0, 1)}•••@${domain}`;
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { t } = await searchParams;
  const token = typeof t === 'string' ? t : '';
  const link = openQuizLink(token);
  const contactEmail = QUIZ_CONFIG.email.replyTo;

  return (
    <main className='min-h-dvh bg-gray-950 text-white'>
      <div className='mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-5'>
        <header className='flex h-10 items-center'>
          <Wordmark />
        </header>
        <section className='flex flex-1 flex-col justify-center py-10'>
          {link ? (
            <>
              <h1 className='text-2xl font-bold leading-tight tracking-tight'>Unsubscribe from {QUIZ_CONFIG.businessName} emails?</h1>
              <p className='mt-3 text-white/80'>
                We&rsquo;ll stop emailing <span className='font-medium text-white'>{mask(link.email)}</span>.
              </p>
              <UnsubscribeButton token={token} contactEmail={contactEmail} />
            </>
          ) : (
            <>
              <h1 className='text-2xl font-bold leading-tight tracking-tight'>This unsubscribe link isn&rsquo;t working.</h1>
              <p className='mt-3 text-white/80'>
                It may have been cut off when it was copied. Open it again from the email, or write to{' '}
                <a href={`mailto:${contactEmail}?subject=Unsubscribe`} className='underline underline-offset-2'>
                  {contactEmail}
                </a>{' '}
                from the address you want removed and we&rsquo;ll do it by hand.
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
