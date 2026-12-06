import { HeroSection } from '../components/HeroSection';
import { PageShell } from '../components/PageShell';
import { PillarsSection } from '../components/PillarsSection';
import { useRouter } from '../lib/router';

export function HomePage() {
  const { navigate } = useRouter();

  return (
    <PageShell>
      <HeroSection
        onJoinClick={() => navigate('/early-access')}
        onExploreClick={() => navigate('/product')}
      />
      <PillarsSection />
    </PageShell>
  );
}
