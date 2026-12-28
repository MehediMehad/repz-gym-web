import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { PublicTrainer } from '@/types/public';

interface TrainersSectionProps {
  trainers: PublicTrainer[];
}

export function TrainersSection({ trainers }: TrainersSectionProps) {
  return (
    <section id="trainers" className="mx-auto max-w-6xl px-6 py-20">
      <div className="max-w-2xl space-y-2">
        <p className="text-primary text-xs font-semibold tracking-wider uppercase">Coaches</p>
        <h2 className="text-3xl font-bold tracking-tight">Meet our trainers</h2>
        <p className="text-muted-foreground text-sm sm:text-base">
          Guided strength training, mobility, and structured programs tailored to your goals.
        </p>
      </div>

      {trainers.length === 0 ? (
        <p className="text-muted-foreground bg-card/40 mt-10 rounded-xl border p-8 text-center text-sm">
          Our certified coaching team profiles will be published here soon.
        </p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trainers.map((trainer) => (
            <Card key={trainer.id} className="bg-card/50">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{trainer.fullName}</CardTitle>
                    <CardDescription>{trainer.specialization || 'Fitness Coach'}</CardDescription>
                  </div>
                  {trainer.experienceYrs ? (
                    <Badge variant="secondary">{trainer.experienceYrs} yrs</Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {trainer.bio && <p className="text-muted-foreground">{trainer.bio}</p>}
                {trainer.schedule && (
                  <p className="text-xs font-medium">
                    <span className="text-muted-foreground">Schedule:</span> {trainer.schedule}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
