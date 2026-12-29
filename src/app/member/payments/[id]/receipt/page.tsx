'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ErrorState } from '@/components/shared/ErrorState';
import { ReceiptCard } from '@/components/shared/ReceiptCard';
import { Button } from '@/components/ui/button';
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
      <div className="mx-auto max-w-2xl space-y-4">
        <ErrorState title="Receipt unavailable" message={error} />
        <Button asChild variant="outline">
          <Link href="/member/payments">Back to Payments</Link>
        </Button>
      </div>
    );
  }

  if (!data) {
    return <p className="text-muted-foreground text-sm">Loading receipt...</p>;
  }

  return <ReceiptCard data={data} backHref="/member/payments" />;
}
