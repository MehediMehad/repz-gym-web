'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Dumbbell,
  MessageCircle,
  NotebookPen,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { NoticeBoardCard } from '@/features/announcements/NoticeBoardCard';
import { trainerPortalApi } from '@/features/trainer-portal/api';
import { workoutsApi } from '@/features/workouts/api';
import { getApiErrorMessage } from '@/lib/api';
import { formatShortDate } from '@/lib/format';
import type { TrainerDashboardData, TrainerDashboardMember, WorkoutPlanItem } from '@/types/phase5';

export default function TrainerDashboardPage() {
  const [data, setData] = React.useState<TrainerDashboardData | null>(null);
  const [mountTime] = React.useState(() => Date.now());
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [noteTarget, setNoteTarget] = React.useState<TrainerDashboardMember | null>(null);
  const [noteText, setNoteText] = React.useState('');
  const [savingNote, setSavingNote] = React.useState(false);

  const [plans, setPlans] = React.useState<WorkoutPlanItem[]>([]);
  const [assignTarget, setAssignTarget] = React.useState<TrainerDashboardMember | null>(null);
  const [assignPlanId, setAssignPlanId] = React.useState('');
  const [assignNotes, setAssignNotes] = React.useState('');
  const [assigning, setAssigning] = React.useState(false);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, plansRes] = await Promise.all([trainerPortalApi.dashboard(), workoutsApi.list()]);
      setData(res.data);
      setPlans(plansRes.data.items.filter((p) => p.isActive));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load trainer workspace.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [res, plansRes] = await Promise.all([
          trainerPortalApi.dashboard(),
          workoutsApi.list(),
        ]);
        if (!active) return;
        setData(res.data);
        setPlans(plansRes.data.items.filter((p) => p.isActive));
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load trainer workspace.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function openAssignModal(member: TrainerDashboardMember) {
    setAssignTarget(member);
    setAssignPlanId(member.activeWorkout?.planId ?? plans[0]?.id ?? '');
    setAssignNotes(member.activeWorkout?.notes ?? '');
  }

  async function handleAssignWorkout(e: React.FormEvent) {
    e.preventDefault();
    if (!assignTarget || !assignPlanId) {
      toast.error('Please select a workout plan.');
      return;
    }
    setAssigning(true);
    try {
      await workoutsApi.assign({
        memberId: assignTarget.id,
        workoutPlanId: assignPlanId,
        notes: assignNotes.trim() || null,
      });
      toast.success(`Workout plan assigned to ${assignTarget.fullName}.`);
      setAssignTarget(null);
      await loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to assign workout plan.'));
    } finally {
      setAssigning(false);
    }
  }

  function openNoteModal(member: TrainerDashboardMember) {
    setNoteTarget(member);
    setNoteText(member.activeWorkout?.notes ?? '');
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTarget) return;
    setSavingNote(true);
    try {
      await trainerPortalApi.updateMemberNote(noteTarget.id, noteText.trim());
      toast.success('Progress note updated.');
      setNoteTarget(null);
      await loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save progress note.'));
    } finally {
      setSavingNote(false);
    }
  }

  const assignedCount = data?.members.length ?? 0;
  const withWorkoutCount = data?.members.filter((m) => m.activeWorkout !== null).length ?? 0;

  const inactiveMembers = React.useMemo(() => {
    if (!data) return [];
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const cutoff = mountTime - sevenDaysMs;
    return data.members.filter(
      (m) =>
        m.status === 'ACTIVE' && (!m.lastCheckInAt || new Date(m.lastCheckInAt).getTime() < cutoff)
    );
  }, [data, mountTime]);

  function toWhatsAppUrl(phone: string, fullName: string) {
    const digits = phone.replace(/\D/g, '');
    const bdPhone = digits.startsWith('88')
      ? digits
      : digits.startsWith('0')
        ? `88${digits}`
        : digits;
    const text = encodeURIComponent(
      `Assalamu Alaikum ${fullName}, we missed you at Repz Gym this week! Everything okay? Let me know when you're coming next.`
    );
    return `https://wa.me/${bdPhone}?text=${text}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={data ? `Welcome, ${data.trainer.fullName}` : 'Trainer Workspace'}
        description={
          data?.trainer.specialization || data?.trainer.schedule
            ? [data.trainer.specialization, data.trainer.schedule].filter(Boolean).join(' • ')
            : 'Manage your assigned members and track workout progress.'
        }
        actions={
          <Button asChild>
            <Link href="/trainer/workouts">
              <Dumbbell className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Manage Workouts
            </Link>
          </Button>
        }
      />

      <NoticeBoardCard />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Assigned Members"
          value={assignedCount}
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard label="With Active Workout" value={withWorkoutCount} tone="success" />
        <StatCard
          label="Need Workout Plan"
          value={Math.max(0, assignedCount - withWorkoutCount)}
          tone="warning"
        />
      </div>

      {inactiveMembers.length > 0 && (
        <Card className="border-amber-500/40 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-amber-400">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Inactive Members Alert ({inactiveMembers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {inactiveMembers.map((m) => (
              <div
                key={m.id}
                className="bg-background/70 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm"
              >
                <div>
                  <Link
                    href={`/trainer/members/${m.id}`}
                    className="hover:text-primary font-medium"
                  >
                    {m.fullName}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    Last check-in: {m.lastCheckInAt ? formatShortDate(m.lastCheckInAt) : 'Never'}
                  </p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <a href={toWhatsAppUrl(m.phone, m.fullName)} target="_blank" rel="noreferrer">
                    <MessageCircle
                      className="mr-1 h-3.5 w-3.5 text-emerald-400"
                      aria-hidden="true"
                    />
                    Follow Up
                  </a>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">My Assigned Members</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={5} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadDashboard()} />
          ) : !data || data.members.length === 0 ? (
            <EmptyState
              title="No members assigned yet"
              description="Once the Repz Gym admin assigns members to you, they will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Member</th>
                    <th className="py-3 pr-4 font-medium">Phone</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Last Check-In</th>
                    <th className="py-3 pr-4 font-medium">Active Workout</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.members.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/trainer/members/${m.id}`}
                          className="hover:text-primary font-medium transition"
                        >
                          {m.fullName}
                        </Link>
                        <p className="text-muted-foreground text-xs">{m.memberCode}</p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{m.phone}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {m.lastCheckInAt ? formatShortDate(m.lastCheckInAt) : 'Never'}
                      </td>
                      <td className="py-3 pr-4">
                        {m.activeWorkout ? (
                          <div>
                            <p className="font-medium">{m.activeWorkout.title}</p>
                            {m.activeWorkout.notes && (
                              <p className="text-muted-foreground max-w-xs truncate text-xs">
                                Note: {m.activeWorkout.notes}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">Not assigned</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/trainer/members/${m.id}`}>
                              <Activity className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                              Progress
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant={m.activeWorkout ? 'outline' : 'default'}
                            disabled={plans.length === 0}
                            onClick={() => openAssignModal(m)}
                          >
                            <UserPlus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            {m.activeWorkout ? 'Change Plan' : 'Assign'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!m.activeWorkout}
                            onClick={() => openNoteModal(m)}
                          >
                            <NotebookPen className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                            Note
                          </Button>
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

      <Dialog
        open={Boolean(noteTarget)}
        onOpenChange={(open) => {
          if (!open) setNoteTarget(null);
        }}
        title={noteTarget ? `Progress Note — ${noteTarget.fullName}` : 'Progress Note'}
        description="Update coaching feedback or next-session targets visible to this member."
        className="max-w-lg"
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="trainer-note-text">Notes</Label>
            <Textarea
              id="trainer-note-text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write form cues, weight progression, or recovery advice..."
              rows={4}
              maxLength={600}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingNote}>
              {savingNote ? 'Saving...' : 'Save Note'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
        title={assignTarget ? `Assign Workout — ${assignTarget.fullName}` : 'Assign Workout'}
        description="This replaces any previously active workout plan for this member."
        className="max-w-lg"
      >
        <form onSubmit={handleAssignWorkout} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="trainer-assign-plan">Workout Plan *</Label>
            <Select value={assignPlanId} onValueChange={setAssignPlanId}>
              <SelectTrigger id="trainer-assign-plan">
                <SelectValue placeholder="Select workout plan..." />
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trainer-assign-notes">Trainer Notes (optional)</Label>
            <Textarea
              id="trainer-assign-notes"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Form cues, weight guidance, or injury adjustments..."
              rows={3}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAssignTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={assigning || !assignPlanId}>
              {assigning ? 'Assigning...' : 'Assign Workout'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
