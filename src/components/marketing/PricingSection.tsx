import Link from 'next/link';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { PublicMembershipPlan } from '@/types/public';

interface PricingSectionProps {
  plans: PublicMembershipPlan[];
}

export function PricingSection({ plans }: PricingSectionProps) {
  return (
    <section id="plans" className="border-y py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            Membership Plans
          </p>
          <h2 className="text-3xl font-bold tracking-tight">Simple, transparent pricing</h2>
          <p className="text-muted-foreground text-sm sm:text-base">
            Pick a plan and join online using personal bKash, Nagad, or pay at the gym desk.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="bg-card/40 text-muted-foreground mt-10 rounded-xl border p-8 text-center text-sm">
            Membership plans are being updated. Visit{' '}
            <Link href="/join" className="text-primary underline underline-offset-4">
              the registration page
            </Link>{' '}
            or contact our front desk for current offers.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan, index) => {
              const isHighlighted = plan.slug === 'standard-quarterly' || index === 1;
              return (
                <Card
                  key={plan.id}
                  className={
                    isHighlighted
                      ? 'border-primary/60 bg-card relative flex flex-col shadow-lg'
                      : 'bg-card/50 flex flex-col'
                  }
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">{plan.name}</CardTitle>
                      {isHighlighted && <Badge variant="success">Popular</Badge>}
                    </div>
                    <CardDescription>{plan.durationDays} Days Access</CardDescription>
                    <p className="pt-2 text-3xl font-bold tracking-tight">
                      ৳{plan.price.toLocaleString('en-BD')}
                    </p>
                    {plan.description && (
                      <p className="text-muted-foreground text-xs">{plan.description}</p>
                    )}
                  </CardHeader>

                  <CardContent className="flex-1">
                    <ul className="space-y-2 text-sm">
                      {plan.benefits.map((benefit) => (
                        <li key={benefit} className="text-foreground/90 flex items-start gap-2">
                          <Check
                            className="text-primary mt-0.5 h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>

                  <CardFooter>
                    <Button
                      asChild
                      className="w-full"
                      variant={isHighlighted ? 'default' : 'outline'}
                    >
                      <Link href={`/join?plan=${encodeURIComponent(plan.slug)}`}>Choose Plan</Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
