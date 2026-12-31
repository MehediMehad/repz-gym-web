'use client';

import * as React from 'react';
import { CalendarPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { scheduleApi } from '@/features/schedule/api';
import { SessionBookingModal } from '@/features/schedule/SessionBookingModal';
import { apiRequest, getApiErrorMessage } from '@/lib/api';
import type { MemberDashboardData } from '@/types/phase4';
import type { TrainingSessionItem } from '@/types/schedule';

export default function MemberSessionsPage() {
  const [trainer, setTrainer] = React.useState<{
    id: string;
    fullName: string;
    specialization: string | null;
  } | null>(null);
  const [sessions, setSessions] = React.useState<TrainingSessionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, sessRes] = await Promise.all([
        apiRequest<MemberDashboardData>('/member/dashboard'),
        scheduleApi.listSessions(),
      ]);
      setTrainer(dashRes.data.member.trainer);
      setSessions(sessRes.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your PT sessions.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dashRes, sessRes] = await Promise.all([
          apiRequest<MemberDashboardData>('/member/dashboard'),
          scheduleApi.listSessions(),
        ]);
        if (!active) return;
        setTrainer(dashRes.data.member.trainer);
        setSessions(sessRes.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load your PT sessions.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleCancel(id: string) {
    try {
      await scheduleApi.updateSessionStatus(id, 'CANCELLED');
      toast.success('Session cancelled.');
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to cancel session.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="PT Sessions"
        description={
          trainer
            ? `Your trainer: ${trainer.fullName}${trainer.specialization ? ` (${trainer.specialization})` : ''}`
            : 'Book personal training sessions with your assigned Repz Gym trainer.'
        }
        actions={
          <Button onClick={() => setBookingOpen(true)} disabled={!trainer}>
            <CalendarPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Book Session
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Training Sessions</CardTitle>
          <CardDescription>View upcoming requests and session history.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : !trainer && sessions.length === 0 ? (
            <EmptyState
              title="No trainer assigned yet"
              description="Contact the Repz Gym front desk to get assigned a trainer before booking PT sessions."
            />
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No sessions booked yet"
              description="Click Book Session to pick an available slot with your trainer."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Trainer</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Time</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sessions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4 font-medium">{s.trainerName}</td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">{s.sessionDate}</td>
                      <td className="py-3 pr-4 text-xs font-medium">{s.timeLabel}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-3 text-right">
                        {(s.status === 'PENDING' || s.status === 'CONFIRMED') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleCancel(s.id)}
                          >
                            <X className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={sessions.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {trainer && (
        <SessionBookingModal
          open={bookingOpen}
          onOpenChange={setBookingOpen}
          trainers={[{ id: trainer.id, label: trainer.fullName }]}
          defaultTrainerId={trainer.id}
          onBooked={() => void loadData()}
        />
      )}
    </div>
  );
}
