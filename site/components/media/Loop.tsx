'use client';

/* A screenshot's muted loop, laid over its still. The still is the poster and the fallback: without JavaScript, or
   when the visitor prefers reduced motion, only the still shows. The video is added after mount, fades in once it is
   playing (no black first frame), and pauses while its frame is off screen. It autoplays as well, because an
   observer callback that lands before the video can play would otherwise leave it stopped. */

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { motionOn } from '@/lib/motion/env';

/* html.motion is fixed before first paint, so there is nothing to subscribe to; the server (and hydration) say no */
const still = () => () => {};

export function Loop({ src }: { src: string }) {
  const on = useSyncExternalStore(still, motionOn, () => false);
  const ref = useRef<HTMLVideoElement>(null);
  const seen = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!on || !v) return;
    const io = new IntersectionObserver(([e]) => {
      seen.current = e.isIntersecting;
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { rootMargin: '10% 0px' });
    io.observe(v);
    return () => io.disconnect();
  }, [on]);

  if (!on) return null;
  return (
    <video
      ref={ref}
      className="loop"
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      onPlaying={(e) => { if (seen.current) e.currentTarget.classList.add('on'); else e.currentTarget.pause(); }}
    />
  );
}
