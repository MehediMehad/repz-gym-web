import { SiteHeader } from '@/components/layout/SiteHeader';
import { SystemHealthCard } from '@/components/status/SystemHealthCard';

export default function StatusPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
        <section className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">System Status</h1>
          <p className="text-muted-foreground max-w-2xl text-sm sm:text-base">
            Live connectivity check for the Repz Gym REST API and Supabase PostgreSQL database.
          </p>
        </section>

        <SystemHealthCard />
      </main>
    </div>
  );
}
