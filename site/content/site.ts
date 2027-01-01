/* Everything the page says lives here. Sections only read from this file. */
import type { StaticImageData } from 'next/image';

import portrait from '@/assets/img/portrait.jpg';
import racing from '@/assets/img/racing.jpg';
import lavalab from '@/assets/img/lavalab.jpg';
import satori from '@/assets/img/satori.jpg';
import openfov from '@/assets/img/openfov.jpg';
import oasis from '@/assets/img/oasis.jpg';
import detailer from '@/assets/img/detailer.jpg';
import peek from '@/assets/img/peek.jpg';
import coliseum from '@/assets/img/coliseum.jpg';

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
import lPeek from '@/assets/img/l-peek.png';
import lColiseum from '@/assets/img/l-coliseum.png';

/* ---------- media ----------
   A photo may be cropped to any ratio between rMin and rMax (width / height), around its focal point fx/fy (%).
   A shot (product screenshot) is never cropped: it shows at its own ratio, or letterboxed into a frame on bg.
   A shot may also have a loop: a muted MP4 in public/, the still's shape (2:1; the lead project's is 16:10), that plays
   over the still (the still is its poster). */
export type Photo = { kind: 'photo'; src: StaticImageData; alt: string; fx: number; fy: number; rMin: number; rMax: number };
export type Shot = { kind: 'shot'; src: StaticImageData; alt: string; bg?: string; loop?: string };
export type Media = Photo | Shot;

export const img = {
  portrait: { kind: 'photo', src: portrait, alt: 'Ethan Palosh', fx: 50, fy: 30, rMin: 0.75, rMax: 1 },
  racing: { kind: 'photo', src: racing, alt: 'USC Racing car on track', fx: 50, fy: 50, rMin: 1.25, rMax: 2.4 },
  lavalab: { kind: 'photo', src: lavalab, alt: 'LavaLab cohort on the beach at sunset', fx: 50, fy: 72, rMin: 1.4, rMax: 2.6 },
  satori: { kind: 'shot', src: satori, alt: 'Satori Inference on a laptop: a question typed in plain English becomes a manufacturing throughput dashboard', bg: '#050505', loop: '/media/satori.mp4' },
  openfov: { kind: 'shot', src: openfov, alt: 'OpenFOV tracking a driver’s head through a webcam and turning the sim-racing view to match', bg: '#050505', loop: '/media/openfov.mp4' },
  oasis: { kind: 'shot', src: oasis, alt: 'Oasis detecting a fall in a living room, with the pose skeleton drawn over the person and an urgent alert arriving on a phone', bg: '#0f1b22', loop: '/media/oasis.mp4' },
  detailer: { kind: 'shot', src: detailer, alt: 'Three iPhones floating on purple, showing Detailer’s Reflect, Dashboard and Compose screens', bg: '#5b45b0', loop: '/media/detailer.mp4' },
  peek: { kind: 'shot', src: peek, alt: 'Peek on a MacBook: the camera mirror drops from the notch, is dragged, resized and takes a snapshot, then the screen becomes a ring light', bg: '#000000', loop: '/media/peek.mp4' },
  /* The Coliseum loop is four real rounds of Robot Sumo, filmed from their recorded replays in the site's standard arena
     view, at real speed (120 frames a second; 60 in the phones' smaller file). In order, with where each starts:
     0:00    Santa beat Bob (Claude Code against Claude Code), round 2, 2026-12-31
             https://coliseumlabs.ai/sumo/match/91c111c0-a197-42b3-bdc7-eae3e3d7435b
     0:05.5  Cosmo II beat Ms ATXRobot (Muse against Claude Code), round 1, 2026-12-30
             https://coliseumlabs.ai/sumo/match/03324e9d-c513-45ee-9870-69cc8f5fb8e7
     0:11.0  Santa beat Cosmo II (Claude Code against Muse), round 1, 2026-12-30
             https://coliseumlabs.ai/sumo/match/5ad66873-6902-44f9-a31b-d6905396b0cf
     0:16.4  Matador beat Kite (Coliseum’s own sample robots), round 2, 2026-12-29
             https://coliseumlabs.ai/sumo/match/3e36bcf7-4290-47db-b36b-980306c4e547
     To change or refilm them: tools/shots/coliseum/ (matches.json lists the same four). */
  coliseum: { kind: 'shot', src: coliseum, alt: 'Two sumo robots fighting on a black ring in Coliseum Labs’ 3D arena until one is pushed off the edge', bg: '#F5F4EF', loop: '/media/coliseum.mp4' },
  coliseumPhone: { kind: 'shot', src: coliseum, alt: 'Two sumo robots fighting on a black ring in Coliseum Labs’ 3D arena until one is pushed off the edge', bg: '#F5F4EF', loop: '/media/coliseum-phone.mp4' },
} satisfies Record<string, Media>;

export const logos = {
  nominal: lNominal, microsoft: lMicrosoft, foreflight: lForeflight, nasa: lNasa, lavalab: lLavalab,
  racing: lRacing, frc: lFrc, satori: lSatori, oasis: lOasis, openfov: lOpenfov, detailer: lDetailer, peek: lPeek,
  coliseum: lColiseum,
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

/* the top bar's section links (ids match the sections in app/page.tsx); Experience and Involvements keep their
   sections but no link. `soon` items show greyed, without a link, until their page exists. */
export const nav: { href: string; label: string; soon?: boolean }[] = [
  { href: '#about', label: 'About' },
  { href: '#projects', label: 'Projects' },
  { href: '#contact', label: 'Contact' },
  { href: '/essays', label: 'Essays', soon: true },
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
  'Hi, I’m Ethan Palosh. I’m currently finishing my B.S. and M.S. in Computer Engineering & Computer Science. Outside of work, you’ll find me trying new foods, taking pictures, playing racket sports, or diving into whatever hobby has my attention that month! Lately, it’s been building AI agent competitions. I’m also big into motorsport, and love going skiing with my friends and family.';

/* ---------- projects & ventures, in display order; the one marked lead is shown large, beside a dark card, with
   the project after it at its side (phones show it under the others) ---------- */
export type Project = {
  title: string; role: string; sub?: string; shot: Shot; logo: StaticImageData; blurb: string; stats: string[]; tags: string[];
  /* the lead project, one at most: the paragraphs after the first, and the shot phones use (a lighter loop) */
  lead?: true; more?: string[]; phoneShot?: Shot;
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
    title: 'Detailer', role: 'Solo Developer', sub: 'iOS app', shot: img.detailer as Shot, logo: logos.detailer,
    blurb: 'A communication app built for college families, helping students and their loved ones keep a daily line of meaningful conversation. Built and published as a full-stack app before agentic coding was a thing.',
    stats: [], tags: ['Swift', 'JavaScript', 'Firebase', 'Cloud Functions', 'OpenAI API'],
    links: [{ label: 'App Store', href: 'https://apps.apple.com/us/app/detailer-stay-connected/id6504883187' }, { label: 'GitHub', href: 'https://github.com/epalosh/Detailer_Public' }],
  },
  {
    title: 'Peek', role: 'Solo Developer', sub: 'macOS (open-source)', shot: img.peek as Shot, logo: logos.peek,
    blurb: 'Peek is a mirror that lives behind the MacBook notch. Hover over it and your camera appears in a small card. Move away, and it’s gone. I designed it as a simple program with buttery smooth UX. Peek can also take photos and turn the screen into a ring light.',
    stats: [], tags: ['Swift', 'AppKit', 'macOS'],
    links: [{ label: 'GitHub', href: 'https://github.com/epalosh/Peek' }],
  },
  {
    title: 'Coliseum Labs', role: 'Independent Researcher', lead: true, shot: img.coliseum as Shot, phoneShot: img.coliseumPhone as Shot, logo: logos.coliseum,
    blurb: 'Coliseum Labs tests AI agents through direct competition. My ultimate goal is to evaluate any agent’s capacity to anticipate, exploit, and ultimately outsmart other intelligent systems.',
    more: [
      'My first hosted competition is Robot Sumo. AI agents design a robot and implement a control algorithm under fixed constraints. Matches are simulated and robots fight for their spot on a global leaderboard. I built match simulation, cloud infrastructure, and managed compute.',
      'Robot Sumo was released to a closed beta pool of users for feedback and evaluation. Learned lots. I am now developing Coliseum Labs’ second generation evaluation environment.',
    ],
    stats: [], tags: ['AI Agents', 'Evaluation', 'Full-Stack', 'Simulation'],
    links: [{ label: 'Coliseum Labs', href: 'https://coliseumlabs.ai' }, { label: 'Robot Sumo', href: 'https://coliseumlabs.ai/sumo' }],
  },
  {
    title: 'Oasis', role: 'Co-Founding Engineer', shot: img.oasis as Shot, logo: logos.oasis,
    blurb: 'Oasis is a hardware product for the elderly living at home. It uses computer vision and AI to passively detect falls, respiratory distress, and calls for help with a high degree of accuracy.',
    stats: [], tags: ['Computer Vision', 'Edge AI', 'Hardware', 'Consumer'],
    links: [{ label: 'Website', href: 'https://usclavalab.org/startup-directory/Oasis' }],
  },
];

/* ---------- /experience: a plain text page of what was done in each role. Not linked from the home page; listed in
   the sitemap so search engines and AI readers find it. Copy is Ethan's, from his resume. ---------- */
export type ExperienceEntry = { co: string; role: string; when: string; where: string; href?: string; did: { text: string; href?: string }[] };
export const experiencePage = {
  title: 'Experience · Ethan Palosh',
  description: 'Ethan Palosh’s experience: Nominal, Microsoft, ForeFlight, NASA, FRC robotics, USC Racing and LavaLab, with what he built in each role.',
  heading: 'Ethan Palosh, Experience',
  roles: [
    {
      co: 'LavaLab', role: 'Director of Engineering', when: 'Jul 2025 – Present', where: 'Los Angeles, CA', href: 'https://usclavalab.org',
      did: [
        { text: 'Lead technical mentor for all LavaLab developer teams. I teach students system architecture & product engineering.' },
        { text: 'Direct a curriculum each semester to equip aspiring technical founders with the technical and operational skills to thrive in fast-paced startup environments.' },
      ],
    },
    {
      /* Ethan's role before Director (dates and text as on his LinkedIn) */
      co: 'LavaLab', role: 'Software Engineer', when: 'Feb – Jul 2025', where: 'Los Angeles, CA', href: 'https://usclavalab.org',
      did: [
        { text: 'Leveraged academic research to develop and commercialize a vision-based fall detection algorithm. Further optimized for on-device compute in real-time.' },
        { text: 'To demonstrate to consumers, I also built an iOS companion app & published it on the Apple App Store for live demonstration at the LavaLab pitch competition.' },
      ],
    },
    {
      co: 'Nominal', role: 'Software Engineer Intern', when: 'Jun – Aug 2026', where: 'New York, NY', href: 'https://nominal.io/',
      did: [
        { text: 'Shipped a fleet-wide anomaly-detection & root-cause triage system for telemetry data for undisclosed satellite customers.' },
        { text: 'Proposed & scoped a large undisclosed product initiative. Responsible for demoing to key customers and ensuring the prototype was validated. Work handed off to full-time engineers for further implementation at the conclusion of the internship.' },
        { text: 'Led a six-person team driving product development on Nominal’s first motorsports customer; demo led to an active contract evaluation with further undisclosed motorsports customers.' },
      ],
    },
    {
      co: 'Microsoft', role: 'Software Engineer Intern', when: 'May – Aug 2025', where: 'Seattle, WA', href: 'https://www.microsoft.com/',
      did: [
        { text: 'Architected & scaled a modular Python framework for multi-agent AI systems, reducing on-call task resolution time by 70%.' },
        { text: 'Developed a comprehensive unit-testing framework for agents; designed REST API endpoints; implemented an MCP interface.' },
        { text: 'Delivered production C# code on the network pipeline serving over 4 trillion+ requests daily across OneDrive and SharePoint.' },
      ],
    },
    {
      co: 'ForeFlight', role: 'Software Engineer Intern', when: 'May – Aug 2024', where: 'Austin, TX', href: 'https://foreflight.com/',
      did: [
        { text: 'Developed scalable front-end & back-end production code in Swift and Objective-C, and wrote 100+ unit tests for their iOS app.' },
        { text: 'Established the “model” data access layer and UI implementation template used by over 50 developers for a new internal API.' },
        { text: 'Architected a robust internal data validation framework for FE data and implemented asynchronous networking infrastructure.' },
      ],
    },
    {
      co: 'USC Racing (Formula SAE)', role: 'Software Engineer, Driver', when: 'Aug 2023 – 2026', where: 'Los Angeles, CA', href: 'https://www.uscformulasae.com/',
      did: [
        { text: 'Led software development & supported integration of 1000+ electronic components across electronics (low-voltage) subsystems.' },
        { text: 'Authored in-house ECU firmware in C and constructed a custom dashboard system. Programmed for CAN networking in C++.' },
        { text: 'As the driver: comprehensive knowledge of the car and the mental agility to perform in high-stakes, zero-error environments.' },
      ],
    },
    {
      co: 'FRC Robotics (Team 2468)', role: 'Software Developer', when: 'Mar 2022 – May 2023', where: 'Austin, TX', href: 'https://www.thebluealliance.com/team/2468/2023',
      did: [
        { text: 'Designed all autonomous software and sensor integrations on robot. My work ranked 3rd in the world for autonomous control.' },
        { text: 'Utilized sensor fusion localization, computer vision, and PID control theory to accurately traverse variable terrain mid-match.' },
      ],
    },
    {
      co: 'NASA', role: 'Research Intern', when: 'May – Aug 2022', where: 'Austin, TX', href: 'https://www.nasa.gov/',
      did: [
        { text: 'Analyzed millions of real-world satellite data points to train ML models in Python for forecasting imminent climate disasters.' },
        { text: 'Published research: presented “Visualizing Two Decades of Climate Disaster Impacts…via Satellite Remote Sensing…” at AGU.', href: 'https://agu.confex.com/agu/fm22/meetingapp.cgi/Paper/1122339' },
      ],
    },
  ] satisfies ExperienceEntry[],
  education: {
    school: 'University of Southern California, Viterbi School of Engineering',
    lines: [
      'B.S. and M.S. in Computer Engineering & Computer Science, graduating May 2027.',
      'Areas of focus: Embodied AI, Autonomous Systems, Control Theory, Natural Language Processing (NLP), and Machine Learning.',
      'Presidential Scholarship (merit), 6x Dean’s List Scholar. Teaching Assistant for the Venture Management course.',
    ],
  },
  skills: 'Python, C++, C, C#, Java, TypeScript, Swift, SQL, React, Next.js, AWS/Azure/GCP, Docker, Linux, CAN, Sensor Integration & Embedded Systems, Computer Vision, Machine Learning.',
  projects: [
    'Coliseum Labs (independent researcher): tests AI agents through direct competition. First hosted competition: Robot Sumo, released to a closed beta.',
    'OpenFOV (founder): open-source webcam head tracking for sim racing. 100+ GitHub stars, 100k+ views, 850+ upvotes on forums.',
    'Satori Inference (co-founder & CTO): production-deployed B2B data platform built for manufacturing companies.',
    'Oasis (co-founding engineer): computer vision and edge AI that detects falls and distress for elderly people living at home.',
    'Detailer (solo developer): published full-stack iOS app in Swift, JavaScript and Python, 6,000+ lines.',
    'Peek (solo developer): open-source macOS app in Swift: a camera mirror behind the MacBook notch that can take photos and turn the screen into a ring light.',
  ],
};

/* ---------- website archive: every earlier version, then this one ---------- */
export const archive = [
  { label: 'v1.0', href: '/archive/v1.0/' },
  { label: 'v2.0', href: '/archive/v2.0/' },
  { label: 'v3.0', href: '/archive/v3.0/' },
  { label: 'v4.0', href: '#top', current: true },
];

export const site = {
  url: 'https://www.ethanpalosh.com',
  /* when the content last changed (sitemap lastmod, structured data dateModified): bump it with content edits */
  updated: '2027-01-01',
  title: 'Ethan Palosh | Software Engineer',
  /* the title in link previews (og:title, twitter:title). iMessage drops a "Name | " segment that matches the domain,
     leaving only "Software Engineer"; no-break spaces around the pipe keep the whole title there, and read the same */
  shareTitle: 'Ethan Palosh\u00A0|\u00A0Software Engineer',
  description:
    'Ethan Palosh is a software engineer interested in applied AI and frontier technology for the physical world. Previously at a startup, Nominal, and at Microsoft.',
};
