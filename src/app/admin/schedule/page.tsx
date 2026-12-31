'use client';

import * as React from 'react';
import { format } from 'date-fns';
import { CalendarCheck2, Clock, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Pagination } from '@/components/shared/Pagination';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { membersApi } from '@/features/members/api';
import { scheduleApi } from '@/features/schedule/api';
import { SessionBookingModal } from '@/features/schedule/SessionBookingModal';
import { trainersApi } from '@/features/trainers/api';
import { getApiErrorMessage } from '@/lib/api';
import type { MemberListItem } from '@/types/core';
import type { TrainerListItem } from '@/types/phase5';
import type { SessionStatus, TrainingSessionItem } from '@/types/schedule';

export default function AdminSchedulePage() {
  const [dateFilter, setDateFilter] = React.useState<string>(() =>
    format(new Date(), 'yyyy-MM-dd')
  );
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');
  const [sessions, setSessions] = React.useState<TrainingSessionItem[]>([]);
  const [trainers, setTrainers] = React.useState<TrainerListItem[]>([]);
  const [members, setMembers] = React.useState<MemberListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [bookingOpen, setBookingOpen] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const PAGE_SIZE = 10;

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessRes, trainerRes, memberRes] = await Promise.all([
        scheduleApi.listSessions({ date: dateFilter || undefined, status: statusFilter }),
        trainersApi.list(),
        membersApi.list({ limit: 100 }),
      ]);
      setSessions(sessRes.data.items);
      setTrainers(trainerRes.data.items);
      setMembers(memberRes.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load training sessions.'));
    } finally {
      setLoading(false);
    }
  }, [dateFilter, statusFilter]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sessRes, trainerRes, memberRes] = await Promise.all([
          scheduleApi.listSessions({ date: dateFilter || undefined, status: statusFilter }),
          trainersApi.list(),
          membersApi.list({ limit: 100 }),
        ]);
        if (!active) return;
        setSessions(sessRes.data.items);
        setTrainers(trainerRes.data.items);
        setMembers(memberRes.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load training sessions.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [dateFilter, statusFilter]);

  async function handleStatus(id: string, status: SessionStatus) {
    try {
      await scheduleApi.updateSessionStatus(id, status);
      toast.success(`Session marked as ${status}.`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update session status.'));
    }
  }

  const pendingCount = sessions.filter((s) => s.status === 'PENDING').length;
  const confirmedCount = sessions.filter((s) => s.status === 'CONFIRMED').length;
  const completedCount = sessions.filter((s) => s.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Schedule & Sessions"
        description="Manage personal training bookings, confirmations, and completions."
        actions={
          <>
            <DatePicker
              value={dateFilter}
              onChange={(d) => {
                setDateFilter(d);
                setPage(1);
              }}
            />
            <Button onClick={() => setBookingOpen(true)} disabled={trainers.length === 0}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Book Session
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Sessions"
          value={sessions.length}
          icon={<CalendarCheck2 className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard
          label="Pending"
          value={pendingCount}
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <StatCard label="Confirmed" value={confirmedCount} tone="primary" />
        <StatCard label="Completed" value={completedCount} tone="success" />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Booked Sessions</CardTitle>
          <Select
            value={statusFilter}
            onValueChange={(s) => {
              setStatusFilter(s);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40" aria-label="Filter by status">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
              <SelectItem value="ABSENT">Absent</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No sessions scheduled"
              description="No training sessions found for the selected date and filter."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Member</th>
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
                      <td className="py-3 pr-4">
                        <p className="font-medium">{s.member.fullName}</p>
                        <p className="text-muted-foreground text-xs">{s.member.memberCode}</p>
                      </td>
                      <td className="py-3 pr-4">{s.trainerName}</td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">{s.sessionDate}</td>
                      <td className="py-3 pr-4 text-xs font-medium">{s.timeLabel}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex justify-end">
                          <Select
                            value={s.status}
                            onValueChange={(val) => void handleStatus(s.id, val as SessionStatus)}
                          >
                            <SelectTrigger
                              className="h-8 w-36 text-xs"
                              aria-label={`Update status for ${s.member.fullName}`}
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="PENDING">Pending</SelectItem>
                              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                              <SelectItem value="COMPLETED">Completed</SelectItem>
                              <SelectItem value="ABSENT">Absent</SelectItem>
                              <SelectItem value="CANCELLED">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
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

      <SessionBookingModal
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        trainers={trainers.filter((t) => t.isActive).map((t) => ({ id: t.id, label: t.fullName }))}
        members={members.map((m) => ({
          id: m.id,
          label: `${m.fullName} (${m.memberCode})`,
        }))}
        onBooked={() => void loadData()}
      />
    </div>
  );
}
