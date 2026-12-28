'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Dumbbell, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { ReceiptData } from '@/types/core';

export default function PaymentReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<ReceiptData>(`/payments/${id}/receipt`);
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load receipt.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-destructive text-sm">{error}</p>
        <Button asChild variant="outline">
          <Link href="/admin/payments">Back to Payments</Link>
        </Button>
      </div>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground text-sm">Loading receipt...</p>;
  }

  const { gym, payment } = data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/admin/payments"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Payments
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / Save PDF
        </Button>
      </div>

      <Card className="p-2 print:border-0 print:shadow-none">
        <CardHeader className="flex-row items-start justify-between border-b pb-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary/15 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <Dumbbell className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-xl">{gym.name}</CardTitle>
              <p className="text-muted-foreground text-xs">{gym.address ?? 'Payment Receipt'}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground text-xs uppercase">Receipt</p>
            <p className="font-mono text-sm font-bold">{payment.receiptNumber ?? payment.id}</p>
            <Badge
              variant={payment.verificationStatus === 'CONFIRMED' ? 'success' : 'warning'}
              className="mt-1"
            >
              {payment.verificationStatus}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6 text-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground text-xs">Member</p>
              <p className="font-semibold">{payment.member.fullName}</p>
              <p className="text-muted-foreground font-mono text-xs">{payment.member.memberCode}</p>
              <p className="text-muted-foreground text-xs">{payment.member.phone}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-muted-foreground text-xs">Verified Date</p>
              <p className="font-medium">
                {payment.verifiedAt
                  ? new Date(payment.verifiedAt).toLocaleString()
                  : new Date(payment.createdAt).toLocaleString()}
              </p>
              {payment.verifiedBy && (
                <p className="text-muted-foreground text-xs">
                  Verified by: {payment.verifiedBy.fullName}
                </p>
              )}
            </div>
          </div>

          <div className="bg-background/60 space-y-2 rounded-xl border p-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Membership Plan</span>
              <span className="font-medium">{payment.membership?.planName ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment Method</span>
              <span className="font-medium">{payment.paymentMethod}</span>
            </div>
            {payment.senderNumber && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sender Number</span>
                <span className="font-mono">{payment.senderNumber}</span>
              </div>
            )}
            {payment.trxId && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transaction ID</span>
                <span className="font-mono">{payment.trxId}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-3 text-base font-bold">
              <span>Amount Paid</span>
              <span>৳{payment.amount.toLocaleString('en-BD')}</span>
            </div>
          </div>

          <p className="text-muted-foreground text-center text-xs">
            Thank you for training with {gym.name}!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
