'use client';

import * as React from 'react';
import { CalendarClock, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvailabilityEditorModal } from '@/features/schedule/AvailabilityEditorModal';
import { scheduleApi } from '@/features/schedule/api';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { getApiErrorMessage } from '@/lib/api';
import type { SessionStatus, TrainingSessionItem } from '@/types/schedule';

export default function TrainerSchedulePage() {
  const [trainerId, setTrainerId] = React.useState<string | null>(null);
  const [trainerName, setTrainerName] = React.useState('Trainer');
  const [summary, setSummary] = React.useState<string | null>(null);
  const [sessions, setSessions] = React.useState<TrainingSessionItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [editorOpen, setEditorOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, sessRes] = await Promise.all([
        trainerPortalApi.dashboard(),
        scheduleApi.listSessions(),
      ]);
      setTrainerId(dashRes.data.trainer.id);
      setTrainerName(dashRes.data.trainer.fullName);
      setSummary(dashRes.data.trainer.schedule);
      setSessions(sessRes.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your schedule.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [dashRes, sessRes] = await Promise.all([
          trainerPortalApi.dashboard(),
          scheduleApi.listSessions(),
        ]);
        if (!active) return;
        setTrainerId(dashRes.data.trainer.id);
        setTrainerName(dashRes.data.trainer.fullName);
        setSummary(dashRes.data.trainer.schedule);
        setSessions(sessRes.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load your schedule.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleStatus(id: string, status: SessionStatus) {
    try {
      await scheduleApi.updateSessionStatus(id, status);
      toast.success(`Session marked as ${status}.`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update session.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Schedule"
        description={
          summary
            ? `Current availability: ${summary}`
            : 'Set your weekly shifts and manage booked PT sessions.'
        }
        actions={
          <Button onClick={() => setEditorOpen(true)} disabled={!trainerId}>
            <CalendarClock className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Edit My Availability
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Booked Training Sessions</CardTitle>
          <CardDescription>
            Confirm, complete, or mark no-show for your assigned members.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No sessions booked yet"
              description="Once members book a time slot from your schedule, they will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Member</th>
                    <th className="py-3 pr-4 font-medium">Date</th>
                    <th className="py-3 pr-4 font-medium">Time</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{s.member.fullName}</p>
                        <p className="text-muted-foreground text-xs">{s.member.phone}</p>
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">{s.sessionDate}</td>
                      <td className="py-3 pr-4 text-xs font-medium">{s.timeLabel}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {s.status === 'PENDING' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleStatus(s.id, 'CONFIRMED')}
                            >
                              <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                              Confirm
                            </Button>
                          )}
                          {(s.status === 'PENDING' || s.status === 'CONFIRMED') && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void handleStatus(s.id, 'COMPLETED')}
                              >
                                Complete
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Cancel session"
                                onClick={() => void handleStatus(s.id, 'CANCELLED')}
                              >
                                <X className="text-destructive h-4 w-4" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <AvailabilityEditorModal
        open={editorOpen}
        onOpenChange={setEditorOpen}
        trainerId={trainerId}
        trainerName={trainerName}
        onSaved={(newSummary) => setSummary(newSummary)}
      />
    </div>
  );
}
