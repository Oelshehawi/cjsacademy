'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';
import BuyButton from '../../online-review/BuyButton';
import { ONLINE_REVIEW, checkoutNote, payAfterUpload } from '../../online-review/config';
import type { ReviewPrefill } from '../../online-review/config';
import { money } from '../offer';

// For golfers outside Metro Vancouver once the Online Swing Review is on sale (it replaces the
// waitlist). Buy remembers their quiz details so the upload page after paying is filled in.
export default function OnlineReviewSection({ prefill }: { prefill: ReviewPrefill }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        trackEvent({ name: 'offer_view', params: { funnel: 'swing_quiz', offer: 'online_review' } });
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className='rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5'>
      <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Not in Metro Vancouver? Work on it online</p>
      <h2 className='mt-2 text-2xl font-bold leading-tight tracking-tight'>{ONLINE_REVIEW.name}</h2>
      <p className='mt-1 text-white/70'>Two clips of your swing, a coach&rsquo;s video back within {ONLINE_REVIEW.turnaroundHours} hours{payAfterUpload() ? ' of payment' : ''}</p>

      <p className='mt-4 flex items-baseline gap-2'>
        <span className='text-4xl font-bold'>{money(ONLINE_REVIEW.price)}</span>
        <span className='text-white/60'>{ONLINE_REVIEW.currency}, one time</span>
      </p>

      <ul className='mt-5 space-y-2.5'>
        {ONLINE_REVIEW.includes.map((item) => (
          <li key={item} className='flex items-start gap-3 text-white/90'>
            <Check className='mt-0.5 h-5 w-5 shrink-0 text-emerald-400' aria-hidden />
            {item}
          </li>
        ))}
      </ul>

      <div className='mt-5'>
        <BuyButton source='quiz_result' prefill={prefill}>
          Get my swing review
        </BuyButton>
      </div>
      <p className='mt-3 text-center text-sm text-white/60'>
        {checkoutNote()}{' '}
        <Link href='/online-review' className='underline underline-offset-2 hover:text-white/80'>
          How to film them
        </Link>
      </p>
    </section>
  );
}
