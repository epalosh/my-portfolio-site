# Design system

The site's visual language ("Quiet Index"): paper and ink, hairlines, generous whitespace, tight display type and
measured motion. It has no shadows, gradients or rounded corners. Sections are separated by whitespace, never by rules.

Values below are the source of truth in code. If you change one, update it here too.

## Units and breakpoints

| | Desktop (≥761px) | Phones (≤760px) |
| --- | --- | --- |
| `1rem` | page width ÷ 90 (16px at 1440px), so the layout scales as a whole | 15px |
| Layout | 16-column grid | Single column; phone components (see below) |

Everything is sized in `rem`. The phone hero also uses container units (`cqw`) so it fits any phone width.

## Colour

| Token | Light (default) | Inverted (`.inverted`: Contact, footer, phone menu, stats bar) |
| --- | --- | --- |
| `--paper` | `#F7F7F7` | `#0E0E0E` |
| `--ink` | `#1A1A1A` | `#E9E9E9` |
| `--rule` (hairlines) | `rgba(0,0,0,.2)` | `rgba(255,255,255,.18)` |
| `--rule2` (faint rules) | `rgba(0,0,0,.1)` | `rgba(255,255,255,.09)` |
| `--tile` (image ground) | `#E9E9E9` | `#1B1B1B` |
| `--mute` (stats labels) | `#666` | `#9A9A9A` |
| `--faint` (stats FAQ question) | `#9E9E9E` | `#6E6E6E` |
| `--fill` / `--track` (stats bars) | `#9A9A9A` / `rgba(0,0,0,.08)` | `#6E6E6E` / `rgba(255,255,255,.1)` |
| `--dots` (map land) | `#BDBDBD` | `#3A3A3A` |

- Secondary text uses `.dim` (opacity .45), never a new grey; the stats page's greys are the tokens above. Never hard-code a colour: use a token so both themes follow.
- **Dark theme** (hidden: double-click Home in the desktop bar; `lib/theme.ts`): `html.dark` gives the page the inverted values and `.inverted` sections the light ones, so the whole site is an exact swap. Kept in localStorage and restored before first paint. Brand logos and photos are unchanged.
- On phones the page canvas is `#0E0E0E` (it shows past the footer and under the browser bars) and the paper is painted on `#page`.

## Type

- **Inter Tight**, weight 500 throughout; 600 only for emphasis (roles, project titles). Loaded with `next/font` (`--ff`).
- Body: `.825rem`, line-height 1.25. Utility sizes: `.s` .8rem, `.lg` 1rem, `.xl` 1.25rem, `.h3` 2.5rem.
- Display type is tracked tight: −.03em (section titles) to −.045em (the name). Body text is untracked.
- Small uppercase labels (Contact's "Or find me on"): .75rem, +.12em tracking.

| Element | Desktop | Phones |
| --- | --- | --- |
| Hero name | 12.25rem, line-height .86 | 24.4cqw, two lines spanning the portrait's height |
| Section title | 2.5rem, −.03em | 2rem |
| Contact heading | 5.75rem, −.035em | 3rem |
| Contact address | 2.1rem | 1.5rem |

## Grid and spacing

- **Desktop grid:** 16 columns, `.75rem` gutters, `1.25rem` margins. One column = `(100% − 13.75rem) / 16`. Pieces are placed by column (`.g` grid, or absolute positions computed from that formula).
- **Top bar:** fixed, `--bar` = 3.5rem (1.25rem + one line + 1.25rem).
- **Sections (desktop):** the hero fills the first screen, with the name 2.5rem above its foot; Experience's title starts right under it. The sections then stack with fixed gaps: 5rem from one section's content to the next title, 3rem from a title to its content (2rem for Projects & Ventures), and 5rem under the project cards before the dark Contact block. Contact and the footer make one closing screen.
- **Phones:** gaps are set in each section's phone CSS: 1.75rem from the bar to the hero's name, 3.47rem from the hero's links to Experience, then about 3.5rem between sections, and 7.5rem above and below Contact's heading.

## Components

- **Links.** A 1px underline under the text that rises into a filled box on hover or focus, inverting the text (`.5s`, expo out). Rows and cards that are links opt out of it.
- **Section title** (`SectionTitle`). Display size on the left margin, with a hairline one column wide drawn `.9rem` below it.
- **Facts.** A dim label above its value, each row under a hairline (hero facts, Involvements' Role / Period / Focus).
- **Involvements card.** A hairline frame; the photo edge to edge; the logo exactly as tall as the title plus link (its top on the title's cap line, its foot on the link's underline); then the facts and the story, each under a rule. Desktop shows two cards side by side; phones show a snap rail with chevrons, progress bars and a counter.
- **Lead project.** The project marked `lead`, in the second row, over three of the four card columns: a 16:10 picture with a 2px ink outline over two and, meeting it at the same height, a dark card (`.inverted`, so it is light in the dark theme) with its head, paragraphs, links and tags. The next project's card stands beside it at the same height: pictures start level, links and tags end level. On phones the dark card sits right under the picture, full width, below the scrubber.
- **Project card.** A 2:1 frame; a head (logo, title, role); the description with its stats; links; dim tags.
- **Top bar.** Desktop: Home, section links, Statistics, LinkedIn, with a hairline that fills as you scroll. Phones: light (dark on the stats page), with a menu button that turns the bar black and drops a black full-width menu. Stats page: inverted, no hairline, "Page Statistics" centred.
- **Stats page.** Totals in a hairline grid (four across on desktop, 2×2 on phones); a 400×152 dot map; an ink dot for every city ever visited from, ringed for a visit in the last 24 hours, the 20 busiest named where there is room. Counts are lifetime.
- **Advanced statistics** (`/stats/advanced`, hidden: double-click the empty top-right corner of the stats bar and "Advanced" rises there). Built from the stats page's parts: an eight-cell totals grid, group titles, ranked bar lists (leader in ink) and column charts (grey columns, the tallest in ink; the daily chart covers every day since the first visit, by week once there are more than 90). Counts come from `lib/stats/details.ts` (every label server-derived or whitelisted) and `lib/stats/advanced.ts`.

## Imagery

- **Photos** crop only within their allowed ratio range, around a focal point (`Pic`; `rMin`, `rMax`, `fx`, `fy` in `content/site.ts`).
- **The portrait** always uses the desktop crop: a 4:5 frame, scaled 1.4× from 49% 33%.
- **Screenshots** are never cropped. They are letterboxed into their frame on their own edge colour.
- **Project loops.** A project screenshot may carry a muted MP4 loop in its own shape (`loop` in `content/site.ts`, file in `public/media/`) that plays over its still once it is playing, only while on screen, and only when motion is allowed. The still is the loop's poster frame, so without JavaScript or motion the card is complete. Project images are each in their own project's brand, not the site's palette. Sources and tooling: `tools/shots/`.
- **Logos** are square marks, drawn full size.

## Phone layouts (≤760px)

Four sections render a phone component in place of their desktop markup. The rest adapt with media queries.

| Section | Phone design |
| --- | --- |
| Hero (`PhoneHero`) | Centred in the first screen. Name over 4 of 6 columns, portrait plate in the last 2. Below: a rule, Currently filling the width (`min(6.85cqw, 2rem)`), a rule, then the profile links 5rem lower. |
| Experience (`PhoneExperience`) | "Escalator": newest first, each row stepped further in, ruled in ink like a staircase. |
| Involvements | The card carousel (same component as desktop). |
| About (`PhoneAbout`) | "Lede": no title or photo; the first sentence large, the rest in a narrow right column under an ink rule. |
| Projects (`PhoneProjects`) | "Scrubber": 72%-wide cards in a snap rail, with a draggable scrubber line and arrows; then the lead project (picture, then dark card). |

## Motion

Motion runs only when `html.motion` is set (motion allowed and JavaScript running). Without it, the page is complete
and still.

| Ease | Curve | Use |
| --- | --- | --- |
| `--eo` expo out | `.19,1,.22,1` | Rises, draws, most motion |
| `--eio` expo in-out | `1,0,0,1` | Photo wipes, hero rules |
| `--p3o` power3 out | `.165,.84,.44,1` | Fade-ups |
| `--p2o` power2 out | `.215,.61,.355,1` | Small UI transitions |

- **Reveal vocabulary** (`[data-r]`, `lib/motion/reveal.ts`):
  - Text rises out of its mask (.9s, .045s between lines).
  - Blocks fade up 1.5rem (1s).
  - Hairlines draw from the left (1.4s).
  - Photos wipe (1.2s).
- **Triggers.** An element reveals when it scrolls into view (its top past about 92–98% of the window). Pieces that arrive together go in reading order.
- **Sequences:**
  - Cards first, then their contents (.25s later).
  - Photos first, then their text.
  - The hero portrait paints down from its top edge after the text.
- **Phones:**
  - Section titles stay still; only their hairline draws.
  - The hero text rises all at once, then the portrait paints down from .35s.
  - Experience steps rise in whole, all together once the first step is 80% up the screen.
  - Phone animations use the Web Animations API (`lib/motion/phone.ts`); photo reveals use a transform-based cover so they stay smooth.
- **Desktop Dwell.** On desktop, wheel scrolling slows briefly as each section centres (`lib/motion/scroll.ts`). It is off on phones, on touch devices and with reduced motion.

## Don'ts

The owner's standing preferences:

- **No photo zooms:** no scaling animations on pictures.
- **No letter-by-letter reveals.** The desktop hero name is the one existing exception.
- **No "+" / "×" toggles:** use a chevron or the content's own words.
- **No "#" signs.**
- **No giant numbers used as decoration.**
- **Never crop screenshots.**
- **Nothing starts hidden waiting for JavaScript without a no-motion fallback.**

## Accessibility

- Every page has one `h1` (the hero's is visually hidden).
- Decorative duplicates are `aria-hidden`.
- Phone tap targets are at least 44px.
- Focus shows a 1px outline.
- `prefers-reduced-motion` turns all motion off.
