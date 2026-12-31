'use client';

import * as React from 'react';
import { Activity, Plus, Scale, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogProgressModal } from '@/features/progress/LogProgressModal';
import { progressApi } from '@/features/progress/api';
import { getApiErrorMessage } from '@/lib/api';
import type { BmiCategory, BodyProgressResponse } from '@/types/progress';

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

export default function MemberProgressPage() {
  const [data, setData] = React.useState<BodyProgressResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadProgress = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await progressApi.list();
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load body progress.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await progressApi.list();
        if (!active) return;
        setData(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load body progress.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleDelete(id: string) {
    try {
      await progressApi.remove(id);
      toast.success('Progress entry deleted.');
      await loadProgress();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete entry.'));
    }
  }

  const trendItems = React.useMemo(() => {
    if (!data) return [];
    return [...data.items].slice(0, 12).reverse();
  }, [data]);

  const weightBounds = React.useMemo(() => {
    if (trendItems.length === 0) return { min: 0, max: 100 };
    const values = trendItems.map((i) => i.weightKg);
    const min = Math.floor(Math.min(...values) - 2);
    const max = Math.ceil(Math.max(...values) + 2);
    return { min: Math.max(0, min), max: Math.max(min + 5, max) };
  }, [trendItems]);

  const summary = data?.summary;
  const weightChangeLabel =
    summary?.weightChange != null
      ? `${summary.weightChange > 0 ? '+' : ''}${summary.weightChange} kg`
      : '—';

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Progress & BMI"
        description="Track your weight, BMI, body fat, and measurements over time."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Log Progress
          </Button>
        }
      />

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadProgress()} />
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
              label="Starting Weight"
              value={summary?.startingWeight != null ? `${summary.startingWeight} kg` : '—'}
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
              label={summary?.bmiCategory ? `Latest BMI (${summary.bmiCategory})` : 'Latest BMI'}
              value={summary?.latestBmi != null ? summary.latestBmi : '—'}
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          {trendItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Weight Trend</CardTitle>
                <CardDescription>Last {trendItems.length} weigh-in entries (kg).</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-52 items-end gap-2.5 overflow-x-auto pt-4 pb-2 sm:gap-4">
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
                        title={`${entry.recordedAt}: ${entry.weightKg} kg${entry.bmi != null ? ` (BMI ${entry.bmi})` : ''}`}
                      >
                        <span className="text-xs font-semibold">{entry.weightKg}</span>
                        <div className="bg-muted/40 flex h-32 w-full items-end justify-center rounded-t">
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
            <CardHeader>
              <CardTitle className="text-base">Progress History</CardTitle>
            </CardHeader>
            <CardContent>
              {!data || data.items.length === 0 ? (
                <EmptyState
                  title="No progress logged yet"
                  description="Click Log Progress to record your first weight and BMI entry."
                  action={
                    <Button onClick={() => setModalOpen(true)}>
                      <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      Log First Entry
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-muted-foreground border-b text-xs uppercase">
                      <tr>
                        <th className="py-3 pr-4 font-medium">Date</th>
                        <th className="py-3 pr-4 font-medium">Weight</th>
                        <th className="py-3 pr-4 font-medium">BMI</th>
                        <th className="py-3 pr-4 font-medium">Body Fat</th>
                        <th className="py-3 pr-4 font-medium">Measurements (cm)</th>
                        <th className="py-3 pr-4 font-medium">Note</th>
                        <th className="py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
                        <tr key={item.id} className="hover:bg-muted/30">
                          <td className="text-muted-foreground py-3 pr-4 text-xs">
                            {item.recordedAt}
                          </td>
                          <td className="py-3 pr-4 font-semibold">{item.weightKg} kg</td>
                          <td className="py-3 pr-4">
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
                          <td className="py-3 pr-4 text-xs">
                            {item.bodyFatPct != null ? `${item.bodyFatPct}%` : '—'}
                          </td>
                          <td className="text-muted-foreground py-3 pr-4 text-xs">
                            {[
                              item.chestCm != null ? `C: ${item.chestCm}` : null,
                              item.waistCm != null ? `W: ${item.waistCm}` : null,
                              item.armCm != null ? `A: ${item.armCm}` : null,
                            ]
                              .filter(Boolean)
                              .join(' • ') || '—'}
                          </td>
                          <td className="text-muted-foreground max-w-xs truncate py-3 pr-4 text-xs">
                            {item.note ?? '—'}
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              size="icon"
                              variant="ghost"
                              aria-label="Delete progress entry"
                              onClick={() => void handleDelete(item.id)}
                            >
                              <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    page={page}
                    totalItems={data.items.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <LogProgressModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        defaultHeightCm={summary?.lastKnownHeightCm}
        onSaved={() => void loadProgress()}
      />
    </div>
  );
}
