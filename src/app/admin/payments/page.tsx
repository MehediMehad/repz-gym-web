'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, Plus, Printer, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/AuthProvider';
import { Pagination } from '@/components/shared/Pagination';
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
import { Textarea } from '@/components/ui/textarea';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { PaginatedResult } from '@/types/auth';
import type { MemberListItem, PaymentItem, PaymentMethod } from '@/types/core';
import type { PortalCredentials } from '@/types/phase4';

type Tab = 'QUEUE' | 'ALL';

export default function AdminPaymentsPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const [tab, setTab] = useState<Tab>('QUEUE');
  const [queue, setQueue] = useState<PaymentItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [members, setMembers] = useState<MemberListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [queuePage, setQueuePage] = useState(1);
  const [allPage, setAllPage] = useState(1);
  const [totalPayments, setTotalPayments] = useState(0);
  const PAGE_SIZE = 10;

  // Reject modal
  const [rejectTarget, setRejectTarget] = useState<PaymentItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // One-time Portal Credentials modal (Option 1 auto-provisioning)
  const [portalCreds, setPortalCreds] = useState<PortalCredentials | null>(null);

  // Manual payment modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMemberId, setManualMemberId] = useState('');
  const [manualMethod, setManualMethod] = useState<PaymentMethod>('CASH');
  const [manualSender, setManualSender] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualTrxId, setManualTrxId] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(
    async (q = search, targetPage = allPage) => {
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(PAGE_SIZE),
        });
        if (q.trim()) params.set('search', q.trim());

        const [qRes, allRes, mRes] = await Promise.all([
          apiRequest<{ items: PaymentItem[] }>('/payments/verification-queue'),
          apiRequest<PaginatedResult<PaymentItem>>(`/payments?${params.toString()}`),
          apiRequest<PaginatedResult<MemberListItem>>('/members?limit=100'),
        ]);
        setQueue(qRes.data.items);
        setPayments(allRes.data.items);
        setTotalPayments(allRes.data.pagination.total);
        setAllPage(targetPage);
        setMembers(mRes.data.items);
      } catch (err) {
        toast.error(err instanceof ApiClientError ? err.message : 'Failed to load payments.');
      } finally {
        setIsLoading(false);
      }
    },
    [allPage, search]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [qRes, allRes, mRes] = await Promise.all([
          apiRequest<{ items: PaymentItem[] }>('/payments/verification-queue'),
          apiRequest<PaginatedResult<PaymentItem>>(`/payments?page=1&limit=${PAGE_SIZE}`),
          apiRequest<PaginatedResult<MemberListItem>>('/members?limit=100'),
        ]);
        if (!active) return;
        setQueue(qRes.data.items);
        setPayments(allRes.data.items);
        setTotalPayments(allRes.data.pagination.total);
        setMembers(mRes.data.items);
      } catch (err) {
        if (active) {
          toast.error(err instanceof ApiClientError ? err.message : 'Failed to load payments.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleConfirm(payment: PaymentItem) {
    setBusyId(payment.id);
    try {
      const res = await apiRequest<{
        payment: PaymentItem;
        portalCredentials: PortalCredentials | null;
      }>(`/payments/${payment.id}/confirm`, { method: 'POST' });
      setQueue((prev) => prev.filter((item) => item.id !== payment.id));
      setPayments((prev) =>
        prev.map((item) => (item.id === payment.id ? res.data.payment : item))
      );
      toast.success(
        `Confirmed ৳${payment.amount.toLocaleString('en-BD')} from ${payment.member.fullName}.`
      );
      if (res.data.portalCredentials) {
        setPortalCreds(res.data.portalCredentials);
      }
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to confirm payment.');
      if (err instanceof ApiClientError && err.status === 409) {
        setQueue((prev) => prev.filter((item) => item.id !== payment.id));
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rejectTarget) return;
    const targetId = rejectTarget.id;
    const targetName = rejectTarget.member.fullName;
    setBusyId(targetId);
    try {
      await apiRequest(`/payments/${targetId}/reject`, {
        method: 'POST',
        body: { reason: rejectReason.trim() },
      });
      setQueue((prev) => prev.filter((item) => item.id !== targetId));
      toast.warning(`Rejected payment from ${targetName}.`);
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Failed to reject payment.');
      if (err instanceof ApiClientError && err.status === 409) {
        setQueue((prev) => prev.filter((item) => item.id !== targetId));
        setRejectTarget(null);
        setRejectReason('');
        await loadData();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setManualError(null);
    setIsSubmitting(true);
    try {
      await apiRequest('/payments/manual', {
        method: 'POST',
        body: {
          memberId: manualMemberId,
          paymentMethod: manualMethod,
          senderNumber: manualMethod === 'CASH' ? undefined : manualSender.trim(),
          amount: Number(manualAmount),
          trxId: manualMethod === 'CASH' ? undefined : manualTrxId.trim().toUpperCase(),
          note: manualNote.trim() || undefined,
        },
      });
      setManualOpen(false);
      setManualMemberId('');
      setManualMethod('CASH');
      setManualSender('');
      setManualAmount('');
      setManualTrxId('');
      setManualNote('');
      toast.success('Payment recorded as Pending Verification.');
      await loadData();
    } catch (err) {
      setManualError(err instanceof ApiClientError ? err.message : 'Failed to record payment.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments &amp; Verification</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Review manual bKash / Nagad submissions, verify TrxIDs, and issue digital receipts.
          </p>
        </div>

        <Button
          onClick={() => {
            setManualError(null);
            setManualOpen(true);
          }}
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Record Payment
        </Button>
      </div>

      <div className="flex items-center gap-2 border-b pb-3">
        <Button
          size="sm"
          variant={tab === 'QUEUE' ? 'default' : 'outline'}
          onClick={() => setTab('QUEUE')}
        >
          Verification Queue ({queue.length})
        </Button>
        <Button
          size="sm"
          variant={tab === 'ALL' ? 'default' : 'outline'}
          onClick={() => setTab('ALL')}
        >
          All Payments ({totalPayments})
        </Button>
      </div>

      {tab === 'QUEUE' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Manual Verifications</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground text-sm">Loading queue...</p>
            ) : queue.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                All caught up! No pending bKash/Nagad/Cash payments waiting for verification.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs uppercase">
                    <tr>
                      <th className="py-2 pr-4">Member</th>
                      <th className="py-2 pr-4">Method</th>
                      <th className="py-2 pr-4">Sender Number</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">TrxID</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {queue.slice((queuePage - 1) * PAGE_SIZE, queuePage * PAGE_SIZE).map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4">
                          <Link
                            href={`/admin/members/${item.member.id}`}
                            className="hover:text-primary font-medium"
                          >
                            {item.member.fullName}
                          </Link>
                          <p className="text-muted-foreground font-mono text-xs">
                            {item.member.memberCode}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="brand">{item.paymentMethod}</Badge>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">
                          {item.senderNumber ?? 'Desk Cash'}
                        </td>
                        <td className="py-3 pr-4 font-semibold">
                          ৳{item.amount.toLocaleString('en-BD')}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{item.trxId ?? '—'}</td>
                        <td className="py-3 text-right">
                          {isOwner ? (
                            <div className="inline-flex gap-2">
                              <Button
                                size="sm"
                                disabled={busyId === item.id}
                                onClick={() => void handleConfirm(item)}
                              >
                                {busyId === item.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busyId === item.id}
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectReason('');
                                }}
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <Badge variant="warning">Owner verifies</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  page={queuePage}
                  totalItems={queue.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setQueuePage}
                />
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-base">All Payment Records</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="text-muted-foreground pointer-events-none absolute top-3 left-3 h-4 w-4" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void loadData(search, 1);
                  }}
                  placeholder="TrxID, sender, receipt..."
                  className="pl-9 sm:w-64"
                />
              </div>
              <Button variant="outline" onClick={() => void loadData(search, 1)}>
                Search
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-muted-foreground text-sm">No payments recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground border-b text-xs uppercase">
                    <tr>
                      <th className="py-2 pr-4">Member</th>
                      <th className="py-2 pr-4">Method</th>
                      <th className="py-2 pr-4">Sender</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">TrxID</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {payments.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-medium">{item.member.fullName}</td>
                        <td className="py-3 pr-4">{item.paymentMethod}</td>
                        <td className="py-3 pr-4 font-mono text-xs">{item.senderNumber ?? '—'}</td>
                        <td className="py-3 pr-4 font-semibold">
                          ৳{item.amount.toLocaleString('en-BD')}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs">{item.trxId ?? '—'}</td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              item.verificationStatus === 'CONFIRMED'
                                ? 'success'
                                : item.verificationStatus === 'PENDING_VERIFICATION'
                                  ? 'warning'
                                  : 'destructive'
                            }
                          >
                            {item.verificationStatus === 'PENDING_VERIFICATION'
                              ? 'Pending'
                              : item.verificationStatus}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          {item.verificationStatus === 'CONFIRMED' ? (
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/admin/payments/${item.id}/receipt`}>
                                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                Receipt
                              </Link>
                            </Button>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination
                  page={allPage}
                  totalItems={totalPayments}
                  pageSize={PAGE_SIZE}
                  onPageChange={(nextPage) => void loadData(search, nextPage)}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Manual Payment Modal */}
      <Dialog
        open={manualOpen}
        onOpenChange={setManualOpen}
        title="Record Manual Payment"
        description="Submit a desk Cash or direct bKash/Nagad payment for Owner verification."
        className="max-w-2xl"
      >
        <form onSubmit={(e) => void handleManualSubmit(e)} className="grid gap-4 sm:grid-cols-2">
          {manualError && (
            <p
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm sm:col-span-2"
            >
              {manualError}
            </p>
          )}

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pay-member">Member *</Label>
            <Select value={manualMemberId} onValueChange={setManualMemberId}>
              <SelectTrigger id="pay-member">
                <SelectValue placeholder="Select a member" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName} ({m.memberCode}) — {m.phone}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-method">Method *</Label>
            <Select value={manualMethod} onValueChange={(v) => setManualMethod(v as PaymentMethod)}>
              <SelectTrigger id="pay-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash (Desk)</SelectItem>
                <SelectItem value="BKASH">bKash (Send Money)</SelectItem>
                <SelectItem value="NAGAD">Nagad (Send Money)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-amount">Amount (৳) *</Label>
            <Input
              id="pay-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              placeholder="1000"
            />
          </div>

          {manualMethod !== 'CASH' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="pay-sender">Sender Number *</Label>
                <Input
                  id="pay-sender"
                  required
                  value={manualSender}
                  onChange={(e) => setManualSender(e.target.value)}
                  placeholder="017XXXXXXXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pay-trx">TrxID *</Label>
                <Input
                  id="pay-trx"
                  required
                  value={manualTrxId}
                  onChange={(e) => setManualTrxId(e.target.value.toUpperCase())}
                  placeholder="BL74K92MPX"
                  className="font-mono uppercase"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pay-note">Note (optional)</Label>
            <Textarea
              id="pay-note"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Received at front desk..."
            />
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !manualMemberId}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Payment
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Reject Reason Modal */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        title="Reject Payment"
        description={
          rejectTarget
            ? `Reject ৳${rejectTarget.amount.toLocaleString('en-BD')} (${rejectTarget.paymentMethod}) from ${rejectTarget.member.fullName}.`
            : undefined
        }
      >
        <form onSubmit={(e) => void handleRejectSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">Reason *</Label>
            <Textarea
              id="reject-reason"
              required
              minLength={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Payment not received / wrong TrxID..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={busyId === rejectTarget?.id}>
              Reject Payment
            </Button>
          </div>
        </form>
      </Dialog>
      {/* One-Time Portal Credentials Modal */}
      <Dialog
        open={Boolean(portalCreds)}
        onOpenChange={(open) => {
          if (!open) setPortalCreds(null);
        }}
        title="Member Portal Account Created"
        description="Copy these credentials now and share them with the member via WhatsApp. The password will not be shown again."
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
    </div>
  );
}
