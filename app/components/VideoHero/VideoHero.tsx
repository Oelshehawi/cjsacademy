'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { ScrollingServices } from './ScrollingServices';
import { useHeroAnimation } from '../HeroAnimationContext';

export function VideoHero() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showText, setShowText] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const { setHeroAnimationComplete } = useHeroAnimation();

  useEffect(() => {
    // Detect mobile device
    const checkMobile =
      window.innerWidth <= 768 ||
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
    setIsMobile(checkMobile);
  }, []);

  // Signal that hero animation is complete when showText becomes true
  useEffect(() => {
    if (showText) {
      setHeroAnimationComplete(true);
    }
  }, [showText, setHeroAnimationComplete]);

  useEffect(() => {
    if (videoRef.current) {
      // Handle video ready state
      const handleLoadedData = () => {
        setVideoReady(true);
        videoRef.current?.play();
      };

      videoRef.current.addEventListener('loadeddata', handleLoadedData);

      // Fallback timeout in case loadeddata doesn't fire
      const fallbackTimer = setTimeout(() => {
        setVideoReady(true);
      }, 500);

      // Faster timing on mobile since we start 3 seconds ahead
      const textDelay = isMobile ? 6000 : 9000; // 6s on mobile, 9s on desktop

      const textTimer = setTimeout(() => {
        setShowText(true);
        setVideoEnded(true);
      }, textDelay);

      videoRef.current.onended = () => {
        // Remove this since we're handling it with the text timing
        // setVideoEnded(true);
      };

      return () => {
        clearTimeout(textTimer);
        clearTimeout(fallbackTimer);
        if (videoRef.current) {
          videoRef.current.removeEventListener('loadeddata', handleLoadedData);
          videoRef.current.onended = null;
        }
      };
    }
  }, [isMobile]);

  // Get video source with fragment for mobile
  const getVideoSource = () => {
    return isMobile ? '/golfballontee.mp4#t=3' : '/golfballontee.mp4';
  };

  return (
    <div className='relative h-screen w-full overflow-hidden'>
      {/* Video Background */}
      <video
        ref={videoRef}
        className={`absolute h-full w-full object-cover transition-opacity duration-500 ${
          videoReady ? 'opacity-100' : 'opacity-0'
        }`}
        src={getVideoSource()}
        muted
        playsInline
        autoPlay
        preload='metadata'
      />

      {/* Overlay - darker when video ends */}
      <div
        className={`absolute inset-0 transition-colors duration-1000 ${
          videoEnded ? 'bg-black/50' : 'bg-black/30'
        }`}
      />

      {/* Content */}
      <div className='relative z-10 flex h-full flex-col items-center justify-center px-4'>
        <AnimatePresence>
          {showText && (
            <>
              {/* Main Title */}
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className='mb-6 text-center text-5xl font-bold text-white md:text-7xl'
              >
                Master Your Game
              </motion.h1>

              {/* Subtitle */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className='mb-8 text-center text-xl text-white/90 md:text-2xl'
              >
                Professional golf instruction for all skill levels
              </motion.p>

              {/* Swing quiz */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.45 }}
              >
                <Link
                  href='/quiz'
                  className='inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-base font-semibold text-white shadow-md transition-colors duration-300 hover:bg-emerald-600 sm:px-8 sm:py-4 sm:text-lg'
                >
                  Take the 60-second swing quiz
                </Link>
              </motion.div>

              {/* Animated Line */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.6 }}
                className='relative mt-8 w-full max-w-2xl overflow-hidden'
              >
                <motion.div
                  className='h-[2px] w-full bg-gradient-to-r from-transparent via-white to-transparent backdrop-blur-sm'
                  animate={{
                    x: ['-100%', '100%'],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Scrolling Services */}
      <ScrollingServices show={showText} />
    </div>
  );
}
