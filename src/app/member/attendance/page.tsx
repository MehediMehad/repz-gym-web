'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiClientError, apiRequest } from '@/lib/api';
import type { MemberAttendanceRow } from '@/types/phase4';

export default function MemberAttendancePage() {
  const [items, setItems] = useState<MemberAttendanceRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest<{ items: MemberAttendanceRow[] }>('/member/attendance');
        if (active) setItems(res.data.items);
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Attendance</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Recent check-in and check-out history at Repz Gym.
        </p>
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
                  {items.map((row) => (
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
