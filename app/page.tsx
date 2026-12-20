import { Navbar } from "@/components/sections/Navbar";
import { HeroSection } from "@/components/sections/HeroSection";
import { IntroSection } from "@/components/sections/IntroSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { ProcessSection } from "@/components/sections/ProcessSection";
import { ExplorationsSection } from "@/components/sections/ExplorationsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { Footer } from "@/components/sections/Footer";
import { Suspense } from "react";
import { connection } from "next/server";
import { FeaturedPublications } from "@/components/Publications";
import { getPublications, hasPublicationDatabase, localPublications } from "@/lib/publication-store";

async function HomePublications() {
  if (!hasPublicationDatabase && !localPublications) return null;
  await connection();
  const entries = await getPublications("featured").catch(() => []);
  return <FeaturedPublications entries={entries} />;
}

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <Suspense><HomePublications /></Suspense>
        <IntroSection />
        <ProjectsSection />
        <AboutSection />
        <SkillsSection />
        <ProcessSection />
        <ExplorationsSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
