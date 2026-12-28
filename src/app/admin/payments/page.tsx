'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  Printer,
  Search,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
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
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Proof modal
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofOpen, setProofOpen] = useState(false);

  // Reject modal
  const [rejectTarget, setRejectTarget] = useState<PaymentItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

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
    async (q = search) => {
      try {
        const params = new URLSearchParams({ limit: '50' });
        if (q.trim()) params.set('search', q.trim());

        const [qRes, allRes, mRes] = await Promise.all([
          apiRequest<{ items: PaymentItem[] }>('/payments/verification-queue'),
          apiRequest<PaginatedResult<PaymentItem>>(`/payments?${params.toString()}`),
          apiRequest<PaginatedResult<MemberListItem>>('/members?limit=100'),
        ]);
        setQueue(qRes.data.items);
        setPayments(allRes.data.items);
        setMembers(mRes.data.items);
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof ApiClientError ? err.message : 'Failed to load payments.',
        });
      } finally {
        setIsLoading(false);
      }
    },
    [search]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [qRes, allRes, mRes] = await Promise.all([
          apiRequest<{ items: PaymentItem[] }>('/payments/verification-queue'),
          apiRequest<PaginatedResult<PaymentItem>>('/payments?limit=50'),
          apiRequest<PaginatedResult<MemberListItem>>('/members?limit=100'),
        ]);
        if (!active) return;
        setQueue(qRes.data.items);
        setPayments(allRes.data.items);
        setMembers(mRes.data.items);
      } catch (err) {
        if (active) {
          setFeedback({
            type: 'error',
            text: err instanceof ApiClientError ? err.message : 'Failed to load payments.',
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleViewProof(paymentId: string) {
    setFeedback(null);
    try {
      const res = await apiRequest<{ signedUrl: string }>(`/payments/${paymentId}/proof-url`);
      setProofUrl(res.data.signedUrl);
      setProofOpen(true);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Unable to load payment screenshot.',
      });
    }
  }

  async function handleConfirm(payment: PaymentItem) {
    setBusyId(payment.id);
    setFeedback(null);
    try {
      await apiRequest(`/payments/${payment.id}/confirm`, { method: 'POST' });
      setFeedback({
        type: 'ok',
        text: `Confirmed ৳${payment.amount.toLocaleString('en-BD')} from ${payment.member.fullName}. Membership is now ACTIVE.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to confirm payment.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    setFeedback(null);
    try {
      await apiRequest(`/payments/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: { reason: rejectReason.trim() },
      });
      setFeedback({
        type: 'ok',
        text: `Rejected payment from ${rejectTarget.member.fullName}.`,
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to reject payment.',
      });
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
      setFeedback({
        type: 'ok',
        text: 'Payment recorded as Pending Verification.',
      });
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

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-destructive/40 bg-destructive/10 text-destructive'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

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
          All Payments ({payments.length})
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
                      <th className="py-2 pr-4">Proof</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {queue.map((item) => (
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
                        <td className="py-3 pr-4">
                          {item.hasProof && isOwner ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void handleViewProof(item.id)}
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              View
                            </Button>
                          ) : (
                            <span className="text-muted-foreground text-xs">
                              {item.hasProof ? 'Owner only' : 'None'}
                            </span>
                          )}
                        </td>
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
                    if (e.key === 'Enter') void loadData(search);
                  }}
                  placeholder="TrxID, sender, receipt..."
                  className="pl-9 sm:w-64"
                />
              </div>
              <Button variant="outline" onClick={() => void loadData(search)}>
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

      {/* Private Proof Preview Modal */}
      <Dialog
        open={proofOpen}
        onOpenChange={setProofOpen}
        title="Payment Screenshot"
        description="Private signed link expires in 10 minutes."
        className="max-w-2xl"
      >
        {proofUrl && (
          <div className="overflow-hidden rounded-lg border bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={proofUrl}
              alt="Member payment screenshot proof"
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        )}
      </Dialog>
    </div>
  );
}
