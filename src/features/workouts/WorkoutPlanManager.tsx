'use client';

import * as React from 'react';
import { Dumbbell, Eye, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { TableSkeleton } from '@/components/shared/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { workoutsApi } from '@/features/workouts/api';
import { getApiErrorMessage } from '@/lib/api';
import type { WorkoutDay, WorkoutPlanItem } from '@/types/phase5';

interface AssignableMember {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
}

interface WorkoutPlanManagerProps {
  mode: 'admin' | 'trainer';
  canManage: boolean;
  title: string;
  description: string;
  loadMembers: () => Promise<AssignableMember[]>;
}

const DEFAULT_DAY: WorkoutDay = {
  day: 'Day 1',
  focus: 'Full Body / Push',
  exercises: [{ name: '', sets: '3', reps: '10-12' }],
};

export function WorkoutPlanManager({
  mode,
  canManage,
  title,
  description,
  loadMembers,
}: WorkoutPlanManagerProps) {
  const [plans, setPlans] = React.useState<WorkoutPlanItem[]>([]);
  const [members, setMembers] = React.useState<AssignableMember[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingPlan, setEditingPlan] = React.useState<WorkoutPlanItem | null>(null);
  const [planTitle, setPlanTitle] = React.useState('');
  const [goal, setGoal] = React.useState('');
  const [difficulty, setDifficulty] = React.useState('Beginner');
  const [planDescription, setPlanDescription] = React.useState('');
  const [days, setDays] = React.useState<WorkoutDay[]>([{ ...DEFAULT_DAY }]);
  const [saving, setSaving] = React.useState(false);

  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignPlanId, setAssignPlanId] = React.useState('');
  const [assignMemberId, setAssignMemberId] = React.useState('');
  const [assignNotes, setAssignNotes] = React.useState('');
  const [assigning, setAssigning] = React.useState(false);

  const [viewingPlan, setViewingPlan] = React.useState<WorkoutPlanItem | null>(null);

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansData, membersData] = await Promise.all([workoutsApi.list(), loadMembers()]);
      setPlans(plansData.data.items);
      setMembers(membersData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load workout plans.'));
    } finally {
      setLoading(false);
    }
  }, [loadMembers]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [plansData, membersData] = await Promise.all([workoutsApi.list(), loadMembers()]);
        if (!active) return;
        setPlans(plansData.data.items);
        setMembers(membersData);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load workout plans.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadMembers]);

  function openCreateModal() {
    setEditingPlan(null);
    setPlanTitle('');
    setGoal('');
    setDifficulty('Beginner');
    setPlanDescription('');
    setDays([{ day: 'Day 1', focus: '', exercises: [{ name: '', sets: '3', reps: '10-12' }] }]);
    setEditorOpen(true);
  }

  function openEditModal(plan: WorkoutPlanItem) {
    setEditingPlan(plan);
    setPlanTitle(plan.title);
    setGoal(plan.goal ?? '');
    setDifficulty(plan.difficulty ?? 'Beginner');
    setPlanDescription(plan.description ?? '');
    setDays(
      Array.isArray(plan.days) && plan.days.length > 0
        ? plan.days.map((d) => ({
            day: d.day,
            focus: d.focus ?? '',
            exercises:
              d.exercises.length > 0
                ? d.exercises.map((e) => ({ name: e.name, sets: e.sets ?? '', reps: e.reps ?? '' }))
                : [{ name: '', sets: '3', reps: '10-12' }],
          }))
        : [{ day: 'Day 1', focus: '', exercises: [{ name: '', sets: '3', reps: '10-12' }] }]
    );
    setEditorOpen(true);
  }

  function openAssignModal(planId?: string) {
    setAssignPlanId(planId ?? plans.find((p) => p.isActive)?.id ?? '');
    setAssignMemberId(members[0]?.id ?? '');
    setAssignNotes('');
    setAssignOpen(true);
  }

  function addDay() {
    setDays((prev) => [
      ...prev,
      {
        day: `Day ${prev.length + 1}`,
        focus: '',
        exercises: [{ name: '', sets: '3', reps: '10' }],
      },
    ]);
  }

  function removeDay(dayIdx: number) {
    setDays((prev) => prev.filter((_, idx) => idx !== dayIdx));
  }

  function updateDayField(dayIdx: number, field: 'day' | 'focus', value: string) {
    setDays((prev) => prev.map((d, idx) => (idx === dayIdx ? { ...d, [field]: value } : d)));
  }

  function addExercise(dayIdx: number) {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIdx
          ? { ...d, exercises: [...d.exercises, { name: '', sets: '3', reps: '10-12' }] }
          : d
      )
    );
  }

  function removeExercise(dayIdx: number, exIdx: number) {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIdx ? { ...d, exercises: d.exercises.filter((_, i) => i !== exIdx) } : d
      )
    );
  }

  function updateExercise(
    dayIdx: number,
    exIdx: number,
    field: 'name' | 'sets' | 'reps',
    value: string
  ) {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIdx
          ? {
              ...d,
              exercises: d.exercises.map((e, i) => (i === exIdx ? { ...e, [field]: value } : e)),
            }
          : d
      )
    );
  }

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    const cleanedDays = days
      .map((d) => ({
        day: d.day.trim(),
        ...(d.focus?.trim() ? { focus: d.focus.trim() } : {}),
        exercises: d.exercises
          .filter((ex) => ex.name.trim().length > 0)
          .map((ex) => ({
            name: ex.name.trim(),
            ...(ex.sets?.trim() ? { sets: ex.sets.trim() } : {}),
            ...(ex.reps?.trim() ? { reps: ex.reps.trim() } : {}),
          })),
      }))
      .filter((d) => d.day.length > 0 && d.exercises.length > 0);

    if (planTitle.trim().length < 2) {
      toast.error('Workout plan title is required.');
      return;
    }
    if (cleanedDays.length === 0) {
      toast.error('Add at least one day with one exercise.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: planTitle.trim(),
        goal: goal.trim() || null,
        difficulty: difficulty.trim() || null,
        description: planDescription.trim() || null,
        days: cleanedDays,
      };

      if (editingPlan) {
        await workoutsApi.update(editingPlan.id, payload);
        toast.success('Workout plan updated.');
      } else {
        await workoutsApi.create(payload);
        toast.success('Workout plan created.');
      }
      setEditorOpen(false);
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save workout plan.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleAssignPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!assignMemberId || !assignPlanId) {
      toast.error('Select both a member and a workout plan.');
      return;
    }

    setAssigning(true);
    try {
      await workoutsApi.assign({
        memberId: assignMemberId,
        workoutPlanId: assignPlanId,
        notes: assignNotes.trim() || null,
      });
      toast.success('Workout plan assigned to member.');
      setAssignOpen(false);
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to assign workout plan.'));
    } finally {
      setAssigning(false);
    }
  }

  async function handleToggleActive(plan: WorkoutPlanItem) {
    try {
      await workoutsApi.update(plan.id, { isActive: !plan.isActive });
      toast.success(plan.isActive ? 'Workout plan archived.' : 'Workout plan reactivated.');
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update workout status.'));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          canManage ? (
            <>
              <Button
                variant="outline"
                onClick={() => openAssignModal()}
                disabled={plans.length === 0}
              >
                <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Assign Plan
              </Button>
              <Button onClick={openCreateModal}>
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                New Workout Plan
              </Button>
            </>
          ) : undefined
        }
      />

      {loading ? (
        <TableSkeleton rows={4} columns={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void fetchAll()} />
      ) : plans.length === 0 ? (
        <EmptyState
          title="No workout plans yet"
          description={
            mode === 'trainer'
              ? 'Create a workout routine and assign it to your members.'
              : 'Create reusable workout templates for Repz Gym members.'
          }
          action={
            canManage ? (
              <Button onClick={openCreateModal}>
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                Create First Plan
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col">
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="bg-primary/15 text-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                      <Dumbbell className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{plan.title}</CardTitle>
                      <CardDescription>
                        {plan.goal || 'General Fitness'}
                        {plan.difficulty ? ` • ${plan.difficulty}` : ''}
                      </CardDescription>
                    </div>
                  </div>
                  <StatusBadge status={plan.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                {plan.description && (
                  <p className="text-muted-foreground text-xs">{plan.description}</p>
                )}
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Days</span>
                    <span className="font-medium">{plan.days.length}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Active Members</span>
                    <span className="font-medium">{plan.activeAssignments}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Created By</span>
                    <span className="font-medium">{plan.createdBy}</span>
                  </div>
                  <div className="border-border/60 mt-2 space-y-1.5 border-t pt-2">
                    {plan.days.slice(0, 3).map((d, i) => (
                      <div
                        key={`${plan.id}-${i}`}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="font-medium">{d.day}</span>
                        <span className="text-muted-foreground truncate pl-2">
                          {d.focus || `${d.exercises.length} exercises`}
                        </span>
                      </div>
                    ))}
                    {plan.days.length > 3 && (
                      <p className="text-muted-foreground text-[11px]">
                        +{plan.days.length - 3} more days
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={() => setViewingPlan(plan)}>
                    <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </Button>
                  {canManage && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openAssignModal(plan.id)}
                        disabled={!plan.isActive}
                      >
                        <UserPlus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Assign
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openEditModal(plan)}>
                        <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground ml-auto"
                        onClick={() => void handleToggleActive(plan)}
                      >
                        {plan.isActive ? 'Archive' : 'Activate'}
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        title={editingPlan ? 'Edit Workout Plan' : 'Create Workout Plan'}
        description="Build a day-by-day workout routine with exercises, sets, and reps."
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="workout-title">Plan Title *</Label>
              <Input
                id="workout-title"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="e.g. Beginner Strength 3-Day Split"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workout-goal">Goal</Label>
              <Input
                id="workout-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="e.g. Muscle Gain / Fat Loss"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workout-difficulty">Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger id="workout-difficulty">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="workout-desc">Description</Label>
              <Textarea
                id="workout-desc"
                value={planDescription}
                onChange={(e) => setPlanDescription(e.target.value)}
                placeholder="Brief notes about rest days, warm-up, or tempo..."
                rows={2}
              />
            </div>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Workout Days & Exercises</h3>
              <Button type="button" size="sm" variant="outline" onClick={addDay}>
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                Add Day
              </Button>
            </div>

            {days.map((d, dayIdx) => (
              <div key={dayIdx} className="bg-muted/30 space-y-3 rounded-lg border p-3.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Input
                    value={d.day}
                    onChange={(e) => updateDayField(dayIdx, 'day', e.target.value)}
                    placeholder="Day 1"
                    className="sm:w-32"
                    required
                  />
                  <Input
                    value={d.focus ?? ''}
                    onChange={(e) => updateDayField(dayIdx, 'focus', e.target.value)}
                    placeholder="Focus (e.g. Chest & Triceps)"
                    className="flex-1"
                  />
                  {days.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove day"
                      onClick={() => removeDay(dayIdx)}
                    >
                      <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>

                <div className="space-y-2">
                  {d.exercises.map((ex, exIdx) => (
                    <div key={exIdx} className="grid grid-cols-12 gap-2">
                      <Input
                        value={ex.name}
                        onChange={(e) => updateExercise(dayIdx, exIdx, 'name', e.target.value)}
                        placeholder="Exercise name"
                        className="col-span-6"
                        required
                      />
                      <Input
                        value={ex.sets ?? ''}
                        onChange={(e) => updateExercise(dayIdx, exIdx, 'sets', e.target.value)}
                        placeholder="Sets"
                        className="col-span-2"
                      />
                      <Input
                        value={ex.reps ?? ''}
                        onChange={(e) => updateExercise(dayIdx, exIdx, 'reps', e.target.value)}
                        placeholder="Reps"
                        className="col-span-3"
                      />
                      <div className="col-span-1 flex items-center justify-end">
                        {d.exercises.length > 1 && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label="Remove exercise"
                            onClick={() => removeExercise(dayIdx, exIdx)}
                          >
                            <Trash2
                              className="text-muted-foreground h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-xs"
                    onClick={() => addExercise(dayIdx)}
                  >
                    <Plus className="mr-1 h-3 w-3" aria-hidden="true" />
                    Add Exercise
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        title="Assign Workout Plan"
        description="This replaces any previously active workout plan for the selected member."
        className="max-w-lg"
      >
        <form onSubmit={handleAssignPlan} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="assign-member">Member *</Label>
            <Select value={assignMemberId} onValueChange={setAssignMemberId}>
              <SelectTrigger id="assign-member">
                <SelectValue placeholder="Select member..." />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="assign-plan">Workout Plan *</Label>
            <Select value={assignPlanId} onValueChange={setAssignPlanId}>
              <SelectTrigger id="assign-plan">
                <SelectValue placeholder="Select workout plan..." />
              </SelectTrigger>
              <SelectContent>
                {plans
                  .filter((p) => p.isActive)
                  .map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="assign-notes">Trainer Notes (optional)</Label>
            <Textarea
              id="assign-notes"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Form cues, weight guidance, or injury adjustments..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={assigning}>
              {assigning ? 'Assigning...' : 'Assign Workout'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(viewingPlan)}
        onOpenChange={(open) => {
          if (!open) setViewingPlan(null);
        }}
        title={viewingPlan?.title ?? 'Workout Plan Details'}
        description={
          viewingPlan
            ? [viewingPlan.goal || 'General Fitness', viewingPlan.difficulty]
                .filter(Boolean)
                .join(' • ')
            : undefined
        }
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        {viewingPlan && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <span className="text-muted-foreground">Status: </span>
                  <StatusBadge status={viewingPlan.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                <div>
                  <span className="text-muted-foreground">Days: </span>
                  <span className="font-semibold">{viewingPlan.days.length}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Active Members: </span>
                  <span className="font-semibold">{viewingPlan.activeAssignments}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Created By: </span>
                  <span className="font-semibold">{viewingPlan.createdBy}</span>
                </div>
              </div>
            </div>

            {viewingPlan.description && (
              <p className="text-muted-foreground text-sm whitespace-pre-line">
                {viewingPlan.description}
              </p>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {viewingPlan.days.map((d, dayIdx) => (
                <div key={`${viewingPlan.id}-day-${dayIdx}`} className="rounded-lg border p-4">
                  <div className="mb-3 border-b pb-2">
                    <h3 className="text-sm font-semibold">{d.day}</h3>
                    {d.focus && <p className="text-muted-foreground text-xs">{d.focus}</p>}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-muted-foreground border-b uppercase">
                        <tr>
                          <th className="py-1.5 pr-2 font-medium">Exercise</th>
                          <th className="py-1.5 pr-2 font-medium">Sets</th>
                          <th className="py-1.5 font-medium">Reps</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {d.exercises.map((ex, exIdx) => (
                          <tr key={`${ex.name}-${exIdx}`}>
                            <td className="py-2 pr-2 font-medium">{ex.name}</td>
                            <td className="text-muted-foreground py-2 pr-2">{ex.sets || '—'}</td>
                            <td className="text-muted-foreground py-2">{ex.reps || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
              {canManage && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!viewingPlan.isActive}
                    onClick={() => {
                      const planId = viewingPlan.id;
                      setViewingPlan(null);
                      openAssignModal(planId);
                    }}
                  >
                    <UserPlus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Assign
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const plan = viewingPlan;
                      setViewingPlan(null);
                      openEditModal(plan);
                    }}
                  >
                    <Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Edit Plan
                  </Button>
                </>
              )}
              <Button type="button" onClick={() => setViewingPlan(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
