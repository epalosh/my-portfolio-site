/* Everything the page says lives here. Sections only read from this file. */
import type { StaticImageData } from 'next/image';

import portrait from '@/assets/img/portrait.jpg';
import racing from '@/assets/img/racing.jpg';
import lavalab from '@/assets/img/lavalab.jpg';
import satori from '@/assets/img/satori.jpg';
import openfov from '@/assets/img/openfov.jpg';
import oasis from '@/assets/img/oasis.jpg';
import detailer from '@/assets/img/detailer.jpg';

import lNominal from '@/assets/img/l-nominal.png';
import lMicrosoft from '@/assets/img/l-microsoft.png';
import lForeflight from '@/assets/img/l-foreflight.png';
import lNasa from '@/assets/img/l-nasa.png';
import lLavalab from '@/assets/img/l-lavalab.png';
import lRacing from '@/assets/img/l-racing.png';
import lFrc from '@/assets/img/l-frc.png';
import lSatori from '@/assets/img/l-satori.png';
import lOasis from '@/assets/img/l-oasis.png';
import lOpenfov from '@/assets/img/l-openfov.png';
import lDetailer from '@/assets/img/l-detailer.png';

/* ---------- media ----------
   A photo may be cropped to any ratio between rMin and rMax (width / height), around its focal point fx/fy (%).
   A shot (product screenshot) is never cropped: it shows at its own ratio, or letterboxed into a frame on bg. */
export type Photo = { kind: 'photo'; src: StaticImageData; alt: string; fx: number; fy: number; rMin: number; rMax: number };
export type Shot = { kind: 'shot'; src: StaticImageData; alt: string; bg?: string };
export type Media = Photo | Shot;

export const img = {
  portrait: { kind: 'photo', src: portrait, alt: 'Ethan Palosh', fx: 50, fy: 30, rMin: 0.75, rMax: 1 },
  racing: { kind: 'photo', src: racing, alt: 'USC Racing car on track', fx: 50, fy: 50, rMin: 1.25, rMax: 2.4 },
  lavalab: { kind: 'photo', src: lavalab, alt: 'LavaLab cohort on the beach at sunset', fx: 50, fy: 72, rMin: 1.4, rMax: 2.6 },
  satori: { kind: 'shot', src: satori, alt: 'Satori Inference agentic data layer', bg: '#050505' },
  openfov: { kind: 'shot', src: openfov, alt: 'OpenFOV head tracking in a sim-racing cockpit' },
  oasis: { kind: 'shot', src: oasis, alt: 'Oasis fall detection and app' },
  detailer: { kind: 'shot', src: detailer, alt: 'Detailer iOS app screens', bg: '#292a2f' },
} satisfies Record<string, Media>;

export const logos = {
  nominal: lNominal, microsoft: lMicrosoft, foreflight: lForeflight, nasa: lNasa, lavalab: lLavalab,
  racing: lRacing, frc: lFrc, satori: lSatori, oasis: lOasis, openfov: lOpenfov, detailer: lDetailer,
} satisfies Record<string, StaticImageData>;

/* ---------- who ---------- */
export const person = {
  name: 'Ethan Palosh',
  first: 'Ethan',
  last: 'Palosh',
  role: 'Software Engineer',
  blurb:
    'I’m a software engineer with an entrepreneurial mindset. My experience spans full-stack development, embedded systems, and robotics across both startups and large organizations. I thrive on ambitious teams tackling consequential problems with frontier technologies.',
  now: { co: 'LavaLab', role: 'Director of Engineering', href: 'https://usclavalab.org' },
  graduating: 'May 2027',
  interests: ['Motorsport', 'Photography', 'Food', 'Pickleball', 'Skiing'],
};

export const links = {
  linkedin: 'https://www.linkedin.com/in/ethanpalosh',
  github: 'https://github.com/epalosh/',
  x: 'https://x.com/EthanPalosh',
  email: 'ethanpalosh@gmail.com',
};

/* the top bar's section links (ids match the sections in app/page.tsx) */
export const nav = [
  { href: '#experience', label: 'Experience' },
  { href: '#involvements', label: 'Involvements' },
  { href: '#about', label: 'About' },
  { href: '#projects', label: 'Projects' },
  { href: '#contact', label: 'Contact' },
];

/* ---------- experience: left to right on desktop (oldest first), newest first on phones ---------- */
export type Role = { co: string; role: string; when: string; logo: StaticImageData; href: string };
export const experience: Role[] = [
  { co: 'FRC Robotics', role: 'Software Developer', when: '2022–2023', logo: logos.frc, href: 'https://www.thebluealliance.com/team/2468/2023' },
  { co: 'NASA', role: 'Research Intern', when: 'Summer 2022', logo: logos.nasa, href: 'https://agu.confex.com/agu/fm22/meetingapp.cgi/Paper/1122339' },
  { co: 'ForeFlight', role: 'Software Engineer Intern', when: 'Summer 2024', logo: logos.foreflight, href: 'https://foreflight.com/' },
  { co: 'Microsoft', role: 'Software Engineer Intern', when: 'Summer 2025', logo: logos.microsoft, href: 'https://learn.microsoft.com/en-us/azure/foundry/' },
  { co: 'Nominal', role: 'Software Engineer Intern', when: 'Summer 2026', logo: logos.nominal, href: 'https://nominal.io/' },
];

/* ---------- involvements ---------- */
export type Involvement = {
  title: string; role: string; when: string; href: string; logo: StaticImageData; photo: Photo; blurb: string; focus: string[];
};
export const involvements: Involvement[] = [
  {
    title: 'LavaLab', role: 'Director of Engineering', when: '2025–Present', href: 'https://usclavalab.org',
    logo: logos.lavalab, photo: img.lavalab as Photo,
    blurb: 'USC’s premier startup incubator program. A highly selective organization with semester-long cohorts, teaching ambitious technical founders the skills to thrive in fast-paced startup environments.',
    focus: ['Leadership', 'Software Engineering', 'Entrepreneurship'],
  },
  {
    title: 'USC Racing', role: 'Software Engineer, Driver', when: '2023–2026', href: 'https://www.uscformulasae.com/',
    logo: logos.racing, photo: img.racing as Photo,
    blurb: 'A university project team that designs, constructs, and tests a student-built formula-style race car for international competition. The electronics subteam is responsible for the electrical and software systems on the car.',
    focus: ['Embedded Systems', 'Hardware Engineering', 'Motorsport'],
  },
];

/* ---------- about ---------- */
export const about =
  'Hi, I’m Ethan Palosh, a software engineer who loves building at the frontier of technology. I’m currently finishing my B.S. and M.S. in Computer Engineering at USC. I’m especially drawn to applied AI, from agents to robotics, and to domains where software meets the physical world. Outside of work, you’ll find me on the pickleball court, going down YouTube rabbit holes, or diving into whatever hobby has my attention that month (lately, it’s been building AI agent competitions). I’m also always on the hunt for a new place to eat!';

/* ---------- projects & ventures, in display order; the "coming soon" slot always ends the list ---------- */
export type Project = {
  title: string; role: string; sub?: string; shot: Shot; logo: StaticImageData; blurb: string; stats: string[]; tags: string[];
  links: { label: string; href: string }[];
};
export const projects: Project[] = [
  {
    title: 'OpenFOV', role: 'Founder (open-source)', shot: img.openfov as Shot, logo: logos.openfov,
    blurb: 'OpenFOV turns a single monitor setup into a VR rig using just a standard webcam.',
    stats: ['100+ GitHub stars', '100k+ views', '850+ upvotes on sim-racing forums'],
    tags: ['Open-Source', 'Windows', 'Python', 'Sim Racing'],
    links: [{ label: 'Website', href: 'https://www.openfov.com/' }, { label: 'GitHub', href: 'https://github.com/epalosh/openfov' }],
  },
  {
    title: 'Satori Inference', role: 'CTO', shot: img.satori as Shot, logo: logos.satori,
    blurb: 'Satori Inference is an agentic data platform used to generate powerful analytics dashboards with natural language. It was built specifically for manufacturing companies.',
    stats: [], tags: ['Agentic AI', 'Enterprise', 'AWS', 'Data Engineering'],
    links: [{ label: 'Demo', href: '/archive/satori-prod-demo/' }, { label: 'Website', href: '/archive/satori-inference/' }],
  },
  {
    title: 'Oasis', role: 'Co-Founding Engineer', shot: img.oasis as Shot, logo: logos.oasis,
    blurb: 'Oasis is a hardware product for the elderly living at home. It uses computer vision and AI to passively detect falls, respiratory distress, and calls for help with a high degree of accuracy.',
    stats: [], tags: ['Computer Vision', 'Edge AI', 'Hardware', 'Consumer'],
    links: [{ label: 'Demo', href: 'https://drive.google.com/file/d/1wPBi1141VHwYWNmiUE421x3_ZUdiOig1/view' }, { label: 'GitHub', href: 'https://github.com/epalosh/Oasis/blob/main/2.2.py' }],
  },
  {
    title: 'Detailer', role: 'Solo Developer', sub: 'iOS app', shot: img.detailer as Shot, logo: logos.detailer,
    blurb: 'A communication app built for college families, helping students and their loved ones keep a daily line of meaningful conversation. Built and published as a full-stack app before agentic coding was a thing.',
    stats: [], tags: ['Swift', 'JavaScript', 'Firebase', 'Cloud Functions', 'OpenAI API'],
    links: [{ label: 'App Store', href: 'https://apps.apple.com/us/app/detailer-stay-connected/id6504883187' }, { label: 'GitHub', href: 'https://github.com/epalosh/Detailer_Public' }],
  },
];
export const comingSoon = { mark: '?', text: 'Coming soon...' };

/* ---------- website archive: every earlier version, then this one ---------- */
export const archive = [
  { label: 'v1.0', href: '/archive/v1.0/' },
  { label: 'v2.0', href: '/archive/v2.0/' },
  { label: 'v3.0', href: '/archive/v3.0/' },
  { label: 'v4.0', href: '#top', current: true },
];

export const site = {
  url: 'https://www.ethanpalosh.com',
  title: 'Ethan Palosh | Software Engineer',
  description:
    'Full-stack software engineer with experience working on enterprise and consumer software. My particular interests include applied AI and frontier technologies. Additional expertise in embedded systems & robotics.',
};
