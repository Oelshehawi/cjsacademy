import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { openQuizLink } from '../../lib/quizToken';
import { ONLINE_REVIEW, onlineReviewLive } from '../../online-review/config';
import { QUIZ_CONFIG } from '../config';
import { FAULTS, LEVEL_PLANS, PRACTICE_NOTES } from '../drills';
import { deadlineDate, formatDay, isPastDeadline, money } from '../offer';
import { isLocal, level, mainFault } from '../rules';
import Wordmark from '../Wordmark';
import OfferSection from './OfferSection';
import OnlineReviewSection from './OnlineReviewSection';
import VideoEmbed from './VideoEmbed';
import WaitlistSection from './WaitlistSection';

export const metadata: Metadata = {
  title: 'Your swing quiz result | CJS Golf Academy',
  robots: { index: false, follow: false },
};

// The result page. Everything on it comes from the signed link (?t=…): the answers decide the
// fault, drill and plan, and the sign-up time decides whether the offer price still holds.
export default async function ResultPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { t } = await searchParams;
  const token = typeof t === 'string' ? t : '';
  const link = openQuizLink(token);

  if (!link) {
    return (
      <Shell>
        <section className='flex flex-1 flex-col justify-center py-10'>
          <h1 className='text-2xl font-bold leading-tight tracking-tight'>This result link isn&rsquo;t working.</h1>
          <p className='mt-3 text-white/80'>It may have been cut off when it was copied. Open it again from your email, or take the quiz again. It takes 60 seconds.</p>
          <Link
            href='/quiz'
            className='mt-6 block w-full rounded-xl bg-emerald-500 px-6 py-4 text-center text-lg font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300'
          >
            Take the quiz
          </Link>
        </section>
      </Shell>
    );
  }

  const fault = FAULTS[mainFault(link.answers)];
  const plan = LEVEL_PLANS[level(link.answers)];
  const practiceNote = PRACTICE_NOTES[link.answers.practice];
  const local = isLocal(link.answers);
  const pastDeadline = isPastDeadline(link.signedUpAt, Date.now());
  const deadlineLabel = formatDay(deadlineDate(link.signedUpAt));
  const reviewLive = onlineReviewLive();

  return (
    <Shell>
      <section className='pt-8'>
        <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>{link.firstName}, here&rsquo;s what&rsquo;s costing you the most strokes</p>
        <h1 className='mt-3 text-[2rem] font-bold leading-[1.15] tracking-tight text-balance'>{fault.title}</h1>
        <div className='mt-5 space-y-4 text-lg leading-relaxed text-white/85'>
          {fault.why.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        {/* The offer is a long scroll down on a phone, so say it exists up here. */}
        <a
          href='#offer'
          className='mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300'
        >
          {!local
            ? reviewLive
              ? `Not in Metro Vancouver? Online swing review, ${money(ONLINE_REVIEW.price)}`
              : 'Not in Metro Vancouver? Online waitlist'
            : pastDeadline
              ? 'Book a first lesson'
              : `Your first lesson for ${money(QUIZ_CONFIG.offer.offerPrice)}, until ${deadlineLabel.replace(/^\w+, /, '')}`}
          <ArrowDown className='h-4 w-4 shrink-0' aria-hidden />
        </a>
      </section>

      <section className='mt-8 rounded-2xl border border-white/10 bg-white/5 p-5'>
        <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Your drill</p>
        <h2 className='mt-2 text-2xl font-bold leading-tight tracking-tight'>{fault.drill.name}</h2>
        {fault.drill.reelUrl && (
          <div className='mt-4'>
            <VideoEmbed url={fault.drill.reelUrl} title={`Watch the drill: ${fault.drill.name}`} video='drill' />
          </div>
        )}
        <ol className='mt-5 space-y-4'>
          {fault.drill.steps.map((step, index) => (
            <li key={step} className='flex gap-3 text-white/90'>
              <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-semibold text-emerald-300'>{index + 1}</span>
              <span className='leading-relaxed'>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className='mt-6 rounded-2xl border border-white/10 bg-white/5 p-5'>
        <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Your plan</p>
        <h2 className='mt-2 text-2xl font-bold leading-tight tracking-tight'>{plan.name}</h2>
        <ul className='mt-4 space-y-3'>
          {plan.steps.map((step) => (
            <li key={step} className='flex gap-3 leading-relaxed text-white/90'>
              <span aria-hidden className='mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400' />
              {step}
            </li>
          ))}
        </ul>
        {practiceNote && <p className='mt-4 border-t border-white/10 pt-4 leading-relaxed text-white/75'>{practiceNote}</p>}
      </section>

      <div id='offer' className='mt-6 scroll-mt-4'>{local ? (
          <OfferSection pastDeadline={pastDeadline} deadlineLabel={deadlineLabel} />
        ) : reviewLive ? (
          <OnlineReviewSection prefill={{ firstName: link.firstName, email: link.email, fault: mainFault(link.answers), token }} />
        ) : (
          <WaitlistSection token={token} />
        )}</div>

      <footer className='mt-8 text-center text-xs leading-relaxed text-white/45'>
        {QUIZ_CONFIG.businessName}
        {QUIZ_CONFIG.email.mailingAddress ? `, ${QUIZ_CONFIG.email.mailingAddress}` : ''} ·{' '}
        <Link href='/privacy' target='_blank' className='underline underline-offset-2 hover:text-white/70'>
          Privacy
        </Link>
      </footer>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className='relative min-h-dvh overflow-x-hidden bg-gray-950 text-white'>
      <div aria-hidden className='pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.18),rgba(0,0,0,0)_70%)]' />
      <div className='relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-5'>
        <header className='flex h-10 items-center'>
          <Wordmark />
        </header>
        {children}
      </div>
    </main>
  );
}
