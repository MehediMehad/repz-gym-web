'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { format } from 'date-fns';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatCard } from '@/components/shared/StatCard';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { progressApi } from '@/features/progress/api';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { workoutLogsApi } from '@/features/workout-logs/api';
import { getApiErrorMessage } from '@/lib/api';
import type { TrainerDashboardMember } from '@/types/phase5';
import type { BmiCategory, BodyProgressResponse } from '@/types/progress';
import type { WorkoutLogListResponse } from '@/types/workout-logs';

function bmiBadgeVariant(cat: BmiCategory) {
  switch (cat) {
    case 'Normal':
      return 'success';
    case 'Underweight':
    case 'Overweight':
      return 'warning';
    case 'Obese':
      return 'destructive';
    default:
      return 'secondary';
  }
}

export default function TrainerMemberProgressPage() {
  const { id } = useParams<{ id: string }>();
  const [member, setMember] = React.useState<TrainerDashboardMember | null>(null);
  const [progress, setProgress] = React.useState<BodyProgressResponse | null>(null);
  const [logs, setLogs] = React.useState<WorkoutLogListResponse | null>(null);
  const [logDate, setLogDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, progressRes, logsRes] = await Promise.all([
        trainerPortalApi.dashboard(),
        progressApi.list(id),
        workoutLogsApi.list(logDate, id),
      ]);
      const found = dashRes.data.members.find((m) => m.id === id) ?? null;
      setMember(found);
      setProgress(progressRes.data);
      setLogs(logsRes.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load member progress.'));
    } finally {
      setLoading(false);
    }
  }, [id, logDate]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dashRes, progressRes, logsRes] = await Promise.all([
          trainerPortalApi.dashboard(),
          progressApi.list(id),
          workoutLogsApi.list(logDate, id),
        ]);
        if (!active) return;
        const found = dashRes.data.members.find((m) => m.id === id) ?? null;
        setMember(found);
        setProgress(progressRes.data);
        setLogs(logsRes.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load member progress.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, logDate]);

  const trendItems = React.useMemo(() => {
    if (!progress) return [];
    return [...progress.items].slice(0, 12).reverse();
  }, [progress]);

  const weightBounds = React.useMemo(() => {
    if (trendItems.length === 0) return { min: 0, max: 100 };
    const values = trendItems.map((i) => i.weightKg);
    const min = Math.floor(Math.min(...values) - 2);
    const max = Math.ceil(Math.max(...values) + 2);
    return { min: Math.max(0, min), max: Math.max(min + 5, max) };
  }, [trendItems]);

  const summary = progress?.summary;
  const weightChangeLabel =
    summary?.weightChange != null
      ? `${summary.weightChange > 0 ? '+' : ''}${summary.weightChange} kg`
      : '—';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/trainer"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to My Workspace
        </Link>
        <PageHeader
          title={member ? `${member.fullName} — Progress` : 'Member Progress'}
          description={
            member
              ? `${member.memberCode} • ${member.phone}${member.activeWorkout ? ` • Plan: ${member.activeWorkout.title}` : ''}`
              : 'Review body measurements, BMI trend, and daily workout logs.'
          }
          actions={
            <Button asChild variant="outline">
              <Link href="/trainer/workouts">Manage Workouts</Link>
            </Button>
          }
        />
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Current Weight"
              value={summary?.latestWeight != null ? `${summary.latestWeight} kg` : '—'}
              icon={<Scale className="h-4 w-4" aria-hidden="true" />}
              tone="primary"
            />
            <StatCard
              label="Weight Change"
              value={weightChangeLabel}
              icon={
                summary?.weightChange != null && summary.weightChange < 0 ? (
                  <TrendingDown className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                )
              }
              tone={
                summary?.weightChange == null
                  ? 'default'
                  : summary.weightChange < 0
                    ? 'success'
                    : 'warning'
              }
            />
            <StatCard
              label={summary?.bmiCategory ? `BMI (${summary.bmiCategory})` : 'Latest BMI'}
              value={summary?.latestBmi != null ? summary.latestBmi : '—'}
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              label="Active Days (Last 7d)"
              value={`${logs?.activeDaysLast7 ?? 0} / 7`}
              icon={<Flame className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
          </div>

          {trendItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Weight Trend</CardTitle>
                <CardDescription>Last {trendItems.length} weigh-in entries (kg).</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-48 items-end gap-2.5 overflow-x-auto pt-4 pb-2 sm:gap-4">
                  {trendItems.map((entry) => {
                    const pct = Math.round(
                      ((entry.weightKg - weightBounds.min) /
                        (weightBounds.max - weightBounds.min)) *
                        100
                    );
                    return (
                      <div
                        key={entry.id}
                        className="flex min-w-[48px] flex-1 flex-col items-center gap-1.5"
                        title={`${entry.recordedAt}: ${entry.weightKg} kg`}
                      >
                        <span className="text-xs font-semibold">{entry.weightKg}</span>
                        <div className="bg-muted/40 flex h-28 w-full items-end justify-center rounded-t">
                          <div
                            className="bg-primary w-6 rounded-t transition-all sm:w-8"
                            style={{ height: `${Math.max(10, pct)}%` }}
                          />
                        </div>
                        <span className="text-muted-foreground text-[11px]">
                          {entry.recordedAt.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Daily Workout Logs</CardTitle>
                <CardDescription>
                  Exercises checked off and weights logged by this member.
                </CardDescription>
              </div>
              <DatePicker value={logDate} onChange={setLogDate} />
            </CardHeader>
            <CardContent>
              {!logs || logs.items.length === 0 ? (
                <EmptyState
                  title="No workout logs for this date"
                  description="Pick another date to check logged exercises."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-muted-foreground border-b text-xs uppercase">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Day</th>
                        <th className="py-2.5 pr-4 font-medium">Exercise</th>
                        <th className="py-2.5 pr-4 font-medium">Sets</th>
                        <th className="py-2.5 pr-4 font-medium">Reps</th>
                        <th className="py-2.5 pr-4 font-medium">Weight</th>
                        <th className="py-2.5 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {logs.items.map((l) => (
                        <tr key={l.id}>
                          <td className="text-muted-foreground py-2.5 pr-4 text-xs">
                            {l.dayLabel}
                          </td>
                          <td className="py-2.5 pr-4 font-medium">{l.exerciseName}</td>
                          <td className="py-2.5 pr-4 text-xs">{l.setsDone ?? '—'}</td>
                          <td className="py-2.5 pr-4 text-xs">{l.repsDone ?? '—'}</td>
                          <td className="py-2.5 pr-4 text-xs font-semibold">
                            {l.weightKg != null ? `${l.weightKg} kg` : '—'}
                          </td>
                          <td className="py-2.5 text-right">
                            <Badge variant="success" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Done
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Body Progress History</CardTitle>
            </CardHeader>
            <CardContent>
              {!progress || progress.items.length === 0 ? (
                <EmptyState
                  title="No progress recorded yet"
                  description="Once the member logs weight and measurements, they will appear here."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-muted-foreground border-b text-xs uppercase">
                      <tr>
                        <th className="py-2.5 pr-4 font-medium">Date</th>
                        <th className="py-2.5 pr-4 font-medium">Weight</th>
                        <th className="py-2.5 pr-4 font-medium">BMI</th>
                        <th className="py-2.5 pr-4 font-medium">Body Fat</th>
                        <th className="py-2.5 pr-4 font-medium">Measurements (cm)</th>
                        <th className="py-2.5 font-medium">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {progress.items.map((item) => (
                        <tr key={item.id}>
                          <td className="text-muted-foreground py-2.5 pr-4 text-xs">
                            {item.recordedAt}
                          </td>
                          <td className="py-2.5 pr-4 font-semibold">{item.weightKg} kg</td>
                          <td className="py-2.5 pr-4">
                            {item.bmi != null ? (
                              <div className="flex items-center gap-2">
                                <span>{item.bmi}</span>
                                {item.bmiCategory && (
                                  <Badge variant={bmiBadgeVariant(item.bmiCategory)}>
                                    {item.bmiCategory}
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-2.5 pr-4 text-xs">
                            {item.bodyFatPct != null ? `${item.bodyFatPct}%` : '—'}
                          </td>
                          <td className="text-muted-foreground py-2.5 pr-4 text-xs">
                            {[
                              item.chestCm != null ? `C: ${item.chestCm}` : null,
                              item.waistCm != null ? `W: ${item.waistCm}` : null,
                              item.armCm != null ? `A: ${item.armCm}` : null,
                            ]
                              .filter(Boolean)
                              .join(' • ') || '—'}
                          </td>
                          <td className="text-muted-foreground max-w-xs py-2.5 text-xs break-words">
                            {item.note ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
