'use client';

import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';

const JOINED_KEY = 'cjs_quiz_waitlist';

// For golfers outside Metro Vancouver: one tap to join the online swing review waitlist.
// The email is already known from the signed link, so there is nothing to type.
export default function WaitlistSection({ token }: { token: string }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'joined' | 'error'>('idle');

  useEffect(() => {
    try {
      if (window.localStorage.getItem(JOINED_KEY)) setState('joined');
    } catch {
      // storage blocked
    }
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        trackEvent({ name: 'offer_view', params: { funnel: 'swing_quiz', offer: 'online_waitlist' } });
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const join = async () => {
    if (state === 'sending') return;
    setState('sending');
    try {
      const response = await fetch('/api/quiz/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ t: token }),
      });
      if (!response.ok) throw new Error('not saved');
      trackEvent({ name: 'waitlist_join', params: { funnel: 'swing_quiz' } });
      try {
        window.localStorage.setItem(JOINED_KEY, '1');
      } catch {
        // storage blocked
      }
      setState('joined');
    } catch {
      setState('error');
    }
  };

  return (
    <section ref={ref} className='rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5'>
      <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Not in Metro Vancouver?</p>
      <h2 className='mt-2 text-2xl font-bold leading-tight tracking-tight'>Online swing review is coming</h2>
      <p className='mt-3 text-white/80'>
        Our lessons are in person in Metro Vancouver. For everyone else we&rsquo;re planning an online swing review: you send in video of your swing, and a coach sends back what to work on.
      </p>

      {state === 'joined' ? (
        <p className='mt-5 flex items-start gap-3 rounded-xl bg-emerald-500/20 p-4 font-medium text-white' role='status'>
          <Check className='mt-0.5 h-5 w-5 shrink-0 text-emerald-300' aria-hidden />
          You&rsquo;re on the waitlist. We&rsquo;ll email you when it opens.
        </p>
      ) : (
        <>
          <button
            type='button'
            onClick={join}
            disabled={state === 'sending'}
            className='mt-5 w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700 disabled:cursor-wait disabled:opacity-70'
          >
            {state === 'sending' ? 'Adding you…' : 'Join the waitlist'}
          </button>
          {state === 'error' ? (
            <p role='alert' className='mt-3 text-sm text-red-200'>
              That didn&rsquo;t save. Please try again in a moment.
            </p>
          ) : (
            <p className='mt-3 text-xs text-white/60'>One tap. We&rsquo;ll use the email you just gave us, and only to tell you when it opens.</p>
          )}
        </>
      )}
    </section>
  );
}
