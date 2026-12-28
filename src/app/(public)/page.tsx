import { FacilitiesSection } from '@/components/marketing/FacilitiesSection';
import { FaqSection } from '@/components/marketing/FaqSection';
import { HeroSection } from '@/components/marketing/HeroSection';
import { PricingSection } from '@/components/marketing/PricingSection';
import { ScheduleContactSection } from '@/components/marketing/ScheduleContactSection';
import { TrainersSection } from '@/components/marketing/TrainersSection';
import { fetchPublicGymInfo } from '@/lib/public-api';

export const revalidate = 60;

export default async function HomePage() {
  const { gym, plans, trainers } = await fetchPublicGymInfo();

  return (
    <>
      <HeroSection gym={gym} />
      <FacilitiesSection />
      <PricingSection plans={plans} />
      <TrainersSection trainers={trainers} />
      <FaqSection />
      <ScheduleContactSection gym={gym} />
    </>
  );
}
