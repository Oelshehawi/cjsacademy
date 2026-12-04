'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import CoachSelectionModal from '../../components/CoachSelectionModal';
import { trackEvent } from '../../lib/analytics';
import { QUIZ_CONFIG } from '../config';
import { money } from '../offer';
import VideoEmbed from './VideoEmbed';

// The first-lesson offer for Metro Vancouver golfers. `pastDeadline` and `deadlineLabel` come
// from the sign-up time in the signed link: before the deadline the offer price shows, after
// it the regular price does. Nothing here counts down or counts spots. Either coach takes
// intro lessons; the golfer picks, as on the pricing page.
export default function OfferSection({ pastDeadline, deadlineLabel }: { pastDeadline: boolean; deadlineLabel: string }) {
  const { offer, firstLessonVideoUrl } = QUIZ_CONFIG;
  const ref = useRef<HTMLElement>(null);
  const [choosingCoach, setChoosingCoach] = useState(false);
  const ledgeOffer = pastDeadline ? offer.regularOfferName : offer.name;

  // Count the offer as seen when it scrolls into view, once.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        trackEvent({ name: 'offer_view', params: { funnel: 'swing_quiz', offer: pastDeadline ? 'first_lesson_regular_price' : 'first_lesson' } });
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [pastDeadline]);

  return (
    <section ref={ref} className='rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5'>
      <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Work on it in person</p>
      <h2 className='mt-2 text-2xl font-bold leading-tight tracking-tight'>{offer.name}</h2>
      <p className='mt-1 text-white/70'>
        {offer.minutes} minutes, one-on-one{pastDeadline ? '' : ', for new students'}
      </p>

      {pastDeadline ? (
        <>
          <p className='mt-4 flex items-baseline gap-2'>
            <span className='text-4xl font-bold'>{money(offer.regularPrice)}</span>
          </p>
          <p className='mt-2 text-sm text-white/70'>
            Your {money(offer.offerPrice)} first-lesson price ended on {deadlineLabel}. A first lesson is now the regular {money(offer.regularPrice)}.
          </p>
        </>
      ) : (
        <>
          <p className='mt-4 flex items-baseline gap-3'>
            <span className='text-4xl font-bold'>{money(offer.offerPrice)}</span>
            <span className='text-xl text-white/50 line-through'>
              <span className='sr-only'>instead of </span>
              {money(offer.regularPrice)}
            </span>
          </p>
          <p className='mt-2 text-sm text-white/80'>
            Your {money(offer.offerPrice)} price is held until the end of <strong className='font-semibold text-white'>{deadlineLabel}</strong>.
            {offer.monthlyCap ? ` We take ${offer.monthlyCap} of these each month.` : ''}
          </p>
        </>
      )}

      <ul className='mt-5 space-y-2.5'>
        {offer.includes.map((item) => (
          <li key={item} className='flex items-start gap-3 text-white/90'>
            <Check className='mt-0.5 h-5 w-5 shrink-0 text-emerald-400' aria-hidden />
            {item}
          </li>
        ))}
      </ul>

      {firstLessonVideoUrl && (
        <div className='mt-5'>
          <VideoEmbed url={firstLessonVideoUrl} title='What your first lesson looks like' video='first_lesson' />
        </div>
      )}

      {/* One button. The golfer picks Josh or Christine in the same coach selection the
          pricing section uses; that is where the booking click is counted and the calendar opens. */}
      <button
        type='button'
        onClick={() => setChoosingCoach(true)}
        className='mt-6 w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700'
      >
        Book my first lesson
      </button>
      <p className='mt-3 text-xs leading-relaxed text-white/60'>
        You&rsquo;ll pick Josh or Christine, then a time on their calendar, which opens in a new tab.
        {pastDeadline ? '' : ` Book with the email you used for this quiz so your coach can match your ${money(offer.offerPrice)} price.`}
      </p>

      <CoachSelectionModal isOpen={choosingCoach} onClose={() => setChoosingCoach(false)} packageName={ledgeOffer} packageType='' source='quiz_offer' />
    </section>
  );
}
