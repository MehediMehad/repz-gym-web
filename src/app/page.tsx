import { ShieldCheck, Smartphone, Workflow, QrCode } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SystemHealthCard } from '@/components/status/SystemHealthCard';

const highlights = [
  {
    icon: ShieldCheck,
    title: '4 Single-Gym Roles',
    description: 'Owner/Admin, Manager/Receptionist, Trainer, and Gym Member with strict RBAC.',
  },
  {
    icon: Smartphone,
    title: 'Manual bKash & Nagad',
    description: 'Send Money submission with Sender Number, TrxID, and Admin Confirm/Reject queue.',
  },
  {
    icon: QrCode,
    title: 'Member Portal & QR',
    description: 'Personal QR attendance pass, payment receipts, renewals, and workout plans.',
  },
  {
    icon: Workflow,
    title: 'n8n & WhatsApp',
    description: 'Automated alerts, expiry reminders, recovery follow-ups, and scheduled reports.',
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-5xl space-y-10 px-6 py-12">
        <section className="space-y-4">
          <h1 className="text-primary text-3xl font-bold tracking-tight sm:text-4xl">
            Repz Gym Deployment Check
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-zinc-400">
            Phase 0 foundation for the separated Next.js frontend and Express/TypeScript/Prisma
            backend. Deploy both services early to verify API and Supabase PostgreSQL connectivity
            before building Phase 1 modules.
          </p>
        </section>

        <SystemHealthCard />

        <section aria-labelledby="architecture-heading" className="space-y-4">
          <h2
            id="architecture-heading"
            className="text-sm font-semibold tracking-wider text-zinc-500 uppercase"
          >
            Planned System Architecture
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {highlights.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-5">
                <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-semibold text-zinc-100">{title}</h3>
                <p className="mt-1 text-sm text-zinc-400">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
