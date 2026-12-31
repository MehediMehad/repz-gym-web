'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { CalendarCheck2, CheckCircle2, Clock, UserX, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MonthPicker } from '@/components/ui/month-picker';
import { scheduleApi } from '@/features/schedule/api';
import { getApiErrorMessage } from '@/lib/api';
import type { TrainingSessionItem } from '@/types/schedule';

export default function TrainerSummaryPage() {
  const [monthFilter, setMonthFilter] = React.useState(() => format(new Date(), 'yyyy-MM'));
  const [sessions, setSessions] = React.useState<TrainingSessionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await scheduleApi.listSessions();
      setSessions(res.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load session summary.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await scheduleApi.listSessions();
        if (!active) return;
        setSessions(res.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load session summary.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = React.useMemo(() => {
    if (!monthFilter) return sessions;
    return sessions.filter((s) => s.sessionDate.startsWith(monthFilter));
  }, [sessions, monthFilter]);

  const counts = React.useMemo(() => {
    return {
      total: filtered.length,
      completed: filtered.filter((s) => s.status === 'COMPLETED').length,
      pending: filtered.filter((s) => s.status === 'PENDING' || s.status === 'CONFIRMED').length,
      absent: filtered.filter((s) => s.status === 'ABSENT').length,
      cancelled: filtered.filter((s) => s.status === 'CANCELLED').length,
    };
  }, [filtered]);

  const completionDenominator = counts.completed + counts.absent;
  const attendanceRate =
    completionDenominator > 0 ? Math.round((counts.completed / completionDenominator) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Session Summary"
        description="Track your completed, upcoming, absent, and cancelled PT sessions."
        actions={
          <MonthPicker
            value={monthFilter}
            onChange={(m) => {
              setMonthFilter(m);
              setPage(1);
            }}
          />
        }
      />

      {loading ? (
        <TableSkeleton rows={4} columns={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              label="Total Sessions"
              value={counts.total}
              icon={<CalendarCheck2 className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              label="Completed"
              value={counts.completed}
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              tone="success"
            />
            <StatCard
              label="Upcoming"
              value={counts.pending}
              icon={<Clock className="h-4 w-4" aria-hidden="true" />}
              tone="primary"
            />
            <StatCard
              label="Absent"
              value={counts.absent}
              icon={<UserX className="h-4 w-4" aria-hidden="true" />}
              tone="warning"
            />
            <StatCard
              label="Cancelled"
              value={counts.cancelled}
              icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
              tone="danger"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Attendance Rate</CardTitle>
              <CardDescription>
                Completed sessions vs absent sessions ({attendanceRate}%).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sessions in Selected Period</CardTitle>
            </CardHeader>
            <CardContent>
              {filtered.length === 0 ? (
                <EmptyState
                  title="No sessions found"
                  description="Pick another month to view historical PT sessions."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-muted-foreground border-b text-xs uppercase">
                      <tr>
                        <th className="py-3 pr-4 font-medium">Member</th>
                        <th className="py-3 pr-4 font-medium">Date</th>
                        <th className="py-3 pr-4 font-medium">Time</th>
                        <th className="py-3 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 pr-4">
                            <p className="font-medium">{s.member.fullName}</p>
                            <p className="text-muted-foreground text-xs">{s.member.memberCode}</p>
                          </td>
                          <td className="text-muted-foreground py-3 pr-4 text-xs">
                            {s.sessionDate}
                          </td>
                          <td className="py-3 pr-4 text-xs font-medium">{s.timeLabel}</td>
                          <td className="py-3 text-right">
                            <StatusBadge status={s.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    page={page}
                    totalItems={filtered.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
