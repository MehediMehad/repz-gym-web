'use client';

import * as React from 'react';
import { CalendarDays, Droplets, Flame, UserCheck, UtensilsCrossed } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatCard } from '@/components/shared/StatCard';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { dietsApi } from '@/features/diets/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { MemberDietData } from '@/types/diets';

export default function MemberDietPage() {
  const [data, setData] = React.useState<MemberDietData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadDiet = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dietsApi.myDiet();
      setData(res.data.diet);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your diet plan.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await dietsApi.myDiet();
        if (!active) return;
        setData(res.data.diet);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load your diet plan.'));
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
        title="My Diet Plan"
        description="Follow your assigned meal schedule, calories, and daily water goal."
      />

      {loading ? (
        <TableSkeleton rows={4} columns={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDiet()} />
      ) : !data ? (
        <EmptyState
          title="No diet plan assigned yet"
          description="Ask your trainer or the Repz Gym front desk to assign a personalized meal plan."
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/15 text-primary flex h-11 w-11 items-center justify-center rounded-xl">
                    <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{data.plan.title}</CardTitle>
                    <CardDescription className="mt-1 flex flex-wrap gap-2">
                      {data.plan.goal && <Badge variant="brand">{data.plan.goal}</Badge>}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Daily Calorie Target"
              value={data.plan.dailyCalories != null ? `${data.plan.dailyCalories} kcal` : '—'}
              icon={<Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />}
              tone="warning"
            />
            <StatCard
              label="Daily Water Intake"
              value={data.plan.waterLiters != null ? `${data.plan.waterLiters} L` : '—'}
              icon={<Droplets className="h-4 w-4 text-sky-400" aria-hidden="true" />}
              tone="primary"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {data.plan.meals.map((meal, idx) => (
              <Card key={`${meal.timeLabel}-${idx}`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-base">{meal.timeLabel}</CardTitle>
                  {meal.calories != null && <Badge variant="secondary">{meal.calories} kcal</Badge>}
                </CardHeader>
                <CardContent className="space-y-1.5 text-sm">
                  <p className="text-muted-foreground whitespace-pre-line">{meal.items}</p>
                  {meal.note && <p className="text-primary text-xs">{meal.note}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
