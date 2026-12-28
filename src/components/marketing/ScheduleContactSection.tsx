import Link from 'next/link';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { PublicGymSettings } from '@/types/public';

interface ScheduleContactSectionProps {
  gym: PublicGymSettings;
}

export function ScheduleContactSection({ gym }: ScheduleContactSectionProps) {
  const whatsappDigits = gym.whatsapp ? gym.whatsapp.replace(/\D/g, '') : null;
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits}` : null;

  return (
    <section id="contact" className="border-t py-20">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 lg:grid-cols-2">
        <div className="space-y-4">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            Visit &amp; Contact
          </p>
          <h2 className="text-3xl font-bold tracking-tight">Ready to start at {gym.name}?</h2>
          <p className="text-muted-foreground text-sm sm:text-base">
            Drop by our gym floor, send us a message on WhatsApp, or complete your registration
            online in under two minutes.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/join">Join Online Now</Link>
            </Button>
            {whatsappHref && (
              <Button asChild size="lg" variant="outline">
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp Us
                </a>
              </Button>
            )}
          </div>
        </div>

        <Card className="bg-card/50">
          <CardHeader>
            <CardTitle className="text-base">Gym Details</CardTitle>
            <CardDescription>Hours, address, and direct contact information.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Clock className="text-primary mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{gym.openHours || '6:00 AM - 10:30 PM (Daily)'}</span>
            </div>
            {gym.address && (
              <div className="flex items-start gap-3">
                <MapPin className="text-primary mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{gym.address}</span>
              </div>
            )}
            {gym.phone && (
              <div className="flex items-center gap-3">
                <Phone className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{gym.phone}</span>
              </div>
            )}
            {gym.email && (
              <div className="flex items-center gap-3">
                <Mail className="text-primary h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{gym.email}</span>
              </div>
            )}
            {gym.mapUrl && (
              <div className="pt-2">
                <Button asChild size="sm" variant="outline">
                  <a href={gym.mapUrl} target="_blank" rel="noopener noreferrer">
                    Open in Google Maps
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
