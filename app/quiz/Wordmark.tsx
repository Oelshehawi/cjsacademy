import { LandPlot } from 'lucide-react';

// The academy's name at the top of the funnel pages. Deliberately not a link: these pages
// have one action and no site navigation.
export default function Wordmark() {
  return (
    <div className='flex items-center gap-2'>
      <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20'>
        <LandPlot className='h-5 w-5 text-emerald-400' aria-hidden />
      </div>
      <span className='text-base font-bold text-white'>CJS Golf Academy</span>
    </div>
  );
}
