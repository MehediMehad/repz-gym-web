import { JoinNowForm } from '@/components/join/JoinNowForm';
import { fetchPublicGymInfo, fetchPublicPaymentMethods } from '@/lib/public-api';

export const dynamic = 'force-dynamic';

interface JoinPageProps {
  searchParams: Promise<{ plan?: string }>;
}

export default async function JoinPage({ searchParams }: JoinPageProps) {
  const params = await searchParams;
  const [gymInfo, paymentMethods] = await Promise.all([
    fetchPublicGymInfo(),
    fetchPublicPaymentMethods(),
  ]);

  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(255,87,34,0.14),transparent_65%)]"
      />

      <div className="relative mx-auto max-w-6xl space-y-10 px-6 py-12">
        <div className="mx-auto max-w-2xl space-y-2.5 text-center">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            Online Registration
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Join Repz Gym
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed sm:text-base">
            Pick a plan, fill in your details, and submit your personal bKash/Nagad Send Money TrxID
            — or register and pay directly at our front desk.
          </p>
        </div>

        <JoinNowForm
          plans={gymInfo.plans}
          paymentMethods={paymentMethods}
          initialPlanSlug={params.plan}
        />
      </div>
    </div>
  );
}
