'use client';

import Link from 'next/link';
import { ArrowLeft, Dumbbell, Printer } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatBdt, formatDateTime } from '@/lib/format';
import type { ReceiptData } from '@/types/core';

interface ReceiptCardProps {
  data: ReceiptData;
  backHref: string;
  backLabel?: string;
}

export function ReceiptCard({ data, backHref, backLabel = 'Back to Payments' }: ReceiptCardProps) {
  const { gym, payment } = data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={backHref}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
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
            <StatusBadge status={payment.verificationStatus} className="mt-1" />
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
                {formatDateTime(payment.verifiedAt ?? payment.createdAt)}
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
              <span>{formatBdt(payment.amount)}</span>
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
