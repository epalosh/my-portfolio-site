/* Pieces shared by the desktop cards (Projects) and the phone scrubber (PhoneProjects). */

import type { Project } from '@/content/site';

/* screenshots sit in 2:1 frames, letterboxed on their own edge colour (never cropped) */
export const FRAME = 2;
/* the lead project's picture is 16:10, its loop's own shape: as tall as the dark card beside it needs to be (26.45rem) */
export const LEAD_FRAME = 16 / 10;

/* outside links open in a new tab */
export const ext = (href: string) => (/^https?:/.test(href) ? { target: '_blank', rel: 'noopener' } : {});

const and = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a.join(''));

/* the description, with the project's stats as a closing sentence */
export const blurb = (p: Project) => p.blurb + (p.stats.length ? ` It has earned ${and(p.stats)}.` : '');

/* the role line under the title */
export const role = (p: Project) => p.role + (p.sub ? ', ' + p.sub : '');
