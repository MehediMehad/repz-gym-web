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
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-12">
      <div className="mx-auto max-w-2xl space-y-2 text-center">
        <p className="text-primary text-xs font-semibold tracking-wider uppercase">
          Online Registration
        </p>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Join Repz Gym</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Choose your plan, send payment via personal bKash or Nagad (or pay at the gym desk), and
          submit your details for fast admin verification.
        </p>
      </div>

      <JoinNowForm
        plans={gymInfo.plans}
        paymentMethods={paymentMethods}
        initialPlanSlug={params.plan}
      />
    </div>
  );
}
