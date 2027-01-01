/* Media. Photos crop only inside their allowed range, around their focal point.
   Screenshots are never cropped: native ratio, or letterboxed into a frame on their own edge colour. A screenshot may
   carry a muted loop (same 2:1 frame) that plays over its still when motion is allowed. */

import Image from 'next/image';
import type { CSSProperties, HTMLAttributes } from 'react';
import type { StaticImageData } from 'next/image';
import type { Media } from '@/content/site';
import { Loop } from './Loop';

type PicProps = {
  media: Media;
  /* a photo's wanted ratio (clamped to its range) */
  r?: number;
  /* a screenshot's frame ratio: letterboxed into it, never cropped */
  frame?: number;
  sizes: string;
  eager?: boolean;
  /* the one layout a loop plays in (Loop) */
  at?: 'desktop' | 'phone';
  className?: string;
  alt?: string;
};

export function Pic({ media, r, frame, sizes, eager, at, className, alt }: PicProps) {
  const nat = media.src.width / media.src.height;
  let ratio = nat;
  let fit = false;
  let bg: string | undefined;
  if (media.kind === 'shot') {
    if (frame) { ratio = frame; fit = true; bg = media.bg; }
  } else if (r) {
    ratio = Math.min(media.rMax, Math.max(media.rMin, r));
  }
  const style: CSSProperties = { aspectRatio: ratio.toFixed(4) };
  if (bg) style.background = bg;
  return (
    <span className={`pic${fit ? ' fit' : ''}${className ? ' ' + className : ''}`} style={style}>
      <Image
        src={media.src}
        alt={alt ?? media.alt}
        fill
        sizes={sizes}
        quality={85}
        loading={eager ? 'eager' : 'lazy'}
        style={media.kind === 'photo' ? { objectPosition: `${media.fx}% ${media.fy}%` } : undefined}
      />
      {media.kind === 'shot' && media.loop && <Loop src={media.loop} at={at} />}
    </span>
  );
}

/* logos are square marks drawn full size */
export function Logo({ src, size, className, ...rest }: { src: StaticImageData; size?: string; className?: string } & HTMLAttributes<HTMLSpanElement> & { 'data-r'?: string }) {
  return (
    <span className={`logo${className ? ' ' + className : ''}`} style={size ? { width: size, flex: 'none' } : undefined} {...rest}>
      <Image src={src} alt="" fill sizes="(max-width: 760px) 48px, 6vw" />
    </span>
  );
}
