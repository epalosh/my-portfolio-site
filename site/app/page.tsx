import { Hero } from '@/components/hero/Hero';
import { Experience } from '@/components/experience/Experience';
import { Involvements } from '@/components/involvements/Involvements';
import { About } from '@/components/about/About';
import { Projects } from '@/components/projects/Projects';
import { Contact } from '@/components/contact/Contact';
import { Footer } from '@/components/footer/Footer';
import { SiteMotion } from '@/components/motion/SiteMotion';
import { jsonLd } from '@/lib/seo/profile';

/* structured data for search engines; `<` escaped so no string in it can close the script */
const ld = JSON.stringify(jsonLd()).replace(/</g, '\\u003c');

export default function Home() {
  return (
    <main id="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
      <Hero />
      <Experience />
      <Involvements />
      <About />
      <Projects />
      <Contact />
      <Footer />
      <SiteMotion />
    </main>
  );
}
