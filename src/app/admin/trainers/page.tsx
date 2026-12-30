'use client';

import * as React from 'react';
import { CalendarClock, Pencil, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatCard } from '@/components/shared/StatCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AvailabilityEditorModal } from '@/features/schedule/AvailabilityEditorModal';
import { trainersApi } from '@/features/trainers/api';
import { getApiErrorMessage } from '@/lib/api';
import type { TrainerListItem } from '@/types/phase5';

export default function AdminTrainersPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [trainers, setTrainers] = React.useState<TrainerListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editOpen, setEditOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TrainerListItem | null>(null);
  const [specialization, setSpecialization] = React.useState('');
  const [experienceYrs, setExperienceYrs] = React.useState('');
  const [schedule, setSchedule] = React.useState('');
  const [bio, setBio] = React.useState('');
  const [isPublic, setIsPublic] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [scheduleTarget, setScheduleTarget] = React.useState<TrainerListItem | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const trainerData = await trainersApi.list();
      setTrainers(trainerData.data.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load trainers.'));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const trainerData = await trainersApi.list();
        if (!active) return;
        setTrainers(trainerData.data.items);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load trainers.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function openEditModal(trainer: TrainerListItem) {
    setEditing(trainer);
    setSpecialization(trainer.specialization ?? '');
    setExperienceYrs(trainer.experienceYrs != null ? String(trainer.experienceYrs) : '');
    setSchedule(trainer.schedule ?? '');
    setBio(trainer.bio ?? '');
    setIsPublic(trainer.isPublic);
    setEditOpen(true);
  }

  async function handleSaveTrainer(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await trainersApi.update(editing.id, {
        specialization: specialization.trim() || null,
        experienceYrs: experienceYrs.trim() ? Number(experienceYrs) : null,
        schedule: schedule.trim() || null,
        bio: bio.trim() || null,
        isPublic,
      });
      toast.success('Trainer profile updated.');
      setEditOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update trainer.'));
    } finally {
      setSaving(false);
    }
  }

  const totalAssigned = trainers.reduce((sum, t) => sum + t.assignedMembersCount, 0);
  const publicCount = trainers.filter((t) => t.isPublic && t.isActive).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainers"
        description="Manage trainer profiles, weekly schedules, and public website visibility."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Trainers"
          value={trainers.length}
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
        />
        <StatCard label="Public on Website" value={publicCount} tone="primary" />
        <StatCard label="Assigned Members" value={totalAssigned} tone="success" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trainer Roster</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <TableSkeleton rows={4} columns={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadData()} />
          ) : trainers.length === 0 ? (
            <EmptyState
              title="No trainer accounts yet"
              description="Create a Trainer account from Team & Members to manage profiles here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-3 pr-4 font-medium">Trainer</th>
                    <th className="py-3 pr-4 font-medium">Specialization</th>
                    <th className="py-3 pr-4 font-medium">Schedule</th>
                    <th className="py-3 pr-4 font-medium">Members</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {trainers.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-4">
                        <p className="font-medium">{t.fullName}</p>
                        <p className="text-muted-foreground text-xs">{t.phone ?? t.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <p>{t.specialization ?? '—'}</p>
                        {t.experienceYrs != null && (
                          <p className="text-muted-foreground text-xs">{t.experienceYrs} yrs exp</p>
                        )}
                      </td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {t.schedule ?? '—'}
                      </td>
                      <td className="py-3 pr-4 font-medium">{t.assignedMembersCount}</td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={t.isActive ? 'ACTIVE' : 'INACTIVE'} />
                          {t.isPublic && <StatusBadge status="OWNER" className="opacity-80" />}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        {isOwner ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setScheduleTarget(t)}
                            >
                              <CalendarClock className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                              Schedule
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => openEditModal(t)}>
                              <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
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
        open={editOpen}
        onOpenChange={setEditOpen}
        title={editing ? `Edit Trainer — ${editing.fullName}` : 'Edit Trainer'}
        description="Update trainer bio, schedule, and visibility on the public website."
        className="max-w-xl"
      >
        <form onSubmit={handleSaveTrainer} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="trainer-spec">Specialization</Label>
              <Input
                id="trainer-spec"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="Strength & Conditioning"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trainer-exp">Experience (Years)</Label>
              <Input
                id="trainer-exp"
                type="number"
                min={0}
                max={60}
                value={experienceYrs}
                onChange={(e) => setExperienceYrs(e.target.value)}
                placeholder="5"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trainer-schedule">Schedule</Label>
            <Input
              id="trainer-schedule"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Sat–Thu, 6:00 AM – 2:00 PM"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trainer-bio">Bio</Label>
            <Textarea
              id="trainer-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Certifications, coaching philosophy, and specialties..."
              rows={3}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="accent-primary h-4 w-4 rounded"
            />
            Show on public Repz Gym website
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Dialog>

      <AvailabilityEditorModal
        open={Boolean(scheduleTarget)}
        onOpenChange={(open) => {
          if (!open) setScheduleTarget(null);
        }}
        trainerId={scheduleTarget?.id ?? null}
        trainerName={scheduleTarget?.fullName ?? 'Trainer'}
        onSaved={() => void loadData()}
      />
    </div>
  );
}
