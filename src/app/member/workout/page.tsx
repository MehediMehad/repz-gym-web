'use client';

import * as React from 'react';
import { CalendarDays, Dumbbell, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { MemberWorkoutData } from '@/types/phase5';

export default function MemberWorkoutPage() {
  const [data, setData] = React.useState<MemberWorkoutData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadWorkout = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await trainerPortalApi.memberWorkout();
      setData(res.data.workout);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your workout plan.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await trainerPortalApi.memberWorkout();
        if (!active) return;
        setData(res.data.workout);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load your workout plan.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Workout Plan"
        description="Follow your assigned training routine and notes from your Repz Gym trainer."
      />

      {loading ? (
        <TableSkeleton rows={4} columns={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadWorkout()} />
      ) : !data ? (
        <EmptyState
          title="No workout plan assigned yet"
          description="Ask your trainer or the Repz Gym front desk to assign a personalized workout plan."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/15 text-primary flex h-11 w-11 items-center justify-center rounded-xl">
                    <Dumbbell className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{data.plan.title}</CardTitle>
                    <CardDescription className="mt-1 flex flex-wrap items-center gap-2">
                      {data.plan.goal && <Badge variant="brand">{data.plan.goal}</Badge>}
                      {data.plan.difficulty && (
                        <Badge variant="secondary">{data.plan.difficulty}</Badge>
                      )}
                    </CardDescription>
                  </div>
                </div>
                <div className="text-muted-foreground space-y-1 text-right text-xs">
                  <p className="flex items-center justify-end gap-1.5">
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Assigned by {data.assignedBy}
                  </p>
                  <p className="flex items-center justify-end gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Started {formatShortDate(data.startDate)}
                  </p>
                </div>
              </div>
              {data.plan.description && (
                <p className="text-muted-foreground text-sm">{data.plan.description}</p>
              )}
              {data.notes && (
                <div className="border-primary/30 bg-primary/10 rounded-lg border p-3.5 text-sm">
                  <p className="text-primary mb-1 text-xs font-semibold tracking-wide uppercase">
                    Trainer Note
                  </p>
                  <p>{data.notes}</p>
                </div>
              )}
            </CardHeader>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {data.plan.days.map((day, index) => (
              <Card key={`${day.day}-${index}`}>
                <CardHeader>
                  <CardTitle className="text-base">{day.day}</CardTitle>
                  {day.focus && <CardDescription>{day.focus}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-muted-foreground border-b text-xs uppercase">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Exercise</th>
                          <th className="py-2 pr-3 font-medium">Sets</th>
                          <th className="py-2 font-medium">Reps</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {day.exercises.map((ex, exIdx) => (
                          <tr key={`${ex.name}-${exIdx}`}>
                            <td className="py-2.5 pr-3 font-medium">{ex.name}</td>
                            <td className="text-muted-foreground py-2.5 pr-3">{ex.sets || '—'}</td>
                            <td className="text-muted-foreground py-2.5">{ex.reps || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
