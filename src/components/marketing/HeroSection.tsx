import Link from 'next/link';
import { ArrowRight, QrCode, ShieldCheck, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { PublicGymSettings } from '@/types/public';

interface HeroSectionProps {
  gym: PublicGymSettings;
}

const highlights = [
  {
    icon: Smartphone,
    label: 'bKash & Nagad Join',
    text: 'Pay manually & verify fast',
  },
  {
    icon: QrCode,
    label: 'Smart QR Attendance',
    text: 'Instant member check-ins',
  },
  {
    icon: ShieldCheck,
    label: 'Member Portal',
    text: 'Track plans, dues & workouts',
  },
];

export function HeroSection({ gym }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden border-b py-20 sm:py-28">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.14),transparent_60%)]"
      />
      <div className="relative mx-auto max-w-6xl px-6">
        <div className="max-w-3xl space-y-6">
          <Badge variant="success" className="px-3 py-1">
            {gym.openHours ? `Open Daily • ${gym.openHours}` : 'Now Accepting New Members'}
          </Badge>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {gym.name}: {gym.tagline || 'Train Smarter. Track Better. Grow Stronger.'}
          </h1>

          <p className="text-muted-foreground max-w-2xl text-base leading-relaxed sm:text-lg">
            {gym.description ||
              'Build strength, improve endurance, and stay consistent with dedicated trainers, personalized workout plans, QR attendance, and effortless online registration.'}
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/join">
                Join Repz Gym
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/#plans">View Membership Plans</Link>
            </Button>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          {highlights.map(({ icon: Icon, label, text }) => (
            <div
              key={label}
              className="bg-card/50 flex items-start gap-3 rounded-xl border p-4 backdrop-blur"
            >
              <div className="bg-primary/15 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold">{label}</p>
                <p className="text-muted-foreground text-xs">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
