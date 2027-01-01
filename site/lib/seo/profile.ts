/* The machine-readable profile: JSON-LD for search engines and the text of /llms.txt for AI readers.
   Built only from content/site.ts, so it can never say something the page does not. */
import { about, experience, experiencePage, img, involvements, links, person, projects, site } from '@/content/site';

const abs = (href: string) => new URL(href, site.url).toString();
const ID = { person: `${site.url}/#person`, site: `${site.url}/#website`, page: `${site.url}/#profile` };
const school = { '@type': 'CollegeOrUniversity', name: 'University of Southern California', alternateName: 'USC', url: 'https://www.usc.edu' };
/* the four-digit years in a "Summer 2024" / "2023–2026" / "2025–Present" string */
const years = (when: string) => when.match(/\d{4}/g) ?? [];

/* a project's whole description: the lead project's has more than one paragraph */
const describe = (p: (typeof projects)[number]) => [p.blurb, ...(p.more ?? [])].join(' ');

/* skills, as tagged on the page (generic or non-technical tags left out) */
const skip = new Set(['Consumer', 'Enterprise', 'Windows', 'Leadership', 'Motorsport', 'Sim Racing', 'Entrepreneurship']);
const knowsAbout = [...new Set([...projects.flatMap((p) => p.tags), ...involvements.flatMap((i) => i.focus)])].filter((t) => !skip.has(t));

/* a past or current role, as a schema.org Role wrapping the organisation. A link to a site's home page names the
   organisation; a deeper link (a paper, a product page) is evidence of the role, so it goes on the role instead. */
const role = (prop: 'alumniOf' | 'worksFor', name: string, href: string, roleName: string, when: string) => {
  const [start, end] = years(when);
  const home = new URL(href).pathname.replace(/\/$/, '') === '';
  return {
    '@type': 'OrganizationRole', roleName, [prop]: { '@type': 'Organization', name, ...(home ? { url: href } : {}) },
    ...(home ? {} : { url: href }),
    ...(start ? { startDate: start } : {}), ...(end ? { endDate: end } : /present/i.test(when) ? {} : start ? { endDate: start } : {}),
  };
};

/* structured data wants a full ISO 8601 datetime: the content date at midnight UTC */
const modified = `${site.updated}T00:00:00Z`;

export function jsonLd() {
  const current = involvements.filter((i) => /present/i.test(i.when));
  const past = involvements.filter((i) => !/present/i.test(i.when));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': ID.site, url: site.url, name: person.name, inLanguage: 'en-US', publisher: { '@id': ID.person } },
      {
        '@type': 'ProfilePage', '@id': ID.page, url: site.url, name: site.title, description: site.description,
        isPartOf: { '@id': ID.site }, mainEntity: { '@id': ID.person }, dateModified: modified,
      },
      {
        '@type': 'Person', '@id': ID.person, name: person.name, givenName: person.first, familyName: person.last,
        url: site.url, image: abs(img.portrait.src.src), email: `mailto:${links.email}`,
        jobTitle: person.role, description: person.blurb, disambiguatingDescription: about,
        hasOccupation: { '@type': 'Occupation', name: person.role },
        sameAs: [links.linkedin, links.github.replace(/\/$/, ''), links.x],
        knowsAbout,
        worksFor: current.map((i) => role('worksFor', i.title, i.href, i.role, i.when)),
        alumniOf: [
          school,
          ...experience.map((e) => role('alumniOf', e.co, e.href, e.role, e.when)),
          ...past.map((i) => role('alumniOf', i.title, i.href, i.role, i.when)),
        ],
      },
      ...projects.map((p) => ({
        '@type': 'CreativeWork', name: p.title, description: describe(p), keywords: p.tags.join(', '),
        url: abs(p.links[0]?.href ?? '/'), creator: { '@id': ID.person }, creativeWorkStatus: p.role,
        ...(p.links.length > 1 ? { sameAs: p.links.slice(1).map((l) => abs(l.href)) } : {}),
      })),
    ],
  };
}

/* /experience: a WebPage about the same Person, so its details attach to the home page's profile */
export function experienceJsonLd() {
  const url = `${site.url}/experience`;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage', '@id': `${url}#page`, url, name: experiencePage.title, description: experiencePage.description,
    isPartOf: { '@id': ID.site }, about: { '@id': ID.person }, inLanguage: 'en-US', dateModified: modified,
  };
}

/* /llms.txt (llmstxt.org format): a plain-text copy of the page for AI readers */
export function llmsTxt() {
  const L = (label: string, href: string) => `[${label}](${abs(href)})`;
  return [
    `# ${person.name}`,
    '',
    `> ${person.role}. ${person.blurb}`,
    '',
    about,
    '',
    `- Currently: ${person.now.role} at ${person.now.co}`,
    `- Graduating: ${person.graduating}`,
    `- Website: ${site.url}`,
    `- Email: ${links.email}`,
    '',
    '## Experience',
    '',
    ...[...experience].reverse().map((e) => `- ${e.role}, ${L(e.co, e.href)} (${e.when})`),
    '',
    '## Involvements',
    '',
    ...involvements.map((i) => `- ${i.role}, ${L(i.title, i.href)} (${i.when}): ${i.blurb} Focus: ${i.focus.join(', ')}.`),
    '',
    '## Projects & Ventures',
    '',
    ...projects.map((p) => `- ${p.title} — ${p.role}${p.sub ? `, ${p.sub}` : ''}: ${describe(p)}${p.stats.length ? ` ${p.stats.join(', ')}.` : ''} Tags: ${p.tags.join(', ')}. ${p.links.map((l) => L(l.label, l.href)).join(' · ')}`),
    '',
    `## Experience in detail (${L('full page', '/experience')})`,
    '',
    ...experiencePage.roles.flatMap((r) => [`### ${r.co}, ${r.role} (${r.when}, ${r.where})`, '', ...r.did.map((d) => `- ${d.text}`), '']),
    `### ${experiencePage.education.school}`,
    '',
    ...experiencePage.education.lines.map((l) => `- ${l}`),
    '',
    `Skills: ${experiencePage.skills}`,
    '',
    '## Profiles',
    '',
    `- ${L('LinkedIn', links.linkedin)}`,
    `- ${L('GitHub', links.github)}`,
    `- ${L('X', links.x)}`,
    '',
  ].join('\n');
}
