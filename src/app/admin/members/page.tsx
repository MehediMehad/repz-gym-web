'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, UserPlus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { ApiClientError, apiRequest } from '@/lib/api';
import type { PaginatedResult } from '@/types/auth';
import type { MemberListItem, MemberStatus, MembershipPlanItem } from '@/types/core';

function statusBadgeVariant(status: MemberStatus) {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'EXPIRED':
    case 'ARCHIVED':
      return 'destructive';
    default:
      return 'secondary';
  }
}

export default function AdminMembersPage() {
  const [members, setMembers] = useState<MemberListItem[]>([]);
  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [planId, setPlanId] = useState('');

  const fetchMembers = useCallback(
    async (q = search, status = statusFilter) => {
      const params = new URLSearchParams({ limit: '50' });
      if (q.trim()) params.set('search', q.trim());
      if (status !== 'ALL') params.set('status', status);

      try {
        const res = await apiRequest<PaginatedResult<MemberListItem>>(
          `/members?${params.toString()}`
        );
        setMembers(res.data.items);
        setError(null);
      } catch (err) {
        setError(err instanceof ApiClientError ? err.message : 'Failed to load members.');
      } finally {
        setIsLoading(false);
      }
    },
    [search, statusFilter]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [membersRes, plansRes] = await Promise.all([
          apiRequest<PaginatedResult<MemberListItem>>('/members?limit=50'),
          apiRequest<{ plans: MembershipPlanItem[] }>('/plans?includeInactive=false'),
        ]);
        if (!active) return;
        setMembers(membersRes.data.items);
        setPlans(plansRes.data.plans);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load members.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      await apiRequest('/members', {
        method: 'POST',
        body: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          address: address.trim() || undefined,
          planId: planId || undefined,
        },
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setPlanId('');
      setIsModalOpen(false);
      await fetchMembers();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to create member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Members</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage gym members, memberships, and payment histories.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError(null);
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Add Member
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Member Directory</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void fetchMembers(search, statusFilter);
                }}
                placeholder="Search name, phone, email, code..."
                className="w-full pl-9 sm:w-72"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                void fetchMembers(search, value);
              }}
            >
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={() => void fetchMembers(search, statusFilter)}>
              Filter
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {error && (
            <p role="alert" className="text-destructive mb-4 text-sm">
              {error}
            </p>
          )}
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading members...</p>
          ) : members.length === 0 ? (
            <p className="text-muted-foreground text-sm">No members found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-2 pr-4">Member</th>
                    <th className="py-2 pr-4">Phone / WhatsApp</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Due</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {members.map((member) => (
                    <tr key={member.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{member.fullName}</p>
                        <p className="text-muted-foreground font-mono text-xs">
                          {member.memberCode}
                        </p>
                      </td>
                      <td className="text-muted-foreground py-3 pr-4">{member.phone}</td>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {member.email ?? '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {member.currentMembership ? member.currentMembership.planName : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        {member.currentMembership && member.currentMembership.outstanding > 0
                          ? `৳${member.currentMembership.outstanding.toLocaleString('en-BD')}`
                          : '৳0'}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={statusBadgeVariant(member.status)}>{member.status}</Badge>
                      </td>
                      <td className="py-3 text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/admin/members/${member.id}`}>View</Link>
                        </Button>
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
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        title="Add New Member"
        description="Creates a unique Member Code and QR attendance token automatically."
        className="max-w-2xl"
      >
        <form onSubmit={(e) => void handleCreateMember(e)} className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <p
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm sm:col-span-2"
            >
              {formError}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="m-name">Full Name *</Label>
            <Input
              id="m-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Md. Rahim Uddin"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="m-phone">Phone / WhatsApp Number *</Label>
            <Input
              id="m-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX (WhatsApp)"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="m-email">Email *</Label>
            <Input
              id="m-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahim@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="m-plan">Initial Membership Plan</Label>
            <Select value={planId} onValueChange={setPlanId}>
              <SelectTrigger id="m-plan">
                <SelectValue placeholder="Optional — select a plan" />
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} — ৳{p.price.toLocaleString('en-BD')} ({p.durationDays}d)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="m-address">Address (optional)</Label>
            <Input
              id="m-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Mirpur-10, Dhaka"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Create Member
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
