'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { CalendarDays, Check, Dumbbell, Flame, Pencil, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { workoutLogsApi } from '@/features/workout-logs/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MemberWorkoutData } from '@/types/phase5';
import type { WorkoutLogItem } from '@/types/workout-logs';

function makeKey(dayLabel: string, exerciseName: string) {
  return `${dayLabel}::${exerciseName}`;
}

export default function MemberWorkoutPage() {
  const [data, setData] = React.useState<MemberWorkoutData | null>(null);
  const [logDate, setLogDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [logs, setLogs] = React.useState<WorkoutLogItem[]>([]);
  const [activeDaysLast7, setActiveDaysLast7] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [logTarget, setLogTarget] = React.useState<{
    dayLabel: string;
    exerciseName: string;
  } | null>(null);
  const [setsDone, setSetsDone] = React.useState('');
  const [repsDone, setRepsDone] = React.useState('');
  const [weightKg, setWeightKg] = React.useState('');
  const [savingLog, setSavingLog] = React.useState(false);

  const loadAll = React.useCallback(async (selectedDate: string) => {
    setLoading(true);
    setError(null);
    try {
      const [workoutRes, logRes] = await Promise.all([
        trainerPortalApi.memberWorkout(),
        workoutLogsApi.list(selectedDate),
      ]);
      setData(workoutRes.data.workout);
      setLogs(logRes.data.items);
      setActiveDaysLast7(logRes.data.activeDaysLast7);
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
        const [workoutRes, logRes] = await Promise.all([
          trainerPortalApi.memberWorkout(),
          workoutLogsApi.list(logDate),
        ]);
        if (!active) return;
        setData(workoutRes.data.workout);
        setLogs(logRes.data.items);
        setActiveDaysLast7(logRes.data.activeDaysLast7);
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
  }, [logDate]);

  const logMap = React.useMemo(() => {
    const map = new Map<string, WorkoutLogItem>();
    for (const item of logs) {
      map.set(makeKey(item.dayLabel, item.exerciseName), item);
    }
    return map;
  }, [logs]);

  const totalExercises = React.useMemo(() => {
    if (!data) return 0;
    return data.plan.days.reduce((sum, d) => sum + d.exercises.length, 0);
  }, [data]);

  const completedCount = React.useMemo(() => {
    if (!data) return 0;
    let count = 0;
    for (const day of data.plan.days) {
      for (const ex of day.exercises) {
        if (logMap.get(makeKey(day.day, ex.name))?.completed) count += 1;
      }
    }
    return count;
  }, [data, logMap]);

  async function toggleCheck(dayLabel: string, exerciseName: string) {
    const existing = logMap.get(makeKey(dayLabel, exerciseName));
    try {
      if (existing) {
        await workoutLogsApi.remove(existing.id);
        toast.success(`Unchecked ${exerciseName}.`);
      } else {
        await workoutLogsApi.upsert({
          planId: data?.plan.id ?? null,
          logDate,
          dayLabel,
          exerciseName,
          completed: true,
        });
        toast.success(`Completed ${exerciseName}!`);
      }
      const res = await workoutLogsApi.list(logDate);
      setLogs(res.data.items);
      setActiveDaysLast7(res.data.activeDaysLast7);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update exercise log.'));
    }
  }

  function openLogModal(dayLabel: string, exerciseName: string) {
    const existing = logMap.get(makeKey(dayLabel, exerciseName));
    setLogTarget({ dayLabel, exerciseName });
    setSetsDone(existing?.setsDone != null ? String(existing.setsDone) : '');
    setRepsDone(existing?.repsDone ?? '');
    setWeightKg(existing?.weightKg != null ? String(existing.weightKg) : '');
  }

  async function handleSaveLog(e: React.FormEvent) {
    e.preventDefault();
    if (!logTarget) return;
    setSavingLog(true);
    try {
      await workoutLogsApi.upsert({
        planId: data?.plan.id ?? null,
        logDate,
        dayLabel: logTarget.dayLabel,
        exerciseName: logTarget.exerciseName,
        setsDone: setsDone.trim() ? Number(setsDone) : null,
        repsDone: repsDone.trim() || null,
        weightKg: weightKg.trim() ? Number(weightKg) : null,
        completed: true,
      });
      toast.success(`Logged ${logTarget.exerciseName}.`);
      setLogTarget(null);
      const res = await workoutLogsApi.list(logDate);
      setLogs(res.data.items);
      setActiveDaysLast7(res.data.activeDaysLast7);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save workout log.'));
    } finally {
      setSavingLog(false);
    }
  }

  const progressPct = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Workout Plan"
        description="Check off exercises and log your weights & reps to track progress."
        actions={
          <>
            <Badge variant="brand" className="h-10 gap-1.5 px-3 text-xs">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {activeDaysLast7} / 7 days active
            </Badge>
            <DatePicker value={logDate} onChange={setLogDate} />
          </>
        }
      />

      {loading ? (
        <TableSkeleton rows={4} columns={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAll(logDate)} />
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

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Progress on {logDate}</span>
                  <span className="font-semibold">
                    {completedCount} / {totalExercises} exercises ({progressPct}%)
                  </span>
                </div>
                <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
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
                <CardContent className="space-y-2">
                  {day.exercises.map((ex, exIdx) => {
                    const logged = logMap.get(makeKey(day.day, ex.name));
                    const isDone = Boolean(logged?.completed);
                    return (
                      <div
                        key={`${ex.name}-${exIdx}`}
                        className={cn(
                          'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition',
                          isDone ? 'border-emerald-500/40 bg-emerald-500/10' : 'bg-background/40'
                        )}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => void toggleCheck(day.day, ex.name)}
                            aria-label={`Mark ${ex.name} ${isDone ? 'incomplete' : 'complete'}`}
                            className={cn(
                              'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition',
                              isDone
                                ? 'border-emerald-500 bg-emerald-500 text-black'
                                : 'border-muted-foreground/40 hover:border-primary'
                            )}
                          >
                            {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                'truncate text-sm font-medium',
                                isDone && 'text-emerald-300 line-through'
                              )}
                            >
                              {ex.name}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              Target: {ex.sets || '—'} sets × {ex.reps || '—'} reps
                            </p>
                            {logged &&
                              (logged.weightKg != null ||
                                logged.setsDone != null ||
                                logged.repsDone) && (
                                <p className="mt-0.5 text-[11px] font-medium text-emerald-400">
                                  Logged:{' '}
                                  {[
                                    logged.setsDone != null ? `${logged.setsDone} sets` : null,
                                    logged.repsDone ? `${logged.repsDone} reps` : null,
                                    logged.weightKg != null ? `${logged.weightKg} kg` : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </p>
                              )}
                          </div>
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openLogModal(day.day, ex.name)}
                        >
                          <Pencil className="mr-1 h-3 w-3" aria-hidden="true" />
                          Log
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(logTarget)}
        onOpenChange={(open) => {
          if (!open) setLogTarget(null);
        }}
        title={logTarget ? `Log — ${logTarget.exerciseName}` : 'Log Exercise'}
        description={`Record your sets, reps, and weight for ${logDate}.`}
        className="max-w-md"
      >
        <form onSubmit={handleSaveLog} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="wl-sets">Sets</Label>
              <Input
                id="wl-sets"
                type="number"
                min={1}
                max={20}
                value={setsDone}
                onChange={(e) => setSetsDone(e.target.value)}
                placeholder="3"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wl-reps">Reps</Label>
              <Input
                id="wl-reps"
                value={repsDone}
                onChange={(e) => setRepsDone(e.target.value)}
                placeholder="10,10,8"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wl-weight">Weight (kg)</Label>
              <Input
                id="wl-weight"
                type="number"
                step="0.5"
                min={0}
                max={500}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="40"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setLogTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingLog}>
              {savingLog ? 'Saving...' : 'Save Log'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
