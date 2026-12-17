import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Camera, Check, Clock, Ruler, Smartphone, Video } from 'lucide-react';
import { QUIZ_CONFIG } from '../quiz/config';
import { money } from '../quiz/offer';
import BuyButton from './BuyButton';
import { ONLINE_REVIEW, checkoutNote, onlineReviewLive, payAfterUpload } from './config';

const title = `Online Swing Review, ${money(ONLINE_REVIEW.price)} | CJS Golf Academy`;
const description = `Send two clips of your swing. Within ${ONLINE_REVIEW.turnaroundHours} hours a PGA of Canada coach sends back a video with the two things to fix first and a drill for each.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/online-review' },
  openGraph: { title, description, url: '/online-review', type: 'website', siteName: 'CJS Golf Academy', images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
};

// DRAFT COPY: Josh and Christine should read the filming steps and change anything they'd
// say differently.
const STEPS = payAfterUpload()
  ? [
      { title: 'Upload two clips', text: 'A face-on and a down-the-line clip of your swing, plus a few details. It takes a couple of minutes.' },
      { title: `Pay ${money(ONLINE_REVIEW.price)}`, text: `By card through ${ONLINE_REVIEW.paymentProvider}. One payment, nothing recurring.` },
      { title: 'Get your video', text: `Within ${ONLINE_REVIEW.turnaroundHours} hours of payment a coach emails you a video review: the two things to fix first and a drill for each.` },
    ]
  : [
      { title: `Pay ${money(ONLINE_REVIEW.price)}`, text: `Secure checkout with ${ONLINE_REVIEW.paymentProvider}. One payment, nothing recurring.` },
      { title: 'Upload two clips', text: 'You come straight back here to upload a face-on and a down-the-line clip of your swing.' },
      { title: 'Get your video', text: `Within ${ONLINE_REVIEW.turnaroundHours} hours a coach emails you a video review: the two things to fix first and a drill for each.` },
    ];
const AFTER = payAfterUpload() ? 'payment' : 'your upload';

const FILMING = [
  { icon: Smartphone, text: 'Phone at about hand height, held still: a tripod, or propped on your bag.' },
  { icon: Ruler, text: 'Stand about 3 metres (10 feet) from the phone.' },
  { icon: Camera, text: 'Your whole body and the club in frame the whole time, with room above your head for the top of the swing.' },
  { icon: Video, text: 'One or two full swings at normal speed. Film at 1080p and keep each clip under 30 seconds.' },
];

const ANGLES = [
  { name: 'Face-on', text: 'The phone faces your chest, level with the ball, as if it were standing across from you.' },
  { name: 'Down-the-line', text: 'The phone is behind you, looking down your target line, level with your hands.' },
];

const COACHES = [
  { name: 'Josh Kujundzic', photo: '/joshPhoto.jpg', lines: ['Class "A" PGA of Canada Professional', 'Quilchena Golf & Country Club'] },
  { name: 'Christine Wong', photo: '/christinePhoto.jpg', lines: ['Class "A" PGA of Canada Professional', "PGA of BC Women's Open champion"] },
];

export default function OnlineReviewPage() {
  if (!onlineReviewLive()) notFound();
  const price = money(ONLINE_REVIEW.price);

  return (
    <main className='min-h-screen bg-gray-950 text-white'>
      <div aria-hidden className='pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,0.18),rgba(0,0,0,0)_70%)]' />
      <div className='relative mx-auto w-full max-w-3xl px-5 pb-20 pt-32'>
        {/* Hero */}
        <section className='text-center'>
          <span className='inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-400'>{ONLINE_REVIEW.name}</span>
          <h1 className='mt-5 text-4xl font-bold leading-tight tracking-tight text-balance md:text-5xl'>Your swing, reviewed by a PGA of Canada coach, wherever you play</h1>
          <p className='mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-gray-300'>
            Send us two short clips. Within {ONLINE_REVIEW.turnaroundHours} hours{payAfterUpload() ? ' of payment' : ''} you get a video of your own swing with a coach talking you through the two things to fix first, and a drill for each.
          </p>
          <PriceAndBuy price={price} />
        </section>

        {/* What you get */}
        <section className='mt-16 rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8'>
          <h2 className='text-2xl font-bold tracking-tight'>What you get</h2>
          <ul className='mt-5 space-y-3'>
            {ONLINE_REVIEW.includes.map((item) => (
              <li key={item} className='flex items-start gap-3 text-white/90'>
                <Check className='mt-0.5 h-5 w-5 shrink-0 text-emerald-400' aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section className='mt-12'>
          <h2 className='text-2xl font-bold tracking-tight'>How it works</h2>
          <ol className='mt-5 grid gap-4 md:grid-cols-3'>
            {STEPS.map((step, index) => (
              <li key={step.title} className='rounded-2xl border border-white/10 bg-white/5 p-5'>
                <span className='flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 font-semibold text-emerald-300'>{index + 1}</span>
                <h3 className='mt-3 text-lg font-semibold'>{step.title}</h3>
                <p className='mt-1 leading-relaxed text-white/75'>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Filming */}
        <section className='mt-12'>
          <h2 className='text-2xl font-bold tracking-tight'>How to film your two clips</h2>
          <p className='mt-2 text-white/70'>A phone is all you need. Ask a friend to press record, or prop the phone up and use a timer.</p>
          <ul className='mt-5 space-y-3'>
            {FILMING.map((item) => (
              <li key={item.text} className='flex items-start gap-3 text-white/90'>
                <item.icon className='mt-0.5 h-5 w-5 shrink-0 text-emerald-400' aria-hidden />
                {item.text}
              </li>
            ))}
          </ul>
          <div className='mt-6 grid gap-4 md:grid-cols-2'>
            {ANGLES.map((angle, index) => (
              <div key={angle.name} className='rounded-2xl border border-white/10 bg-white/5 p-5'>
                <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Clip {index + 1}</p>
                <h3 className='mt-1 text-lg font-semibold'>{angle.name}</h3>
                <p className='mt-1 leading-relaxed text-white/75'>{angle.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Coaches */}
        <section className='mt-12'>
          <h2 className='text-2xl font-bold tracking-tight'>Your coaches</h2>
          <p className='mt-2 text-white/70'>Your swing is reviewed by one of the academy&rsquo;s two coaches, the same coaches who teach our lessons in Metro Vancouver.</p>
          <div className='mt-5 grid gap-4 md:grid-cols-2'>
            {COACHES.map((coach) => (
              <div key={coach.name} className='flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4'>
                <div className='relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500/30'>
                  <Image src={coach.photo} alt={coach.name} fill sizes='64px' className='object-cover' />
                </div>
                <div>
                  <p className='font-semibold'>{coach.name}</p>
                  {coach.lines.map((line) => (
                    <p key={line} className='text-sm text-white/70'>
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Buy again at the bottom */}
        <section className='mt-12 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 text-center md:p-8'>
          <h2 className='text-2xl font-bold tracking-tight'>Ready when you are</h2>
          <p className='mt-2 flex items-center justify-center gap-2 text-white/80'>
            <Clock className='h-4 w-4 text-emerald-400' aria-hidden />
            Your video within {ONLINE_REVIEW.turnaroundHours} hours of {AFTER}
          </p>
          <PriceAndBuy price={price} />
        </section>

        <footer className='mt-12 text-center text-xs leading-relaxed text-white/45'>
          {QUIZ_CONFIG.businessName} ·{' '}
          <Link href='/privacy' className='underline underline-offset-2 hover:text-white/70'>
            Privacy
          </Link>
        </footer>
      </div>
    </main>
  );
}

function PriceAndBuy({ price }: { price: string }) {
  return (
    <div className='mx-auto mt-8 max-w-sm'>
      <p className='flex items-baseline justify-center gap-2'>
        <span className='text-4xl font-bold'>{price}</span>
        <span className='text-white/60'>{ONLINE_REVIEW.currency}, one time</span>
      </p>
      <div className='mt-4'>
        <BuyButton source='online_review_page'>Get my swing review</BuyButton>
      </div>
      <p className='mt-3 text-center text-sm text-white/60'>{checkoutNote()}</p>
    </div>
  );
}
