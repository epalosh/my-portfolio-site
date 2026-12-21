import type { Metadata } from 'next';
import Link from 'next/link';
import { experiencePage as xp, site } from '@/content/site';
import { experienceJsonLd } from '@/lib/seo/profile';
import './experience.css';

/* /experience: plain text, no motion, no images. Not linked from the home page; the sitemap and llms.txt list it. */
export const metadata: Metadata = {
  title: xp.title,
  description: xp.description,
  alternates: { canonical: '/experience' },
  openGraph: { title: xp.title, description: xp.description, type: 'profile', url: '/experience' },
  twitter: { card: 'summary', title: xp.title, description: xp.description },
};

const ext = { target: '_blank', rel: 'noopener' } as const;

export default function ExperiencePage() {
  return (
    <main className="xp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(experienceJsonLd()) }} />
      <p className="xp-home"><Link href="/">{site.url.replace(/^https:\/\/(www\.)?/, '')}</Link></p>
      <h1>{xp.heading}</h1>

      <table className="xp-list">
        <thead>
          <tr><th>Company</th><th>Role</th><th>Dates</th><th>Location</th></tr>
        </thead>
        <tbody>
          {xp.roles.map((r) => (
            <tr key={r.co + r.role}>
              <td>{r.href ? <a href={r.href} {...ext}>{r.co}</a> : r.co}</td>
              <td>{r.role}</td>
              <td>{r.when}</td>
              <td>{r.where}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {xp.roles.map((r) => (
        <section key={r.co + r.role}>
          <h2>{r.co}, {r.role}</h2>
          <p className="xp-meta">{r.when} · {r.where}</p>
          <ul>
            {r.did.map((d) => <li key={d.text}>{d.href ? <a href={d.href} {...ext}>{d.text}</a> : d.text}</li>)}
          </ul>
        </section>
      ))}

      <section>
        <h2>{xp.education.school}</h2>
        <ul>{xp.education.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>
      <section>
        <h2>Skills</h2>
        <p>{xp.skills}</p>
      </section>
      <section>
        <h2>Projects &amp; Ventures</h2>
        <ul>{xp.projects.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </main>
  );
}
