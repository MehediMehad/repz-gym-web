import { Activity, Dumbbell, Flame, Shield, Timer, Users } from 'lucide-react';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const facilities = [
  {
    icon: Dumbbell,
    title: 'Strength & Free Weights',
    description: 'Olympic barbells, squat racks, dumbbells, and plate-loaded machines.',
  },
  {
    icon: Flame,
    title: 'Cardio & Conditioning',
    description: 'Treadmills, ellipticals, rowing stations, and HIIT functional floor.',
  },
  {
    icon: Users,
    title: 'Certified Trainers',
    description: 'Dedicated coaching for fat loss, hypertrophy, and beginner onboarding.',
  },
  {
    icon: Activity,
    title: 'Custom Workout Plans',
    description: 'Day-by-day workout routines accessible directly inside your Member Portal.',
  },
  {
    icon: Timer,
    title: 'Fast QR Check-In',
    description: 'Paperless attendance with your personal digital QR pass on mobile.',
  },
  {
    icon: Shield,
    title: 'Clean Lockers & Support',
    description: 'Secure storage, sanitized training zones, and WhatsApp renewal reminders.',
  },
];

export function FacilitiesSection() {
  return (
    <section id="facilities" className="mx-auto max-w-6xl px-6 py-20">
      <div className="max-w-2xl space-y-2">
        <p className="text-primary text-xs font-semibold tracking-wider uppercase">Facilities</p>
        <h2 className="text-3xl font-bold tracking-tight">
          Everything you need to stay consistent
        </h2>
        <p className="text-muted-foreground text-sm sm:text-base">
          Purpose-built training spaces paired with modern digital member care.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {facilities.map(({ icon: Icon, title, description }) => (
          <Card key={title} className="bg-card/50">
            <CardHeader>
              <div className="bg-primary/15 text-primary mb-2 flex h-10 w-10 items-center justify-center rounded-lg">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  );
}
