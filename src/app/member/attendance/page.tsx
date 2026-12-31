'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { QrCode } from 'lucide-react';

const QrPassCard = dynamic(
  () => import('@/components/member/QrPassCard').then((mod) => mod.QrPassCard),
  {
    ssr: false,
    loading: () => (
      <div className="bg-muted/40 flex h-72 items-center justify-center rounded-xl text-sm">
        Generating QR pass...
      </div>
    ),
  }
);
import { Badge } from '@/components/ui/badge';
import { Pagination } from '@/components/shared/Pagination';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { MemberAttendanceRow, MemberDashboardData } from '@/types/phase4';

export default function MemberAttendancePage() {
  const [items, setItems] = useState<MemberAttendanceRow[]>([]);
  const [dashboard, setDashboard] = useState<MemberDashboardData | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [attRes, dashRes] = await Promise.all([
          apiRequest<{ items: MemberAttendanceRow[] }>('/member/attendance'),
          apiRequest<MemberDashboardData>('/member/dashboard'),
        ]);
        if (!active) return;
        setItems(attRes.data.items);
        setDashboard(dashRes.data);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiClientError ? err.message : 'Failed to load attendance.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Attendance</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Recent check-in and check-out history at Repz Gym.
          </p>
        </div>

        <Button onClick={() => setQrOpen(true)} disabled={!dashboard} className="w-full sm:w-auto">
          <QrCode className="h-4 w-4" aria-hidden="true" />
          Show QR Pass
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Visits ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {error && <p className="text-destructive mb-3 text-sm">{error}</p>}
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading attendance...</p>
          ) : items.length === 0 ? (
            <p className="text-muted-foreground text-sm">No check-ins recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted-foreground border-b text-xs uppercase">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Check-In</th>
                    <th className="py-2 pr-4">Check-Out</th>
                    <th className="py-2">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((row) => (
                    <tr key={row.id}>
                      <td className="py-3 pr-4 font-mono text-xs">{row.date}</td>
                      <td className="py-3 pr-4">{new Date(row.checkInAt).toLocaleTimeString()}</td>
                      <td className="text-muted-foreground py-3 pr-4">
                        {row.checkOutAt ? new Date(row.checkOutAt).toLocaleTimeString() : 'Inside'}
                      </td>
                      <td className="py-3">
                        <Badge variant="secondary">{row.method}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination
                page={page}
                totalItems={items.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        title="Digital QR Attendance Pass"
        description="Show this QR code at the Repz Gym front desk to check in or out."
        className="max-w-md"
      >
        {dashboard && (
          <QrPassCard
            qrToken={dashboard.member.qrToken}
            fullName={dashboard.member.fullName}
            memberCode={dashboard.member.memberCode}
            status={dashboard.member.status}
            planName={dashboard.currentMembership?.planName}
          />
        )}
      </Dialog>
    </div>
  );
}
