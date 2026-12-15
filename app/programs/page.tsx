import {
  HeroSection,
  ProgramsSection,
  ServicesSection,
  TechnologySection,
  JourneySection,
  CTASection,
} from './components';
import OnlineReviewCard from '../components/OnlineReviewCard';

export default function ProgramsPage() {
  return (
    <main className="min-h-screen">
      <HeroSection />
      <ProgramsSection />
      <OnlineReviewCard />
      <ServicesSection />
      <TechnologySection />
      <JourneySection />
      <CTASection />
    </main>
  );
}
