'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Archive, ArrowLeft, Dumbbell, KeyRound, Loader2, QrCode, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { trainersApi } from '@/features/trainers/api';
import { ApiClientError, apiRequest, getApiErrorMessage } from '@/lib/api';
import type { MemberDetail, MembershipPlanItem } from '@/types/core';
import type { PortalCredentials } from '@/types/phase4';
import type { TrainerListItem } from '@/types/phase5';

export default function AdminMemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [member, setMember] = useState<MemberDetail | null>(null);
  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [trainers, setTrainers] = useState<TrainerListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [isTrainerOpen, setIsTrainerOpen] = useState(false);
  const [selectedTrainerId, setSelectedTrainerId] = useState('NONE');
  const [assigningTrainer, setAssigningTrainer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [portalCreds, setPortalCreds] = useState<PortalCredentials | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchMember = useCallback(async () => {
    try {
      const res = await apiRequest<{ member: MemberDetail }>(`/members/${id}`);
      setMember(res.data.member);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load member.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [mRes, pRes, tRes] = await Promise.all([
          apiRequest<{ member: MemberDetail }>(`/members/${id}`),
          apiRequest<{ plans: MembershipPlanItem[] }>('/plans?includeInactive=false'),
          trainersApi.list(),
        ]);
        if (!active) return;
        setMember(mRes.data.member);
        setPlans(pRes.data.plans);
        setTrainers(tRes.data.items.filter((t) => t.isActive));
        setSelectedTrainerId(mRes.data.member.trainer?.id ?? 'NONE');
        if (pRes.data.plans[0]) {
          setSelectedPlanId(pRes.data.plans[0].id);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load member.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleRenew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPlanId) return;
    setIsSubmitting(true);
    try {
      await apiRequest('/memberships/assign', {
        method: 'POST',
        body: { memberId: id, planId: selectedPlanId },
      });
      setIsRenewOpen(false);
      await fetchMember();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to assign membership.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAssignTrainer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAssigningTrainer(true);
    try {
      await trainersApi.assignMember({
        memberId: id,
        trainerId: selectedTrainerId === 'NONE' ? null : selectedTrainerId,
      });
      toast.success(
        selectedTrainerId === 'NONE' ? 'Trainer unassigned.' : 'Trainer assigned successfully.'
      );
      setIsTrainerOpen(false);
      await fetchMember();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to assign trainer.'));
    } finally {
      setAssigningTrainer(false);
    }
  }

  async function handleArchive() {
    try {
      await apiRequest(`/members/${id}/archive`, { method: 'PATCH' });
      await fetchMember();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to archive member.');
    }
  }

  async function handlePortalAccess() {
    setError(null);
    try {
      const res = await apiRequest<PortalCredentials>(`/members/${id}/portal-access`, {
        method: 'POST',
      });
      setPortalCreds(res.data);
      await fetchMember();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to generate portal credentials.'
      );
    }
  }

  async function handleRegenerateQr() {
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/members/${id}/regenerate-qr`, { method: 'POST' });
      setNotice('QR pass regenerated. The previous QR code is now invalid.');
      await fetchMember();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to regenerate QR token.');
    }
  }

  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading member profile...</p>;
  }

  if (!member) {
    return (
      <div className="space-y-4">
        <p className="text-destructive text-sm">{error ?? 'Member not found.'}</p>
        <Button asChild variant="outline">
          <Link href="/admin/members">Back to Members</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/admin/members"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Members
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{member.fullName}</h1>
            <Badge
              variant={
                member.status === 'ACTIVE'
                  ? 'success'
                  : member.status === 'PENDING'
                    ? 'warning'
                    : 'destructive'
              }
            >
              {member.status}
            </Badge>
          </div>
          <p className="text-muted-foreground font-mono text-xs">
            {member.memberCode} • {member.phone}
            {member.trainer ? ` • Trainer: ${member.trainer.fullName}` : ' • No Trainer Assigned'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setIsRenewOpen(true)}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Assign / Renew Plan
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSelectedTrainerId(member.trainer?.id ?? 'NONE');
              setIsTrainerOpen(true);
            }}
          >
            <Dumbbell className="h-4 w-4" aria-hidden="true" />
            {member.trainer ? 'Change Trainer' : 'Assign Trainer'}
          </Button>
          {isOwner && (
            <>
              <Button variant="outline" onClick={() => void handlePortalAccess()}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Portal Login
              </Button>
              <Button variant="outline" onClick={() => void handleRegenerateQr()}>
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Regenerate QR
              </Button>
            </>
          )}
          {isOwner && member.status !== 'ARCHIVED' && (
            <Button variant="outline" onClick={() => void handleArchive()}>
              <Archive className="h-4 w-4" aria-hidden="true" />
              Archive
            </Button>
          )}
        </div>
      </div>

      {notice && (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Total Billed</CardDescription>
            <CardTitle className="text-2xl">
              ৳{member.summary.totalExpected.toLocaleString('en-BD')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Total Confirmed Paid</CardDescription>
            <CardTitle className="text-2xl text-emerald-400">
              ৳{member.summary.totalPaid.toLocaleString('en-BD')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Outstanding Balance</CardDescription>
            <CardTitle className="text-primary text-2xl">
              ৳{member.summary.outstandingBalance.toLocaleString('en-BD')}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid items-stretch gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Membership History</CardTitle>
          </CardHeader>
          <CardContent>
            {member.memberships.length === 0 ? (
              <p className="text-muted-foreground text-sm">No memberships yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs uppercase">
                    <tr>
                      <th className="py-2 pr-3">Plan</th>
                      <th className="py-2 pr-3">Price</th>
                      <th className="py-2 pr-3">Expiry</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {member.memberships.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 pr-3 font-medium">{m.planName}</td>
                        <td className="py-2.5 pr-3">৳{m.priceSnapshot.toLocaleString('en-BD')}</td>
                        <td className="text-muted-foreground py-2.5 pr-3 text-xs">
                          {new Date(m.expiryDate).toLocaleDateString()}
                        </td>
                        <td className="py-2.5">
                          <Badge
                            variant={
                              m.status === 'ACTIVE'
                                ? 'success'
                                : m.status === 'PENDING'
                                  ? 'warning'
                                  : 'secondary'
                            }
                          >
                            {m.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            {member.payments.length === 0 ? (
              <p className="text-muted-foreground text-sm">No payments recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs uppercase">
                    <tr>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 pr-3">Amount</th>
                      <th className="py-2 pr-3">TrxID</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {member.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-medium">{p.paymentMethod}</td>
                        <td className="py-2.5 pr-3">৳{p.amount.toLocaleString('en-BD')}</td>
                        <td className="text-muted-foreground py-2.5 pr-3 font-mono text-xs">
                          {p.trxId ?? '—'}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge
                            variant={
                              p.verificationStatus === 'CONFIRMED'
                                ? 'success'
                                : p.verificationStatus === 'PENDING_VERIFICATION'
                                  ? 'warning'
                                  : 'destructive'
                            }
                          >
                            {p.verificationStatus === 'PENDING_VERIFICATION'
                              ? 'Pending'
                              : p.verificationStatus}
                          </Badge>
                        </td>
                        <td className="py-2.5 text-right">
                          {p.verificationStatus === 'CONFIRMED' && (
                            <Link
                              href={`/admin/payments/${p.id}/receipt`}
                              className="text-primary text-xs underline underline-offset-2"
                            >
                              Receipt
                            </Link>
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
      </div>

      <Dialog
        open={isRenewOpen}
        onOpenChange={setIsRenewOpen}
        title="Assign / Renew Membership"
        description="Expiry date is calculated automatically on the server from the selected plan."
      >
        <form onSubmit={(e) => void handleRenew(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="renew-plan">Select Plan</Label>
            <Select value={selectedPlanId} onValueChange={setSelectedPlanId}>
              <SelectTrigger id="renew-plan">
                <SelectValue placeholder="Choose a plan" />
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} — ৳{p.price.toLocaleString('en-BD')} ({p.durationDays} days)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsRenewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Assign Plan
            </Button>
          </div>
        </form>
      </Dialog>
      <Dialog
        open={Boolean(portalCreds)}
        onOpenChange={(open) => {
          if (!open) setPortalCreds(null);
        }}
        title={portalCreds?.isReset ? 'Portal Password Reset' : 'Portal Account Ready'}
        description="Copy and share these one-time credentials with the member. The password will not be shown again."
      >
        {portalCreds && (
          <div className="space-y-4">
            <div className="bg-background/70 space-y-3 rounded-xl border p-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">Login Email</p>
                <p className="font-mono font-semibold">{portalCreds.email}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs">Temporary Password</p>
                <p className="text-primary font-mono text-lg font-bold">
                  {portalCreds.temporaryPassword}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(
                      `Repz Gym Member Portal\nEmail: ${portalCreds.email}\nPassword: ${portalCreds.temporaryPassword}`
                    )
                    .catch(() => undefined);
                }}
              >
                Copy Details
              </Button>
              <Button onClick={() => setPortalCreds(null)}>Done</Button>
            </div>
          </div>
        )}
      </Dialog>

      <Dialog
        open={isTrainerOpen}
        onOpenChange={setIsTrainerOpen}
        title={`Assign Trainer — ${member.fullName}`}
        description="Select a dedicated trainer for this member or unassign."
        className="max-w-lg"
      >
        <form onSubmit={(e) => void handleAssignTrainer(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="detail-assign-trainer">Trainer</Label>
            <Select value={selectedTrainerId} onValueChange={setSelectedTrainerId}>
              <SelectTrigger id="detail-assign-trainer">
                <SelectValue placeholder="Select trainer..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">No Trainer (Unassign)</SelectItem>
                {trainers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.fullName}
                    {t.specialization ? ` — ${t.specialization}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsTrainerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={assigningTrainer}>
              {assigningTrainer ? 'Saving...' : 'Save Trainer'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
