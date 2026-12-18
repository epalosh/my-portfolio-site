import { Hero } from '@/components/hero/Hero';
import { Experience } from '@/components/experience/Experience';
import { Involvements } from '@/components/involvements/Involvements';
import { About } from '@/components/about/About';
import { Projects } from '@/components/projects/Projects';
import { Contact } from '@/components/contact/Contact';
import { Footer } from '@/components/footer/Footer';
import { SiteMotion } from '@/components/motion/SiteMotion';

export default function Home() {
  return (
    <main id="page">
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
