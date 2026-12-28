'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Loader2, Pencil, Plus } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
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
import { ApiClientError, apiRequest } from '@/lib/api';
import type { MembershipPlanItem, PlanDurationType } from '@/types/core';

export default function AdminPlansPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<MembershipPlanItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [durationType, setDurationType] = useState<PlanDurationType>('MONTHLY');
  const [durationDays, setDurationDays] = useState('30');
  const [price, setPrice] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await apiRequest<{ plans: MembershipPlanItem[] }>('/plans?includeInactive=true');
      setPlans(res.data.plans);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load plans.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<{ plans: MembershipPlanItem[] }>(
          '/plans?includeInactive=true'
        );
        if (active) {
          setPlans(res.data.plans);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load plans.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function openCreateModal() {
    setEditing(null);
    setName('');
    setSlug('');
    setDescription('');
    setDurationType('MONTHLY');
    setDurationDays('30');
    setPrice('');
    setBenefitsText('');
    setIsPublic(true);
    setIsActive(true);
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(plan: MembershipPlanItem) {
    setEditing(plan);
    setName(plan.name);
    setSlug(plan.slug);
    setDescription(plan.description ?? '');
    setDurationType(plan.durationType);
    setDurationDays(String(plan.durationDays));
    setPrice(String(plan.price));
    setBenefitsText(plan.benefits.join('\n'));
    setIsPublic(plan.isPublic);
    setIsActive(plan.isActive);
    setFormError(null);
    setIsModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: description.trim() || null,
      durationType,
      durationDays: Number(durationDays),
      price: Number(price),
      benefits: benefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      isPublic,
      isActive,
    };

    try {
      if (editing) {
        await apiRequest(`/plans/${editing.id}`, { method: 'PATCH', body: payload });
      } else {
        await apiRequest('/plans', { method: 'POST', body: payload });
      }
      setIsModalOpen(false);
      await fetchPlans();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to save plan.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Membership Plans</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Public plans sync automatically with the homepage and /join registration page.
          </p>
        </div>

        {isOwner && (
          <Button onClick={openCreateModal} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Plan
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading membership plans...</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex h-full flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{plan.name}</CardTitle>
                    <CardDescription>{plan.durationDays} days</CardDescription>
                  </div>
                  <Badge variant={plan.isActive ? 'success' : 'destructive'}>
                    {plan.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="pt-2 text-2xl font-bold">৳{plan.price.toLocaleString('en-BD')}</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-2 text-sm">
                  {plan.description && (
                    <p className="text-muted-foreground text-xs">{plan.description}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant={plan.isPublic ? 'brand' : 'secondary'}>
                      {plan.isPublic ? 'Public' : 'Hidden'}
                    </Badge>
                    <Badge variant="outline">{plan.durationType}</Badge>
                  </div>
                </div>

                {isOwner && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => openEditModal(plan)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit Plan
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title={editing ? `Edit Plan: ${editing.name}` : 'Create Membership Plan'}
        description="Prices are locked as snapshots for existing memberships."
        className="max-w-2xl"
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <p
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm sm:col-span-2"
            >
              {formError}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="plan-name">Plan Name *</Label>
            <Input
              id="plan-name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editing) {
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '')
                  );
                }
              }}
              placeholder="Standard"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-slug">Slug *</Label>
            <Input
              id="plan-slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              placeholder="standard-quarterly"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-duration-type">Duration Type</Label>
            <Select
              value={durationType}
              onValueChange={(v) => setDurationType(v as PlanDurationType)}
            >
              <SelectTrigger id="plan-duration-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MONTHLY">Monthly</SelectItem>
                <SelectItem value="QUARTERLY">Quarterly</SelectItem>
                <SelectItem value="HALF_YEARLY">Half Yearly</SelectItem>
                <SelectItem value="YEARLY">Yearly</SelectItem>
                <SelectItem value="CUSTOM">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="plan-days">Duration (Days) *</Label>
            <Input
              id="plan-days"
              type="number"
              min="1"
              required
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-price">Price (৳) *</Label>
            <Input
              id="plan-price"
              type="number"
              min="1"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="2700"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-desc">Description</Label>
            <Input
              id="plan-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary for the website"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="plan-benefits">Benefits (one per line)</Label>
            <Textarea
              id="plan-benefits"
              value={benefitsText}
              onChange={(e) => setBenefitsText(e.target.value)}
              placeholder={'Full gym floor access\nLocker room\nWorkout plan'}
            />
          </div>

          <div className="flex items-center gap-6 sm:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              Show on Public Website
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {editing ? 'Save Changes' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
