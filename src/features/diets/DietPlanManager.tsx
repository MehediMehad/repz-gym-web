'use client';

import * as React from 'react';
import {
  Droplets,
  Eye,
  Flame,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react';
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
import { dietsApi } from '@/features/diets/api';
import { getApiErrorMessage } from '@/lib/api';
import type { DietMealItem, DietPlanItem } from '@/types/diets';

interface AssignableMember {
  id: string;
  memberCode: string;
  fullName: string;
  phone: string;
}

interface DietPlanManagerProps {
  mode: 'admin' | 'trainer';
  canManage: boolean;
  title: string;
  description: string;
  loadMembers: () => Promise<AssignableMember[]>;
}

const DEFAULT_MEALS: DietMealItem[] = [
  { timeLabel: 'Breakfast', items: '', calories: null, note: '' },
  { timeLabel: 'Lunch', items: '', calories: null, note: '' },
];

export function DietPlanManager({
  mode,
  canManage,
  title,
  description,
  loadMembers,
}: DietPlanManagerProps) {
  const [plans, setPlans] = React.useState<DietPlanItem[]>([]);
  const [members, setMembers] = React.useState<AssignableMember[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingPlan, setEditingPlan] = React.useState<DietPlanItem | null>(null);
  const [planTitle, setPlanTitle] = React.useState('');
  const [goal, setGoal] = React.useState('');
  const [dailyCalories, setDailyCalories] = React.useState('');
  const [waterLiters, setWaterLiters] = React.useState('');
  const [planDesc, setPlanDesc] = React.useState('');
  const [meals, setMeals] = React.useState<DietMealItem[]>(DEFAULT_MEALS);
  const [saving, setSaving] = React.useState(false);

  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignPlanId, setAssignPlanId] = React.useState('');
  const [assignMemberId, setAssignMemberId] = React.useState('');
  const [assignNotes, setAssignNotes] = React.useState('');
  const [assigning, setAssigning] = React.useState(false);

  const [viewingPlan, setViewingPlan] = React.useState<DietPlanItem | null>(null);

  const fetchAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansData, membersData] = await Promise.all([dietsApi.list(), loadMembers()]);
      setPlans(plansData.data.items);
      setMembers(membersData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load diet plans.'));
    } finally {
      setLoading(false);
    }
  }, [loadMembers]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [plansData, membersData] = await Promise.all([dietsApi.list(), loadMembers()]);
        if (!active) return;
        setPlans(plansData.data.items);
        setMembers(membersData);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Failed to load diet plans.'));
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
    setDailyCalories('');
    setWaterLiters('');
    setPlanDesc('');
    setMeals([
      { timeLabel: 'Breakfast', items: '', calories: null, note: '' },
      { timeLabel: 'Lunch', items: '', calories: null, note: '' },
    ]);
    setEditorOpen(true);
  }

  function openEditModal(plan: DietPlanItem) {
    setEditingPlan(plan);
    setPlanTitle(plan.title);
    setGoal(plan.goal ?? '');
    setDailyCalories(plan.dailyCalories != null ? String(plan.dailyCalories) : '');
    setWaterLiters(plan.waterLiters != null ? String(plan.waterLiters) : '');
    setPlanDesc(plan.description ?? '');
    setMeals(
      Array.isArray(plan.meals) && plan.meals.length > 0
        ? plan.meals.map((m) => ({
            timeLabel: m.timeLabel,
            items: m.items,
            calories: m.calories ?? null,
            note: m.note ?? '',
          }))
        : [{ timeLabel: 'Breakfast', items: '', calories: null, note: '' }]
    );
    setEditorOpen(true);
  }

  function openAssignModal(planId?: string) {
    setAssignPlanId(planId ?? plans.find((p) => p.isActive)?.id ?? '');
    setAssignMemberId(members[0]?.id ?? '');
    setAssignNotes('');
    setAssignOpen(true);
  }

  function addMeal() {
    setMeals((prev) => [...prev, { timeLabel: '', items: '', calories: null, note: '' }]);
  }

  function removeMeal(idx: number) {
    setMeals((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateMeal<K extends keyof DietMealItem>(idx: number, key: K, val: DietMealItem[K]) {
    setMeals((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: val } : m)));
  }

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    const cleanedMeals = meals
      .filter((m) => m.timeLabel.trim() && m.items.trim())
      .map((m) => ({
        timeLabel: m.timeLabel.trim(),
        items: m.items.trim(),
        ...(m.calories != null && Number.isFinite(Number(m.calories))
          ? { calories: Number(m.calories) }
          : {}),
        ...(m.note?.trim() ? { note: m.note.trim() } : {}),
      }));

    if (planTitle.trim().length < 2) {
      toast.error('Diet plan title is required.');
      return;
    }
    if (cleanedMeals.length === 0) {
      toast.error('Add at least one meal with time label and food items.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: planTitle.trim(),
        goal: goal.trim() || null,
        dailyCalories: dailyCalories.trim() ? Number(dailyCalories) : null,
        waterLiters: waterLiters.trim() ? Number(waterLiters) : null,
        description: planDesc.trim() || null,
        meals: cleanedMeals,
      };
      if (editingPlan) {
        await dietsApi.update(editingPlan.id, payload);
        toast.success('Diet plan updated.');
      } else {
        await dietsApi.create(payload);
        toast.success('Diet plan created.');
      }
      setEditorOpen(false);
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save diet plan.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!assignMemberId || !assignPlanId) {
      toast.error('Select both a member and a diet plan.');
      return;
    }
    setAssigning(true);
    try {
      await dietsApi.assign({
        memberId: assignMemberId,
        dietPlanId: assignPlanId,
        notes: assignNotes.trim() || null,
      });
      toast.success('Diet plan assigned to member.');
      setAssignOpen(false);
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to assign diet plan.'));
    } finally {
      setAssigning(false);
    }
  }

  async function handleToggleActive(plan: DietPlanItem) {
    try {
      await dietsApi.update(plan.id, { isActive: !plan.isActive });
      toast.success(plan.isActive ? 'Diet plan archived.' : 'Diet plan reactivated.');
      await fetchAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update diet status.'));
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
                Assign Diet
              </Button>
              <Button onClick={openCreateModal}>
                <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
                New Diet Plan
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
          title="No diet plans yet"
          description={
            mode === 'trainer'
              ? 'Create a meal plan and assign it to your assigned members.'
              : 'Create reusable diet & nutrition plans for Repz Gym members.'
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
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{plan.title}</CardTitle>
                      <CardDescription>{plan.goal || 'Balanced Nutrition'}</CardDescription>
                    </div>
                  </div>
                  <StatusBadge status={plan.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                {plan.description && (
                  <p className="text-muted-foreground line-clamp-2 text-xs">{plan.description}</p>
                )}
              </CardHeader>

              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                      Calories
                    </span>
                    <span className="font-medium">
                      {plan.dailyCalories != null ? `${plan.dailyCalories} kcal` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Droplets className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      Water Goal
                    </span>
                    <span className="font-medium">
                      {plan.waterLiters != null ? `${plan.waterLiters} L` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Meals</span>
                    <span className="font-medium">{plan.meals.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Active Members</span>
                    <span className="font-medium">{plan.activeAssignments}</span>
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
        title={editingPlan ? 'Edit Diet Plan' : 'Create Diet Plan'}
        description="Build daily meal targets with calories and water intake goal."
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="diet-title">Plan Title *</Label>
              <Input
                id="diet-title"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                placeholder="e.g. Fat Loss 1800 kcal Plan"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="diet-goal">Goal</Label>
              <Input
                id="diet-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Fat Loss / Muscle Gain"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="diet-cal">Calories/Day</Label>
                <Input
                  id="diet-cal"
                  type="number"
                  min={500}
                  max={10000}
                  value={dailyCalories}
                  onChange={(e) => setDailyCalories(e.target.value)}
                  placeholder="2000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diet-water">Water (L)</Label>
                <Input
                  id="diet-water"
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={15}
                  value={waterLiters}
                  onChange={(e) => setWaterLiters(e.target.value)}
                  placeholder="3.5"
                />
              </div>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="diet-desc">Description</Label>
              <Textarea
                id="diet-desc"
                value={planDesc}
                onChange={(e) => setPlanDesc(e.target.value)}
                placeholder="Meal timing guidance, supplements, cheat meal rules..."
                rows={2}
              />
            </div>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Meals</h3>
              <Button type="button" size="sm" variant="outline" onClick={addMeal}>
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                Add Meal
              </Button>
            </div>
            {meals.map((meal, idx) => (
              <div
                key={idx}
                className="bg-muted/30 grid gap-2 rounded-lg border p-3 sm:grid-cols-12"
              >
                <Input
                  value={meal.timeLabel}
                  onChange={(e) => updateMeal(idx, 'timeLabel', e.target.value)}
                  placeholder="Breakfast"
                  className="sm:col-span-3"
                  required
                />
                <Input
                  value={meal.items}
                  onChange={(e) => updateMeal(idx, 'items', e.target.value)}
                  placeholder="2 boiled eggs, oats, banana"
                  className="sm:col-span-6"
                  required
                />
                <Input
                  type="number"
                  min={0}
                  max={5000}
                  value={meal.calories ?? ''}
                  onChange={(e) =>
                    updateMeal(idx, 'calories', e.target.value ? Number(e.target.value) : null)
                  }
                  placeholder="kcal"
                  className="sm:col-span-2"
                />
                <div className="flex items-center justify-end sm:col-span-1">
                  {meals.length > 1 && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Remove meal"
                      onClick={() => removeMeal(idx)}
                    >
                      <Trash2 className="text-destructive h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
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
        title="Assign Diet Plan"
        description="This replaces any previously active diet plan for the selected member."
        className="max-w-lg"
      >
        <form onSubmit={handleAssign} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="diet-assign-member">Member *</Label>
            <Select value={assignMemberId} onValueChange={setAssignMemberId}>
              <SelectTrigger id="diet-assign-member">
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
            <Label htmlFor="diet-assign-plan">Diet Plan *</Label>
            <Select value={assignPlanId} onValueChange={setAssignPlanId}>
              <SelectTrigger id="diet-assign-plan">
                <SelectValue placeholder="Select diet plan..." />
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
            <Label htmlFor="diet-assign-notes">Notes (optional)</Label>
            <Textarea
              id="diet-assign-notes"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Allergy adjustments, hydration tips..."
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={assigning}>
              {assigning ? 'Assigning...' : 'Assign Diet'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(viewingPlan)}
        onOpenChange={(open) => {
          if (!open) setViewingPlan(null);
        }}
        title={viewingPlan?.title ?? 'Diet Plan Details'}
        description={viewingPlan?.goal || 'Balanced Nutrition'}
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        {viewingPlan && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border p-3.5 text-xs">
              <StatusBadge status={viewingPlan.isActive ? 'ACTIVE' : 'INACTIVE'} />
              <span>
                Calories:{' '}
                <strong>
                  {viewingPlan.dailyCalories != null ? `${viewingPlan.dailyCalories} kcal` : '—'}
                </strong>
              </span>
              <span>
                Water:{' '}
                <strong>
                  {viewingPlan.waterLiters != null ? `${viewingPlan.waterLiters} L` : '—'}
                </strong>
              </span>
              <span>
                Created By: <strong>{viewingPlan.createdBy}</strong>
              </span>
            </div>
            {viewingPlan.description && (
              <p className="text-muted-foreground text-sm whitespace-pre-line">
                {viewingPlan.description}
              </p>
            )}
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="px-3 py-2 font-medium">Meal</th>
                    <th className="px-3 py-2 font-medium">Food Items</th>
                    <th className="px-3 py-2 text-right font-medium">Calories</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {viewingPlan.meals.map((m, idx) => (
                    <tr key={`${m.timeLabel}-${idx}`}>
                      <td className="px-3 py-2.5 font-medium">{m.timeLabel}</td>
                      <td className="text-muted-foreground px-3 py-2.5 text-xs">{m.items}</td>
                      <td className="px-3 py-2.5 text-right text-xs">
                        {m.calories != null ? `${m.calories} kcal` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2 border-t pt-3">
              {canManage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const p = viewingPlan;
                    setViewingPlan(null);
                    openEditModal(p);
                  }}
                >
                  <Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                  Edit Plan
                </Button>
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
