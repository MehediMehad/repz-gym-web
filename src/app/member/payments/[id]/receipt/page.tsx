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

export default function MemberReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ReceiptData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<ReceiptData>(`/member/payments/${id}/receipt`);
        if (active) setData(res.data);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Receipt not found.');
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
          <Link href="/member/payments">Back to Payments</Link>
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
          href="/member/payments"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Payments
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </Button>
      </div>

      <Card className="p-2 print:border-0 print:shadow-none">
        <CardHeader className="flex-row items-start justify-between border-b pb-6">
          <div className="flex items-center gap-3">
            <div className="bg-primary/15 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-xl">{gym.name}</CardTitle>
              <p className="text-muted-foreground text-xs">{gym.address ?? 'Payment Receipt'}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground text-xs uppercase">Receipt</p>
            <p className="font-mono text-sm font-bold">{payment.receiptNumber ?? payment.id}</p>
            <Badge variant="success" className="mt-1">
              {payment.verificationStatus}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-6 text-sm">
          <div className="bg-background/60 space-y-2 rounded-xl border p-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Member</span>
              <span className="font-medium">{payment.member.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plan</span>
              <span className="font-medium">{payment.membership?.planName ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Method</span>
              <span className="font-medium">{payment.paymentMethod}</span>
            </div>
            {payment.trxId && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">TrxID</span>
                <span className="font-mono">{payment.trxId}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-3 text-base font-bold">
              <span>Amount Paid</span>
              <span>৳{payment.amount.toLocaleString('en-BD')}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
