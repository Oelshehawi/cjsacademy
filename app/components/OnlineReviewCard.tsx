import Link from 'next/link';
import { ArrowRight, Video } from 'lucide-react';
import { ONLINE_REVIEW, onlineReviewLive } from '../online-review/config';
import { money } from '../quiz/offer';

// The card on the home and programs pages that leads to /online-review. Hidden until the
// Square payment link is set.
export default function OnlineReviewCard() {
  if (!onlineReviewLive()) return null;
  return (
    <section className='relative bg-gray-950 px-4 pb-24 pt-8'>
      <Link
        href='/online-review'
        className='group mx-auto flex max-w-4xl flex-col gap-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:flex-row sm:items-center sm:p-8'
      >
        <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20'>
          <Video className='h-7 w-7 text-emerald-400' aria-hidden />
        </div>
        <div className='flex-1'>
          <p className='text-sm font-semibold uppercase tracking-wider text-emerald-400'>Not in Vancouver?</p>
          <h2 className='mt-1 text-2xl font-bold text-white md:text-3xl'>
            {ONLINE_REVIEW.name}, {money(ONLINE_REVIEW.price)}
          </h2>
          <p className='mt-2 text-gray-300'>
            Send us two clips of your swing. Within {ONLINE_REVIEW.turnaroundHours} hours a PGA of Canada coach sends back a video with the two things to fix first and a drill for each.
          </p>
        </div>
        <span className='inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-emerald-500 px-6 py-3 font-semibold text-white shadow-md transition-colors group-hover:bg-emerald-600 sm:self-center'>
          How it works
          <ArrowRight className='h-5 w-5' aria-hidden />
        </span>
      </Link>
    </section>
  );
}
