'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';

// One button. Opening the page changes nothing (mail scanners open links); pressing this
// marks the contact unsubscribed straight away.
export default function UnsubscribeButton({ token, contactEmail }: { token: string; contactEmail: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const unsubscribe = async () => {
    if (state === 'sending') return;
    setState('sending');
    try {
      const response = await fetch(`/api/unsubscribe?t=${encodeURIComponent(token)}`, { method: 'POST' });
      setState(response.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'done') {
    return (
      <p className='mt-6 flex items-start gap-3 rounded-xl bg-emerald-500/20 p-4 font-medium text-white' role='status'>
        <Check className='mt-0.5 h-5 w-5 shrink-0 text-emerald-300' aria-hidden />
        You&rsquo;re unsubscribed. We won&rsquo;t email you again.
      </p>
    );
  }

  return (
    <>
      <button
        type='button'
        onClick={unsubscribe}
        disabled={state === 'sending'}
        className='mt-6 w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700 disabled:cursor-wait disabled:opacity-70'
      >
        {state === 'sending' ? 'Unsubscribing…' : 'Unsubscribe'}
      </button>
      {state === 'error' && (
        <p role='alert' className='mt-3 text-sm text-red-200'>
          That didn&rsquo;t go through. Please try again, or email{' '}
          <a href={`mailto:${contactEmail}?subject=Unsubscribe`} className='underline underline-offset-2'>
            {contactEmail}
          </a>{' '}
          and we&rsquo;ll remove you by hand.
        </p>
      )}
    </>
  );
}
