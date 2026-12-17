import Hero from '../components/Hero';
import PopularVarieties from '../components/PopularVarieties';
import AIRecommendation from '../components/AIRecommendation';
import SmartScoreSection from '../components/SmartScoreSection';
import Features from '../components/Features';
import HowItWorks from '../components/HowItWorks';

export default function Home() {
  return (
    <div className="home-page">
      <Hero />
      <PopularVarieties />
      <AIRecommendation />
      <SmartScoreSection />
      <Features />
      <HowItWorks />
    </div>
  );
}