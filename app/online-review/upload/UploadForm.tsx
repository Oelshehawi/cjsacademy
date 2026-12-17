'use client';

import { useEffect, useRef, useState } from 'react';
import { upload } from '@vercel/blob/client';
import { Check, ChevronDown, Film } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';
import { QUIZ_CONFIG } from '../../quiz/config';
import { FAULTS } from '../../quiz/drills';
import { FAULT_IDS } from '../../quiz/rules';
import BuyButton from '../BuyButton';
import { CLIP_ANGLES, CLIP_LABELS, CLIP_TYPES, ONLINE_REVIEW, PREFILL_KEY, dueLabel, payAfterUpload } from '../config';
import { money } from '../../quiz/offer';
import type { ClipAngle, ReviewPrefill } from '../config';

// DRAFT COPY: the coaches should check the hints.
const CLIP_HINTS: Record<ClipAngle, string> = {
  'face-on': 'Phone facing your chest, level with the ball.',
  'down-the-line': 'Phone behind you, looking down your target line.',
};

const MAX_BYTES = ONLINE_REVIEW.clips.maxMegabytes * 1024 * 1024;
const MULTIPART_FROM = 20 * 1024 * 1024;

const input = 'mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-lg text-white placeholder:text-white/30 focus:border-emerald-400 focus:outline-none';
const labelClass = 'block text-sm font-medium text-white/80';

type Uploaded = { file: File; url: string };
type Phase = 'form' | 'uploading' | 'sending' | 'done';

// The extension the upload route accepts for this file, or null if it isn't a video we take.
function clipExtension(file: File): string | null {
  const fromName = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (fromName in CLIP_TYPES) return fromName;
  const fromType = Object.entries(CLIP_TYPES).find(([, type]) => type === file.type);
  return fromType ? fromType[0] : null;
}

const megabytes = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024 / 1024))} MB`;

export default function UploadForm({ prefill: serverPrefill, square }: { prefill: ReviewPrefill | null; square: Record<string, string> }) {
  const [name, setName] = useState(serverPrefill?.firstName ?? '');
  const [email, setEmail] = useState(serverPrefill?.email ?? '');
  const [handedness, setHandedness] = useState<'right' | 'left' | ''>('');
  const [quizResult, setQuizResult] = useState(serverPrefill?.fault ?? '');
  const [token, setToken] = useState(serverPrefill?.token ?? '');
  const [wantsToFix, setWantsToFix] = useState('');
  const [company, setCompany] = useState('');
  const [files, setFiles] = useState<Record<ClipAngle, File | null>>({ 'face-on': null, 'down-the-line': null });
  const [fileErrors, setFileErrors] = useState<Record<ClipAngle, string>>({ 'face-on': '', 'down-the-line': '' });
  // Clips already in the store, so pressing Send again after a failure doesn't re-upload them.
  const uploaded = useRef<Record<ClipAngle, Uploaded | null>>({ 'face-on': null, 'down-the-line': null });
  const [progress, setProgress] = useState<Record<ClipAngle, number>>({ 'face-on': 0, 'down-the-line': 0 });
  const [phase, setPhase] = useState<Phase>('form');
  const [error, setError] = useState('');
  const [submittedAt, setSubmittedAt] = useState(0);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // No signed link in the address: use the quiz result they pressed Buy on, if any.
  useEffect(() => {
    if (serverPrefill) return;
    try {
      const saved = JSON.parse(window.localStorage.getItem(PREFILL_KEY) ?? 'null') as Partial<ReviewPrefill> | null;
      if (!saved || typeof saved.token !== 'string') return;
      if (typeof saved.firstName === 'string') setName((current) => current || saved.firstName!);
      if (typeof saved.email === 'string') setEmail((current) => current || saved.email!);
      if (typeof saved.fault === 'string' && (FAULT_IDS as readonly string[]).includes(saved.fault)) setQuizResult(saved.fault);
      setToken(saved.token);
    } catch {
      // storage blocked or unreadable: they fill it in
    }
  }, [serverPrefill]);

  useEffect(() => {
    if (phase === 'done') doneRef.current?.focus();
  }, [phase]);

  const chooseFile = (angle: ClipAngle, file: File | null) => {
    uploaded.current[angle] = null;
    setProgress((p) => ({ ...p, [angle]: 0 }));
    let problem = '';
    if (file && !clipExtension(file)) problem = 'Please choose a video file (MP4 or MOV).';
    else if (file && file.size > MAX_BYTES)
      problem = `That clip is ${megabytes(file.size)}. The limit is ${ONLINE_REVIEW.clips.maxMegabytes} MB: trim it to one or two swings, or film at 1080p instead of 4K or slow motion.`;
    setFileErrors((e) => ({ ...e, [angle]: problem }));
    setFiles((f) => ({ ...f, [angle]: problem ? null : file }));
  };

  const uploadClip = async (angle: ClipAngle, file: File): Promise<string> => {
    const done = uploaded.current[angle];
    if (done && done.file === file) return done.url;
    const extension = clipExtension(file)!;
    const blob = await upload(`online-review/${angle}.${extension}`, file, {
      access: 'public',
      handleUploadUrl: '/api/online-review/upload',
      contentType: file.type.startsWith('video/') ? file.type : CLIP_TYPES[extension],
      multipart: file.size > MULTIPART_FROM,
      onUploadProgress: ({ loaded }) => setProgress((p) => ({ ...p, [angle]: loaded })),
    });
    uploaded.current[angle] = { file, url: blob.url };
    setProgress((p) => ({ ...p, [angle]: file.size }));
    return blob.url;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (phase === 'uploading' || phase === 'sending') return;
    setError('');
    if (!handedness) return setError('Please choose whether you swing right- or left-handed.');
    if (!quizResult) return setError('Please choose your quiz result, or "I haven\'t taken the quiz".');
    const missing = CLIP_ANGLES.filter((angle) => !files[angle]);
    if (missing.length) return setError(`Please add your ${missing.map((angle) => CLIP_LABELS[angle].toLowerCase()).join(' and ')} clip.`);

    setPhase('uploading');
    const results = await Promise.allSettled(CLIP_ANGLES.map((angle) => uploadClip(angle, files[angle]!)));
    const failed = CLIP_ANGLES.filter((_, index) => results[index].status === 'rejected');
    if (failed.length) {
      setPhase('form');
      setError(
        `Your ${failed.map((angle) => CLIP_LABELS[angle].toLowerCase()).join(' and ')} ${failed.length > 1 ? 'clips' : 'clip'} didn't upload. Check your connection and press Send again: anything already uploaded won't upload twice.`,
      );
      return;
    }
    const clips = Object.fromEntries(CLIP_ANGLES.map((angle, index) => [angle, (results[index] as PromiseFulfilledResult<string>).value]));

    setPhase('sending');
    // Ledge gets the page without its query string (payment ids and any quiz link), except
    // the test flag.
    const page = new URL(window.location.href);
    const test = page.searchParams.get('ledge_test');
    page.search = test ? `?ledge_test=${encodeURIComponent(test)}` : '';
    try {
      const response = await fetch('/api/online-review/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          handedness,
          quizResult: quizResult === 'none' ? '' : quizResult,
          t: token,
          wantsToFix,
          clips,
          square,
          company,
          pageUrl: page.toString(),
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { field?: string } | null;
        setPhase('form');
        if (response.status === 429) setError("That's a lot of tries in a short time. Please wait a few minutes and press Send again.");
        else if (data?.field === 'name') setError('Please check your name: letters, spaces, hyphens and apostrophes only.');
        else if (data?.field === 'email') setError('Please check your email address.');
        else if (data?.field === 'clips') {
          uploaded.current = { 'face-on': null, 'down-the-line': null };
          setError('We couldn’t find your clips after uploading. Please press Send again to re-upload them.');
        } else setError(`That didn't send. Please press Send again in a moment, or email ${QUIZ_CONFIG.email.replyTo}.`);
        return;
      }
    } catch {
      setPhase('form');
      setError('That didn’t send: check your connection and press Send again. Your clips are already uploaded.');
      return;
    }

    trackEvent({ name: 'review_submitted', params: { offer: 'online_review', from_quiz: Boolean(token) } });
    try {
      window.localStorage.removeItem(PREFILL_KEY);
    } catch {
      // storage blocked
    }
    setSubmittedAt(Date.now());
    setPhase('done');
  };

  if (phase === 'done' && payAfterUpload()) {
    const price = money(ONLINE_REVIEW.price);
    return (
      <section className='flex flex-1 flex-col justify-center py-10'>
        <span className='flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20'>
          <Check className='h-8 w-8 text-emerald-300' aria-hidden />
        </span>
        <h1 ref={doneRef} tabIndex={-1} className='mt-5 text-[2rem] font-bold leading-[1.15] tracking-tight outline-none'>
          Got it, {name.split(' ')[0]}. Your clips are in.
        </h1>
        {ONLINE_REVIEW.paymentUrl ? (
          <>
            <p className='mt-4 text-lg leading-relaxed text-white/85'>
              Last step: pay {price} and a coach starts on your swing. Your video review comes to <strong className='font-semibold text-white'>{email}</strong> within {ONLINE_REVIEW.turnaroundHours} hours of payment.
            </p>
            <div className='mt-6'>
              <BuyButton source='upload_done'>Pay {price}</BuyButton>
            </div>
            <p className='mt-3 text-center text-sm text-white/60'>By card through {ONLINE_REVIEW.paymentProvider}. The link is in your confirmation email too.</p>
          </>
        ) : (
          <p className='mt-4 text-lg leading-relaxed text-white/85'>
            Last step: we&rsquo;ll email a {price} invoice to <strong className='font-semibold text-white'>{email}</strong> {ONLINE_REVIEW.invoiceWithin}. Pay it by card with the &ldquo;Pay now&rdquo; button, and your video review comes within{' '}
            {ONLINE_REVIEW.turnaroundHours} hours of payment.
          </p>
        )}
        <p className='mt-4 leading-relaxed text-white/70'>We&rsquo;ve sent a confirmation to the same address. If it isn&rsquo;t there in a few minutes, check your spam folder. To add anything, just reply to it.</p>
      </section>
    );
  }

  if (phase === 'done') {
    return (
      <section className='flex flex-1 flex-col justify-center py-10'>
        <span className='flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20'>
          <Check className='h-8 w-8 text-emerald-300' aria-hidden />
        </span>
        <h1 ref={doneRef} tabIndex={-1} className='mt-5 text-[2rem] font-bold leading-[1.15] tracking-tight outline-none'>
          Got it, {name.split(' ')[0]}. Your swing is with the coaches.
        </h1>
        <p className='mt-4 text-lg leading-relaxed text-white/85'>
          A coach will email your video review to <strong className='font-semibold text-white'>{email}</strong> by <strong className='font-semibold text-white'>{dueLabel(submittedAt)}</strong> (Pacific time): the two things to fix first and a drill for each.
        </p>
        <p className='mt-4 leading-relaxed text-white/70'>We&rsquo;ve sent a confirmation to the same address. If it isn&rsquo;t there in a few minutes, check your spam folder. To add anything, just reply to it.</p>
      </section>
    );
  }

  const busy = phase === 'uploading' || phase === 'sending';
  const total = CLIP_ANGLES.reduce((sum, angle) => sum + (files[angle]?.size ?? 0), 0);
  const loaded = CLIP_ANGLES.reduce((sum, angle) => sum + Math.min(progress[angle], files[angle]?.size ?? 0), 0);
  const percent = total ? Math.round((loaded / total) * 100) : 0;
  const fromQuiz = Boolean(token) && Boolean(quizResult) && quizResult !== 'none';

  return (
    <section className='flex flex-1 flex-col py-6'>
      <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>{ONLINE_REVIEW.name}</p>
      <h1 className='mt-2 text-[2rem] font-bold leading-[1.15] tracking-tight'>{payAfterUpload() ? 'Send us your swing.' : 'Thanks! Now send us your swing.'}</h1>
      <p className='mt-2 text-lg text-white/80'>
        {payAfterUpload()
          ? `Two clips and a few details, then you pay ${money(ONLINE_REVIEW.price)}. Your video review comes back within ${ONLINE_REVIEW.turnaroundHours} hours of payment.`
          : `Two clips and a few details. Your video review comes back within ${ONLINE_REVIEW.turnaroundHours} hours.`}
      </p>

      <form onSubmit={submit} className='mt-6 space-y-4'>
        <div>
          <label htmlFor='review-name' className={labelClass}>
            Your name
          </label>
          <input id='review-name' name='name' type='text' required maxLength={60} autoComplete='name' autoCapitalize='words' value={name} onChange={(e) => setName(e.target.value)} disabled={busy} className={input} />
        </div>
        <div>
          <label htmlFor='review-email' className={labelClass}>
            Email (your review is sent here)
          </label>
          <input
            id='review-email'
            name='email'
            type='email'
            required
            maxLength={254}
            autoComplete='email'
            inputMode='email'
            autoCapitalize='none'
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            className={input}
          />
        </div>

        <fieldset>
          <legend className={labelClass}>You swing</legend>
          <div className='mt-1.5 grid grid-cols-2 gap-2'>
            {(['right', 'left'] as const).map((hand) => (
              <label
                key={hand}
                className={`flex cursor-pointer items-center justify-center rounded-xl border px-4 py-3 text-lg transition-colors has-focus-visible:outline-2 has-focus-visible:outline-emerald-300 ${
                  handedness === hand ? 'border-emerald-400 bg-emerald-500/20 text-white' : 'border-white/15 bg-white/5 text-white/80'
                }`}
              >
                <input type='radio' name='handedness' value={hand} checked={handedness === hand} onChange={() => setHandedness(hand)} disabled={busy} className='sr-only' />
                {hand === 'right' ? 'Right-handed' : 'Left-handed'}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          {fromQuiz ? (
            <p className={labelClass}>Your swing quiz result</p>
          ) : (
            <label htmlFor='review-quiz' className={labelClass}>
              Your swing quiz result
            </label>
          )}
          {fromQuiz ? (
            <p className='mt-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-lg text-white/90'>
              {FAULTS[quizResult as keyof typeof FAULTS].name} <span className='text-sm text-white/50'>(from your quiz)</span>
            </p>
          ) : (
            <div className='relative'>
              <select id='review-quiz' name='quizResult' required value={quizResult} onChange={(e) => setQuizResult(e.target.value)} disabled={busy} className={`${input} appearance-none pr-12`}>
                <option value='' disabled className='bg-gray-900'>
                  Choose one
                </option>
                {FAULT_IDS.map((id) => (
                  <option key={id} value={id} className='bg-gray-900'>
                    {FAULTS[id].name}
                  </option>
                ))}
                <option value='none' className='bg-gray-900'>
                  I haven&rsquo;t taken the quiz
                </option>
              </select>
              <ChevronDown className='pointer-events-none absolute right-4 top-1/2 mt-[3px] h-5 w-5 -translate-y-1/2 text-white/60' aria-hidden />
            </div>
          )}
        </div>

        <div>
          <label htmlFor='review-fix' className={labelClass}>
            What would you most like to fix? <span className='text-white/50'>(optional)</span>
          </label>
          <textarea
            id='review-fix'
            name='wantsToFix'
            rows={3}
            maxLength={1000}
            placeholder='e.g. My driver slices, and I lose distance with my irons.'
            value={wantsToFix}
            onChange={(e) => setWantsToFix(e.target.value)}
            disabled={busy}
            className={`${input} resize-y`}
          />
        </div>

        {CLIP_ANGLES.map((angle, index) => {
          const file = files[angle];
          return (
            <div key={angle}>
              <label htmlFor={`review-clip-${angle}`} className={labelClass}>
                Clip {index + 1}: {CLIP_LABELS[angle]}
              </label>
              <p className='mt-0.5 text-sm text-white/55'>{CLIP_HINTS[angle]}</p>
              <label
                className={`mt-1.5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-emerald-300 ${
                  file ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-white/20 bg-white/5 hover:border-white/40'
                }`}
              >
                <Film className={`h-6 w-6 shrink-0 ${file ? 'text-emerald-300' : 'text-white/50'}`} aria-hidden />
                <span className='min-w-0 flex-1'>
                  {file ? (
                    <>
                      <span className='block truncate font-medium text-white'>{file.name}</span>
                      <span className='text-sm text-white/60'>{megabytes(file.size)} · tap to change</span>
                    </>
                  ) : (
                    <span className='text-white/80'>Choose a video</span>
                  )}
                </span>
                <input
                  id={`review-clip-${angle}`}
                  type='file'
                  accept='video/*,.mp4,.mov,.m4v,.webm,.3gp'
                  onChange={(e) => chooseFile(angle, e.target.files?.[0] ?? null)}
                  disabled={busy}
                  className='sr-only'
                />
              </label>
              {fileErrors[angle] && (
                <p role='alert' className='mt-1.5 text-sm text-red-200'>
                  {fileErrors[angle]}
                </p>
              )}
            </div>
          );
        })}
        <p className='text-xs leading-relaxed text-white/50'>
          Up to {ONLINE_REVIEW.clips.maxMegabytes} MB per clip. Your clips are used only for your review and deleted automatically {ONLINE_REVIEW.clips.keepDays} days after upload.
        </p>

        {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
        <div aria-hidden className='absolute -left-[9999px] h-0 w-0 overflow-hidden'>
          <label htmlFor='review-company'>Company</label>
          <input id='review-company' name='company' type='text' tabIndex={-1} autoComplete='off' value={company} onChange={(e) => setCompany(e.target.value)} />
        </div>

        {error && (
          <p role='alert' className='rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200'>
            {error}
          </p>
        )}

        {busy && (
          <div role='status'>
            <div className='h-2 w-full overflow-hidden rounded-full bg-white/10' role='progressbar' aria-label='Upload progress' aria-valuemin={0} aria-valuemax={100} aria-valuenow={phase === 'sending' ? 100 : percent}>
              <div className='h-full rounded-full bg-emerald-400 transition-[width] duration-300' style={{ width: `${phase === 'sending' ? 100 : percent}%` }} />
            </div>
            <p className='mt-2 text-sm text-white/70'>{phase === 'sending' ? 'Sending to the coaches…' : `Uploading your clips… ${percent}%. Keep this page open.`}</p>
          </div>
        )}

        <button
          type='submit'
          disabled={busy}
          className='w-full cursor-pointer rounded-xl bg-emerald-500 px-6 py-4 text-lg font-semibold text-white shadow-lg shadow-emerald-900/40 transition-colors hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 active:bg-emerald-700 disabled:cursor-wait disabled:opacity-70'
        >
          {phase === 'uploading' ? 'Uploading…' : phase === 'sending' ? 'Sending…' : 'Send my swing'}
        </button>
      </form>
    </section>
  );
}
