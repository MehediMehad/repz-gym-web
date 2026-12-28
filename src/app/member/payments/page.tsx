'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, Printer, RefreshCw } from 'lucide-react';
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
import { fetchPublicPaymentMethods } from '@/lib/public-api';
import type { MemberDashboardData, MemberPaymentRow } from '@/types/phase4';
import type { PublicPaymentMethods } from '@/types/public';

export default function MemberPaymentsPage() {
  const [payments, setPayments] = useState<MemberPaymentRow[]>([]);
  const [plans, setPlans] = useState<MemberDashboardData['availablePlans']>([]);
  const [methods, setMethods] = useState<PublicPaymentMethods | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [renewOpen, setRenewOpen] = useState(false);
  const [planId, setPlanId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'BKASH' | 'NAGAD'>('BKASH');
  const [senderNumber, setSenderNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [payRes, dashRes, methodData] = await Promise.all([
        apiRequest<{ items: MemberPaymentRow[] }>('/member/payments'),
        apiRequest<MemberDashboardData>('/member/dashboard'),
        fetchPublicPaymentMethods(),
      ]);
      setPayments(payRes.data.items);
      setPlans(dashRes.data.availablePlans);
      setMethods(methodData);
      if (dashRes.data.availablePlans[0] && !planId) {
        setPlanId(dashRes.data.availablePlans[0].id);
        setAmount(String(dashRes.data.availablePlans[0].price));
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiClientError ? err.message : 'Failed to load payments.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [payRes, dashRes, methodData] = await Promise.all([
          apiRequest<{ items: MemberPaymentRow[] }>('/member/payments'),
          apiRequest<MemberDashboardData>('/member/dashboard'),
          fetchPublicPaymentMethods(),
        ]);
        if (!active) return;
        setPayments(payRes.data.items);
        setPlans(dashRes.data.availablePlans);
        setMethods(methodData);
        if (dashRes.data.availablePlans[0]) {
          setPlanId(dashRes.data.availablePlans[0].id);
          setAmount(String(dashRes.data.availablePlans[0].price));
        }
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

  const activeNumber =
    paymentMethod === 'BKASH' ? (methods?.bkash.number ?? null) : (methods?.nagad.number ?? null);

  async function handleCopy() {
    if (!activeNumber) return;
    await navigator.clipboard.writeText(activeNumber).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRenew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      await apiRequest('/member/renew', {
        method: 'POST',
        body: {
          planId,
          paymentMethod,
          senderNumber: senderNumber.trim(),
          amount: Number(amount),
          trxId: trxId.trim().toUpperCase(),
          note: note.trim() || undefined,
        },
      });
      setRenewOpen(false);
      setSenderNumber('');
      setTrxId('');
      setNote('');
      setFeedback({
        type: 'ok',
        text: 'Renewal payment submitted! It is now Pending Admin Verification.',
      });
      await loadData();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Failed to submit renewal.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments &amp; Renew</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            View your payment history, download receipts, or renew using bKash / Nagad.
          </p>
        </div>
        <Button
          onClick={() => {
            setFormError(null);
            setRenewOpen(true);
          }}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Renew Membership
        </Button>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-destructive/40 bg-destructive/10 text-destructive'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading payments...</p>
          ) : payments.length === 0 ? (
            <p className="text-muted-foreground text-sm">No payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">TrxID</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="text-muted-foreground py-3 pr-4 text-xs">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 font-medium">{p.planName ?? '—'}</td>
                      <td className="py-3 pr-4">{p.paymentMethod}</td>
                      <td className="py-3 pr-4 font-semibold">
                        ৳{p.amount.toLocaleString('en-BD')}
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">{p.trxId ?? '—'}</td>
                      <td className="py-3 pr-4">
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
                        {p.rejectionReason && (
                          <p className="text-destructive mt-1 text-xs">{p.rejectionReason}</p>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {p.verificationStatus === 'CONFIRMED' ? (
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/member/payments/${p.id}/receipt`}>
                              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                              Receipt
                            </Link>
                          </Button>
                        ) : (
                          '—'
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
        open={renewOpen}
        onOpenChange={setRenewOpen}
        title="Renew Membership"
        description="Send Money to our personal bKash or Nagad number and submit your TrxID."
        className="max-w-2xl"
      >
        <form onSubmit={(e) => void handleRenew(e)} className="grid gap-4 sm:grid-cols-2">
          {formError && (
            <p
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-sm sm:col-span-2"
            >
              {formError}
            </p>
          )}

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="renew-plan">Plan *</Label>
            <Select
              value={planId}
              onValueChange={(value) => {
                setPlanId(value);
                const selected = plans.find((p) => p.id === value);
                if (selected) setAmount(String(selected.price));
              }}
            >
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

          <div className="space-y-1.5">
            <Label htmlFor="renew-method">Payment Method *</Label>
            <Select
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as 'BKASH' | 'NAGAD')}
            >
              <SelectTrigger id="renew-method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="BKASH">bKash (Personal Send Money)</SelectItem>
                <SelectItem value="NAGAD">Nagad (Personal Send Money)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Send Money To</Label>
            <div className="bg-background/60 flex h-10 items-center justify-between rounded-lg border px-3">
              <span className="font-mono text-sm font-semibold">
                {activeNumber ?? 'Unavailable'}
              </span>
              {activeNumber && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="text-primary text-xs font-medium"
                >
                  {copied ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="renew-sender">Sender Number *</Label>
            <Input
              id="renew-sender"
              required
              value={senderNumber}
              onChange={(e) => setSenderNumber(e.target.value)}
              placeholder="017XXXXXXXX"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="renew-amount">Amount Paid (৳) *</Label>
            <Input
              id="renew-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="renew-trx">Transaction ID (TrxID) *</Label>
            <Input
              id="renew-trx"
              required
              value={trxId}
              onChange={(e) => setTrxId(e.target.value.toUpperCase())}
              placeholder="BL74K92MPX"
              className="font-mono uppercase"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="renew-note">Note (optional)</Label>
            <Textarea id="renew-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => setRenewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !activeNumber}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Renewal Payment
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
