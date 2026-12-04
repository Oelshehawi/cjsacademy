'use client';

import { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';

// Plays a video from a link: an .mp4 (or .webm/.mov) file, a YouTube link, or an Instagram
// reel or post. Files and YouTube count a video_play in Google Analytics; Instagram's player
// can't tell the page when it's played, so those aren't counted.
type Source =
  | { kind: 'file'; src: string }
  | { kind: 'youtube'; src: string; poster: string; vertical: boolean }
  | { kind: 'instagram'; src: string }
  | { kind: 'link'; src: string };

export function videoSource(link: string): Source | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  if (/\.(mp4|webm|mov|m4v)$/i.test(url.pathname)) return { kind: 'file', src: url.toString() };
  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    const id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1];
    if (id && /^[\w-]{6,20}$/.test(id)) {
      return {
        kind: 'youtube',
        src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
        poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        vertical: url.pathname.startsWith('/shorts/'),
      };
    }
  }
  if (host === 'instagram.com') {
    const match = url.pathname.match(/\/(reels?|p|tv)\/([\w-]+)/);
    if (match) return { kind: 'instagram', src: `https://www.instagram.com/${match[1] === 'p' ? 'p' : 'reel'}/${match[2]}/embed` };
  }
  return { kind: 'link', src: url.toString() };
}

export default function VideoEmbed({ url, title, video }: { url: string; title: string; video: 'first_lesson' | 'drill' }) {
  const [started, setStarted] = useState(false);
  const counted = useRef(false);
  const source = videoSource(url);
  if (!source) return null;

  const countPlay = () => {
    if (counted.current) return;
    counted.current = true;
    trackEvent({ name: 'video_play', params: { video } });
  };

  if (source.kind === 'file') {
    return <video src={source.src} controls playsInline preload='metadata' onPlay={countPlay} className='max-h-[75vh] w-full rounded-xl bg-black' aria-label={title} />;
  }

  if (source.kind === 'instagram') {
    return (
      <div className='mx-auto w-full max-w-[380px] overflow-hidden rounded-xl bg-white'>
        <iframe src={source.src} title={title} loading='lazy' allow='autoplay; encrypted-media; picture-in-picture' allowFullScreen className='block aspect-[9/19] w-full border-0' />
      </div>
    );
  }

  if (source.kind === 'link') {
    return (
      <a href={source.src} target='_blank' rel='noopener noreferrer' onClick={countPlay} className='inline-flex min-h-11 items-center gap-2 font-semibold text-emerald-400 underline underline-offset-4'>
        <Play className='h-4 w-4' aria-hidden />
        {title}
      </a>
    );
  }

  // YouTube: the player loads on the first tap, which is also what counts as the play.
  const shape = source.vertical ? 'mx-auto aspect-[9/16] w-full max-w-[380px]' : 'aspect-video w-full';
  return (
    <div className={`${shape} overflow-hidden rounded-xl bg-black`}>
      {started ? (
        <iframe src={source.src} title={title} allow='autoplay; encrypted-media; picture-in-picture; fullscreen' allowFullScreen className='h-full w-full border-0' />
      ) : (
        <button
          type='button'
          onClick={() => {
            countPlay();
            setStarted(true);
          }}
          style={{ backgroundImage: `linear-gradient(rgba(3,7,18,0.35), rgba(3,7,18,0.6)), url(${source.poster})` }}
          className='flex h-full w-full cursor-pointer flex-col items-center justify-center gap-3 bg-gray-950 bg-cover bg-center p-6 text-center text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-emerald-300'
        >
          <span className='flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-900/50'>
            <Play className='ml-1 h-7 w-7 fill-white' aria-hidden />
          </span>
          <span className='text-base font-semibold drop-shadow'>{title}</span>
        </button>
      )}
    </div>
  );
}
