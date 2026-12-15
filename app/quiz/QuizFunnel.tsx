'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { QUIZ_CONFIG } from './config';
import { QUESTIONS } from './questions';
import type { QuestionId } from './questions';
import Wordmark from './Wordmark';

// 'landing', a question number (0 to 7), or 'gate' (the email form).
type Step = 'landing' | number | 'gate';
type Progress = { step: Step; answers: Partial<Record<QuestionId, string>> };

const STORAGE_KEY = 'cjs_quiz';
const FUNNEL = 'swing_quiz' as const;

const BULLETS = ['Your biggest swing fault', 'The one drill to start fixing it', 'A practice plan for your level'];

function loadProgress(): Progress | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Progress | null;
    if (!saved || typeof saved.answers !== 'object' || saved.answers === null) return null;
    const validStep = saved.step === 'landing' || saved.step === 'gate' || (Number.isInteger(saved.step) && (saved.step as number) >= 0 && (saved.step as number) < QUESTIONS.length);
    return validStep ? saved : null;
  } catch {
    return null;
  }
}

export default function QuizFunnel() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [progress, setProgress] = useState<Progress>({ step: 'landing', answers: {} });
  const [restored, setRestored] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const advancing = useRef(false);

  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [company, setCompany] = useState(''); // honeypot: people never see or fill this
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const { step, answers } = progress;

  // Pick up where they left off after a reload, and count the page view once.
  useEffect(() => {
    const saved = loadProgress();
    if (saved) setProgress(saved);
    setRestored(true);
    trackEvent({ name: 'funnel_view', params: { funnel: FUNNEL } });
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Storage blocked: the quiz still works, it just won't survive a reload.
    }
  }, [progress, restored]);

  // Each screen starts at the top with its heading focused (screen readers announce it).
  useEffect(() => {
    if (!restored || step === 'landing') return;
    window.scrollTo(0, 0);
    headingRef.current?.focus({ preventScroll: true });
  }, [step, restored]);

  const start = () => {
    trackEvent({ name: 'quiz_start', params: { funnel: FUNNEL } });
    setProgress((p) => ({ ...p, step: 0 }));
  };

  const answer = (index: number, optionId: string) => {
    if (advancing.current) return;
    advancing.current = true;
    const question = QUESTIONS[index];
    setProgress((p) => ({ ...p, answers: { ...p.answers, [question.id]: optionId } }));
    // A short pause so the choice is seen before the next question slides in.
    window.setTimeout(() => {
      advancing.current = false;
      const last = index === QUESTIONS.length - 1;
      if (last) trackEvent({ name: 'quiz_complete', params: { funnel: FUNNEL } });
      setProgress((p) => ({ ...p, step: last ? 'gate' : index + 1 }));
    }, 180);
  };

  // Back to a question already answered: Next moves on without choosing again.
  const next = (index: number) => {
    if (advancing.current) return;
    setProgress((p) => ({ ...p, step: index === QUESTIONS.length - 1 ? 'gate' : index + 1 }));
  };

  const back = () => {
    setError('');
    setProgress((p) => ({ ...p, step: p.step === 'gate' ? QUESTIONS.length - 1 : p.step === 0 ? 'landing' : typeof p.step === 'number' ? p.step - 1 : 'landing' }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setError('');
    setSending(true);
    try {
      const response = await fetch('/api/quiz/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName, email, consent, answers, company, pageUrl: window.location.href }),
      });
      const data = (await response.json().catch(() => null)) as { resultUrl?: string; local?: boolean; field?: string } | null;
      if (response.ok && data?.resultUrl) {
        if (typeof data.local === 'boolean') trackEvent({ name: 'signup', params: { funnel: FUNNEL, local: data.local, consent } });
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
        } catch {
          // nothing to clear
        }
        router.push(data.resultUrl);
        return; // keep the button disabled while the result page loads
      }
      if (response.status === 429) setError("That's a lot of tries in a short time. Please wait a few minutes and try again.");
      else if (data?.field === 'firstName') setError('Please enter your first name using letters only.');
      else if (data?.field === 'email') setError('That email address doesn’t look right. Please check it.');
      else if (data?.field === 'answers') setError('One of your answers is missing. Go back and check each question.');
      else setError('Something went wrong on our side. Please try again in a moment.');
    } catch {
      setError('We couldn’t reach the server. Check your connection and try again.');
    }
    setSending(false);
  };

  const slide = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 } };

  const questionNumber = typeof step === 'number' ? step + 1 : QUESTIONS.length;
  const { email: sender, businessName } = QUIZ_CONFIG;

  return (
    <main className='relative min-h-dvh overflow-x-hidden bg-gray-950 text-white'>
      <div aria-hidden className='pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.18),rgba(0,0,0,0)_60%)]' />
      <div className='relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-6 pt-4'>
        <header className='flex h-10 items-center justify-between'>
          <Wordmark />
          {step !== 'landing' && (
            <span className='text-sm tabular-nums text-white/60'>{step === 'gate' ? 'Last step' : `${questionNumber} of ${QUESTIONS.length}`}</span>
          )}
        </header>

        {step !== 'landing' && (
          <div className='mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10' role='progressbar' aria-label='Quiz progress' aria-valuemin={0} aria-valuemax={QUESTIONS.length} aria-valuenow={step === 'gate' ? QUESTIONS.length : (step as number)}>
            <div
              className='h-full rounded-full bg-emerald-500 transition-[width] duration-300 ease-out'
              style={{ width: `${((step === 'gate' ? QUESTIONS.length : (step as number)) / QUESTIONS.length) * 100}%` }}
            />
          </div>
        )}

        <AnimatePresence mode='wait' initial={false}>
          <motion.div key={String(step)} {...slide} transition={{ duration: 0.2, ease: 'easeOut' }} className='flex flex-1 flex-col'>
            {step === 'landing' && (
              <section className='flex flex-1 flex-col justify-center py-4'>
                <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Free swing quiz</p>
                <h1 className='mt-2.5 text-[1.75rem] font-bold leading-[1.15] tracking-tight text-balance min-[390px]:text-[2rem]'>
                  What&rsquo;s costing you the most strokes? Find out in 60 seconds.
                </h1>
                <ul className='mt-5 space-y-2.5'>
                  {BULLETS.map((bullet) => (
                    <li key={bullet} className='flex items-start gap-3 text-[1.0625rem] text-white/90'>
                      <span className='mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20'>
                        <Check className='h-3.5 w-3.5 text-emerald-400' aria-hidden />
                      </span>
                      {bullet}
                    </li>
                  ))}
                </ul>

                <div className='mt-6 flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-3'>
                  <div className='flex shrink-0 -space-x-3'>
                    <div className='relative h-12 w-12 overflow-hidden rounded-full ring-2 ring-gray-950'>
                      <Image src='/joshPhoto.jpg' alt='Josh Kujundzic' fill sizes='48px' className='object-cover' priority />
                    </div>
                    <div className='relative h-12 w-12 overflow-hidden rounded-full ring-2 ring-gray-950'>
                      <Image src='/christinePhoto.jpg' alt='Christine Wong' fill sizes='48px' className='object-cover' priority />
                    </div>
                  </div>
                  <p className='text-sm leading-snug text-white/80'>
                    <span className='font-semibold text-white'>Josh Kujundzic and Christine Wong</span>
                    <br />
                    Class &ldquo;A&rdquo; PGA of Canada Professionals
                  </p>
                </div>

                {/* Sticks to the bottom of short screens (in-app browsers), so the one button is
                    always in view without scrolling. */}
                <button
                  type='button'
                  onClick={start}
                  className='sticky bottom-4 z-10 mt-6 w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700'
                >
                  Start the quiz
                </button>
                <p className='mt-3 text-center text-sm text-white/60'>8 quick questions. It&rsquo;s free.</p>
              </section>
            )}

            {typeof step === 'number' && (
              <section className='flex flex-1 flex-col justify-center py-6'>
                <h1 ref={headingRef} tabIndex={-1} className='text-2xl font-bold leading-tight tracking-tight text-balance outline-none'>
                  {QUESTIONS[step].prompt}
                </h1>
                <div className='mt-5 space-y-2.5'>
                  {QUESTIONS[step].options.map((option) => {
                    const selected = answers[QUESTIONS[step].id] === option.id;
                    return (
                      <button
                        key={option.id}
                        type='button'
                        aria-pressed={selected}
                        onClick={() => answer(step, option.id)}
                        className={`flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${
                          selected ? 'border-emerald-400 bg-emerald-500/20' : 'border-white/10 bg-white/5 hover:border-white/30 active:bg-white/10'
                        }`}
                      >
                        <span>
                          <span className='block text-lg font-medium'>{option.label}</span>
                          {option.hint && <span className='block text-sm text-white/60'>{option.hint}</span>}
                        </span>
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-emerald-400 bg-emerald-500' : 'border-white/25'}`}>
                          {selected && <Check className='h-4 w-4 text-white' aria-hidden />}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className='mt-6 flex items-center justify-between gap-3'>
                  <BackButton onClick={back} />
                  {answers[QUESTIONS[step].id] && (
                    <button
                      type='button'
                      onClick={() => next(step)}
                      className='inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700'
                    >
                      Next
                      <ArrowRight className='h-4 w-4' aria-hidden />
                    </button>
                  )}
                </div>
              </section>
            )}

            {step === 'gate' && (
              <section className='flex flex-1 flex-col justify-center py-6'>
                <h1 ref={headingRef} tabIndex={-1} className='text-2xl font-bold leading-tight tracking-tight outline-none'>
                  Your result is ready.
                </h1>
                <p className='mt-1.5 text-lg text-white/80'>Enter your email to see it. We&rsquo;ll send you a copy too.</p>

                <form onSubmit={submit} className='mt-5 space-y-3.5'>
                  <div>
                    <label htmlFor='quiz-first-name' className='block text-sm font-medium text-white/80'>
                      First name
                    </label>
                    <input
                      id='quiz-first-name'
                      name='firstName'
                      type='text'
                      required
                      maxLength={40}
                      autoComplete='given-name'
                      autoCapitalize='words'
                      enterKeyHint='next'
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className='mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-lg text-white placeholder:text-white/30 focus:border-emerald-400 focus:outline-none'
                    />
                  </div>
                  <div>
                    <label htmlFor='quiz-email' className='block text-sm font-medium text-white/80'>
                      Email
                    </label>
                    <input
                      id='quiz-email'
                      name='email'
                      type='email'
                      required
                      maxLength={254}
                      autoComplete='email'
                      inputMode='email'
                      autoCapitalize='none'
                      spellCheck={false}
                      enterKeyHint='send'
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className='mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-lg text-white placeholder:text-white/30 focus:border-emerald-400 focus:outline-none'
                    />
                  </div>

                  {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
                  <div aria-hidden className='absolute -left-[9999px] h-0 w-0 overflow-hidden'>
                    <label htmlFor='quiz-company'>Company</label>
                    <input id='quiz-company' name='company' type='text' tabIndex={-1} autoComplete='off' value={company} onChange={(e) => setCompany(e.target.value)} />
                  </div>

                  <label className='flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4'>
                    <input
                      type='checkbox'
                      name='consent'
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className='mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-emerald-500'
                    />
                    <span className='text-sm leading-snug text-white/85'>
                      Yes, {businessName} can also email me golf tips and lesson offers. I can unsubscribe at any time.
                    </span>
                  </label>

                  {error && (
                    <p role='alert' className='rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200'>
                      {error}
                    </p>
                  )}

                  <button
                    type='submit'
                    disabled={sending}
                    className='w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700 disabled:cursor-wait disabled:opacity-70'
                  >
                    {sending ? 'Getting your result…' : 'Show my result'}
                  </button>
                </form>

                <p className='mt-4 text-xs leading-relaxed text-white/50'>
                  Your result opens on the next screen. We email you a copy once, whether or not you tick the box. {sender.replyTo} ·{' '}
                  <Link href='/privacy' target='_blank' className='underline underline-offset-2 hover:text-white/80'>
                    Privacy
                  </Link>
                </p>
                <div className='mt-6'>
                  <BackButton onClick={back} />
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type='button'
      onClick={onClick}
      className='inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg pr-3 text-sm text-white/60 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300'
    >
      <ArrowLeft className='h-4 w-4' aria-hidden />
      Back
    </button>
  );
}
